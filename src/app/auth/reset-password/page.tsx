"use client";

import React, { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  Inbox,
  KeyRound,
  Loader2,
  Lock,
  RefreshCw,
  ShieldAlert,
} from "lucide-react";
import {
  notifySimulatedGmailRefresh,
  triggerOpenSimulatedGmail,
} from "@/lib/client-device";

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
      setErrorMsg("Vui lòng nhập địa chỉ @gmail.com.");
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
      <div className="lab-glass-card rounded-3xl p-6 sm:p-8 border border-[#8B5CF6]/45 space-y-5">
        <div className="text-center space-y-2">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-[#8B5CF6]/20 border border-[#8B5CF6]/50 flex items-center justify-center text-purple-300">
            <Lock className="w-7 h-7 shrink-0" />
          </div>
          <span className="inline-block text-[11px] font-bold px-3 py-0.5 rounded-full bg-[#8B5CF6]/15 text-purple-300 border border-[#8B5CF6]/35">
            KHÔI PHỤC MẬT KHẨU AN TOÀN
          </span>
          <h1 className="text-2xl font-black text-white">
            {isEmergency ? "Đổi Mật Khẩu Mở Khóa Tài Khoản" : "Thiết Lập Mật Khẩu Mới"}
          </h1>
          <p className="text-xs sm:text-sm text-slate-300">
            Nhập mã xác thực 6 số gửi về hộp thư Gmail và thiết lập mật khẩu mới cho tài khoản của bạn.
          </p>
        </div>

        {isEmergency && (
          <div className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-emerald-500/15 border border-emerald-500/40 text-xs text-emerald-200">
            <ShieldAlert className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <span>
              Đã bảo vệ an toàn cho tài khoản của bạn! Vui lòng nhập mã OTP vừa gửi về Gmail để đặt mật khẩu mới và tiếp tục sử dụng.
            </span>
          </div>
        )}

        {errorMsg && (
          <div className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-rose-500/15 border border-[#FF2A85]/50 text-xs text-rose-200">
            <AlertCircle className="w-4 h-4 text-[#FF2A85] shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {successMsg && (
          <div className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-emerald-500/15 border border-emerald-500/50 text-xs text-emerald-200">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <span>{successMsg}</span>
          </div>
        )}

        <form onSubmit={handleResetSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="reset-email" className="block text-xs font-semibold text-slate-300">
              Tài khoản Gmail
            </label>
            <input
              id="reset-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white font-mono focus:outline-none focus:border-[#8B5CF6]"
            />
          </div>

          {/* Thông báo kiểm tra hộp thư Gmail */}
          <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-1.5 text-xs">
            <div className="flex items-center gap-2 text-slate-200 font-semibold">
              <KeyRound className="w-4 h-4 text-purple-400 shrink-0" />
              <span>Mã khôi phục mật khẩu đã được gửi đến Gmail của bạn</span>
            </div>
            <p className="text-[11px] text-slate-400 leading-relaxed pl-6">
              Vui lòng kiểm tra hộp thư đến của Gmail. Nếu chưa thấy thư sau ít phút, vui lòng kiểm tra thêm mục <strong className="text-white">Thư rác (Spam)</strong> hoặc <strong className="text-white">Quảng cáo</strong>.
            </p>
          </div>

          {/* 6 ô mã OTP khôi phục */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-slate-300 font-semibold flex items-center gap-1.5">
                <KeyRound className="w-3.5 h-3.5 text-purple-300 shrink-0" />
                Mã khôi phục 6 số
              </span>
              <span className="font-mono font-bold text-[#F59E0B] flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 shrink-0" />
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
                  className="w-full min-w-0 h-12 sm:h-13 text-center text-xl font-mono font-black rounded-xl bg-slate-950 border-2 border-slate-700 text-purple-300 focus:outline-none focus:border-[#8B5CF6] transition"
                />
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
              <span className={remainingAttempts <= 2 ? "text-[#FF2A85] font-bold" : ""}>
                Số lần thử còn lại: {remainingAttempts}/5 lần
              </span>
              <button
                type="button"
                disabled={isResending || resendCooldown > 0}
                onClick={handleResend}
                className="inline-flex items-center gap-1 text-purple-300 hover:underline disabled:opacity-50 font-semibold cursor-pointer"
              >
                <RefreshCw className={`w-3 h-3 shrink-0 ${isResending ? "animate-spin" : ""}`} />
                {resendCooldown > 0 ? `Gửi lại sau ${resendCooldown}s` : "Cấp mã 6 số mới"}
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="reset-new-password" className="block text-xs font-semibold text-slate-300">
              Mật khẩu mới (tối thiểu 8 ký tự)
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 shrink-0 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="reset-new-password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="••••••••••••"
                className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white focus:outline-none focus:border-[#8B5CF6]"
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

          <div className="space-y-1.5">
            <label htmlFor="reset-confirm-password" className="block text-xs font-semibold text-slate-300">
              Xác nhận mật khẩu mới
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 shrink-0 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="reset-confirm-password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                required
                minLength={8}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••••••"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white focus:outline-none focus:border-[#8B5CF6]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-[#8B5CF6] to-[#FF2A85] hover:brightness-110 disabled:opacity-50 text-white font-black text-sm shadow-lg shadow-purple-600/25 flex items-center justify-center gap-2 transition cursor-pointer"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                Đang cập nhật mật khẩu &amp; Thu hồi mọi phiên...
              </>
            ) : (
              "Xác Nhận Đổi Mật Khẩu & Đăng Xuất Mọi Thiết Bị"
            )}
          </button>
        </form>

        <div className="text-center text-xs text-slate-400 border-t border-slate-800 pt-3">
          <Link href="/auth/forgot-password" className="hover:text-white font-semibold">
            ← Yêu cầu gửi lại từ trang Quên mật khẩu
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
        <div className="max-w-lg mx-auto px-4 py-20 text-center text-slate-400 text-sm">
          Đang tải giao diện đặt lại mật khẩu...
        </div>
      }
    >
      <ResetPasswordContent />
    </Suspense>
  );
}
