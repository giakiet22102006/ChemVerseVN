"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  Atom,
  CheckCircle2,
  ClipboardList,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  LogIn,
  Mail,
  ShieldCheck,
  GraduationCap,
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
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
        {/* Cột trái trên desktop / xuống dưới trên mobile: Thông tin nền tảng giáo dục */}
        <section className="order-2 lg:order-1 lg:col-span-5 space-y-6 min-w-0">
          <div className="space-y-4">
            <Link href="/" className="inline-flex items-center gap-2.5 rounded-xl">
              <span className="w-10 h-10 shrink-0 rounded-xl bg-accent-soft border border-accent/20 flex items-center justify-center text-accent">
                <Atom className="w-5 h-5 shrink-0" aria-hidden="true" />
              </span>
              <span className="font-display text-xl font-semibold text-ink">
                ChemVerse <span className="text-accent">VN</span>
              </span>
            </Link>

            <h1 className="font-display text-2xl sm:text-3xl font-semibold text-ink leading-snug text-balance">
              Học Hóa học THPT theo lộ trình của riêng bạn
            </h1>

            <p className="text-base text-ink-secondary leading-relaxed">
              Đăng nhập để tiếp tục lộ trình học cá nhân hóa, làm đề thi thử theo cấu trúc 2025 và hỏi gia sư AI Socratic.
            </p>
          </div>

          <ul className="divide-y divide-line border-y border-line">
            <li className="flex items-start gap-3 py-3.5">
              <GraduationCap className="w-[18px] h-[18px] text-accent shrink-0 mt-0.5" aria-hidden="true" />
              <p className="text-sm text-ink-secondary">
                <strong className="font-semibold text-ink">Lộ trình theo khối lớp.</strong> Bám sát chương trình Hóa học lớp 10, 11, 12 với danh pháp IUPAC mới.
              </p>
            </li>
            <li className="flex items-start gap-3 py-3.5">
              <ClipboardList className="w-[18px] h-[18px] text-accent shrink-0 mt-0.5" aria-hidden="true" />
              <p className="text-sm text-ink-secondary">
                <strong className="font-semibold text-ink">Phòng thi theo ma trận 2025.</strong> Ba phần trắc nghiệm đúng cấu trúc đề thi tốt nghiệp THPT mới.
              </p>
            </li>
            <li className="flex items-start gap-3 py-3.5">
              <ShieldCheck className="w-[18px] h-[18px] text-accent shrink-0 mt-0.5" aria-hidden="true" />
              <p className="text-sm text-ink-secondary">
                <strong className="font-semibold text-ink">Bảo mật thông tin.</strong> Tiến trình làm bài và dữ liệu cá nhân được lưu trữ an toàn.
              </p>
            </li>
          </ul>
        </section>

        {/* Cột phải trên desktop / lên đầu trên mobile: Form Đăng nhập */}
        <section className="order-1 lg:order-2 lg:col-span-7 min-w-0">
          <form
            onSubmit={handleSubmit}
            className="surface-card rounded-3xl p-6 sm:p-10 space-y-5"
          >
            <div>
              <h2 className="font-display text-2xl font-semibold text-ink">Đăng nhập</h2>
              <p className="text-sm text-ink-secondary mt-1">
                Nhập địa chỉ email và mật khẩu của bạn để truy cập hệ thống.
              </p>
            </div>

            {verifiedFlag && (
              <div role="status" className="flex items-start gap-2.5 p-3.5 rounded-xl bg-success-soft border border-success/30 text-sm text-success-ink">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  Xác thực email thành công. Tài khoản của bạn đã sẵn sàng đăng nhập.
                </span>
              </div>
            )}

            {resetFlag && (
              <div role="status" className="flex items-start gap-2.5 p-3.5 rounded-xl bg-success-soft border border-success/30 text-sm text-success-ink">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  Đổi mật khẩu thành công. Vui lòng đăng nhập bằng mật khẩu mới của bạn.
                </span>
              </div>
            )}

            {revokedFlag && (
              <div role="status" className="flex items-start gap-2.5 p-3.5 rounded-xl bg-warning-soft border border-warning/30 text-sm text-warning-ink">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  {revokedMsg ||
                    "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại để tiếp tục học tập."}
                </span>
              </div>
            )}

            {errorMsg && (
              <div role="alert" className="space-y-2 p-3.5 rounded-xl bg-phenol-soft border border-phenol/30 text-sm text-phenol-ink">
                <div className="flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{errorMsg}</span>
                </div>
                {unverifiedEmailRedirect && (
                  <div className="pl-6 pt-1">
                    <Link
                      href={unverifiedEmailRedirect}
                      className="inline-flex items-center gap-1.5 font-semibold text-accent hover:text-accent-hover hover:underline underline-offset-2"
                    >
                      <KeyRound className="w-4 h-4 shrink-0" aria-hidden="true" />
                      Nhập mã xác thực email
                    </Link>
                  </div>
                )}
              </div>
            )}

            {/* Ô Email */}
            <div className="space-y-1.5">
              <label htmlFor="login-email" className="block text-sm font-medium text-ink">
                Địa chỉ Gmail
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-ink-muted shrink-0 absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
                <input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="tenban@gmail.com"
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-surface border border-line-strong text-base text-ink placeholder:text-ink-muted transition-colors focus:border-accent focus:outline-none focus-visible:outline-2 focus-visible:outline-accent"
                />
              </div>
            </div>

            {/* Ô Mật khẩu */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="login-password" className="block text-sm font-medium text-ink">
                  Mật khẩu
                </label>
                <Link
                  href={`/auth/forgot-password${email ? `?email=${encodeURIComponent(email)}` : ""}`}
                  className="text-sm font-medium text-accent hover:text-accent-hover hover:underline underline-offset-2"
                >
                  Quên mật khẩu?
                </Link>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-ink-muted shrink-0 absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-surface border border-line-strong text-base text-ink placeholder:text-ink-muted transition-colors focus:border-accent focus:outline-none focus-visible:outline-2 focus-visible:outline-accent"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink transition-colors cursor-pointer rounded-md"
                >
                  {showPassword ? <EyeOff className="w-4 h-4 shrink-0" /> : <Eye className="w-4 h-4 shrink-0" />}
                </button>
              </div>
            </div>

            {/* Nút Đăng nhập */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="btn-primary w-full"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
                  Đang đăng nhập...
                </>
              ) : (
                <>
                  <LogIn className="w-4 h-4 shrink-0" aria-hidden="true" />
                  Đăng nhập
                </>
              )}
            </button>

            {/* Hoặc đăng nhập với Google */}
            <div className="relative flex py-1 items-center">
              <div className="flex-grow border-t border-line"></div>
              <span className="flex-shrink mx-3 text-sm text-ink-muted">
                hoặc tiếp tục với
              </span>
              <div className="flex-grow border-t border-line"></div>
            </div>

            <GoogleSignInButton
              mode="login"
              onClick={() => setIsGoogleModalOpen(true)}
            />

            <p className="text-center text-sm text-ink-secondary pt-2">
              Chưa có tài khoản?{" "}
              <Link href="/auth/register" className="ml-1 inline-block font-semibold text-accent hover:text-accent-hover hover:underline underline-offset-2">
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
        <div className="max-w-lg mx-auto px-4 py-20 text-center text-ink-muted text-sm">
          Đang tải trang đăng nhập...
        </div>
      }
    >
      <LoginContent />
    </Suspense>
  );
}
