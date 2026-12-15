"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertCircle, ArrowRight, CheckCircle2, Loader2, Lock, ShieldAlert } from "lucide-react";
import { notifySimulatedGmailRefresh } from "@/lib/client-device";

function EmergencyLockContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token") || "";
  const email = searchParams.get("email") || "";

  const [status, setStatus] = useState<"CONFIRM" | "PROCESSING" | "SUCCESS" | "ERROR">(
    token ? "CONFIRM" : "ERROR"
  );
  const [message, setMessage] = useState(
    token
      ? "Nếu không phải bạn thực hiện đăng nhập trên thiết bị mới, hãy bấm nút xác nhận bên dưới để khóa tạm thời tài khoản và gửi mã OTP đổi mật khẩu."
      : "Thiếu mã chữ ký số khóa khẩn cấp trong đường dẫn."
  );

  // Chỉ thực thi POST khi người dùng bấm nút xác nhận (chống trình quét liên kết email tự động khóa tài khoản)
  const handleConfirmEmergencyLock = async () => {
    if (!token || status === "PROCESSING") return;

    setStatus("PROCESSING");
    setMessage("Đang thực thi lệnh Khóa tài khoản khẩn cấp & Ngắt phiên thiết bị lạ...");

    try {
      const res = await fetch("/api/auth/emergency-lock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      });

      const data = await res.json();
      if (!res.ok || !data.ok) {
        setStatus("ERROR");
        setMessage(data.error || "Không thể kích hoạt khóa khẩn cấp.");
        return;
      }

      setStatus("SUCCESS");
      setMessage(data.message);
      notifySimulatedGmailRefresh(data.email || email);

      window.setTimeout(() => {
        router.push(
          data.redirectTo ||
            `/auth/reset-password?email=${encodeURIComponent(data.email || email)}&emergency=1`
        );
      }, 1600);
    } catch {
      setStatus("ERROR");
      setMessage("Lỗi kết nối tới máy chủ bảo mật.");
    }
  };

  return (
    <main className="max-w-lg mx-auto px-4 pt-16 pb-24">
      <div className="surface-card rounded-3xl p-6 sm:p-8 text-center space-y-5">
        <div
          className={`w-14 h-14 mx-auto rounded-xl border flex items-center justify-center ${
            status === "SUCCESS"
              ? "bg-success-soft border-success/30 text-success-ink"
              : "bg-phenol-soft border-phenol/30 text-phenol-ink"
          }`}
        >
          {status === "CONFIRM" && <ShieldAlert className="w-7 h-7 shrink-0" aria-hidden="true" />}
          {status === "PROCESSING" && <Loader2 className="w-7 h-7 animate-spin shrink-0" aria-hidden="true" />}
          {status === "SUCCESS" && <CheckCircle2 className="w-7 h-7 shrink-0" aria-hidden="true" />}
          {status === "ERROR" && <AlertCircle className="w-7 h-7 shrink-0" aria-hidden="true" />}
        </div>

        <h1 className="font-display text-2xl font-semibold text-ink text-balance">
          Khóa tài khoản và đổi mật khẩu khẩn cấp
        </h1>

        {email && status === "CONFIRM" && (
          <div className="inline-block max-w-full break-all px-3.5 py-1.5 rounded-xl bg-subtle border border-line text-sm text-ink-secondary">
            Tài khoản: <strong className="font-semibold text-ink">{email}</strong>
          </div>
        )}

        <p className="text-base text-ink-secondary leading-relaxed" aria-live="polite">{message}</p>

        {status === "CONFIRM" && (
          <div className="space-y-3 pt-2">
            <div className="p-3.5 rounded-xl bg-phenol-soft border border-phenol/30 text-left text-sm text-phenol-ink space-y-1.5">
              <p className="font-semibold">Hành động này sẽ thực hiện ngay lập tức:</p>
              <ul className="list-disc pl-4 space-y-1">
                <li>Khóa tạm thời tài khoản và ngắt toàn bộ thiết bị đang đăng nhập.</li>
                <li>Gửi mã OTP 6 số về Gmail để bạn đặt lại mật khẩu mới và mở khóa.</li>
              </ul>
            </div>

            {/* Nút hành động nguy hiểm: nền phenol đặc (chữ trắng 4.7:1) thay cho accent */}
            <button
              type="button"
              onClick={handleConfirmEmergencyLock}
              className="w-full inline-flex items-center justify-center gap-2 min-h-11 px-5 py-2.5 rounded-xl bg-phenol hover:bg-phenol-ink text-white font-semibold text-[0.9375rem] transition-colors cursor-pointer"
            >
              <Lock className="w-4 h-4 shrink-0" aria-hidden="true" />
              Xác nhận khóa tài khoản
            </button>

            <Link
              href="/auth/login"
              className="block text-sm text-ink-secondary hover:text-ink pt-1 font-medium transition-colors"
            >
              Đây là tôi đăng nhập, quay lại trang đăng nhập
            </Link>
          </div>
        )}

        {status === "SUCCESS" && (
          <div className="pt-2">
            <Link
              href={`/auth/reset-password?email=${encodeURIComponent(email)}&emergency=1`}
              className="btn-primary"
            >
              Đặt mật khẩu mới
              <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            </Link>
          </div>
        )}

        {status === "ERROR" && (
          <div className="pt-2">
            <Link
              href={`/auth/forgot-password${email ? `?email=${encodeURIComponent(email)}&compromised=1` : ""}`}
              className="btn-secondary"
            >
              Khôi phục mật khẩu qua Gmail
              <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            </Link>
          </div>
        )}
      </div>
    </main>
  );
}

export default function EmergencyLockPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-lg mx-auto px-4 py-20 text-center text-ink-muted text-sm">
          Đang tải trang khóa khẩn cấp...
        </div>
      }
    >
      <EmergencyLockContent />
    </Suspense>
  );
}
