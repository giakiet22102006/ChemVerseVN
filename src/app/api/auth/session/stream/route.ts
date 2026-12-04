import { NextRequest } from "next/server";
import { SESSION_COOKIE_NAME, verifyChemSessionToken } from "@/lib/auth";
import { validateActiveChemSession } from "@/lib/session-guard";
import { subscribeToSessionGuard } from "@/lib/session-events";
import { checkDistributedSessionRevocation, isRedisConfigured } from "@/lib/redis";
import { logStructuredEvent } from "@/lib/observability";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * SERVER-SENT EVENTS (SSE) STREAM — SINGLE-DEVICE REALTIME GUARD
 * Đẩy tín hiệu tức thời (<50ms) xuống trình duyệt cũ ngay khi thiết bị thứ 2 đăng nhập,
 * kết hợp kiểm tra phân tán qua Upstash Redis REST (mỗi 4 giây cho môi trường đa Lambda)
 * và đối chiếu CSDL dự phòng mỗi 3 giây ngay trên kênh stream.
 */
export async function GET(req: NextRequest) {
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

      // 1. Kiểm tra ngay lập tức trạng thái phiên trên CSDL khi mở kết nối SSE
      const initialCheck = await validateActiveChemSession(token);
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

      // 3. Kiểm tra phân tán qua Upstash Redis mỗi 4 giây (đa Vercel Serverless Lambda)
      if (isRedisConfigured()) {
        redisIntervalId = setInterval(async () => {
          if (closed) return;
          try {
            const distributedRevocation = await checkDistributedSessionRevocation(
              decoded.userId,
              decoded.sessionId
            );
            if (!distributedRevocation || closed) return;

            // Luôn đối chiếu nhanh CSDL trước khi phát session-revoked để tránh thu hồi nhầm
            // nếu người dùng đã đăng xuất rồi đăng nhập lại phiên mới (session-C) khi khóa Redis cũ chưa hết TTL.
            const confirmCheck = await validateActiveChemSession(token);
            if (confirmCheck.valid || closed) {
              return;
            }

            sendEvent("session-revoked", distributedRevocation);
            closeCleanly();
          } catch (err) {
            // fail-open: log transient Redis check error
            logStructuredEvent("warn", "sse_redis_revocation_check_failed", {
              route: "GET /api/auth/session/stream",
              error: err instanceof Error ? err.message : String(err),
            });
          }
        }, 4000);
      }

      // 4. Đối chiếu CSDL dự phòng mỗi 3 giây + ping giữ kết nối SSE sống
      dbIntervalId = setInterval(async () => {
        if (closed) return;
        try {
          const dbCheck = await validateActiveChemSession(token);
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
        }
      }, 3000);

      cleanupFn = () => {
        closeCleanly();
      };

      req.signal.addEventListener("abort", () => {
        if (cleanupFn) cleanupFn();
      });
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
}
