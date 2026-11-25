"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  Eye,
  EyeOff,
  FlaskConical,
  GraduationCap,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
  User,
} from "lucide-react";
import { GMAIL_ONLY_REGEX } from "@/lib/auth-shared";
import { notifySimulatedGmailRefresh } from "@/lib/client-device";
import { ChemFormula } from "@/components/chem/ChemFormula";
import { GoogleAuthModal, GoogleSignInButton } from "@/components/auth/GoogleAuthModal";

export default function RegisterPage() {
  const router = useRouter();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [role, setRole] = useState<"STUDENT" | "TEACHER">("STUDENT");
  const [grade, setGrade] = useState<number>(12);
  const [textbookSeries, setTextbookSeries] = useState<"KNTT" | "CTST" | "CD">("KNTT");
  const [showPassword, setShowPassword] = useState(false);
  const [isGoogleModalOpen, setIsGoogleModalOpen] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const gmailStatus = useMemo(() => {
    const trimmed = email.trim().toLowerCase();
    if (!trimmed) return "IDLE";
    if (!GMAIL_ONLY_REGEX.test(trimmed)) return "INVALID";
    const [local] = trimmed.split("@");
    if (!local || local.startsWith(".") || local.endsWith(".") || local.includes("..")) {
      return "INVALID";
    }
    return "VALID";
  }, [email]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (fullName.trim().length < 2) {
      setErrorMsg("Vui lòng nhập họ và tên đầy đủ.");
      return;
    }

    if (gmailStatus !== "VALID") {
      setErrorMsg("Bắt buộc sử dụng địa chỉ email có đuôi @gmail.com hợp lệ.");
      return;
    }

    if (password.length < 8) {
      setErrorMsg("Mật khẩu phải có tối thiểu 8 ký tự.");
      return;
    }

    if (password !== confirmPassword) {
      setErrorMsg("Mật khẩu xác nhận không khớp.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: fullName.trim(),
          email: email.trim().toLowerCase(),
          password,
          role,
          grade,
          textbookSeries,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.ok) {
        setErrorMsg(data.error || "Đăng ký thất bại, vui lòng kiểm tra lại thông tin.");
        setIsSubmitting(false);
        return;
      }

      // Thông báo cho widget Hộp thư Gmail Giả lập cập nhật mã OTP ngay lập tức
      notifySimulatedGmailRefresh(data.email);

      router.push(
        data.redirectTo || `/auth/verify-email?email=${encodeURIComponent(email.trim().toLowerCase())}`
      );
    } catch {
      setErrorMsg("Không thể kết nối tới máy chủ. Vui lòng thử lại.");
      setIsSubmitting(false);
    }
  };

  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-6 pt-10 pb-24">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Cột trái: Giới thiệu Quyền lợi Học tập */}
        <section className="lg:col-span-5 space-y-5 min-w-0">
          <div className="lab-glass-card rounded-3xl p-6 flex flex-col items-start gap-4 border border-[#00F5D4]/30 min-w-0">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-[11px] font-bold bg-[#00F5D4]/15 text-[#00F5D4] border border-[#00F5D4]/40">
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              GIA NHẬP CHEMVERSE VN • THPT 2025
            </span>

            <h1 className="text-2xl sm:text-3xl font-black text-white leading-tight">
              Đăng Ký Tài Khoản <span className="text-[#00F5D4]">ChemVerse VN</span>
            </h1>

            <p className="text-sm text-slate-300 leading-relaxed">
              Tham gia cùng cộng đồng học sinh &amp; giáo viên trên toàn quốc. Trải nghiệm phương pháp học tập tương tác trực quan, an toàn và cá nhân hóa.
            </p>

            <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-3 text-xs text-slate-300">
              <div className="flex items-start gap-2.5">
                <GraduationCap className="w-4 h-4 text-[#00F5D4] shrink-0 mt-0.5" />
                <span>
                  <strong>Lộ trình học theo chuẩn GDPT 2018:</strong> Bám sát 3 bộ SGK (Kết nối tri thức, Cánh diều, Chân trời sáng tạo).
                </span>
              </div>
              <div className="flex items-start gap-2.5">
                <FlaskConical className="w-4 h-4 text-[#8B5CF6] shrink-0 mt-0.5" />
                <span>
                  <strong>Phòng thí nghiệm ảo trực quan:</strong> Thực hành pha chế và quan sát hiện tượng kết tủa, bay hơi an toàn tuyệt đối.
                </span>
              </div>
              <div className="flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>
                  <strong>Xác thực tài khoản chính chủ:</strong> Mã kích hoạt an toàn được gửi trực tiếp đến hộp thư Gmail của bạn.
                </span>
              </div>
            </div>

            <div className="w-full p-3.5 rounded-2xl bg-slate-900/90 border border-slate-800 text-xs min-w-0 overflow-hidden">
              <div className="text-slate-400 mb-1.5 font-medium">Phản ứng Ester hóa kinh điển:</div>
              <div className="text-[#00F5D4] overflow-x-auto max-w-full text-[11px] sm:text-xs leading-relaxed py-0.5">
                <ChemFormula
                  content="$\ce{C2H5OH + CH3COOH <=>[H2SO4, t^\circ] CH3COOC2H5 + H2O}$"
                  className="whitespace-nowrap"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Cột phải: Form Đăng ký */}
        <section className="lg:col-span-7 min-w-0">
          <form
            onSubmit={handleSubmit}
            className="lab-glass-card rounded-3xl p-6 sm:p-8 space-y-5 border border-slate-700/80"
          >
            <div>
              <h2 className="text-xl font-extrabold text-white">Thông Tin Khởi Tạo Tài Khoản</h2>
              <p className="text-xs text-slate-400 mt-1">
                Mã xác thực OTP 6 số sẽ được gửi về địa chỉ Gmail để hoàn tất kích hoạt tài khoản của bạn.
              </p>
            </div>

            {errorMsg && (
              <div className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-rose-500/15 border border-[#FF2A85]/50 text-xs text-rose-200">
                <AlertCircle className="w-4 h-4 text-[#FF2A85] shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Chọn Vai trò: Học sinh / Giáo viên */}
            <div className="space-y-2">
              <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider">
                Bạn là (Học sinh / Giáo viên)
              </label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setRole("STUDENT")}
                  className={`p-3.5 rounded-2xl border text-left transition cursor-pointer ${
                    role === "STUDENT"
                      ? "bg-[#00F5D4]/15 border-[#00F5D4] text-white shadow-[0_0_20px_rgba(0,245,212,0.18)]"
                      : "bg-slate-900/80 border-slate-800 text-slate-400 hover:border-slate-700"
                  }`}
                >
                  <div className="flex items-center gap-2 font-bold text-sm">
                    <GraduationCap className="w-4 h-4 text-[#00F5D4] shrink-0" />
                    <span>Học sinh THPT</span>
                  </div>
                  <div className="text-[11px] text-slate-400 mt-1">Lớp 10, 11, 12 • Luyện đề 2025</div>
                </button>

                <button
                  type="button"
                  onClick={() => setRole("TEACHER")}
                  className={`p-3.5 rounded-2xl border text-left transition cursor-pointer ${
                    role === "TEACHER"
                      ? "bg-[#8B5CF6]/20 border-[#8B5CF6] text-white shadow-[0_0_20px_rgba(139,92,246,0.2)]"
                      : "bg-slate-900/80 border-slate-800 text-slate-400 hover:border-slate-700"
                  }`}
                >
                  <div className="flex items-center gap-2 font-bold text-sm">
                    <BookOpen className="w-4 h-4 text-[#8B5CF6] shrink-0" />
                    <span>Giáo viên Hóa</span>
                  </div>
                  <div className="text-[11px] text-slate-400 mt-1">Soạn đề KaTeX • Quản lý lớp</div>
                </button>
              </div>
            </div>

            {/* Họ và tên */}
            <div className="space-y-1.5">
              <label htmlFor="register-fullname" className="block text-xs font-semibold text-slate-300">
                Họ và tên đầy đủ
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 shrink-0 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="register-fullname"
                  type="text"
                  autoComplete="name"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="VD: Nguyễn Minh Quân"
                  className="w-full h-11 pl-10 pr-4 rounded-xl bg-slate-900/90 border border-slate-700 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#00F5D4]"
                />
              </div>
            </div>

            {/* Email bắt buộc @gmail.com */}
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
                <label htmlFor="register-email" className="block text-xs font-semibold text-slate-300">
                  Địa chỉ Gmail xác thực <span className="text-[#FF2A85]">*</span>
                </label>
                {gmailStatus === "VALID" && (
                  <span className="inline-flex items-center gap-1 text-[11px] text-emerald-400 font-semibold">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" /> Đúng chuẩn @gmail.com
                  </span>
                )}
                {gmailStatus === "INVALID" && (
                  <span className="inline-flex items-center gap-1 text-[11px] text-[#FF2A85] font-semibold">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" /> Chỉ chấp nhận đuôi @gmail.com
                  </span>
                )}
              </div>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 shrink-0 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="register-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="tenban.chemverse@gmail.com"
                  className={`w-full h-11 pl-10 pr-4 rounded-xl bg-slate-900/90 border text-sm text-white placeholder:text-slate-500 focus:outline-none ${
                    gmailStatus === "INVALID"
                      ? "border-[#FF2A85]"
                      : gmailStatus === "VALID"
                      ? "border-emerald-500/70"
                      : "border-slate-700 focus:border-[#00F5D4]"
                  }`}
                />
              </div>
            </div>

            {/* Khối lớp & Bộ sách giáo khoa */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
              <div className="space-y-1.5">
                <label htmlFor="register-grade" className="block text-xs font-semibold text-slate-300">
                  Khối lớp THPT
                </label>
                <select
                  id="register-grade"
                  value={grade}
                  onChange={(e) => setGrade(Number(e.target.value))}
                  className="w-full h-11 px-3.5 rounded-xl bg-slate-900/90 border border-slate-700 text-sm text-white focus:outline-none focus:border-[#00F5D4]"
                >
                  <option value={10}>Khối Lớp 10 (GDPT 2018)</option>
                  <option value={11}>Khối Lớp 11 (GDPT 2018)</option>
                  <option value={12}>Khối Lớp 12 (Ôn thi THPT 2025)</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="register-series" className="block text-xs font-semibold text-slate-300">
                  Bộ sách giáo khoa
                </label>
                <select
                  id="register-series"
                  value={textbookSeries}
                  onChange={(e) => setTextbookSeries(e.target.value as "KNTT" | "CTST" | "CD")}
                  className="w-full h-11 px-3.5 rounded-xl bg-slate-900/90 border border-slate-700 text-sm text-white focus:outline-none focus:border-[#00F5D4]"
                >
                  <option value="KNTT">Kết nối tri thức (KNTT)</option>
                  <option value="CTST">Chân trời sáng tạo (CTST)</option>
                  <option value="CD">Cánh diều (CD)</option>
                </select>
              </div>
            </div>

            {/* Mật khẩu & Xác nhận mật khẩu */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
              <div className="space-y-1.5">
                <label htmlFor="register-password" className="block text-xs font-semibold text-slate-300">
                  Mật khẩu (tối thiểu 8 ký tự)
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 shrink-0 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="register-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    required
                    minLength={8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full h-11 pl-10 pr-10 rounded-xl bg-slate-900/90 border border-slate-700 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#00F5D4]"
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
                <label htmlFor="register-confirm-password" className="block text-xs font-semibold text-slate-300">
                  Nhập lại mật khẩu
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 shrink-0 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="register-confirm-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    required
                    minLength={8}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full h-11 pl-10 pr-4 rounded-xl bg-slate-900/90 border border-slate-700 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#00F5D4]"
                  />
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3.5 rounded-2xl bg-[#00F5D4] hover:brightness-110 disabled:opacity-50 text-slate-950 font-black text-sm shadow-lg shadow-[#00F5D4]/25 flex items-center justify-center gap-2 transition cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                  Đang khởi tạo tài khoản &amp; Gửi mã OTP Gmail...
                </>
              ) : (
                <>
                  <Mail className="w-4 h-4 shrink-0" />
                  Đăng Ký &amp; Nhận Mã OTP 6 Số Qua Gmail
                </>
              )}
            </button>

            {/* Hoặc đăng ký nhanh bằng Google */}
            <div className="relative flex py-1 items-center">
              <div className="flex-grow border-t border-slate-800"></div>
              <span className="flex-shrink mx-3 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                hoặc đăng ký bằng
              </span>
              <div className="flex-grow border-t border-slate-800"></div>
            </div>

            <GoogleSignInButton
              mode="register"
              onClick={() => setIsGoogleModalOpen(true)}
            />

            <p className="text-center text-xs text-slate-400 pt-1">
              Đã có tài khoản ChemVerse VN?{" "}
              <Link href="/auth/login" className="ml-1 inline-block text-[#00F5D4] font-bold hover:underline">
                Đăng nhập ngay
              </Link>
            </p>
          </form>

          {/* Modal Đăng ký bằng Google */}
          <GoogleAuthModal
            isOpen={isGoogleModalOpen}
            onClose={() => setIsGoogleModalOpen(false)}
            mode="register"
            defaultRole={role}
          />
        </section>
      </div>
    </main>
  );
}
