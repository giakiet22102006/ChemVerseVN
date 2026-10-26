import { NextRequest } from "next/server";
import { SESSION_COOKIE_NAME, verifyChemSessionToken } from "@/lib/auth";
import { validateActiveChemSession } from "@/lib/session-guard";
import { subscribeToSessionGuard } from "@/lib/session-events";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * SERVER-SENT EVENTS (SSE) STREAM — SINGLE-DEVICE REALTIME GUARD
 * Đẩy tín hiệu tức thời (<50ms) xuống trình duyệt cũ ngay khi thiết bị thứ 2 đăng nhập,
 * kết hợp kiểm tra định kỳ CSDL mỗi 3 giây ngay trên kênh stream.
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

      // 1. Kiểm tra ngay lập tức trạng thái phiên trên CSDL khi mở kết nối SSE
      const initialCheck = await validateActiveChemSession(token);
      if (!initialCheck.valid) {
        if (initialCheck.conflict) {
          sendEvent("session-revoked", initialCheck.conflict);
        }
        closed = true;
        try {
          controller.close();
        } catch {
          // ignore
        }
        return;
      }

      sendEvent("connected", {
        sessionId: decoded.sessionId,
        userId: decoded.userId,
        status: "GUARD_ACTIVE",
      });

      // 2. Đăng ký lắng nghe sự kiện thu hồi phiên tức thời trên bộ nhớ
      const unsubscribe = subscribeToSessionGuard(
        decoded.userId,
        decoded.sessionId,
        (revokedPayload) => {
          sendEvent("session-revoked", revokedPayload);
          closed = true;
          try {
            controller.close();
          } catch {
            // ignore
          }
        }
      );

      // 3. Đối chiếu CSDL dự phòng mỗi 3 giây + ping giữ kết nối SSE sống
      const intervalId = setInterval(async () => {
        if (closed) return;
        try {
          const dbCheck = await validateActiveChemSession(token);
          if (!dbCheck.valid) {
            if (dbCheck.conflict) {
              sendEvent("session-revoked", dbCheck.conflict);
            }
            closed = true;
            clearInterval(intervalId);
            unsubscribe();
            try {
              controller.close();
            } catch {
              // ignore
            }
            return;
          }
          sendEvent("heartbeat-ok", { ts: Date.now() });
        } catch {
          // ignore transient db read error
        }
      }, 3000);

      cleanupFn = () => {
        closed = true;
        clearInterval(intervalId);
        unsubscribe();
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
