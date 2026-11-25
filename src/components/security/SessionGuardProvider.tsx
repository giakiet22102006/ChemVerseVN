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
  Globe,
  Laptop,
  Lock,
  LogOut,
  MonitorSmartphone,
  ShieldAlert,
  Clock,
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
export function SessionGuardProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();

  const [user, setUser] = useState<AuthenticatedChemUser | null>(null);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [securityConflict, setSecurityConflict] = useState<SecurityConflictModalState | null>(null);

  const conflictTriggeredRef = useRef<boolean>(false);
  const latestEmailRef = useRef<string | undefined>(undefined);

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

      // Cập nhật ngay Hộp thư Gmail Giả lập để người dùng thấy Email Cảnh báo Bảo mật vừa gửi
      notifySimulatedGmailRefresh(latestEmailRef.current);
    },
    []
  );

  const checkHeartbeat = useCallback(async () => {
    if (conflictTriggeredRef.current) return;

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

      // Chưa đăng nhập hoặc cookie trống bình thường
      setUser(null);
      setSessionId(null);
      setIsLoading(false);
    } catch {
      setIsLoading(false);
    }
  }, [triggerSecurityLockdown]);

  // Kiểm tra phiên khi chuyển trang (như vừa đăng nhập xong chuyển tới /student/dashboard)
  useEffect(() => {
    // Nếu người dùng đã bấm chuyển về trang auth sau khi xem cảnh báo thì mở lại cờ cho lần đăng nhập kế tiếp
    if (pathname?.startsWith("/auth/") && !securityConflict) {
      conflictTriggeredRef.current = false;
    }
    checkHeartbeat();
  }, [pathname, checkHeartbeat, securityConflict]);

  // Duy trì Session Heartbeat mỗi 3 giây + Kết nối SSE Realtime khi đang đăng nhập
  useEffect(() => {
    if (!sessionId || conflictTriggeredRef.current) {
      return;
    }

    // 1. Kết nối Server-Sent Events (SSE) nhận tín hiệu đá thiết bị tức thời (< 50ms)
    let eventSource: EventSource | null = null;
    try {
      eventSource = new EventSource("/api/auth/session/stream");
      eventSource.addEventListener("session-revoked", (event: MessageEvent) => {
        try {
          const payload = JSON.parse(event.data);
          triggerSecurityLockdown(payload);
        } catch {
          triggerSecurityLockdown({});
        }
        eventSource?.close();
      });
    } catch {
      // Fallback sang Heartbeat 3s nếu trình duyệt hạn chế SSE
    }

    // 2. Tiến trình Session Heartbeat định kỳ mỗi 15 giây (kết hợp với focus / visibilitychange tức thì)
    const heartbeatTimer = window.setInterval(() => {
      checkHeartbeat();
    }, 15000);

    // 3. Kiểm tra tức thì khi quay lại tab làm bài
    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === "visible") {
        checkHeartbeat();
      }
    };
    window.addEventListener("focus", handleVisibilityOrFocus);
    document.addEventListener("visibilitychange", handleVisibilityOrFocus);

    return () => {
      window.clearInterval(heartbeatTimer);
      window.removeEventListener("focus", handleVisibilityOrFocus);
      document.removeEventListener("visibilitychange", handleVisibilityOrFocus);
      if (eventSource) {
        eventSource.close();
      }
    };
  }, [sessionId, checkHeartbeat, triggerSecurityLockdown]);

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
            ? "pointer-events-none select-none blur-md brightness-50 transition-all duration-200"
            : ""
        }
        aria-hidden={Boolean(securityConflict)}
      >
        {children}
      </div>

      {/* MODAL CẢNH BÁO BẢO MẬT ĐỎ (SINGLE-DEVICE SESSION GUARD LOCK SCREEN) */}
      {securityConflict && (
        <div
          role="alertdialog"
          aria-modal="true"
          className="fixed inset-0 z-[8500] flex items-center justify-center p-4 bg-red-950/80 backdrop-blur-xl"
        >
          <div className="relative w-full max-w-2xl max-h-[92dvh] flex flex-col rounded-3xl bg-[#0D0A14] border-2 border-[#FF2A85] shadow-[0_0_80px_rgba(255,42,133,0.55)] overflow-hidden">
            {/* Thanh cảnh báo nhấp nháy phía trên */}
            <div className="shrink-0 bg-gradient-to-r from-red-600 via-[#FF2A85] to-red-600 px-5 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-2 text-white">
              <div className="flex items-center gap-2.5 text-xs font-mono font-extrabold tracking-wider uppercase min-w-0">
                <AlertOctagon className="w-4 h-4 animate-pulse shrink-0" />
                <span>SINGLE-DEVICE SESSION GUARD • PHÁT HIỆN XUNG ĐỘT PHIÊN ĐĂNG NHẬP</span>
              </div>
              <span className="text-[11px] font-mono bg-black/30 px-2.5 py-0.5 rounded-full font-bold whitespace-nowrap shrink-0">
                HTTP 401 • REVOKED
              </span>
            </div>

            <div className="p-5 sm:p-6 md:p-8 space-y-6 overflow-y-auto">
              {/* Header đỏ cảnh báo */}
              <div className="flex flex-col sm:flex-row items-start gap-4">
                <div className="shrink-0 w-14 h-14 rounded-2xl bg-red-500/20 border border-[#FF2A85]/60 flex items-center justify-center text-[#FF2A85] shadow-[0_0_25px_rgba(255,42,133,0.35)]">
                  <ShieldAlert className="w-8 h-8" />
                </div>
                <div className="space-y-2">
                  <h2 className="text-xl md:text-2xl font-black text-white tracking-tight">
                    Màn Hình Đã Khóa — Phiên Đăng Nhập Đã Bị Ngắt!
                  </h2>
                  <p className="text-sm md:text-base font-semibold leading-relaxed text-rose-200 bg-red-950/60 border border-red-500/40 rounded-xl p-4">
                    CẢNH BÁO BẢO MẬT: Tài khoản của bạn vừa được đăng nhập trên một thiết bị khác (
                    <span className="text-white font-bold underline decoration-[#FF2A85]">
                      {securityConflict.deviceName} / {securityConflict.browser} / {securityConflict.ipAddress}
                    </span>{" "}
                    lúc <span className="text-[#F59E0B] font-mono font-bold">{securityConflict.loginTime}</span>
                    ). Hệ thống không cho phép 1 tài khoản hoạt động đồng thời trên nhiều thiết bị. Phiên làm việc hiện tại đã bị ngắt.
                  </p>
                </div>
              </div>

              {/* Bảng thông tin chi tiết thiết bị chiếm quyền */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-900/90 border border-slate-800 rounded-2xl p-4 text-xs">
                <div className="flex items-center gap-3 p-2.5 rounded-xl bg-slate-950/70 border border-slate-800/80">
                  <Laptop className="w-4 h-4 text-[#FF2A85] shrink-0" />
                  <div>
                    <div className="text-slate-400">Thiết bị đăng nhập mới</div>
                    <div className="text-slate-100 font-semibold mt-0.5">
                      {securityConflict.deviceName}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3 p-2.5 rounded-xl bg-slate-950/70 border border-slate-800/80">
                  <MonitorSmartphone className="w-4 h-4 text-[#00F5D4] shrink-0" />
                  <div>
                    <div className="text-slate-400">Trình duyệt & Hệ điều hành</div>
                    <div className="text-slate-100 font-semibold mt-0.5">
                      {securityConflict.browser} • {securityConflict.os}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3 p-2.5 rounded-xl bg-slate-950/70 border border-slate-800/80">
                  <Globe className="w-4 h-4 text-[#F59E0B] shrink-0" />
                  <div>
                    <div className="text-slate-400">Địa chỉ IP ghi nhận</div>
                    <div className="text-[#F59E0B] font-mono font-bold mt-0.5">
                      {securityConflict.ipAddress}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3 p-2.5 rounded-xl bg-slate-950/70 border border-slate-800/80">
                  <Clock className="w-4 h-4 text-purple-400 shrink-0" />
                  <div>
                    <div className="text-slate-400">Thời gian phát hiện</div>
                    <div className="text-slate-100 font-mono font-semibold mt-0.5">
                      {securityConflict.loginTime}
                    </div>
                  </div>
                </div>
              </div>

              <div className="text-xs text-slate-400 bg-slate-900/60 border border-slate-800 rounded-xl px-4 py-2.5">
                📧 Hệ thống cũng đã gửi <strong>Email Cảnh báo Bảo mật</strong> kèm liên kết khóa khẩn cấp tới hộp thư{" "}
                <strong className="text-[#00F5D4]">{securityConflict.victimEmail || "@gmail.com"}</strong>{" "}
                (bạn có thể mở <em>Hộp thư Gmail Giả lập</em> ở góc trái bên dưới để kiểm tra ngay).
              </div>

              {/* Các nút hành động */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={handleEmergencyPasswordReset}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl font-bold text-xs md:text-sm bg-red-600/20 hover:bg-red-600/30 text-rose-200 border border-red-500/50 transition cursor-pointer"
                >
                  <Lock className="w-4 h-4 text-[#FF2A85]" />
                  Không phải tôi! Đổi mật khẩu &amp; Khóa phiên lạ
                </button>
                <button
                  type="button"
                  onClick={handleAcknowledgeAndGoLogin}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl font-bold text-xs md:text-sm bg-gradient-to-r from-[#FF2A85] to-rose-600 hover:brightness-110 text-white shadow-lg shadow-rose-600/30 transition cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  Đã hiểu &amp; Quay về Đăng nhập
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </SessionGuardContext.Provider>
  );
}
