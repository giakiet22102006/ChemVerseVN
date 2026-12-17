/**
 * CHEMVERSE VN — REALTIME SESSION EVENT BUS (SSE / SINGLE-DEVICE GUARD)
 * Phát tín hiệu tức thời (< 50ms) qua Server-Sent Events tới thiết bị cũ
 * ngay khi phát hiện đăng nhập đồng thời trên thiết bị mới, đổi mật khẩu,
 * hoặc khóa tài khoản khẩn cấp.
 */

import { recordDistributedSessionRevocation } from "@/lib/redis";
import { scheduleBackgroundTask } from "@/lib/background";
import { logStructuredEvent } from "./observability";

export type SessionRevokeReason =
  | "REVOKED_BY_NEW_DEVICE"
  | "PASSWORD_RESET_GLOBAL_LOGOUT"
  | "EMERGENCY_ACCOUNT_LOCK"
  | "ADMIN_FORCE_REVOKE";

export interface SessionRevokedPayload {
  reason: SessionRevokeReason;
  userId: string;
  revokedSessionId?: string;
  exceptSessionId?: string;
  deviceName: string;
  browser: string;
  os: string;
  ipAddress: string;
  loginTime: string;
  alertMessage: string;
}

type SessionListener = (payload: SessionRevokedPayload) => void;

interface SessionHubStore {
  bySessionId: Map<string, Set<SessionListener>>;
  byUserId: Map<string, Map<string, Set<SessionListener>>>;
}

const globalForSessionHub = globalThis as unknown as {
  __chemverseSessionHub?: SessionHubStore;
};

function getSessionHub(): SessionHubStore {
  if (!globalForSessionHub.__chemverseSessionHub) {
    globalForSessionHub.__chemverseSessionHub = {
      bySessionId: new Map(),
      byUserId: new Map(),
    };
  }
  return globalForSessionHub.__chemverseSessionHub;
}

export function buildConcurrentLoginAlertMessage(meta: {
  deviceName: string;
  browser: string;
  ipAddress: string;
  loginTime: string;
}): string {
  return `CẢNH BÁO BẢO MẬT: Tài khoản của bạn vừa được đăng nhập trên một thiết bị khác (${meta.deviceName} / ${meta.browser} / IP: ${meta.ipAddress} lúc ${meta.loginTime}). Hệ thống không cho phép 1 tài khoản hoạt động đồng thời trên nhiều thiết bị. Phiên làm việc hiện tại đã bị ngắt.`;
}

/**
 * Đăng ký lắng nghe sự kiện thu hồi phiên cho một (userId, sessionId) cụ thể trên kết nối SSE.
 */
export function subscribeToSessionGuard(
  userId: string,
  sessionId: string,
  listener: SessionListener
): () => void {
  if (!userId || !sessionId) {
    return () => {};
  }

  const hub = getSessionHub();

  if (!hub.bySessionId.has(sessionId)) {
    hub.bySessionId.set(sessionId, new Set());
  }
  hub.bySessionId.get(sessionId)!.add(listener);

  if (!hub.byUserId.has(userId)) {
    hub.byUserId.set(userId, new Map());
  }
  const userSessions = hub.byUserId.get(userId)!;
  if (!userSessions.has(sessionId)) {
    userSessions.set(sessionId, new Set());
  }
  userSessions.get(sessionId)!.add(listener);

  return () => {
    const sessionSet = hub.bySessionId.get(sessionId);
    if (sessionSet) {
      sessionSet.delete(listener);
      if (sessionSet.size === 0) {
        hub.bySessionId.delete(sessionId);
      }
    }

    const uMap = hub.byUserId.get(userId);
    if (uMap) {
      const sSet = uMap.get(sessionId);
      if (sSet) {
        sSet.delete(listener);
        if (sSet.size === 0) {
          uMap.delete(sessionId);
        }
      }
      if (uMap.size === 0) {
        hub.byUserId.delete(userId);
      }
    }
  };
}

/**
 * Phát tín hiệu thu hồi toàn bộ các phiên cũ của userId (ngoại trừ exceptSessionId nếu là phiên mới vừa đăng nhập).
 */
export function broadcastUserSessionRevocation(
  userId: string,
  payload: SessionRevokedPayload,
  exceptSessionId?: string
): void {
  if (!userId) return;

  // Chạy qua Next.js after() để Vercel Serverless không đóng băng trước khi ghi xong Upstash Redis
  scheduleBackgroundTask(() =>
    recordDistributedSessionRevocation(
      userId,
      exceptSessionId ? { ...payload, exceptSessionId } : payload
    ).catch((err) => {
      logStructuredEvent("warn", "redis_session_revocation_broadcast_failed", {
        userId,
        error: err instanceof Error ? err.message : String(err),
      });
    })
  );

  const hub = getSessionHub();
  const userSessions = hub.byUserId.get(userId);
  if (!userSessions) return;

  for (const [sid, listeners] of Array.from(userSessions.entries())) {
    if (exceptSessionId && sid === exceptSessionId) {
      continue;
    }
    for (const listener of Array.from(listeners)) {
      try {
        listener({
          ...payload,
          revokedSessionId: sid,
        });
      } catch (err) {
        logStructuredEvent("error", "sse_session_listener_notify_failed", {
          userId,
          sessionId: sid,
          error: err instanceof Error ? err.message : String(err),
        });
      }
    }
  }
}
