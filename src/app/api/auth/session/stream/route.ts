import { NextRequest } from "next/server";
import { SESSION_COOKIE_NAME, verifyChemSessionToken } from "@/lib/auth";
import { validateActiveChemSession } from "@/lib/session-guard";
import { subscribeToSessionGuard } from "@/lib/session-events";
import { checkDistributedSessionRevocation, isRedisConfigured } from "@/lib/redis";
import { logStructuredEvent } from "@/lib/observability";
import { apiErrorResponse } from "@/lib/api-error";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const REDIS_POLL_INTERVAL_MS = 4_000;
const DB_RECONCILE_WITH_REDIS_MS = 30_000;
const DB_POLL_WITHOUT_REDIS_MS = 12_000;

/**
 * SERVER-SENT EVENTS (SSE) STREAM — SINGLE-DEVICE REALTIME GUARD
 * - Khi có Redis: dùng in-memory pub/sub (<50ms) + kiểm tra Upstash Redis (4s, có in-flight guard)
 *   và đối chiếu CSDL định kỳ thưa (30s, có in-flight guard) để tránh dội truy vấn Postgres.
 * - Khi không có Redis: dùng in-memory pub/sub + đối chiếu CSDL mỗi 12s (>= 10s, có in-flight guard).
 */
export async function GET(req: NextRequest) {
  try {
    const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
    if (!token) {
      return new Response("Unauthorized", { status: 401 });
    }

    const decoded = await verifyChemSessionToken(token);
    if (!decoded) {
      return new Response("Invalid token", { status: 401 });
    }

    const encoder = new TextEncoder();
    let cleanupFn: (() => void) | null = null;

    const stream = new ReadableStream({
      async start(controller) {
        let closed = false;
        let dbIntervalId: ReturnType<typeof setInterval> | null = null;
        let redisIntervalId: ReturnType<typeof setInterval> | null = null;
        let unsubscribe: (() => void) | null = null;
        let dbCheckInFlight = false;
        let redisCheckInFlight = false;

        const sendEvent = (eventName: string, data: unknown) => {
          if (closed) return;
          try {
            controller.enqueue(
              encoder.encode(`event: ${eventName}\ndata: ${JSON.stringify(data)}\n\n`)
            );
          } catch {
            closed = true;
          }
        };

        const closeCleanly = () => {
          if (closed) return;
          closed = true;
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

        // 1. Kiểm tra ngay lập tức trạng thái phiên trên CSDL khi mở kết nối SSE
        const initialCheck = await validateActiveChemSession(token);
        if (closed) return;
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

        // 3. Khi Redis khả dụng: kiểm tra phân tán qua Upstash Redis mỗi 4s (có in-flight guard)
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
        }

        // 4. Đối chiếu CSDL thưa có in-flight guard (30s nếu có Redis, 12s nếu không có Redis)
        const dbIntervalMs = redisEnabled
          ? DB_RECONCILE_WITH_REDIS_MS
          : DB_POLL_WITHOUT_REDIS_MS;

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
        }, dbIntervalMs);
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
