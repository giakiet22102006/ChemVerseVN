"use client";

import React, { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  RefreshCw,
  ShieldAlert,
} from "lucide-react";
import { notifySimulatedGmailRefresh } from "@/lib/client-device";

// Input chuẩn Vibrant Lab Studio: nền surface, viền line-strong, focus ring accent.
const INPUT_CLASS =
  "w-full px-3.5 py-2.5 rounded-xl bg-surface border border-line-strong text-base text-ink placeholder:text-ink-muted transition-colors focus:border-accent focus:outline-none focus-visible:outline-2 focus-visible:outline-accent";

function ResetPasswordContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialEmail = searchParams.get("email") || "";
  const isEmergency = searchParams.get("emergency") === "1";

  const [email, setEmail] = useState(initialEmail);
  const [digits, setDigits] = useState<string[]>(["", "", "", "", "", ""]);
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [secondsLeft, setSecondsLeft] = useState<number>(300); // 5 phút
  const [resendCooldown, setResendCooldown] = useState<number>(0);
  const [remainingAttempts, setRemainingAttempts] = useState<number>(5);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    if (initialEmail) {
      setEmail(initialEmail);
    }
  }, [initialEmail]);

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const t = window.setInterval(() => {
      setSecondsLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearInterval(t);
  }, [secondsLeft]);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const t = window.setInterval(() => {
      setResendCooldown((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearInterval(t);
  }, [resendCooldown]);

  const formattedTimer = `${String(Math.floor(secondsLeft / 60)).padStart(2, "0")}:${String(
    secondsLeft % 60
  ).padStart(2, "0")}`;

  const handleDigitChange = (index: number, value: string) => {
    const clean = value.replace(/\D/g, "");
    if (!clean) {
      const next = [...digits];
      next[index] = "";
      setDigits(next);
      return;
    }

    if (clean.length > 1) {
      const chars = clean.slice(0, 6).split("");
      const next = ["", "", "", "", "", ""];
      chars.forEach((ch, idx) => {
        next[idx] = ch;
      });
      setDigits(next);
      inputRefs.current[Math.min(5, chars.length - 1)]?.focus();
      return;
    }

    const next = [...digits];
    next[index] = clean;
    setDigits(next);
    if (index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (!pasted) return;
    const next = ["", "", "", "", "", ""];
    pasted.split("").forEach((ch, idx) => {
      next[idx] = ch;
    });
    setDigits(next);
    inputRefs.current[Math.min(5, pasted.length - 1)]?.focus();
  };

  const handleResend = async () => {
    if (!email.trim()) {
      setErrorMsg("Vui lòng nhập địa chỉ email đã đăng ký.");
      return;
    }
    setErrorMsg(null);
    setSuccessMsg(null);
    setIsResending(true);

    try {
      const res = await fetch("/api/auth/resend-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          type: "PASSWORD_RESET",
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setErrorMsg(data.error || "Không thể gửi lại mã khôi phục.");
      } else {
        setSuccessMsg(data.message);
        setDigits(["", "", "", "", "", ""]);
        setSecondsLeft(300);
        setRemainingAttempts(5);
        setResendCooldown(20);
        notifySimulatedGmailRefresh(email);
        inputRefs.current[0]?.focus();
      }
    } catch {
      setErrorMsg("Lỗi kết nối máy chủ.");
    } finally {
      setIsResending(false);
    }
  };

  const handleResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const otpCode = digits.join("");
    if (otpCode.length !== 6) {
      setErrorMsg("Vui lòng nhập đầy đủ 6 chữ số mã khôi phục.");
      return;
    }

    if (newPassword.length < 8) {
      setErrorMsg("Mật khẩu mới phải có tối thiểu 8 ký tự.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setErrorMsg("Mật khẩu xác nhận không khớp.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          otpCode,
          newPassword,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.ok) {
        if (typeof data.remainingAttempts === "number") {
          setRemainingAttempts(data.remainingAttempts);
        }
        setErrorMsg(data.error || "Đặt lại mật khẩu thất bại.");
        setIsSubmitting(false);
        return;
      }

      setSuccessMsg(data.message);
      window.setTimeout(() => {
        router.push(
          data.redirectTo || `/auth/login?reset=1&email=${encodeURIComponent(email.trim())}`
        );
      }, 1200);
    } catch {
      setErrorMsg("Lỗi kết nối máy chủ khi đặt lại mật khẩu.");
      setIsSubmitting(false);
    }
  };

  return (
    <main className="max-w-lg mx-auto px-4 pt-10 pb-24">
      <div className="surface-card rounded-3xl p-6 sm:p-8 space-y-5">
        <div className="text-center space-y-3">
          <div className="w-12 h-12 mx-auto rounded-xl bg-accent-soft border border-accent/20 flex items-center justify-center text-accent">
            <Lock className="w-6 h-6 shrink-0" aria-hidden="true" />
          </div>
          <h1 className="font-display text-2xl font-semibold text-ink">
            {isEmergency ? "Đổi mật khẩu để mở khóa tài khoản" : "Thiết lập mật khẩu mới"}
          </h1>
          <p className="text-sm text-ink-secondary">
            Nhập mã xác thực 6 số gửi về hộp thư email và thiết lập mật khẩu mới cho tài khoản của bạn.
          </p>
        </div>

        {isEmergency && (
          <div role="status" className="flex items-start gap-2.5 p-3.5 rounded-xl bg-success-soft border border-success/30 text-sm text-success-ink">
            <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              Tài khoản của bạn đã được khóa bảo vệ. Nhập mã OTP vừa gửi về hộp thư email để đặt mật khẩu mới và tiếp tục sử dụng.
            </span>
          </div>
        )}

        {errorMsg && (
          <div role="alert" className="flex items-start gap-2.5 p-3.5 rounded-xl bg-phenol-soft border border-phenol/30 text-sm text-phenol-ink">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{errorMsg}</span>
          </div>
        )}

        {successMsg && (
          <div role="status" className="flex items-start gap-2.5 p-3.5 rounded-xl bg-success-soft border border-success/30 text-sm text-success-ink">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{successMsg}</span>
          </div>
        )}

        <form onSubmit={handleResetSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="reset-email" className="block text-sm font-medium text-ink">
              Địa chỉ email tài khoản
            </label>
            <input
              id="reset-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={INPUT_CLASS}
            />
          </div>

          {/* Thông báo kiểm tra hộp thư email */}
          <div className="p-4 rounded-xl bg-subtle border border-line space-y-1.5 text-sm">
            <div className="flex items-center gap-2 text-ink font-medium">
              <KeyRound className="w-4 h-4 text-accent shrink-0" aria-hidden="true" />
              <span>Mã khôi phục mật khẩu đã được gửi đến email của bạn</span>
            </div>
            <p className="text-sm text-ink-secondary leading-relaxed pl-6">
              Kiểm tra hộp thư đến của địa chỉ email trên. Nếu chưa thấy thư sau ít phút, hãy xem thêm mục <strong className="font-semibold text-ink">Thư rác (Spam)</strong> hoặc <strong className="font-semibold text-ink">Quảng cáo</strong>.
            </p>
          </div>

          {/* 6 ô mã OTP khôi phục */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
              <span className="text-ink font-medium flex items-center gap-1.5">
                <KeyRound className="w-4 h-4 text-ink-muted shrink-0" aria-hidden="true" />
                Mã khôi phục 6 số
              </span>
              <span
                className={`tabular-nums font-medium flex items-center gap-1 ${
                  secondsLeft > 0 ? "text-warning-ink" : "text-phenol-ink"
                }`}
              >
                <Clock className="w-4 h-4 shrink-0" aria-hidden="true" />
                {secondsLeft > 0 ? `Còn ${formattedTimer}` : "Đã hết hạn"}
              </span>
            </div>

            <div className="grid grid-cols-6 gap-2">
              {digits.map((digit, idx) => (
                <input
                  key={idx}
                  ref={(el) => {
                    inputRefs.current[idx] = el;
                  }}
                  type="text"
                  inputMode="numeric"
                  aria-label={`Chữ số OTP thứ ${idx + 1}`}
                  maxLength={6}
                  value={digit}
                  onChange={(e) => handleDigitChange(idx, e.target.value)}
                  onKeyDown={(e) => handleKeyDown(idx, e)}
                  onPaste={handlePaste}
                  className="w-full min-w-0 h-12 text-center text-xl font-code font-semibold tabular-nums rounded-xl bg-surface border border-line-strong text-ink transition-colors focus:border-accent focus:outline-none focus-visible:outline-2 focus-visible:outline-accent"
                />
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-ink-muted">
              <span className={`tabular-nums ${remainingAttempts <= 2 ? "text-phenol-ink font-semibold" : ""}`}>
                Số lần thử còn lại: {remainingAttempts}/5
              </span>
              <button
                type="button"
                disabled={isResending || resendCooldown > 0}
                onClick={handleResend}
                className="inline-flex items-center gap-1 font-medium text-accent hover:text-accent-hover hover:underline underline-offset-2 disabled:opacity-50 disabled:no-underline cursor-pointer disabled:cursor-not-allowed rounded-md"
              >
                <RefreshCw className={`w-3.5 h-3.5 shrink-0 ${isResending ? "animate-spin" : ""}`} aria-hidden="true" />
                <span className="tabular-nums">
                  {resendCooldown > 0 ? `Gửi lại sau ${resendCooldown}s` : "Gửi mã mới"}
                </span>
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="reset-new-password" className="block text-sm font-medium text-ink">
              Mật khẩu mới (tối thiểu 8 ký tự)
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-ink-muted shrink-0 absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
              <input
                id="reset-new-password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="••••••••••••"
                className={`${INPUT_CLASS} pl-10 pr-10`}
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

          <div className="space-y-1.5">
            <label htmlFor="reset-confirm-password" className="block text-sm font-medium text-ink">
              Xác nhận mật khẩu mới
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-ink-muted shrink-0 absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
              <input
                id="reset-confirm-password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                required
                minLength={8}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••••••"
                className={`${INPUT_CLASS} pl-10`}
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="btn-primary w-full whitespace-normal text-center"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
                Đang cập nhật mật khẩu và thu hồi mọi phiên...
              </>
            ) : (
              "Đổi mật khẩu và đăng xuất mọi thiết bị"
            )}
          </button>
        </form>

        <div className="text-center text-sm border-t border-line pt-3">
          <Link href="/auth/forgot-password" className="inline-flex items-center gap-1 font-medium text-ink-secondary hover:text-ink transition-colors">
            <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
            Yêu cầu mã mới từ trang Quên mật khẩu
          </Link>
        </div>
      </div>
    </main>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-lg mx-auto px-4 py-20 text-center text-ink-muted text-sm">
          Đang tải giao diện đặt lại mật khẩu...
        </div>
      }
    >
      <ResetPasswordContent />
    </Suspense>
  );
}
