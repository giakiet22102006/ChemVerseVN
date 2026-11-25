"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  KeyRound,
  Loader2,
  Mail,
  ShieldAlert,
} from "lucide-react";
import { GMAIL_ONLY_REGEX } from "@/lib/auth-shared";
import { notifySimulatedGmailRefresh } from "@/lib/client-device";

function ForgotPasswordContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialEmail = searchParams.get("email") || "";
  const isCompromised = searchParams.get("compromised") === "1";

  const [email, setEmail] = useState(initialEmail);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (initialEmail) {
      setEmail(initialEmail);
    }
  }, [initialEmail]);

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const normalized = email.trim().toLowerCase();
    if (!GMAIL_ONLY_REGEX.test(normalized)) {
      setErrorMsg("Vui lòng nhập đúng định dạng email đuôi @gmail.com đã đăng ký.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: normalized }),
      });

      const data = await res.json();
      if (!res.ok || !data.ok) {
        setErrorMsg(data.error || "Không thể gửi mã khôi phục mật khẩu.");
        setIsSubmitting(false);
        return;
      }

      notifySimulatedGmailRefresh(normalized);
      router.push(
        data.redirectTo ||
          `/auth/reset-password?email=${encodeURIComponent(normalized)}${
            isCompromised ? "&compromised=1" : ""
          }`
      );
    } catch {
      setErrorMsg("Lỗi kết nối máy chủ khi yêu cầu mã khôi phục.");
      setIsSubmitting(false);
    }
  };

  return (
    <main className="max-w-lg mx-auto px-4 pt-12 pb-24">
      <div className="lab-glass-card rounded-3xl p-6 sm:p-8 border border-[#8B5CF6]/40 space-y-6">
        <div className="text-center space-y-2">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-[#8B5CF6]/20 border border-[#8B5CF6]/50 flex items-center justify-center text-purple-300">
            <KeyRound className="w-7 h-7 shrink-0" />
          </div>
          <span className="inline-block text-[11px] font-bold px-3 py-0.5 rounded-full bg-[#8B5CF6]/15 text-purple-300 border border-[#8B5CF6]/35">
            KHÔI PHỤC TÀI KHOẢN • XÁC THỰC GMAIL
          </span>
          <h1 className="text-2xl font-black text-white">Quên Mật Khẩu Truy Cập</h1>
          <p className="text-xs sm:text-sm text-slate-300">
            Nhập địa chỉ <strong className="text-[#00F5D4]">@gmail.com</strong> của bạn. Hệ thống sẽ gửi mã xác thực 6 số về hộp thư Gmail để bạn tạo mật khẩu mới.
          </p>
        </div>

        {isCompromised && (
          <div className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-amber-500/15 border border-amber-500/50 text-xs text-amber-200">
            <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <span>
              <strong>Bảo vệ an toàn tài khoản:</strong> Sau khi đổi mật khẩu mới thành công, toàn bộ phiên đăng nhập trên các thiết bị khác sẽ tự động được thu hồi để bảo vệ bạn.
            </span>
          </div>
        )}

        {errorMsg && (
          <div className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-rose-500/15 border border-[#FF2A85]/50 text-xs text-rose-200">
            <AlertCircle className="w-4 h-4 text-[#FF2A85] shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleRequestOtp} className="space-y-5">
          <div className="space-y-1.5">
            <label htmlFor="forgot-email" className="block text-xs font-semibold text-slate-300">
              Địa chỉ Gmail cần khôi phục
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 shrink-0 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="forgot-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="hocsinh12.chemverse@gmail.com"
                className="w-full pl-10 pr-4 py-3 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#8B5CF6]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-[#8B5CF6] to-indigo-600 hover:brightness-110 disabled:opacity-50 text-white font-black text-sm shadow-lg shadow-purple-600/25 flex items-center justify-center gap-2 transition cursor-pointer"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                Đang kiểm tra tài khoản &amp; Gửi mã 6 số...
              </>
            ) : (
              <>
                Gửi Mã Khôi Phục 6 Số Về Gmail
                <ArrowRight className="w-4 h-4 shrink-0" />
              </>
            )}
          </button>
        </form>

        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-xs text-slate-400 border-t border-slate-800 pt-4">
          <Link href="/auth/login" className="hover:text-white font-semibold">
            ← Quay lại Đăng nhập
          </Link>
          <Link
            href={`/auth/reset-password${email ? `?email=${encodeURIComponent(email)}` : ""}`}
            className="text-purple-300 hover:underline font-semibold"
          >
            Đã có mã 6 số? Đặt mật khẩu ngay →
          </Link>
        </div>
      </div>
    </main>
  );
}

export default function ForgotPasswordPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-lg mx-auto px-4 py-20 text-center text-slate-400 text-sm">
          Đang tải trang khôi phục mật khẩu...
        </div>
      }
    >
      <ForgotPasswordContent />
    </Suspense>
  );
}
