"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  GraduationCap,
  Info,
  Loader2,
  Mail,
  School,
  Sparkles,
  User,
  X,
} from "lucide-react";
import { collectClientDeviceInfo } from "@/lib/client-device";
import { useSessionGuard } from "@/components/security/SessionGuardProvider";
import { GMAIL_ONLY_REGEX } from "@/lib/auth-shared";

declare global {
  interface Window {
    google?: any;
  }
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

  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [role, setRole] = useState<"STUDENT" | "TEACHER">(defaultRole);
  const [grade, setGrade] = useState<number>(12);
  const [textbookSeries, setTextbookSeries] = useState<"KNTT" | "CTST" | "CD">("KNTT");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const googleClientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

  // Xử lý khi đăng nhập thành công
  const handleAuthSuccess = async (data: any) => {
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
  const triggerGoogleCloudPopup = () => {
    setErrorMsg(null);
    if (!googleClientId) return;

    if (typeof window !== "undefined" && window.google?.accounts?.oauth2) {
      try {
        const client = window.google.accounts.oauth2.initTokenClient({
          client_id: googleClientId,
          scope: "email profile openid",
          callback: async (tokenResponse: any) => {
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
      } catch (err: any) {
        setErrorMsg("Không thể khởi tạo popup Google. Vui lòng kiểm tra lại cấu hình Client ID.");
      }
    } else {
      setErrorMsg("Google SDK đang được tải... Vui lòng thử lại sau 2 giây.");
    }
  };

  // Xử lý gửi Form thủ công (hoạt động 100% không cần Client ID)
  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !GMAIL_ONLY_REGEX.test(cleanEmail)) {
      setErrorMsg("Vui lòng nhập địa chỉ Gmail hợp lệ (đuôi @gmail.com).");
      return;
    }

    setIsSubmitting(true);
    try {
      const deviceInfo = collectClientDeviceInfo();
      const res = await fetch("/api/auth/google", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: cleanEmail,
          fullName: fullName.trim() || undefined,
          role,
          grade,
          textbookSeries,
          deviceInfo,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.ok) {
        setErrorMsg(data.error || "Đăng nhập Google không thành công.");
        setIsSubmitting(false);
        return;
      }

      await handleAuthSuccess(data);
    } catch {
      setErrorMsg("Lỗi mạng khi kết nối máy chủ xác thực Google. Vui lòng thử lại.");
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-md rounded-3xl bg-[#0F172A] border border-slate-700/80 p-6 sm:p-8 shadow-2xl space-y-4 text-left max-h-[92vh] overflow-y-auto">
        {/* Nút đóng */}
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header với Google Logo */}
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-white flex items-center justify-center shadow-md shrink-0">
            <svg className="w-6 h-6" viewBox="0 0 24 24">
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
          </div>
          <div>
            <h3 className="text-lg sm:text-xl font-black text-white">
              {mode === "login" ? "Đăng Nhập bằng Google" : "Đăng Ký nhanh qua Google"}
            </h3>
            <p className="text-xs text-slate-400">
              Kết nối một chạm bảo mật cao cùng ChemVerse VN
            </p>
          </div>
        </div>

        {errorMsg && (
          <div className="flex items-start gap-2.5 p-3 rounded-xl bg-rose-500/15 border border-rose-500/40 text-xs text-rose-200">
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Lựa chọn vai trò: Học sinh hay Giáo viên (áp dụng cho tài khoản đăng ký mới) */}
        <div className="space-y-2 pt-1 border-t border-slate-800">
          <label className="block text-xs font-bold text-slate-300">
            Vai trò của bạn: <span className="text-[#00F5D4]">*</span>
          </label>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setRole("STUDENT")}
              className={`p-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer ${
                role === "STUDENT"
                  ? "bg-[#00F5D4]/15 border-[#00F5D4] text-[#00F5D4] shadow-md shadow-[#00F5D4]/15"
                  : "bg-slate-900 border-slate-800 text-slate-400 hover:text-white"
              }`}
            >
              <GraduationCap className="w-4 h-4 shrink-0" />
              <span>Học sinh THPT</span>
            </button>

            <button
              type="button"
              onClick={() => setRole("TEACHER")}
              className={`p-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer ${
                role === "TEACHER"
                  ? "bg-purple-500/20 border-purple-500 text-purple-300 shadow-md shadow-purple-500/20"
                  : "bg-slate-900 border-slate-800 text-slate-400 hover:text-white"
              }`}
            >
              <School className="w-4 h-4 shrink-0" />
              <span>Giáo viên Hóa</span>
            </button>
          </div>
        </div>

        {/* Phân nhánh nếu chọn Học sinh: Khối lớp & Bộ sách */}
        {role === "STUDENT" && (
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                Khối Lớp
              </label>
              <select
                value={grade}
                onChange={(e) => setGrade(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-[#00F5D4]"
              >
                <option value={12}>Lớp 12 (Ôn thi THPT)</option>
                <option value={11}>Lớp 11 (Cân bằng &amp; Hữu cơ)</option>
                <option value={10}>Lớp 10 (Cấu tạo nguyên tử)</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                Bộ Sách GDPT 2018
              </label>
              <select
                value={textbookSeries}
                onChange={(e) => setTextbookSeries(e.target.value as "KNTT" | "CTST" | "CD")}
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-[#00F5D4]"
              >
                <option value="KNTT">Kết nối tri thức</option>
                <option value="CTST">Chân trời sáng tạo</option>
                <option value="CD">Cánh diều</option>
              </select>
            </div>
          </div>
        )}

        {/* CÁCH 1: Nút bật Popup chính thức của Google Cloud nếu đã có Client ID */}
        {googleClientId ? (
          <div className="space-y-3 pt-2">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={triggerGoogleCloudPopup}
              className="w-full py-3.5 px-4 rounded-xl bg-white hover:bg-slate-100 disabled:opacity-50 text-slate-950 font-black text-sm shadow-lg shadow-white/10 flex items-center justify-center gap-3 transition cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-slate-950" />
                  <span>Đang kết nối Google...</span>
                </>
              ) : (
                <>
                  <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24">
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
                  <span>Chọn Tài Khoản Google</span>
                </>
              )}
            </button>
            <p className="text-[11px] text-center text-slate-400">
              Chọn tài khoản Gmail của bạn để tiếp tục vào ChemVerse VN.
            </p>
          </div>
        ) : (
          /* CÁCH 2: Form Gmail trực tiếp + Hướng dẫn thêm Client ID nếu chưa có */
          <div className="space-y-4 pt-1">
            <div className="p-3 rounded-2xl bg-sky-500/10 border border-sky-500/30 text-xs text-sky-200 space-y-1.5">
              <div className="flex items-center gap-1.5 font-bold text-sky-300">
                <Info className="w-4 h-4 shrink-0" />
                <span>Để hiện Popup Chọn Tài Khoản chính thức từ Google Cloud:</span>
              </div>
              <p className="text-[11px] leading-relaxed text-slate-300">
                Chỉ cần thêm 1 biến <code className="text-[#00F5D4] bg-slate-900 px-1 py-0.5 rounded">NEXT_PUBLIC_GOOGLE_CLIENT_ID</code> vào mục <strong>Settings $\rightarrow$ Environment Variables</strong> trên Vercel.
              </p>
            </div>

            <form onSubmit={handleManualSubmit} className="space-y-3">
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-300">
                  Hoặc Đăng nhập/Đăng ký trực tiếp với Gmail <span className="text-[#00F5D4]">*</span>
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="vidu@gmail.com"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#00F5D4]"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-300">
                  Họ và tên hiển thị (tùy chọn)
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="VD: Nguyễn Văn An"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#00F5D4]"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full mt-2 py-3 rounded-xl bg-[#00F5D4] hover:brightness-110 disabled:opacity-50 text-slate-950 font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition cursor-pointer shadow-lg shadow-[#00F5D4]/20"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-slate-950" />
                    <span>Đang đăng nhập...</span>
                  </>
                ) : (
                  <>
                    <span>Tiếp tục với Google Gmail</span>
                    <Sparkles className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
          </div>
        )}

        <p className="text-[11px] text-center text-slate-400 pt-1">
          * Nếu bạn đã có tài khoản, hệ thống sẽ đăng nhập ngay và bảo toàn toàn bộ dữ liệu của bạn.
        </p>
      </div>
    </div>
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
      className={`w-full py-3 px-4 rounded-2xl bg-white/95 hover:bg-white text-slate-800 hover:text-slate-950 font-bold text-xs sm:text-sm border border-slate-300 shadow-sm hover:shadow-md transition flex items-center justify-center gap-3 cursor-pointer group ${className}`}
    >
      <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24">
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
      <span>
        {mode === "login" ? "Đăng nhập nhanh bằng Google" : "Đăng ký nhanh bằng Google"}
      </span>
    </button>
  );
}
