"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Fingerprint,
  KeyRound,
  Loader2,
  Lock,
  LogIn,
  Mail,
  MonitorSmartphone,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import {
  ClientDeviceInfo,
  collectClientDeviceInfo,
  notifySimulatedGmailRefresh,
} from "@/lib/client-device";
import { useSessionGuard } from "@/components/security/SessionGuardProvider";

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { refreshSession } = useSessionGuard();

  const verifiedFlag = searchParams.get("verified") === "1";
  const resetFlag = searchParams.get("reset") === "1";
  const revokedFlag = searchParams.get("revoked") === "1";
  const revokedMsg = searchParams.get("message");
  const portalHint = searchParams.get("portal");
  const callbackUrl = searchParams.get("callbackUrl");
  const initialEmail = searchParams.get("email") || "";

  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [deviceInfo, setDeviceInfo] = useState<ClientDeviceInfo | null>(null);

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

  const fillDemoAccount = (demoEmail: string) => {
    setEmail(demoEmail);
    setPassword("ChemVerse@2025");
    setErrorMsg(null);
    setUnverifiedEmailRedirect(null);
  };

  const handleQuickDemoLogin = async (demoEmail: string, targetPortalUrl: string) => {
    setEmail(demoEmail);
    setPassword("ChemVerse@2025");
    setErrorMsg(null);
    setUnverifiedEmailRedirect(null);
    setIsSubmitting(true);

    const currentDevice = deviceInfo || collectClientDeviceInfo();

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: demoEmail.trim().toLowerCase(),
          password: "ChemVerse@2025",
          deviceInfo: currentDevice,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.ok) {
        if (data.code === "EMAIL_NOT_VERIFIED" && data.redirectTo) {
          notifySimulatedGmailRefresh(data.email || demoEmail);
          setUnverifiedEmailRedirect(data.redirectTo);
        }
        setErrorMsg(data.error || "Đăng nhập không thành công.");
        setIsSubmitting(false);
        return;
      }

      if (data.kickedPreviousDevice) {
        notifySimulatedGmailRefresh(demoEmail);
      }

      await refreshSession();

      const finalTarget = callbackUrl || targetPortalUrl || data.redirectTo;
      router.push(finalTarget);
      router.refresh();
    } catch {
      setErrorMsg("Lỗi kết nối tới máy chủ xác thực.");
      setIsSubmitting(false);
    }
  };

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
        setErrorMsg(data.error || "Đăng nhập không thành công.");
        setIsSubmitting(false);
        return;
      }

      if (data.kickedPreviousDevice) {
        notifySimulatedGmailRefresh(email);
      }

      await refreshSession();

      // Điều hướng chuẩn phân luồng (nếu callbackUrl khớp phân luồng của Role thì ưu tiên)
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
      setErrorMsg("Lỗi kết nối tới máy chủ xác thực.");
      setIsSubmitting(false);
    }
  };

  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-6 py-10">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Cột trái: Thông tin Thiết bị & Cơ chế Chặn Nhiều Thiết bị */}
        <section className="lg:col-span-5 space-y-5">
          <div className="lab-glass-card rounded-3xl p-6 space-y-4 border border-[#00F5D4]/30">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-[11px] font-mono font-bold bg-[#FF2A85]/15 text-[#FF2A85] border border-[#FF2A85]/40">
              <Fingerprint className="w-3.5 h-3.5" />
              SINGLE-DEVICE SESSION GUARD
            </span>

            <h1 className="text-2xl sm:text-3xl font-black text-white leading-tight">
              Cổng Đăng Nhập Bảo Mật{" "}
              <span className="text-[#00F5D4]">
                {portalHint === "admin" ? "Admin Portal" : "ChemVerse VN"}
              </span>
            </h1>

            <p className="text-sm text-slate-300 leading-relaxed">
              Mỗi tài khoản chỉ được phép duy trì <strong>1 phiên đăng nhập duy nhất</strong> tại một thời điểm. Nếu đăng nhập trên thiết bị mới, thiết bị cũ sẽ bị khóa màn hình tức thời qua SSE / Heartbeat 3s và gửi cảnh báo về Gmail.
            </p>

            {/* Thẻ hiển thị Device Fingerprint đang thu thập trực tiếp */}
            <div className="p-4 rounded-2xl bg-slate-950/90 border border-slate-800 space-y-2 text-xs">
              <div className="flex items-center gap-2 text-[#00F5D4] font-mono font-bold">
                <MonitorSmartphone className="w-4 h-4" />
                THÔNG TIN THIẾT BỊ HIỆN TẠI:
              </div>
              <div className="space-y-1 text-slate-300 font-mono text-[11px]">
                <div>
                  <span className="text-slate-500">Thiết bị:</span>{" "}
                  {deviceInfo?.deviceName || "Đang nhận diện..."}
                </div>
                <div>
                  <span className="text-slate-500">Hệ điều hành:</span> {deviceInfo?.os || "..."}
                </div>
                <div>
                  <span className="text-slate-500">Trình duyệt:</span> {deviceInfo?.browser || "..."}
                </div>
                <div className="truncate" title={deviceInfo?.fingerprint}>
                  <span className="text-slate-500">Fingerprint:</span>{" "}
                  <span className="text-[#F59E0B]">{deviceInfo?.fingerprint || "..."}</span>
                </div>
              </div>
            </div>

            {/* Bộ tài khoản mẫu Seed để kiểm thử nhanh 3 phân luồng */}
            <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-3">
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-200">
                <Sparkles className="w-3.5 h-3.5 text-[#F59E0B]" />
                <span>Đăng nhập nhanh tài khoản Demo (Học sinh / Giáo viên / Cổng Admin):</span>
              </div>
              <p className="text-[11px] text-slate-400 leading-tight">
                Bấm nút để đăng nhập nhanh tức thì vào từng phân luồng đã xác thực OTP sẵn trong Seed DB:
              </p>
              <div className="grid grid-cols-1 gap-2.5">
                {/* 1. Học sinh Lớp 12 */}
                <div className="p-2.5 rounded-xl bg-slate-950/80 border border-[#00F5D4]/30 hover:border-[#00F5D4]/70 transition space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[#00F5D4] text-xs">1. Học sinh Lớp 12</span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#00F5D4]/15 text-[#00F5D4]">
                      STUDENT
                    </span>
                  </div>
                  <div className="font-mono text-[11px] text-slate-400 truncate">
                    hocsinh12.chemverse@gmail.com
                  </div>
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={() =>
                        handleQuickDemoLogin("hocsinh12.chemverse@gmail.com", "/student/dashboard")
                      }
                      className="flex-1 py-1.5 px-2.5 rounded-lg bg-[#00F5D4] hover:brightness-110 text-slate-950 font-black text-xs transition flex items-center justify-center gap-1 cursor-pointer disabled:opacity-50"
                    >
                      <LogIn className="w-3.5 h-3.5" />
                      <span>Đăng nhập Học sinh →</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => fillDemoAccount("hocsinh12.chemverse@gmail.com")}
                      className="py-1.5 px-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white text-[11px] transition cursor-pointer"
                      title="Chỉ điền vào ô nhập"
                    >
                      Điền form
                    </button>
                  </div>
                </div>

                {/* 2. Giáo viên Hóa THPT */}
                <div className="p-2.5 rounded-xl bg-slate-950/80 border border-[#8B5CF6]/30 hover:border-[#8B5CF6]/70 transition space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-purple-300 text-xs">2. Giáo viên Hóa THPT</span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#8B5CF6]/15 text-purple-300">
                      TEACHER
                    </span>
                  </div>
                  <div className="font-mono text-[11px] text-slate-400 truncate">
                    gv.hoahoc.thpt@gmail.com
                  </div>
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={() =>
                        handleQuickDemoLogin("gv.hoahoc.thpt@gmail.com", "/teacher/dashboard")
                      }
                      className="flex-1 py-1.5 px-2.5 rounded-lg bg-[#8B5CF6] hover:brightness-110 text-white font-black text-xs transition flex items-center justify-center gap-1 cursor-pointer disabled:opacity-50"
                    >
                      <LogIn className="w-3.5 h-3.5" />
                      <span>Đăng nhập Giáo viên →</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => fillDemoAccount("gv.hoahoc.thpt@gmail.com")}
                      className="py-1.5 px-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white text-[11px] transition cursor-pointer"
                      title="Chỉ điền vào ô nhập"
                    >
                      Điền form
                    </button>
                  </div>
                </div>

                {/* 3. Cổng Admin tối cao */}
                <div className="p-2.5 rounded-xl bg-slate-950/80 border border-[#FF2A85]/30 hover:border-[#FF2A85]/70 transition space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[#FF2A85] text-xs">3. Cổng Admin Tối cao</span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#FF2A85]/15 text-[#FF2A85]">
                      ADMIN
                    </span>
                  </div>
                  <div className="font-mono text-[11px] text-slate-400 truncate">
                    admin.chemverse@gmail.com
                  </div>
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={() =>
                        handleQuickDemoLogin("admin.chemverse@gmail.com", "/admin-portal/dashboard")
                      }
                      className="flex-1 py-1.5 px-2.5 rounded-lg bg-[#FF2A85] hover:brightness-110 text-white font-black text-xs transition flex items-center justify-center gap-1 cursor-pointer disabled:opacity-50"
                    >
                      <ShieldAlert className="w-3.5 h-3.5" />
                      <span>Đăng nhập Cổng Admin →</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => fillDemoAccount("admin.chemverse@gmail.com")}
                      className="py-1.5 px-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white text-[11px] transition cursor-pointer"
                      title="Chỉ điền vào ô nhập"
                    >
                      Điền form
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Cột phải: Form Đăng nhập */}
        <section className="lg:col-span-7">
          <form
            onSubmit={handleSubmit}
            className="lab-glass-card rounded-3xl p-6 sm:p-8 space-y-5 border border-slate-700/80"
          >
            <div>
              <h2 className="text-xl font-extrabold text-white">Đăng Nhập Hệ Thống</h2>
              <p className="text-xs text-slate-400 mt-1">
                Sử dụng tài khoản <code>@gmail.com</code> đã kích hoạt xác thực OTP.
              </p>
            </div>

            {verifiedFlag && (
              <div className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-emerald-500/15 border border-emerald-500/50 text-xs text-emerald-200">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>
                  Xác thực OTP Gmail thành công! Tài khoản của bạn đã sẵn sàng đăng nhập.
                </span>
              </div>
            )}

            {resetFlag && (
              <div className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-emerald-500/15 border border-emerald-500/50 text-xs text-emerald-200">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>
                  Đổi mật khẩu thành công và đã đăng xuất toàn bộ thiết bị cũ! Vui lòng đăng nhập lại bằng mật khẩu mới.
                </span>
              </div>
            )}

            {revokedFlag && (
              <div className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-rose-500/15 border border-[#FF2A85]/60 text-xs text-rose-200">
                <ShieldAlert className="w-4 h-4 text-[#FF2A85] shrink-0 mt-0.5" />
                <span>
                  {revokedMsg ||
                    "Phiên làm việc trước đó đã bị ngắt do tài khoản đăng nhập trên thiết bị khác hoặc vừa đổi mật khẩu."}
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
                      <KeyRound className="w-3.5 h-3.5" />
                      Nhập mã OTP xác thực Gmail ngay →
                    </Link>
                  </div>
                )}
              </div>
            )}

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-300">
                Địa chỉ Gmail (@gmail.com)
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="hocsinh12.chemverse@gmail.com"
                  className="w-full pl-10 pr-4 py-3 rounded-xl bg-slate-900/90 border border-slate-700 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#00F5D4]"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-semibold text-slate-300">Mật khẩu</label>
                <Link
                  href={`/auth/forgot-password${email ? `?email=${encodeURIComponent(email)}` : ""}`}
                  className="text-xs text-[#00F5D4] hover:underline font-semibold"
                >
                  Quên mật khẩu / Mở khóa khẩn cấp?
                </Link>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full pl-10 pr-10 py-3 rounded-xl bg-slate-900/90 border border-slate-700 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#00F5D4]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3.5 rounded-2xl bg-[#00F5D4] hover:brightness-110 disabled:opacity-50 text-slate-950 font-black text-sm shadow-lg shadow-[#00F5D4]/25 flex items-center justify-center gap-2 transition cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Đang xác thực &amp; Kiểm tra khóa phiên 1 thiết bị...
                </>
              ) : (
                <>
                  <LogIn className="w-4 h-4" />
                  Đăng Nhập An Toàn
                </>
              )}
            </button>

            <p className="text-center text-xs text-slate-400 pt-1">
              Chưa có tài khoản học tập?{" "}
              <Link href="/auth/register" className="text-[#00F5D4] font-bold hover:underline">
                Đăng ký mới bằng Gmail
              </Link>
            </p>
          </form>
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
          Đang tải cổng đăng nhập...
        </div>
      }
    >
      <LoginContent />
    </Suspense>
  );
}
