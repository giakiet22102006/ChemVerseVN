"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertCircle, CheckCircle2, Loader2, Lock, ShieldAlert } from "lucide-react";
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
    <main className="max-w-lg mx-auto px-4 py-16">
      <div className="lab-glass-card rounded-3xl p-8 border-2 border-[#FF2A85]/60 text-center space-y-5">
        <div className="w-16 h-16 mx-auto rounded-2xl bg-[#FF2A85]/20 border border-[#FF2A85] flex items-center justify-center text-[#FF2A85]">
          {status === "CONFIRM" && <ShieldAlert className="w-8 h-8 text-[#FF2A85]" />}
          {status === "PROCESSING" && <Loader2 className="w-8 h-8 animate-spin" />}
          {status === "SUCCESS" && <CheckCircle2 className="w-8 h-8 text-emerald-400" />}
          {status === "ERROR" && <AlertCircle className="w-8 h-8 text-[#FF2A85]" />}
        </div>

        <h1 className="text-2xl font-black text-white flex items-center justify-center gap-2">
          <ShieldAlert className="w-6 h-6 text-[#FF2A85]" />
          Khóa Tài Khoản &amp; Đổi Mật Khẩu Khẩn Cấp
        </h1>

        {email && status === "CONFIRM" && (
          <div className="inline-block px-3.5 py-1.5 rounded-xl bg-slate-900/90 border border-slate-700 text-xs text-slate-300">
            Tài khoản mục tiêu: <strong className="text-[#00F5D4] font-mono">{email}</strong>
          </div>
        )}

        <p className="text-sm text-slate-200 leading-relaxed">{message}</p>

        {status === "CONFIRM" && (
          <div className="space-y-3 pt-2">
            <div className="p-3.5 rounded-2xl bg-[#FF2A85]/10 border border-[#FF2A85]/30 text-left text-xs text-rose-100 space-y-1.5">
              <p className="font-bold text-[#FF2A85]">Hành động này sẽ thực hiện ngay lập tức:</p>
              <ul className="list-disc pl-4 space-y-1 text-slate-300">
                <li>Khóa tạm thời tài khoản và ngắt toàn bộ thiết bị đang đăng nhập.</li>
                <li>Gửi mã OTP 6 số về Gmail để bạn đặt lại mật khẩu mới và mở khóa.</li>
              </ul>
            </div>

            <button
              type="button"
              onClick={handleConfirmEmergencyLock}
              className="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-gradient-to-r from-[#FF2A85] to-rose-600 hover:brightness-110 text-white font-black text-sm shadow-lg shadow-[#FF2A85]/30 transition cursor-pointer"
            >
              <Lock className="w-4 h-4" />
              Xác Nhận Khóa Tài Khoản Khẩn Cấp
            </button>

            <Link
              href="/auth/login"
              className="block text-xs text-slate-400 hover:text-white pt-1 font-medium"
            >
              Đây là tôi đăng nhập — Quay lại trang Đăng nhập
            </Link>
          </div>
        )}

        {status === "SUCCESS" && (
          <div className="pt-2">
            <Link
              href={`/auth/reset-password?email=${encodeURIComponent(email)}&emergency=1`}
              className="inline-flex items-center justify-center px-6 py-3 rounded-xl bg-[#FF2A85] text-white font-bold text-sm"
            >
              Chuyển ngay tới Đặt Mật Khẩu Mới →
            </Link>
          </div>
        )}

        {status === "ERROR" && (
          <div className="pt-2">
            <Link
              href={`/auth/forgot-password${email ? `?email=${encodeURIComponent(email)}&compromised=1` : ""}`}
              className="inline-flex items-center justify-center px-6 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-sm border border-slate-700"
            >
              Khôi phục mật khẩu thủ công qua Gmail →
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
        <div className="max-w-lg mx-auto px-4 py-20 text-center text-slate-400 text-sm">
          Đang kích hoạt giao thức khóa khẩn cấp...
        </div>
      }
    >
      <EmergencyLockContent />
    </Suspense>
  );
}
