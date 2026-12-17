"use client";

import React, { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  KeyRound,
  Loader2,
  MailCheck,
  RefreshCw,
} from "lucide-react";
import {
  notifySimulatedGmailRefresh,
} from "@/lib/client-device";

function VerifyEmailContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialEmail = searchParams.get("email") || "";

  const [email, setEmail] = useState(initialEmail);
  const [digits, setDigits] = useState<string[]>(["", "", "", "", "", ""]);
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);

  const [secondsLeft, setSecondsLeft] = useState<number>(300); // 5 phút = 300s
  const [resendCooldown, setResendCooldown] = useState<number>(0);
  const [isVerifying, setIsVerifying] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [remainingAttempts, setRemainingAttempts] = useState<number>(5);

  useEffect(() => {
    if (initialEmail) {
      setEmail(initialEmail);
    }
  }, [initialEmail]);

  // Đồng hồ đếm ngược hiệu lực OTP 5 phút
  useEffect(() => {
    if (secondsLeft <= 0) return;
    const t = window.setInterval(() => {
      setSecondsLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearInterval(t);
  }, [secondsLeft]);

  // Cooldown nút gửi lại OTP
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

    // Hỗ trợ dán nguyên chuỗi 6 chữ số
    if (clean.length > 1) {
      const chars = clean.slice(0, 6).split("");
      const next = ["", "", "", "", "", ""];
      chars.forEach((ch, idx) => {
        next[idx] = ch;
      });
      setDigits(next);
      const focusIdx = Math.min(5, chars.length);
      inputRefs.current[focusIdx]?.focus();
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
    pasted.split("").forEach((ch, i) => {
      next[i] = ch;
    });
    setDigits(next);
    inputRefs.current[Math.min(5, pasted.length - 1)]?.focus();
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const otpCode = digits.join("");
    if (otpCode.length !== 6) {
      setErrorMsg("Vui lòng nhập đầy đủ 6 chữ số mã OTP.");
      return;
    }

    setIsVerifying(true);
    try {
      const res = await fetch("/api/auth/verify-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          otpCode,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.ok) {
        if (typeof data.remainingAttempts === "number") {
          setRemainingAttempts(data.remainingAttempts);
        }
        setErrorMsg(data.error || "Xác thực OTP không thành công.");
        setIsVerifying(false);
        return;
      }

      setSuccessMsg(data.message || "Xác thực email thành công! Đang chuyển tới trang đăng nhập...");
      window.setTimeout(() => {
        router.push(
          data.redirectTo || `/auth/login?verified=1&email=${encodeURIComponent(email.trim())}`
        );
      }, 1100);
    } catch {
      setErrorMsg("Lỗi kết nối máy chủ khi xác thực OTP.");
      setIsVerifying(false);
    }
  };

  const handleResendOtp = async () => {
    if (!email.trim()) {
      setErrorMsg("Vui lòng nhập địa chỉ email cần nhận lại mã OTP.");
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
          type: "REGISTER_VERIFY",
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setErrorMsg(data.error || "Không thể gửi lại mã OTP.");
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
      setErrorMsg("Lỗi kết nối khi yêu cầu cấp lại mã OTP.");
    } finally {
      setIsResending(false);
    }
  };

  return (
    <main className="max-w-lg mx-auto px-4 pt-12 pb-24">
      <div className="surface-card rounded-3xl p-6 sm:p-8 space-y-6">
        <div className="text-center space-y-3">
          <div className="w-12 h-12 mx-auto rounded-xl bg-accent-soft border border-accent/20 flex items-center justify-center text-accent">
            <MailCheck className="w-6 h-6 shrink-0" aria-hidden="true" />
          </div>
          <h1 className="font-display text-2xl font-semibold text-ink">Kích hoạt tài khoản</h1>
          <p className="text-sm text-ink-secondary">
            Nhập mã OTP 6 số đã được gửi tới hộp thư email của bạn để hoàn tất kích hoạt. Mã có hiệu lực trong 5 phút.
          </p>
        </div>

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

        <form onSubmit={handleVerify} className="space-y-5">
          <div className="space-y-1.5">
            <label htmlFor="verify-email" className="block text-sm font-medium text-ink">
              Địa chỉ email
            </label>
            <input
              id="verify-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="tenban@gmail.com hoặc email trường học"
              className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-line-strong text-base text-ink placeholder:text-ink-muted transition-colors focus:border-accent focus:outline-none focus-visible:outline-2 focus-visible:outline-accent"
            />
          </div>

          {/* Hộp thông báo gửi email */}
          <div className="p-4 rounded-xl bg-subtle border border-line space-y-1.5 text-sm">
            <div className="flex items-center gap-2 text-ink font-medium">
              <MailCheck className="w-4 h-4 text-accent shrink-0" aria-hidden="true" />
              <span>Mã OTP đã được gửi đến hộp thư email của bạn</span>
            </div>
            <p className="text-sm text-ink-secondary leading-relaxed pl-6">
              Kiểm tra hộp thư đến của địa chỉ email trên. Nếu sau 1 phút chưa thấy thư, hãy xem thêm thư mục <strong className="font-semibold text-ink">Thư rác (Spam)</strong> hoặc <strong className="font-semibold text-ink">Quảng cáo</strong>.
            </p>
          </div>

          {/* 6 ô nhập OTP */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
              <span className="text-ink font-medium flex items-center gap-1.5">
                <KeyRound className="w-4 h-4 text-ink-muted shrink-0" aria-hidden="true" />
                Mã xác thực 6 chữ số
              </span>
              <span
                className={`tabular-nums font-medium flex items-center gap-1 ${
                  secondsLeft <= 60 ? "text-phenol-ink" : "text-warning-ink"
                }`}
              >
                <Clock className="w-4 h-4 shrink-0" aria-hidden="true" />
                {secondsLeft > 0 ? `Còn ${formattedTimer}` : "Đã hết hạn (00:00)"}
              </span>
            </div>

            <div className="grid grid-cols-6 gap-2 sm:gap-3">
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
                  className="w-full min-w-0 h-12 sm:h-14 text-center text-xl sm:text-2xl font-code font-semibold tabular-nums rounded-xl bg-surface border border-line-strong text-ink transition-colors focus:border-accent focus:outline-none focus-visible:outline-2 focus-visible:outline-accent"
                />
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-ink-muted pt-1">
              <span className="tabular-nums">Còn {remainingAttempts}/5 lần nhập mã</span>
              <button
                type="button"
                disabled={isResending || resendCooldown > 0}
                onClick={handleResendOtp}
                className="inline-flex items-center gap-1 font-medium text-accent hover:text-accent-hover hover:underline underline-offset-2 disabled:opacity-50 disabled:no-underline cursor-pointer disabled:cursor-not-allowed rounded-md"
              >
                <RefreshCw className={`w-3.5 h-3.5 shrink-0 ${isResending ? "animate-spin" : ""}`} aria-hidden="true" />
                <span className="tabular-nums">
                  {resendCooldown > 0
                    ? `Gửi lại sau ${resendCooldown}s`
                    : "Gửi lại mã OTP"}
                </span>
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={isVerifying}
            className="btn-primary w-full"
          >
            {isVerifying ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
                Đang kiểm tra mã xác thực...
              </>
            ) : (
              "Kích hoạt tài khoản"
            )}
          </button>
        </form>

        <div className="text-center text-sm border-t border-line pt-4">
          <Link href="/auth/login" className="inline-flex items-center gap-1 font-medium text-ink-secondary hover:text-ink transition-colors">
            <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
            Quay lại trang đăng nhập
          </Link>
        </div>
      </div>
    </main>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-lg mx-auto px-4 py-20 text-center text-ink-muted text-sm">
          Đang tải giao diện xác thực email...
        </div>
      }
    >
      <VerifyEmailContent />
    </Suspense>
  );
}
