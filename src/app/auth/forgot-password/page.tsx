"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  KeyRound,
  Loader2,
  Mail,
  ShieldAlert,
} from "lucide-react";
import { isValidStandardEmail } from "@/lib/auth-shared";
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
    if (!isValidStandardEmail(normalized)) {
      setErrorMsg("Vui lòng nhập đúng định dạng địa chỉ email đã đăng ký.");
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
      <div className="surface-card rounded-3xl p-6 sm:p-8 space-y-6">
        <div className="text-center space-y-3">
          <div className="w-12 h-12 mx-auto rounded-xl bg-accent-soft border border-accent/20 flex items-center justify-center text-accent">
            <KeyRound className="w-6 h-6 shrink-0" aria-hidden="true" />
          </div>
          <h1 className="font-display text-2xl font-semibold text-ink">Quên mật khẩu</h1>
          <p className="text-sm text-ink-secondary">
            Nhập địa chỉ <strong className="font-semibold text-ink">email đã đăng ký</strong> của bạn. Hệ thống sẽ gửi mã xác thực 6 số về hộp thư email để bạn tạo mật khẩu mới.
          </p>
        </div>

        {isCompromised && (
          <div role="status" className="flex items-start gap-2.5 p-3.5 rounded-xl bg-warning-soft border border-warning/30 text-sm text-warning-ink">
            <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              <strong className="font-semibold">Bảo vệ tài khoản:</strong> Sau khi đổi mật khẩu thành công, mọi phiên đăng nhập trên các thiết bị khác sẽ tự động bị thu hồi.
            </span>
          </div>
        )}

        {errorMsg && (
          <div role="alert" className="flex items-start gap-2.5 p-3.5 rounded-xl bg-phenol-soft border border-phenol/30 text-sm text-phenol-ink">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleRequestOtp} className="space-y-5">
          <div className="space-y-1.5">
            <label htmlFor="forgot-email" className="block text-sm font-medium text-ink">
              Địa chỉ email cần khôi phục
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-ink-muted shrink-0 absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
              <input
                id="forgot-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="hocsinh12.chemverse@gmail.com"
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-surface border border-line-strong text-base text-ink placeholder:text-ink-muted transition-colors focus:border-accent focus:outline-none focus-visible:outline-2 focus-visible:outline-accent"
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
                Đang kiểm tra tài khoản và gửi mã...
              </>
            ) : (
              <>
                Gửi mã khôi phục về email
                <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
              </>
            )}
          </button>
        </form>

        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-sm border-t border-line pt-4">
          <Link href="/auth/login" className="inline-flex items-center gap-1 font-medium text-ink-secondary hover:text-ink transition-colors">
            <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
            Quay lại đăng nhập
          </Link>
          <Link
            href={`/auth/reset-password${email ? `?email=${encodeURIComponent(email)}` : ""}`}
            className="font-medium text-accent hover:text-accent-hover hover:underline underline-offset-2"
          >
            Đã có mã 6 số? Đặt mật khẩu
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
        <div className="max-w-lg mx-auto px-4 py-20 text-center text-ink-muted text-sm">
          Đang tải trang khôi phục mật khẩu...
        </div>
      }
    >
      <ForgotPasswordContent />
    </Suspense>
  );
}
