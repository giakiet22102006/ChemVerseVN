import { NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIE_NAME, verifyChemSessionToken } from "@/lib/auth";
import { validateActiveChemSession } from "@/lib/session-guard";
import { subscribeToSessionGuard } from "@/lib/session-events";
import { checkDistributedSessionRevocation, isRedisConfigured } from "@/lib/redis";
import { logStructuredEvent } from "@/lib/observability";
import { apiErrorResponse } from "@/lib/api-error";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 60;

const REDIS_POLL_INTERVAL_MS = 5_000;
const DB_POLL_WITHOUT_REDIS_MS = 12_000;
const STREAM_RECYCLE_BASE_MS = 45_000;
const STREAM_RECYCLE_JITTER_MS = 5_000;

const TERMINAL_INVALID_SESSION_CODES = new Set([
  "USER_NOT_FOUND",
  "EMAIL_NOT_VERIFIED",
  "INVALID_OR_EXPIRED_TOKEN",
  "SESSION_LOGGED_OUT",
]);

/**
 * SERVER-SENT EVENTS (SSE) STREAM — SINGLE-DEVICE REALTIME GUARD
 * - Xác thực phiên trên CSDL TRƯỚC khi mở ReadableStream; tự động xóa cookie trên lỗi terminal.
 * - Tự động recycle kết nối nhẹ nhàng ở 45-50s (kèm `retry: 5000` và `event: recycle`) để phù hợp Vercel maxDuration = 60s.
 * - Khi có Redis: dùng in-memory pub/sub (<50ms) + kiểm tra Upstash Redis mỗi 5s và bỏ qua vòng lặp DB định kỳ.
 * - Khi không có Redis: dùng in-memory pub/sub + đối chiếu CSDL mỗi 12s (có in-flight guard).
 */
export async function GET(req: NextRequest) {
  try {
    const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
    if (!token) {
      return NextResponse.json(
        { ok: false, code: "MISSING_TOKEN", error: "Chưa đăng nhập." },
        { status: 401 }
      );
    }

    const decoded = await verifyChemSessionToken(token);
    if (!decoded) {
      const invalidRes = NextResponse.json(
        { ok: false, code: "INVALID_OR_EXPIRED_TOKEN", error: "Token phiên không hợp lệ hoặc đã hết hạn." },
        { status: 401 }
      );
      invalidRes.cookies.delete(SESSION_COOKIE_NAME);
      return invalidRes;
    }

    // Kiểm tra trạng thái phiên TRƯỚC khi mở ReadableStream để tránh chiếm giữ kết nối SSE vô ích
    const initialCheck = await validateActiveChemSession(token);
    if (!initialCheck.valid && TERMINAL_INVALID_SESSION_CODES.has(initialCheck.code)) {
      const terminalRes = NextResponse.json(
        { ok: false, code: initialCheck.code, error: initialCheck.message },
        { status: initialCheck.status === 403 ? 403 : 401 }
      );
      terminalRes.cookies.delete(SESSION_COOKIE_NAME);
      return terminalRes;
    }

    const encoder = new TextEncoder();
    let cleanupFn: (() => void) | null = null;

    const stream = new ReadableStream({
      async start(controller) {
        let closed = false;
        let dbIntervalId: ReturnType<typeof setInterval> | null = null;
        let redisIntervalId: ReturnType<typeof setInterval> | null = null;
        let recycleTimeoutId: ReturnType<typeof setTimeout> | null = null;
        let unsubscribe: (() => void) | null = null;
        let dbCheckInFlight = false;
        let redisCheckInFlight = false;

        const sendRaw = (chunk: string) => {
          if (closed) return;
          try {
            controller.enqueue(encoder.encode(chunk));
          } catch {
            closed = true;
          }
        };

        const sendEvent = (eventName: string, data: unknown) => {
          sendRaw(`event: ${eventName}\ndata: ${JSON.stringify(data)}\n\n`);
        };

        const closeCleanly = () => {
          if (closed) return;
          closed = true;
          if (recycleTimeoutId) {
            clearTimeout(recycleTimeoutId);
            recycleTimeoutId = null;
          }
          if (dbIntervalId) {
            clearInterval(dbIntervalId);
            dbIntervalId = null;
          }
          if (redisIntervalId) {
            clearInterval(redisIntervalId);
            redisIntervalId = null;
          }
          if (unsubscribe) {
            unsubscribe();
            unsubscribe = null;
          }
          try {
            controller.close();
          } catch (err) {
            logStructuredEvent("warn", "sse_controller_close_failed", {
              route: "GET /api/auth/session/stream",
              error: err instanceof Error ? err.message : String(err),
            });
          }
        };

        cleanupFn = closeCleanly;
        req.signal.addEventListener("abort", closeCleanly, { once: true });

        if (req.signal.aborted) {
          closeCleanly();
          return;
        }

        // Hướng dẫn trình duyệt chờ 5s trước khi tự kết nối lại sau mỗi chu kỳ recycle
        sendRaw("retry: 5000\n\n");

        if (!initialCheck.valid) {
          if (initialCheck.conflict) {
            sendEvent("session-revoked", initialCheck.conflict);
          }
          closeCleanly();
          return;
        }

        sendEvent("connected", {
          sessionId: decoded.sessionId,
          userId: decoded.userId,
          status: "GUARD_ACTIVE",
        });

        // Chủ động đóng kết nối êm đẹp ở 45-50s để tránh bị Vercel cắt đột ngột ở mốc 60s
        const recycleDelayMs =
          STREAM_RECYCLE_BASE_MS + Math.floor(Math.random() * STREAM_RECYCLE_JITTER_MS);
        recycleTimeoutId = setTimeout(() => {
          sendEvent("recycle", { reason: "serverless_graceful_recycle", retryMs: 5000 });
          closeCleanly();
        }, recycleDelayMs);

        // 2. Đăng ký lắng nghe sự kiện thu hồi phiên tức thời trên bộ nhớ (single-instance <50ms)
        unsubscribe = subscribeToSessionGuard(
          decoded.userId,
          decoded.sessionId,
          (revokedPayload) => {
            sendEvent("session-revoked", revokedPayload);
            closeCleanly();
          }
        );

        const redisEnabled = isRedisConfigured();

        // 3. Khi Redis khả dụng: kiểm tra phân tán qua Upstash Redis mỗi 5s và bỏ qua vòng lặp Neon DB
        if (redisEnabled) {
          redisIntervalId = setInterval(async () => {
            if (closed || redisCheckInFlight) return;
            redisCheckInFlight = true;
            try {
              const distributedRevocation = await checkDistributedSessionRevocation(
                decoded.userId,
                decoded.sessionId
              );
              if (!distributedRevocation || closed) return;

              const confirmCheck = await validateActiveChemSession(token);
              if (confirmCheck.valid || closed) {
                return;
              }

              sendEvent("session-revoked", distributedRevocation);
              closeCleanly();
            } catch (err) {
              logStructuredEvent("warn", "sse_redis_revocation_check_failed", {
                route: "GET /api/auth/session/stream",
                error: err instanceof Error ? err.message : String(err),
              });
            } finally {
              redisCheckInFlight = false;
            }
          }, REDIS_POLL_INTERVAL_MS);
          return;
        }

        // 4. Fallback khi không cấu hình Redis: đối chiếu CSDL định kỳ mỗi 12s (có in-flight guard)
        dbIntervalId = setInterval(async () => {
          if (closed || dbCheckInFlight) return;
          dbCheckInFlight = true;
          try {
            const dbCheck = await validateActiveChemSession(token);
            if (closed) return;
            if (!dbCheck.valid) {
              if (dbCheck.conflict) {
                sendEvent("session-revoked", dbCheck.conflict);
              }
              closeCleanly();
              return;
            }
            sendEvent("heartbeat-ok", { ts: Date.now() });
          } catch (err) {
            logStructuredEvent("warn", "sse_session_heartbeat_failed", {
              route: "GET /api/auth/session/stream",
              error: err instanceof Error ? err.message : String(err),
            });
          } finally {
            dbCheckInFlight = false;
          }
        }, DB_POLL_WITHOUT_REDIS_MS);
      },
      cancel() {
        if (cleanupFn) cleanupFn();
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
        "X-Accel-Buffering": "no",
      },
    });
  } catch (err) {
    return apiErrorResponse(
      err,
      { route: "GET /api/auth/session/stream" },
      "Lỗi máy chủ khi khởi tạo luồng giám sát phiên."
    );
  }
}
