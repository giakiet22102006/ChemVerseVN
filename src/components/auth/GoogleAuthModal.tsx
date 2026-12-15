"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  GraduationCap,
  Info,
  KeyRound,
  Loader2,
  LogIn,
  School,
  X,
} from "lucide-react";
import { collectClientDeviceInfo } from "@/lib/client-device";
import { useSessionGuard } from "@/components/security/SessionGuardProvider";

interface GoogleTokenResponse {
  access_token?: string;
  error?: string;
  error_description?: string;
}

interface GoogleOAuth2Client {
  requestAccessToken: (overrideConfig?: { prompt?: string }) => void;
}

interface GoogleIdentityNamespace {
  accounts?: {
    oauth2?: {
      initTokenClient: (config: {
        client_id: string;
        scope: string;
        callback: (tokenResponse: GoogleTokenResponse) => void | Promise<void>;
      }) => GoogleOAuth2Client;
    };
  };
}

interface GoogleAuthApiResponse {
  ok?: boolean;
  error?: string;
  redirectTo?: string;
  user?: {
    role?: string;
  };
}

declare global {
  interface Window {
    google?: GoogleIdentityNamespace;
  }
}

const GOOGLE_GSI_SRC = "https://accounts.google.com/gsi/client";
let googleGsiLoadPromise: Promise<void> | null = null;

/**
 * Tải Google Identity Services SDK theo nhu cầu (on-demand) khi người dùng mở modal Google Auth.
 * Tránh tải 102 KiB script bên thứ ba trên trang chủ landing page và các route không cần đăng nhập.
 */
function loadGoogleGsiScript(): Promise<void> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("Window unavailable"));
  }
  if (window.google?.accounts?.oauth2) {
    return Promise.resolve();
  }
  if (googleGsiLoadPromise) {
    return googleGsiLoadPromise;
  }

  googleGsiLoadPromise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      `script[src="${GOOGLE_GSI_SRC}"]`
    );
    if (existing) {
      if (window.google?.accounts?.oauth2) {
        resolve();
        return;
      }
      existing.addEventListener("load", () => resolve(), { once: true });
      existing.addEventListener("error", () => {
        googleGsiLoadPromise = null;
        reject(new Error("Failed to load Google SDK"));
      }, { once: true });
      return;
    }

    const script = document.createElement("script");
    script.src = GOOGLE_GSI_SRC;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => {
      googleGsiLoadPromise = null;
      reject(new Error("Failed to load Google SDK"));
    };
    document.head.appendChild(script);
  });

  return googleGsiLoadPromise;
}

interface GoogleAuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  mode?: "login" | "register";
  defaultRole?: "STUDENT" | "TEACHER";
  callbackUrl?: string | null;
}

export function GoogleAuthModal({
  isOpen,
  onClose,
  mode = "login",
  defaultRole = "STUDENT",
  callbackUrl,
}: GoogleAuthModalProps) {
  const router = useRouter();
  const { refreshSession } = useSessionGuard();

  const [role, setRole] = useState<"STUDENT" | "TEACHER">(defaultRole);
  const [grade, setGrade] = useState<number>(12);
  const [textbookSeries, setTextbookSeries] = useState<"KNTT" | "CTST" | "CD">("KNTT");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const googleClientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

  // Nạp trước Google GSI ngay khi hộp thoại mở để bấm nút phản hồi tức thì
  useEffect(() => {
    if (!isOpen || !googleClientId) return;
    loadGoogleGsiScript().catch(() => {
      // Sẽ thông báo lỗi cụ thể nếu người dùng bấm nút đăng nhập
    });
  }, [isOpen, googleClientId]);

  // Xử lý khi đăng nhập thành công
  const handleAuthSuccess = async (data: GoogleAuthApiResponse) => {
    await refreshSession();
    const targetUrl =
      callbackUrl &&
      ((data.user?.role === "STUDENT" && callbackUrl.startsWith("/student")) ||
        (data.user?.role === "TEACHER" && callbackUrl.startsWith("/teacher")) ||
        (data.user?.role === "ADMIN" && callbackUrl.startsWith("/admin-portal")))
        ? callbackUrl
        : data.redirectTo || (role === "TEACHER" ? "/teacher/dashboard" : "/student/dashboard");

    onClose();
    router.push(targetUrl);
    router.refresh();
  };

  // Mở popup chính thức của Google Cloud (OAuth 2.0 Account Picker)
  const triggerGoogleCloudPopup = async () => {
    setErrorMsg(null);
    if (!googleClientId) return;

    if (typeof window !== "undefined" && !window.google?.accounts?.oauth2) {
      setIsSubmitting(true);
      try {
        await loadGoogleGsiScript();
      } catch {
        setErrorMsg("Không thể tải Google SDK. Vui lòng kiểm tra kết nối mạng và thử lại.");
        setIsSubmitting(false);
        return;
      }
      setIsSubmitting(false);
    }

    if (typeof window !== "undefined" && window.google?.accounts?.oauth2) {
      try {
        const client = window.google.accounts.oauth2.initTokenClient({
          client_id: googleClientId,
          scope: "email profile openid",
          callback: async (tokenResponse: GoogleTokenResponse) => {
            if (tokenResponse?.error) {
              setErrorMsg(`Lỗi Google OAuth: ${tokenResponse.error_description || tokenResponse.error}`);
              return;
            }
            if (tokenResponse?.access_token) {
              setIsSubmitting(true);
              try {
                const deviceInfo = collectClientDeviceInfo();
                const res = await fetch("/api/auth/google", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    accessToken: tokenResponse.access_token,
                    role,
                    grade,
                    textbookSeries,
                    deviceInfo,
                  }),
                });

                const data = await res.json();
                if (!res.ok || !data.ok) {
                  setErrorMsg(data.error || "Xác thực tài khoản Google không thành công.");
                  setIsSubmitting(false);
                  return;
                }

                await handleAuthSuccess(data);
              } catch {
                setErrorMsg("Lỗi mạng khi kết nối máy chủ xác thực. Vui lòng thử lại.");
                setIsSubmitting(false);
              }
            }
          },
        });
        client.requestAccessToken({ prompt: "select_account" });
      } catch {
        setErrorMsg("Không thể khởi tạo popup Google. Vui lòng kiểm tra lại cấu hình Client ID.");
      }
    } else {
      setErrorMsg("Google SDK đang được tải... Vui lòng thử lại sau 2 giây.");
    }
  };

  if (!isOpen) return null;

  return (
    // Overlay + panel bề mặt sáng đặc theo Vibrant Lab Studio.
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/50 [color-scheme:light]">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="google-auth-modal-title"
        className="relative w-full max-w-md rounded-3xl bg-surface text-ink border border-line p-6 sm:p-8 shadow-sm space-y-4 text-left max-h-[92vh] overflow-y-auto"
      >
        {/* Nút đóng */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng hộp thoại Google"
          className="absolute right-4 top-4 p-2 rounded-xl text-ink-muted hover:text-ink hover:bg-subtle transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header với Google Logo */}
        <div className="flex items-center gap-3 pr-10">
          <div className="w-11 h-11 rounded-xl bg-surface border border-line flex items-center justify-center shrink-0">
            <GoogleGlyph className="w-6 h-6" />
          </div>
          <div>
            <h3 id="google-auth-modal-title" className="font-display text-lg sm:text-xl font-semibold text-ink">
              {mode === "login" ? "Đăng nhập bằng Google" : "Đăng ký nhanh bằng Google"}
            </h3>
            <p className="text-sm text-ink-secondary">
              Dùng tài khoản Google để vào ChemVerse VN
            </p>
          </div>
        </div>

        {errorMsg && (
          <div role="alert" className="flex items-start gap-2.5 p-3 rounded-xl bg-phenol-soft border border-phenol/30 text-sm text-phenol-ink">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{errorMsg}</span>
          </div>
        )}

        {googleClientId ? (
          <>
            {/* Lựa chọn vai trò: Học sinh hay Giáo viên (áp dụng cho tài khoản đăng ký mới) */}
            <div className="space-y-1.5 pt-4 border-t border-line">
              <span id="google-role-label" className="block text-sm font-medium text-ink">
                Vai trò của bạn
              </span>
              <div
                role="radiogroup"
                aria-labelledby="google-role-label"
                className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-subtle border border-line"
              >
                <button
                  type="button"
                  role="radio"
                  aria-checked={role === "STUDENT"}
                  onClick={() => setRole("STUDENT")}
                  className={`px-3 py-2 rounded-lg text-sm font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                    role === "STUDENT"
                      ? "bg-surface text-ink shadow-sm ring-1 ring-line-strong"
                      : "text-ink-secondary hover:text-ink"
                  }`}
                >
                  <GraduationCap className={`w-4 h-4 shrink-0 ${role === "STUDENT" ? "text-accent" : "text-ink-muted"}`} aria-hidden="true" />
                  <span>Học sinh THPT</span>
                </button>

                <button
                  type="button"
                  role="radio"
                  aria-checked={role === "TEACHER"}
                  onClick={() => setRole("TEACHER")}
                  className={`px-3 py-2 rounded-lg text-sm font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                    role === "TEACHER"
                      ? "bg-surface text-ink shadow-sm ring-1 ring-line-strong"
                      : "text-ink-secondary hover:text-ink"
                  }`}
                >
                  <School className={`w-4 h-4 shrink-0 ${role === "TEACHER" ? "text-accent" : "text-ink-muted"}`} aria-hidden="true" />
                  <span>Giáo viên Hóa</span>
                </button>
              </div>
            </div>

            {/* Phân nhánh nếu chọn Học sinh: Khối lớp & Bộ sách */}
            {role === "STUDENT" && (
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label htmlFor="google-auth-grade" className="block text-sm font-medium text-ink">
                    Khối lớp
                  </label>
                  <select
                    id="google-auth-grade"
                    value={grade}
                    onChange={(e) => setGrade(Number(e.target.value))}
                    className={SELECT_CLASS}
                  >
                    <option value={12}>Lớp 12 (ôn thi THPT)</option>
                    <option value={11}>Lớp 11 (cân bằng &amp; hữu cơ)</option>
                    <option value={10}>Lớp 10 (cấu tạo nguyên tử)</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="google-auth-series" className="block text-sm font-medium text-ink">
                    Bộ sách GDPT 2018
                  </label>
                  <select
                    id="google-auth-series"
                    value={textbookSeries}
                    onChange={(e) => setTextbookSeries(e.target.value as "KNTT" | "CTST" | "CD")}
                    className={SELECT_CLASS}
                  >
                    <option value="KNTT">Kết nối tri thức</option>
                    <option value="CTST">Chân trời sáng tạo</option>
                    <option value="CD">Cánh diều</option>
                  </select>
                </div>
              </div>
            )}

            <div className="space-y-2 pt-2">
              <button
                type="button"
                disabled={isSubmitting}
                onClick={triggerGoogleCloudPopup}
                className="btn-primary w-full"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
                    <span>Đang kết nối Google...</span>
                  </>
                ) : (
                  <span>Chọn tài khoản Google</span>
                )}
              </button>
              <p className="text-sm text-center text-ink-muted">
                Chọn tài khoản Gmail của bạn để tiếp tục vào ChemVerse VN.
              </p>
            </div>

            <p className="text-xs text-center text-ink-muted pt-1">
              Nếu bạn đã có tài khoản, hệ thống sẽ đăng nhập ngay và giữ nguyên dữ liệu của bạn.
            </p>
          </>
        ) : (
          <div className="space-y-4 pt-4 border-t border-line">
            <div className="p-4 rounded-xl bg-warning-soft border border-warning/30 text-sm text-warning-ink space-y-2">
              <div className="flex items-center gap-2 font-semibold">
                <Info className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Google OAuth chưa được cấu hình trên môi trường này</span>
              </div>
              <p className="leading-relaxed text-ink-secondary">
                Biến môi trường{" "}
                <code className="font-code text-ink bg-surface border border-line px-1.5 py-0.5 rounded">
                  NEXT_PUBLIC_GOOGLE_CLIENT_ID
                </code>{" "}
                chưa được thiết lập nên đăng nhập bằng Google tạm thời tắt để đảm bảo xác thực chặt chẽ theo chuẩn OAuth.
              </p>
              <p className="leading-relaxed text-ink-secondary">
                Bạn vẫn có thể dùng đầy đủ tính năng với{" "}
                <strong className="font-semibold text-ink">Gmail + mật khẩu và mã OTP 6 số</strong>.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {mode === "login" ? (
                <>
                  <button
                    type="button"
                    onClick={onClose}
                    className="btn-primary w-full text-sm"
                  >
                    <LogIn className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Đăng nhập bằng email</span>
                  </button>
                  <Link
                    href="/auth/register"
                    onClick={onClose}
                    className="btn-secondary w-full text-sm"
                  >
                    <KeyRound className="w-4 h-4 text-ink-muted shrink-0" aria-hidden="true" />
                    <span>Đăng ký bằng email</span>
                  </Link>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={onClose}
                    className="btn-primary w-full text-sm"
                  >
                    <KeyRound className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Đăng ký bằng email</span>
                  </button>
                  <Link
                    href="/auth/login"
                    onClick={onClose}
                    className="btn-secondary w-full text-sm"
                  >
                    <LogIn className="w-4 h-4 text-ink-muted shrink-0" aria-hidden="true" />
                    <span>Đã có tài khoản? Đăng nhập</span>
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

const SELECT_CLASS =
  "w-full px-3 py-2.5 rounded-xl bg-surface border border-line-strong text-sm text-ink transition-colors focus:border-accent focus:outline-none focus-visible:outline-2 focus-visible:outline-accent";

// Logo Google 4 màu chính thức (giữ màu thương hiệu, không thuộc token giao diện)
function GoogleGlyph({ className = "w-5 h-5" }: { className?: string }) {
  return (
    <svg className={`${className} shrink-0`} viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
      />
    </svg>
  );
}

export function GoogleSignInButton({
  mode = "login",
  onClick,
  className = "",
}: {
  mode?: "login" | "register";
  onClick: () => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`btn-secondary w-full gap-3 ${className}`}
    >
      <GoogleGlyph />
      <span>
        {mode === "login" ? "Đăng nhập nhanh bằng Google" : "Đăng ký nhanh bằng Google"}
      </span>
    </button>
  );
}
