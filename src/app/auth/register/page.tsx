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
  User,
} from "lucide-react";
import { GMAIL_ONLY_REGEX } from "@/lib/auth-shared";
import { notifySimulatedGmailRefresh } from "@/lib/client-device";
import { ChemFormula } from "@/components/chem/ChemFormula";
import { GoogleAuthModal, GoogleSignInButton } from "@/components/auth/GoogleAuthModal";
import { BrandTile } from "@/components/layout/BrandTile";

// Input chuẩn Vibrant Lab Studio: nền surface, viền line-strong, focus ring accent.
const INPUT_CLASS =
  "w-full px-3.5 py-2.5 rounded-xl bg-surface border border-line-strong text-base text-ink placeholder:text-ink-muted transition-colors focus:border-accent focus:outline-none focus-visible:outline-2 focus-visible:outline-accent";

export default function RegisterPage() {
  const router = useRouter();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [role, setRole] = useState<"STUDENT" | "TEACHER">("STUDENT");
  const [teacherInviteCode, setTeacherInviteCode] = useState("");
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
          ...(role === "TEACHER" && teacherInviteCode.trim()
            ? { teacherInviteCode: teacherInviteCode.trim() }
            : {}),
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
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
        {/* Cột trái: Giới thiệu quyền lợi học tập */}
        <section className="lg:col-span-5 space-y-6 min-w-0 lg:pt-4">
          <div className="space-y-4">
            <Link href="/" className="inline-flex items-center gap-2.5 rounded-xl">
              <BrandTile size="md" />
              <span className="font-display text-xl font-semibold text-ink">
                ChemVerse <span className="text-accent">VN</span>
              </span>
            </Link>

            <h1 className="font-display text-2xl sm:text-3xl font-semibold text-ink leading-tight text-balance">
              Tạo tài khoản ChemVerse VN
            </h1>

            <p className="text-base text-ink-secondary leading-relaxed">
              Dành cho học sinh và giáo viên Hóa học THPT. Học lý thuyết, làm thí nghiệm ảo và luyện đề trong cùng một nơi.
            </p>
          </div>

          <ul className="divide-y divide-line border-y border-line">
            <li className="flex items-start gap-3 py-3.5">
              <GraduationCap className="w-[18px] h-[18px] text-accent shrink-0 mt-0.5" aria-hidden="true" />
              <p className="text-sm text-ink-secondary">
                <strong className="font-semibold text-ink">Lộ trình theo chuẩn GDPT 2018.</strong> Bám sát 3 bộ SGK: Kết nối tri thức, Cánh diều, Chân trời sáng tạo.
              </p>
            </li>
            <li className="flex items-start gap-3 py-3.5">
              <FlaskConical className="w-[18px] h-[18px] text-copper-ink shrink-0 mt-0.5" aria-hidden="true" />
              <p className="text-sm text-ink-secondary">
                <strong className="font-semibold text-ink">Phòng thí nghiệm ảo.</strong> Thực hành pha chế và quan sát hiện tượng kết tủa, bay hơi mà không cần hóa chất thật.
              </p>
            </li>
            <li className="flex items-start gap-3 py-3.5">
              <ShieldCheck className="w-[18px] h-[18px] text-accent shrink-0 mt-0.5" aria-hidden="true" />
              <p className="text-sm text-ink-secondary">
                <strong className="font-semibold text-ink">Xác thực tài khoản chính chủ.</strong> Mã kích hoạt được gửi trực tiếp đến hộp thư Gmail của bạn.
              </p>
            </li>
          </ul>

          <figure className="rounded-2xl bg-subtle border border-line p-4 min-w-0 overflow-hidden">
            <figcaption className="text-sm text-ink-secondary mb-1.5">Phản ứng ester hóa</figcaption>
            {/* Tách 2 dòng để phương trình vừa cột hẹp, không phải cuộn ngang */}
            <div className="text-ink text-sm leading-relaxed py-0.5 space-y-1">
              <ChemFormula content="$\ce{C2H5OH + CH3COOH}$" className="block whitespace-nowrap" />
              <ChemFormula
                content="$\ce{<=>[H2SO4, t^\circ] CH3COOC2H5 + H2O}$"
                className="block whitespace-nowrap"
              />
            </div>
          </figure>
        </section>

        {/* Cột phải: Form đăng ký */}
        <section className="lg:col-span-7 min-w-0">
          <form
            onSubmit={handleSubmit}
            className="surface-card rounded-3xl p-6 sm:p-8 space-y-5"
          >
            <div>
              <h2 className="font-display text-xl font-semibold text-ink">Thông tin tài khoản</h2>
              <p className="text-sm text-ink-secondary mt-1">
                Mã xác thực OTP 6 số sẽ được gửi về địa chỉ Gmail để hoàn tất kích hoạt tài khoản.
              </p>
            </div>

            {errorMsg && (
              <div role="alert" className="flex items-start gap-2.5 p-3.5 rounded-xl bg-phenol-soft border border-phenol/30 text-sm text-phenol-ink">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Chọn vai trò: Học sinh / Giáo viên (segmented control) */}
            <div className="space-y-1.5">
              <span id="register-role-label" className="block text-sm font-medium text-ink">
                Bạn là
              </span>
              <div
                role="radiogroup"
                aria-labelledby="register-role-label"
                className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-subtle border border-line"
              >
                <button
                  type="button"
                  role="radio"
                  aria-checked={role === "STUDENT"}
                  onClick={() => setRole("STUDENT")}
                  className={`px-3 py-2.5 rounded-lg text-left transition-colors cursor-pointer ${
                    role === "STUDENT"
                      ? "bg-surface text-ink shadow-sm ring-1 ring-line-strong"
                      : "text-ink-secondary hover:text-ink"
                  }`}
                >
                  <span className="flex items-center gap-2 font-semibold text-sm">
                    <GraduationCap className={`w-4 h-4 shrink-0 ${role === "STUDENT" ? "text-accent" : "text-ink-muted"}`} aria-hidden="true" />
                    Học sinh THPT
                  </span>
                  <span className="block text-xs text-ink-muted mt-0.5">Lớp 10, 11, 12 · Luyện đề 2025</span>
                </button>

                <button
                  type="button"
                  role="radio"
                  aria-checked={role === "TEACHER"}
                  onClick={() => setRole("TEACHER")}
                  className={`px-3 py-2.5 rounded-lg text-left transition-colors cursor-pointer ${
                    role === "TEACHER"
                      ? "bg-surface text-ink shadow-sm ring-1 ring-line-strong"
                      : "text-ink-secondary hover:text-ink"
                  }`}
                >
                  <span className="flex items-center gap-2 font-semibold text-sm">
                    <BookOpen className={`w-4 h-4 shrink-0 ${role === "TEACHER" ? "text-accent" : "text-ink-muted"}`} aria-hidden="true" />
                    Giáo viên Hóa
                  </span>
                  <span className="block text-xs text-ink-muted mt-0.5">Soạn đề KaTeX · Quản lý lớp</span>
                </button>
              </div>
            </div>

            {role === "TEACHER" && (
              <div className="space-y-1.5">
                <label
                  htmlFor="register-teacher-invite"
                  className="block text-sm font-medium text-ink"
                >
                  Mã mời Giáo viên
                </label>
                <div className="relative">
                  <ShieldCheck
                    className="w-4 h-4 text-ink-muted shrink-0 absolute left-3.5 top-1/2 -translate-y-1/2"
                    aria-hidden="true"
                  />
                  <input
                    id="register-teacher-invite"
                    type="text"
                    autoComplete="off"
                    value={teacherInviteCode}
                    onChange={(e) => setTeacherInviteCode(e.target.value)}
                    placeholder="Nhập mã mời Giáo viên do Quản trị viên cấp"
                    className={`${INPUT_CLASS} pl-10`}
                  />
                </div>
                <p className="text-xs text-ink-muted">
                  Tài khoản Giáo viên cần mã mời hợp lệ để xác thực quyền tạo lớp và biên soạn đề thi.
                </p>
              </div>
            )}

            {/* Họ và tên */}
            <div className="space-y-1.5">
              <label htmlFor="register-fullname" className="block text-sm font-medium text-ink">
                Họ và tên đầy đủ
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-ink-muted shrink-0 absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
                <input
                  id="register-fullname"
                  type="text"
                  autoComplete="name"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="VD: Nguyễn Minh Quân"
                  className={`${INPUT_CLASS} pl-10`}
                />
              </div>
            </div>

            {/* Email bắt buộc @gmail.com */}
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
                <label htmlFor="register-email" className="block text-sm font-medium text-ink">
                  Địa chỉ Gmail xác thực <span className="text-phenol-ink" aria-hidden="true">*</span>
                </label>
                {gmailStatus === "VALID" && (
                  <span className="inline-flex items-center gap-1 text-sm text-success-ink font-medium">
                    <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" /> Đúng chuẩn @gmail.com
                  </span>
                )}
                {gmailStatus === "INVALID" && (
                  <span className="inline-flex items-center gap-1 text-sm text-phenol-ink font-medium">
                    <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" /> Chỉ chấp nhận đuôi @gmail.com
                  </span>
                )}
              </div>
              <div className="relative">
                <Mail className="w-4 h-4 text-ink-muted shrink-0 absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
                <input
                  id="register-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="tenban.chemverse@gmail.com"
                  aria-invalid={gmailStatus === "INVALID"}
                  className={`w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-surface border text-base text-ink placeholder:text-ink-muted transition-colors focus:outline-none focus-visible:outline-2 focus-visible:outline-accent ${
                    gmailStatus === "INVALID"
                      ? "border-phenol"
                      : gmailStatus === "VALID"
                      ? "border-success"
                      : "border-line-strong focus:border-accent"
                  }`}
                />
              </div>
            </div>

            {/* Khối lớp & Bộ sách giáo khoa */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
              <div className="space-y-1.5">
                <label htmlFor="register-grade" className="block text-sm font-medium text-ink">
                  Khối lớp
                </label>
                <select
                  id="register-grade"
                  value={grade}
                  onChange={(e) => setGrade(Number(e.target.value))}
                  className={INPUT_CLASS}
                >
                  <option value={10}>Lớp 10 (GDPT 2018)</option>
                  <option value={11}>Lớp 11 (GDPT 2018)</option>
                  <option value={12}>Lớp 12 (ôn thi 2025)</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="register-series" className="block text-sm font-medium text-ink">
                  Bộ sách giáo khoa
                </label>
                <select
                  id="register-series"
                  value={textbookSeries}
                  onChange={(e) => setTextbookSeries(e.target.value as "KNTT" | "CTST" | "CD")}
                  className={INPUT_CLASS}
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
                <label htmlFor="register-password" className="block text-sm font-medium text-ink">
                  Mật khẩu (tối thiểu 8 ký tự)
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-ink-muted shrink-0 absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
                  <input
                    id="register-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    required
                    minLength={8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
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
                <label htmlFor="register-confirm-password" className="block text-sm font-medium text-ink">
                  Nhập lại mật khẩu
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-ink-muted shrink-0 absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
                  <input
                    id="register-confirm-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    required
                    minLength={8}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="••••••••"
                    className={`${INPUT_CLASS} pl-10`}
                  />
                </div>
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
                  Đang tạo tài khoản và gửi mã OTP...
                </>
              ) : (
                <>
                  <Mail className="w-4 h-4 shrink-0" aria-hidden="true" />
                  Đăng ký và nhận mã OTP qua Gmail
                </>
              )}
            </button>

            {/* Hoặc đăng ký nhanh bằng Google */}
            <div className="relative flex py-1 items-center">
              <div className="flex-grow border-t border-line"></div>
              <span className="flex-shrink mx-3 text-sm text-ink-muted">
                hoặc đăng ký bằng
              </span>
              <div className="flex-grow border-t border-line"></div>
            </div>

            <GoogleSignInButton
              mode="register"
              onClick={() => setIsGoogleModalOpen(true)}
            />

            <p className="text-center text-sm text-ink-secondary pt-1">
              Đã có tài khoản ChemVerse VN?{" "}
              <Link href="/auth/login" className="ml-1 inline-block font-semibold text-accent hover:text-accent-hover hover:underline underline-offset-2">
                Đăng nhập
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
