"use client";

import React, { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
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

      setSuccessMsg(data.message || "Xác thực Gmail thành công! Đang chuyển tới trang đăng nhập...");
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
      setErrorMsg("Vui lòng nhập địa chỉ @gmail.com cần nhận lại mã OTP.");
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
      <div className="lab-glass-card rounded-3xl p-6 sm:p-8 border border-[#00F5D4]/35 space-y-6">
        <div className="text-center space-y-2">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-[#00F5D4]/15 border border-[#00F5D4]/40 flex items-center justify-center text-[#00F5D4]">
            <MailCheck className="w-7 h-7 shrink-0" />
          </div>
          <span className="inline-block text-[11px] font-bold px-3 py-0.5 rounded-full bg-[#00F5D4]/15 text-[#00F5D4] border border-[#00F5D4]/30">
            XÁC THỰC BẢO MẬT GMAIL • HIỆU LỰC 5 PHÚT
          </span>
          <h1 className="text-2xl font-black text-white">Kích Hoạt Tài Khoản Học Tập</h1>
          <p className="text-xs sm:text-sm text-slate-300">
            Nhập mã OTP 6 số đã được gửi tới hộp thư Gmail của bạn để hoàn tất kích hoạt.
          </p>
        </div>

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

        <form onSubmit={handleVerify} className="space-y-5">
          <div className="space-y-1.5">
            <label htmlFor="verify-email" className="block text-xs font-semibold text-slate-300">
              Địa chỉ @gmail.com
            </label>
            <input
              id="verify-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="tenban@gmail.com"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white font-mono focus:outline-none focus:border-[#00F5D4]"
            />
          </div>

          {/* Hộp thông báo bảo mật gửi email */}
          <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-1.5 text-xs">
            <div className="flex items-center gap-2 text-slate-200 font-semibold">
              <MailCheck className="w-4 h-4 text-[#00F5D4] shrink-0" />
              <span>Mã OTP đã được gửi đến hộp thư Gmail của bạn</span>
            </div>
            <p className="text-[11px] text-slate-400 leading-relaxed pl-6">
              Vui lòng kiểm tra hộp thư đến của địa chỉ Gmail trên. Nếu sau 1 phút chưa thấy thư, bạn vui lòng kiểm tra thêm trong thư mục <strong className="text-white">Thư rác (Spam)</strong> hoặc <strong className="text-white">Quảng cáo</strong>.
            </p>
          </div>

          {/* 6 ô nhập OTP */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-slate-300 font-semibold flex items-center gap-1.5">
                <KeyRound className="w-3.5 h-3.5 text-[#00F5D4] shrink-0" />
                Mã xác thực 6 chữ số
              </span>
              <span
                className={`font-mono font-bold flex items-center gap-1 ${
                  secondsLeft <= 60 ? "text-[#FF2A85]" : "text-[#F59E0B]"
                }`}
              >
                <Clock className="w-3.5 h-3.5 shrink-0" />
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
                  className="w-full min-w-0 h-13 sm:h-14 text-center text-xl sm:text-2xl font-mono font-black rounded-xl bg-slate-950 border-2 border-slate-700 text-[#00F5D4] focus:outline-none focus:border-[#00F5D4] focus:shadow-[0_0_16px_rgba(0,245,212,0.28)] transition"
                />
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400 pt-1">
              <span>Còn {remainingAttempts}/5 lần nhập mã</span>
              <button
                type="button"
                disabled={isResending || resendCooldown > 0}
                onClick={handleResendOtp}
                className="inline-flex items-center gap-1 text-[#00F5D4] hover:underline disabled:opacity-50 font-semibold cursor-pointer"
              >
                <RefreshCw className={`w-3 h-3 shrink-0 ${isResending ? "animate-spin" : ""}`} />
                {resendCooldown > 0
                  ? `Gửi lại sau ${resendCooldown}s`
                  : "Gửi lại mã OTP mới"}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={isVerifying}
            className="w-full py-3.5 rounded-2xl bg-[#00F5D4] hover:brightness-110 disabled:opacity-50 text-slate-950 font-black text-sm shadow-lg shadow-[#00F5D4]/25 flex items-center justify-center gap-2 transition cursor-pointer"
          >
            {isVerifying ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                Đang kiểm tra mã xác thực...
              </>
            ) : (
              "Kích Hoạt Tài Khoản & Bắt Đầu Học"
            )}
          </button>
        </form>

        <div className="text-center text-xs text-slate-400 border-t border-slate-800 pt-4">
          <Link href="/auth/login" className="text-slate-300 hover:text-white font-semibold">
            ← Quay lại trang Đăng nhập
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
        <div className="max-w-lg mx-auto px-4 py-20 text-center text-slate-400 text-sm">
          Đang tải giao diện xác thực Gmail...
        </div>
      }
    >
      <VerifyEmailContent />
    </Suspense>
  );
}
