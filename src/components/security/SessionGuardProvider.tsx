"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  AlertOctagon,
  Clock,
  Globe,
  Laptop,
  Lock,
  LogOut,
  Mail,
  MonitorSmartphone,
  ShieldAlert,
} from "lucide-react";
import { notifySimulatedGmailRefresh } from "@/lib/client-device";

export interface AuthenticatedChemUser {
  id: string;
  email: string;
  fullName: string;
  role: "STUDENT" | "TEACHER" | "ADMIN";
  grade: number;
  textbookSeries: string;
  activeSessionId: string;
  activeDeviceFingerprint: string | null;
}

export interface SecurityConflictModalState {
  reason: string;
  deviceName: string;
  browser: string;
  os: string;
  ipAddress: string;
  loginTime: string;
  alertMessage: string;
  victimEmail?: string;
}

interface SessionGuardContextValue {
  user: AuthenticatedChemUser | null;
  sessionId: string | null;
  isLoading: boolean;
  isLockedBySecurityAlert: boolean;
  refreshSession: () => Promise<void>;
  logout: () => Promise<void>;
}

const SessionGuardContext = createContext<SessionGuardContextValue>({
  user: null,
  sessionId: null,
  isLoading: true,
  isLockedBySecurityAlert: false,
  refreshSession: async () => {},
  logout: async () => {},
});

export function useSessionGuard() {
  return useContext(SessionGuardContext);
}

/**
 * SESSION GUARD PROVIDER:
 * Bọc toàn bộ ứng dụng ChemVerse VN.
 * - Duy trì kết nối kép: Realtime SSE (`/api/auth/session/stream`) + Session Heartbeat 3 giây/lần (`/api/auth/session/heartbeat`).
 * - Ngay khi phát hiện tài khoản đăng nhập trên thiết bị khác (`token.sessionId !== user.activeSessionId`):
 *   1. Khóa cứng toàn bộ màn hình làm bài / học tập (vô hiệu hóa cuộn & thao tác bên dưới).
 *   2. Hiển thị Modal Cảnh báo Bảo mật Đỏ chuẩn nội dung quy định.
 *   3. Tự động hủy cookie phiên cũ và kích hoạt làm mới Hộp thư Gmail Giả lập để xem thư cảnh báo.
 */
const TERMINAL_INVALID_SESSION_CODES = new Set([
  "USER_NOT_FOUND",
  "EMAIL_NOT_VERIFIED",
  "INVALID_OR_EXPIRED_TOKEN",
  "SESSION_LOGGED_OUT",
]);

function isProtectedAppRoute(pathname: string | null): boolean {
  if (!pathname) return false;
  if (pathname === "/student/molecular-3d" || pathname.startsWith("/student/molecular-3d/")) {
    return false;
  }
  return (
    pathname.startsWith("/student") ||
    pathname.startsWith("/teacher") ||
    pathname.startsWith("/admin-portal")
  );
}

export function SessionGuardProvider({
  children,
  simulatedInboxEnabled = false,
}: {
  children: React.ReactNode;
  simulatedInboxEnabled?: boolean;
}) {
  const router = useRouter();
  const pathname = usePathname();

  const [user, setUser] = useState<AuthenticatedChemUser | null>(null);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [securityConflict, setSecurityConflict] = useState<SecurityConflictModalState | null>(null);

  const conflictTriggeredRef = useRef<boolean>(false);
  const latestEmailRef = useRef<string | undefined>(undefined);
  const sseConnectedRef = useRef<boolean>(false);
  const lastHeartbeatAtRef = useRef<number>(0);
  const heartbeatInFlightRef = useRef<boolean>(false);
  const heartbeatDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hasInitialCheckRef = useRef<boolean>(false);

  const triggerSecurityLockdown = useCallback(
    async (conflict: Partial<SecurityConflictModalState>) => {
      if (conflictTriggeredRef.current) return;
      conflictTriggeredRef.current = true;

      const deviceName = conflict.deviceName || "Thiết bị không xác định";
      const browser = conflict.browser || "Trình duyệt mới";
      const os = conflict.os || "Hệ điều hành khác";
      const ipAddress = conflict.ipAddress || "127.0.0.1";
      const loginTime =
        conflict.loginTime ||
        new Intl.DateTimeFormat("vi-VN", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          day: "2-digit",
          month: "2-digit",
          year: "numeric",
          hour12: false,
        }).format(new Date());

      const exactRequiredMessage =
        conflict.alertMessage ||
        `CẢNH BÁO BẢO MẬT: Tài khoản của bạn vừa được đăng nhập trên một thiết bị khác (${deviceName} / ${browser} / IP: ${ipAddress} lúc ${loginTime}). Hệ thống không cho phép 1 tài khoản hoạt động đồng thời trên nhiều thiết bị. Phiên làm việc hiện tại đã bị ngắt.`;

      setSecurityConflict({
        reason: conflict.reason || "REVOKED_BY_NEW_DEVICE",
        deviceName,
        browser,
        os,
        ipAddress,
        loginTime,
        alertMessage: exactRequiredMessage,
        victimEmail: latestEmailRef.current,
      });

      setUser(null);
      setSessionId(null);

      // Tự động đăng xuất phiên cũ phía trình duyệt (API logout chỉ xóa cookie máy cũ, bảo toàn phiên máy mới)
      try {
        await fetch("/api/auth/logout", { method: "POST" });
      } catch {
        // ignore network error
      }

      // Cập nhật ngay Hộp thư Gmail Giả lập (chỉ khi hộp thư giả lập đang bật)
      if (simulatedInboxEnabled) {
        notifySimulatedGmailRefresh(latestEmailRef.current);
      }
    },
    [simulatedInboxEnabled]
  );

  const checkHeartbeat = useCallback(async () => {
    if (conflictTriggeredRef.current || heartbeatInFlightRef.current) return;

    heartbeatInFlightRef.current = true;
    lastHeartbeatAtRef.current = Date.now();
    try {
      const res = await fetch("/api/auth/session/heartbeat", {
        method: "GET",
        cache: "no-store",
      });
      const data = await res.json();

      if (data.valid && data.user) {
        setUser(data.user);
        setSessionId(data.session?.sessionId || data.user.activeSessionId);
        latestEmailRef.current = data.user.email;
        setIsLoading(false);
        return;
      }

      // Phát hiện xung đột phiên 1 thiết bị hoặc khóa tài khoản khẩn cấp!
      if (
        data.code === "SESSION_REVOKED_CONCURRENT_LOGIN" ||
        data.code === "ACCOUNT_LOCKED"
      ) {
        await triggerSecurityLockdown(data.conflict || {});
        setIsLoading(false);
        return;
      }

      // Lỗi phiên kết thúc (tài khoản bị xóa, thu hồi xác thực email, token hết hạn hoặc đã đăng xuất):
      // Dọn cookie phiên và điều hướng về /auth/login nếu đang ở trang bảo vệ để phá vòng lặp cookie deadlock.
      if (typeof data.code === "string" && TERMINAL_INVALID_SESSION_CODES.has(data.code)) {
        setUser(null);
        setSessionId(null);
        setIsLoading(false);
        try {
          await fetch("/api/auth/logout", { method: "POST" });
        } catch {
          // ignore network error
        }
        if (isProtectedAppRoute(pathname)) {
          window.location.assign("/auth/login");
        }
        return;
      }

      // Chưa đăng nhập hoặc cookie trống bình thường
      setUser(null);
      setSessionId(null);
      setIsLoading(false);
    } catch {
      setIsLoading(false);
    } finally {
      heartbeatInFlightRef.current = false;
    }
  }, [pathname, triggerSecurityLockdown]);

  const scheduleHeartbeat = useCallback(
    (debounceMs = 400) => {
      if (conflictTriggeredRef.current) return;
      // Bỏ qua heartbeat tức thì nếu SSE đang kết nối ổn định và vừa kiểm tra gần đây
      if (sseConnectedRef.current && Date.now() - lastHeartbeatAtRef.current < 10_000) {
        return;
      }
      if (heartbeatDebounceRef.current) {
        clearTimeout(heartbeatDebounceRef.current);
      }
      heartbeatDebounceRef.current = setTimeout(() => {
        heartbeatDebounceRef.current = null;
        void checkHeartbeat();
      }, debounceMs);
    },
    [checkHeartbeat]
  );

  // Kiểm tra phiên khi chuyển trang (debounce + bỏ qua nếu SSE đang hoạt động ổn định)
  useEffect(() => {
    // Nếu người dùng đã bấm chuyển về trang auth sau khi xem cảnh báo thì mở lại cờ cho lần đăng nhập kế tiếp
    if (pathname?.startsWith("/auth/") && !securityConflict) {
      conflictTriggeredRef.current = false;
    }
    if (!hasInitialCheckRef.current) {
      hasInitialCheckRef.current = true;
      void checkHeartbeat();
      return;
    }
    scheduleHeartbeat(350);
  }, [pathname, checkHeartbeat, scheduleHeartbeat, securityConflict]);

  useEffect(() => {
    return () => {
      if (heartbeatDebounceRef.current) {
        clearTimeout(heartbeatDebounceRef.current);
        heartbeatDebounceRef.current = null;
      }
    };
  }, []);

  // Duy trì Session Heartbeat định kỳ + Kết nối SSE Realtime khi đang đăng nhập
  useEffect(() => {
    if (!sessionId || conflictTriggeredRef.current) {
      sseConnectedRef.current = false;
      return;
    }

    // 1. Kết nối Server-Sent Events (SSE) nhận tín hiệu đá thiết bị tức thời (< 50ms)
    let eventSource: EventSource | null = null;
    try {
      eventSource = new EventSource("/api/auth/session/stream");
      eventSource.onopen = () => {
        sseConnectedRef.current = true;
      };
      eventSource.onerror = () => {
        sseConnectedRef.current = false;
      };
      eventSource.addEventListener("session-revoked", (event: MessageEvent) => {
        try {
          const payload = JSON.parse(event.data);
          void triggerSecurityLockdown(payload);
        } catch {
          void triggerSecurityLockdown({});
        }
        sseConnectedRef.current = false;
        eventSource?.close();
      });
    } catch {
      sseConnectedRef.current = false;
      // Fallback sang Heartbeat định kỳ nếu trình duyệt hạn chế SSE
    }

    // 2. Tiến trình Session Heartbeat định kỳ (bỏ qua bớt khi SSE đang kết nối khỏe)
    const heartbeatTimer = window.setInterval(() => {
      if (document.visibilityState !== "visible") return;
      if (sseConnectedRef.current && Date.now() - lastHeartbeatAtRef.current < 25_000) {
        return;
      }
      void checkHeartbeat();
    }, 15_000);

    // 3. Kiểm tra (có debounce) khi quay lại tab làm bài
    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === "visible") {
        scheduleHeartbeat(400);
      }
    };
    window.addEventListener("focus", handleVisibilityOrFocus);
    document.addEventListener("visibilitychange", handleVisibilityOrFocus);

    return () => {
      sseConnectedRef.current = false;
      window.clearInterval(heartbeatTimer);
      window.removeEventListener("focus", handleVisibilityOrFocus);
      document.removeEventListener("visibilitychange", handleVisibilityOrFocus);
      if (eventSource) {
        eventSource.close();
      }
    };
  }, [sessionId, checkHeartbeat, scheduleHeartbeat, triggerSecurityLockdown]);

  // Khóa cuộn trang tuyệt đối khi Modal Cảnh báo Đỏ đang kích hoạt
  useEffect(() => {
    if (securityConflict) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [securityConflict]);

  const logout = useCallback(async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      setUser(null);
      setSessionId(null);
      conflictTriggeredRef.current = false;
      window.location.assign("/auth/login");
    }
  }, []);

  const handleAcknowledgeAndGoLogin = () => {
    setSecurityConflict(null);
    conflictTriggeredRef.current = false;
    window.location.assign("/auth/login");
  };

  const handleEmergencyPasswordReset = () => {
    const emailParam = securityConflict?.victimEmail
      ? `?email=${encodeURIComponent(securityConflict.victimEmail)}&compromised=1`
      : "?compromised=1";
    setSecurityConflict(null);
    conflictTriggeredRef.current = false;
    router.push(`/auth/forgot-password${emailParam}`);
    router.refresh();
  };

  return (
    <SessionGuardContext.Provider
      value={{
        user,
        sessionId,
        isLoading,
        isLockedBySecurityAlert: Boolean(securityConflict),
        refreshSession: checkHeartbeat,
        logout,
      }}
    >
      {/* Nếu bị đá phiên: Làm mờ và khóa hoàn toàn thao tác khu vực học tập/làm bài bên dưới */}
      <div
        className={
          securityConflict
            ? "pointer-events-none select-none blur-sm opacity-60 transition-opacity duration-200"
            : ""
        }
        aria-hidden={Boolean(securityConflict)}
      >
        {children}
      </div>

      {/* Modal cảnh báo bảo mật (Single-device session guard lock screen) */}
      {securityConflict && (
        <div
          role="alertdialog"
          aria-modal="true"
          className="fixed inset-0 z-[8500] flex items-center justify-center p-4 bg-ink/40 backdrop-blur-sm"
        >
          <div className="relative w-full max-w-2xl max-h-[92dvh] flex flex-col rounded-2xl bg-surface border border-line shadow-xl overflow-hidden text-ink">
            {/* Thanh cảnh báo phía trên */}
            <div className="shrink-0 bg-phenol px-5 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-2 text-white">
              <div className="flex items-center gap-2 text-xs font-semibold min-w-0">
                <AlertOctagon className="w-4 h-4 shrink-0" />
                <span>Bảo vệ phiên đơn thiết bị • Phát hiện xung đột đăng nhập</span>
              </div>
              <span className="text-xs font-code bg-white/15 px-2.5 py-0.5 rounded-full font-medium whitespace-nowrap shrink-0 tabular-nums">
                HTTP 401 • Revoked
              </span>
            </div>

            <div className="p-5 sm:p-6 md:p-8 space-y-5 overflow-y-auto">
              {/* Header cảnh báo */}
              <div className="flex flex-col sm:flex-row items-start gap-4">
                <div className="shrink-0 w-12 h-12 rounded-2xl bg-phenol-soft border border-phenol/25 flex items-center justify-center text-phenol-ink">
                  <ShieldAlert className="w-6 h-6" />
                </div>
                <div className="space-y-2.5 min-w-0">
                  <h2 className="font-display text-xl sm:text-2xl font-bold text-ink tracking-tight">
                    Màn hình đã khóa — Phiên đăng nhập đã bị ngắt
                  </h2>
                  <p className="text-sm leading-relaxed text-phenol-ink bg-phenol-soft border border-phenol/25 rounded-xl p-4">
                    Cảnh báo bảo mật: Tài khoản của bạn vừa được đăng nhập trên một thiết bị khác (
                    <span className="text-ink font-semibold">
                      {securityConflict.deviceName} / {securityConflict.browser} /{" "}
                      {securityConflict.ipAddress}
                    </span>{" "}
                    lúc{" "}
                    <span className="font-code font-semibold tabular-nums">
                      {securityConflict.loginTime}
                    </span>
                    ). Hệ thống không cho phép 1 tài khoản hoạt động đồng thời trên nhiều thiết bị.
                    Phiên làm việc hiện tại đã bị ngắt.
                  </p>
                </div>
              </div>

              {/* Bảng thông tin chi tiết thiết bị chiếm quyền */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-subtle border border-line rounded-2xl p-4 text-xs">
                <div className="flex items-center gap-3 p-3 rounded-xl bg-surface border border-line">
                  <Laptop className="w-4 h-4 text-phenol-ink shrink-0" />
                  <div className="min-w-0">
                    <div className="text-ink-muted">Thiết bị đăng nhập mới</div>
                    <div className="text-ink font-semibold mt-0.5 truncate">
                      {securityConflict.deviceName}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3 p-3 rounded-xl bg-surface border border-line">
                  <MonitorSmartphone className="w-4 h-4 text-accent shrink-0" />
                  <div className="min-w-0">
                    <div className="text-ink-muted">Trình duyệt &amp; hệ điều hành</div>
                    <div className="text-ink font-semibold mt-0.5 truncate">
                      {securityConflict.browser} • {securityConflict.os}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3 p-3 rounded-xl bg-surface border border-line">
                  <Globe className="w-4 h-4 text-warning-ink shrink-0" />
                  <div className="min-w-0">
                    <div className="text-ink-muted">Địa chỉ IP ghi nhận</div>
                    <div className="text-ink font-code font-semibold tabular-nums mt-0.5">
                      {securityConflict.ipAddress}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3 p-3 rounded-xl bg-surface border border-line">
                  <Clock className="w-4 h-4 text-ink-secondary shrink-0" />
                  <div className="min-w-0">
                    <div className="text-ink-muted">Thời gian phát hiện</div>
                    <div className="text-ink font-code font-semibold tabular-nums mt-0.5">
                      {securityConflict.loginTime}
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-2.5 text-xs text-ink-secondary bg-accent-soft border border-accent/20 rounded-xl px-4 py-3 leading-relaxed">
                <Mail className="w-4 h-4 text-accent shrink-0 mt-0.5" />
                <span>
                  Hệ thống đã gửi <strong className="text-ink font-semibold">Email cảnh báo bảo mật</strong>{" "}
                  kèm liên kết khóa khẩn cấp tới hộp thư{" "}
                  <strong className="text-accent-ink font-semibold">
                    {securityConflict.victimEmail || "hộp thư đã đăng ký"}
                  </strong>
                  {simulatedInboxEnabled ? (
                    <>
                      {" "}
                      (bạn có thể mở <em>Hộp thư Gmail giả lập</em> ở góc trái bên dưới để kiểm tra
                      ngay).
                    </>
                  ) : (
                    "."
                  )}
                </span>
              </div>

              {/* Các nút hành động */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-3 pt-2 border-t border-line">
                <button
                  type="button"
                  onClick={handleEmergencyPasswordReset}
                  className="btn-secondary text-xs sm:text-sm text-phenol-ink border-phenol/30 hover:bg-phenol-soft"
                >
                  <Lock className="w-4 h-4 text-phenol-ink shrink-0" />
                  <span>Không phải tôi — Đổi mật khẩu &amp; khóa phiên lạ</span>
                </button>
                <button
                  type="button"
                  onClick={handleAcknowledgeAndGoLogin}
                  className="btn-primary text-xs sm:text-sm"
                >
                  <LogOut className="w-4 h-4 shrink-0" />
                  <span>Đã hiểu &amp; quay về đăng nhập</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </SessionGuardContext.Provider>
  );
}
