"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  Atom,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  LogIn,
  Mail,
  ShieldCheck,
  BookOpen,
  GraduationCap,
  Sparkles,
} from "lucide-react";
import {
  ClientDeviceInfo,
  collectClientDeviceInfo,
  notifySimulatedGmailRefresh,
} from "@/lib/client-device";
import { useSessionGuard } from "@/components/security/SessionGuardProvider";
import { GoogleAuthModal, GoogleSignInButton } from "@/components/auth/GoogleAuthModal";

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { refreshSession } = useSessionGuard();

  const verifiedFlag = searchParams.get("verified") === "1";
  const resetFlag = searchParams.get("reset") === "1";
  const revokedFlag = searchParams.get("revoked") === "1";
  const revokedMsg = searchParams.get("message");
  const callbackUrl = searchParams.get("callbackUrl");
  const initialEmail = searchParams.get("email") || "";

  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [deviceInfo, setDeviceInfo] = useState<ClientDeviceInfo | null>(null);
  const [isGoogleModalOpen, setIsGoogleModalOpen] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [unverifiedEmailRedirect, setUnverifiedEmailRedirect] = useState<string | null>(null);

  useEffect(() => {
    setDeviceInfo(collectClientDeviceInfo());
  }, []);

  useEffect(() => {
    if (initialEmail) {
      setEmail(initialEmail);
    }
  }, [initialEmail]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setUnverifiedEmailRedirect(null);

    const currentDevice = deviceInfo || collectClientDeviceInfo();

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          password,
          deviceInfo: currentDevice,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.ok) {
        if (data.code === "EMAIL_NOT_VERIFIED" && data.redirectTo) {
          notifySimulatedGmailRefresh(data.email || email);
          setUnverifiedEmailRedirect(data.redirectTo);
        }
        setErrorMsg(data.error || "Email hoặc mật khẩu không chính xác.");
        setIsSubmitting(false);
        return;
      }

      if (data.kickedPreviousDevice) {
        notifySimulatedGmailRefresh(email);
      }

      await refreshSession();

      // Điều hướng chuẩn phân luồng
      const targetUrl =
        callbackUrl &&
        ((data.user?.role === "STUDENT" && callbackUrl.startsWith("/student")) ||
          (data.user?.role === "TEACHER" && callbackUrl.startsWith("/teacher")) ||
          (data.user?.role === "ADMIN" && callbackUrl.startsWith("/admin-portal")))
          ? callbackUrl
          : data.redirectTo;

      router.push(targetUrl);
      router.refresh();
    } catch {
      setErrorMsg("Lỗi kết nối tới máy chủ xác thực. Vui lòng thử lại sau.");
      setIsSubmitting(false);
    }
  };

  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-6 pt-6 sm:pt-12 lg:pt-16 pb-24">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        {/* Cột trái trên desktop / xuống dưới trên mobile: Thông tin nền tảng giáo dục */}
        <section className="order-2 lg:order-1 lg:col-span-5 space-y-6 min-w-0">
          <div className="space-y-4">
            <Link href="/" className="inline-flex items-center gap-2.5 group">
              <div className="w-10 h-10 shrink-0 rounded-2xl bg-[#00F5D4]/15 border border-[#00F5D4]/40 flex items-center justify-center text-[#00F5D4] group-hover:scale-105 transition shadow-lg shadow-[#00F5D4]/15">
                <Atom className="w-5 h-5 animate-spin-slow shrink-0" />
              </div>
              <div className="text-xl font-black text-white tracking-tight">
                ChemVerse <span className="text-[#00F5D4]">VN</span>
              </div>
            </Link>

            <h1 className="text-2xl sm:text-3xl font-black text-white leading-snug">
              Chào Mừng Bạn Đến Với <br className="hidden sm:inline" />
              Nền Tảng Học Tập <span className="text-[#00F5D4]">Hóa Học THPT</span>
            </h1>

            <p className="text-sm text-slate-300 leading-relaxed">
              Đăng nhập để tiếp tục lộ trình học tập cá nhân hóa, làm bài thi thử chuẩn cấu trúc 2025 và tương tác cùng Gia sư AI Socratic.
            </p>
          </div>

          <div className="space-y-3 pt-2">
            <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-slate-900/80 border border-slate-800">
              <GraduationCap className="w-5 h-5 text-[#00F5D4] shrink-0 mt-0.5" />
              <div className="text-xs text-slate-300">
                <strong className="text-white">Lộ trình học theo khối lớp:</strong> Bám sát chương trình Hóa học Lớp 10, 11, 12 với danh pháp IUPAC mới.
              </div>
            </div>

            <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-slate-900/80 border border-slate-800">
              <Sparkles className="w-5 h-5 text-purple-400 shrink-0 mt-0.5" />
              <div className="text-xs text-slate-300">
                <strong className="text-white">Phòng thi chuẩn ma trận 2025:</strong> 3 phần trắc nghiệm chuẩn cấu trúc đề thi Tốt nghiệp THPT mới.
              </div>
            </div>

            <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-slate-900/80 border border-slate-800">
              <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
              <div className="text-xs text-slate-300">
                <strong className="text-white">Bảo mật thông tin:</strong> Toàn bộ tiến trình làm bài và dữ liệu cá nhân được lưu trữ an toàn.
              </div>
            </div>
          </div>
        </section>

        {/* Cột phải trên desktop / lên đầu trên mobile: Form Đăng nhập sạch sẽ, chuyên nghiệp */}
        <section className="order-1 lg:order-2 lg:col-span-7 min-w-0">
          <form
            onSubmit={handleSubmit}
            className="lab-glass-card rounded-3xl p-6 sm:p-10 space-y-5 border border-slate-700/80 shadow-2xl"
          >
            <div>
              <h2 className="text-2xl font-black text-white">Đăng Nhập Tài Khoản</h2>
              <p className="text-xs sm:text-sm text-slate-400 mt-1">
                Nhập địa chỉ email và mật khẩu của bạn để truy cập hệ thống.
              </p>
            </div>

            {verifiedFlag && (
              <div className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-emerald-500/15 border border-emerald-500/50 text-xs text-emerald-200">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>
                  Xác thực email thành công! Tài khoản của bạn đã sẵn sàng đăng nhập.
                </span>
              </div>
            )}

            {resetFlag && (
              <div className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-emerald-500/15 border border-emerald-500/50 text-xs text-emerald-200">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>
                  Đổi mật khẩu thành công! Vui lòng đăng nhập bằng mật khẩu mới của bạn.
                </span>
              </div>
            )}

            {revokedFlag && (
              <div className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-amber-500/15 border border-amber-500/50 text-xs text-amber-200">
                <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <span>
                  {revokedMsg ||
                    "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại để tiếp tục học tập."}
                </span>
              </div>
            )}

            {errorMsg && (
              <div className="space-y-2 p-3.5 rounded-2xl bg-rose-500/15 border border-[#FF2A85]/50 text-xs text-rose-200">
                <div className="flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 text-[#FF2A85] shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
                {unverifiedEmailRedirect && (
                  <div className="pl-6 pt-1">
                    <Link
                      href={unverifiedEmailRedirect}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#00F5D4] text-slate-950 font-bold text-xs"
                    >
                      <KeyRound className="w-3.5 h-3.5 shrink-0" />
                      Nhập mã xác thực email ngay →
                    </Link>
                  </div>
                )}
              </div>
            )}

            {/* Ô Email */}
            <div className="space-y-1.5">
              <label htmlFor="login-email" className="block text-xs font-semibold text-slate-300">
                Địa chỉ Gmail
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 shrink-0 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="tenban@gmail.com"
                  className="w-full pl-10 pr-4 py-3 rounded-xl bg-slate-900/90 border border-slate-700 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#00F5D4]"
                />
              </div>
            </div>

            {/* Ô Mật khẩu */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="login-password" className="block text-xs font-semibold text-slate-300">
                  Mật khẩu
                </label>
                <Link
                  href={`/auth/forgot-password${email ? `?email=${encodeURIComponent(email)}` : ""}`}
                  className="text-xs text-[#00F5D4] hover:underline font-semibold"
                >
                  Quên mật khẩu?
                </Link>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 shrink-0 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full pl-10 pr-10 py-3 rounded-xl bg-slate-900/90 border border-slate-700 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#00F5D4]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4 shrink-0" /> : <Eye className="w-4 h-4 shrink-0" />}
                </button>
              </div>
            </div>

            {/* Nút Đăng nhập */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-[#00F5D4] to-cyan-400 hover:brightness-110 disabled:opacity-50 text-slate-950 font-black text-sm shadow-lg shadow-[#00F5D4]/25 flex items-center justify-center gap-2 transition cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                  Đang đăng nhập...
                </>
              ) : (
                <>
                  <LogIn className="w-4 h-4 shrink-0" />
                  Đăng Nhập
                </>
              )}
            </button>

            {/* Hoặc đăng nhập với Google */}
            <div className="relative flex py-1 items-center">
              <div className="flex-grow border-t border-slate-800"></div>
              <span className="flex-shrink mx-3 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                hoặc tiếp tục với
              </span>
              <div className="flex-grow border-t border-slate-800"></div>
            </div>

            <GoogleSignInButton
              mode="login"
              onClick={() => setIsGoogleModalOpen(true)}
            />

            <p className="text-center text-xs sm:text-sm text-slate-400 pt-2">
              Chưa có tài khoản học tập?{" "}
              <Link href="/auth/register" className="ml-1 inline-block text-[#00F5D4] font-bold hover:underline">
                Đăng ký tài khoản mới
              </Link>
            </p>
          </form>

          {/* Modal Đăng nhập bằng Google */}
          <GoogleAuthModal
            isOpen={isGoogleModalOpen}
            onClose={() => setIsGoogleModalOpen(false)}
            mode="login"
            callbackUrl={callbackUrl}
          />
        </section>
      </div>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-lg mx-auto px-4 py-20 text-center text-slate-400 text-sm">
          Đang tải trang đăng nhập...
        </div>
      }
    >
      <LoginContent />
    </Suspense>
  );
}
