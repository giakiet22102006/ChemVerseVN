"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  User,
  Mail,
  GraduationCap,
  BookOpen,
  ShieldCheck,
  KeyRound,
  LogOut,
  Save,
  CheckCircle2,
  AlertCircle,
  Clock,
  Laptop,
  Globe,
  Award,
  Sparkles,
  ArrowRight,
  School,
  IdCard,
  RefreshCw,
  FileCheck2,
  Phone,
  MapPin,
  Building,
} from "lucide-react";
import { useSessionGuard } from "@/components/security/SessionGuardProvider";
import { VIETNAM_PROVINCES } from "@/lib/provinces";

interface ClassroomInfo {
  id: string;
  classCode?: string;
  code?: string;
  name: string;
  grade: number;
  textbookSeries: string;
  teacher?: { fullName: string };
  _count?: { assignments: number; members: number };
  status?: string;
  joinedAt?: string;
}

interface SessionLogItem {
  id: string;
  sessionId: string;
  deviceName: string;
  browser: string;
  os: string;
  ipAddress: string;
  status: string;
  loginAt: string;
  revokedByDevice: string | null;
}

interface ProfileData {
  user: {
    id: string;
    email: string;
    fullName: string;
    role: string;
    grade: number;
    textbookSeries: string;
    phoneNumber?: string | null;
    province?: string | null;
    school?: string | null;
    bio?: string | null;
    isEmailVerified: boolean;
    createdAt?: string;
    activeSessionId?: string;
    activeDeviceFingerprint?: string | null;
  };
  classrooms?: ClassroomInfo[];
  submissions?: any[];
  recentSessions?: SessionLogItem[];
}

export default function StudentProfilePage() {
  const { user: authUser, refreshSession, logout } = useSessionGuard();

  const [loading, setLoading] = useState(true);
  const [profileData, setProfileData] = useState<ProfileData | null>(null);

  // Form states
  const [fullName, setFullName] = useState("");
  const [grade, setGrade] = useState<number>(12);
  const [textbookSeries, setTextbookSeries] = useState<string>("KNTT");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [province, setProvince] = useState("");
  const [school, setSchool] = useState("");
  const [bio, setBio] = useState("");

  // Save states
  const [saving, setSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const fetchProfile = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/student/profile", { cache: "no-store" });
      const json = await res.json();
      if (json.ok) {
        setProfileData(json);
        setFullName(json.user.fullName || "");
        setGrade(json.user.grade || 12);
        setTextbookSeries(json.user.textbookSeries || "KNTT");
        setPhoneNumber(json.user.phoneNumber || "");
        setProvince(json.user.province || "");
        setSchool(json.user.school || "");
        setBio(json.user.bio || "");
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, []);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || fullName.trim().length < 2) {
      setSaveStatus({
        type: "error",
        message: "Họ và tên hiển thị phải có độ dài tối thiểu từ 2 ký tự.",
      });
      return;
    }

    setSaving(true);
    setSaveStatus(null);
    try {
      const res = await fetch("/api/student/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: fullName.trim(),
          grade,
          textbookSeries,
          phoneNumber,
          province,
          school,
          bio,
        }),
      });
      const json = await res.json();

      if (json.ok) {
        setSaveStatus({
          type: "success",
          message: "Thông tin tài khoản đã được cập nhật thành công!",
        });
        if (profileData) {
          setProfileData({
            ...profileData,
            user: {
              ...profileData.user,
              fullName: fullName.trim(),
              grade,
              textbookSeries,
              phoneNumber,
              province,
              school,
              bio,
            },
          });
        }
        // Làm mới phiên đăng nhập để đồng bộ toàn bộ navbar
        await refreshSession();
      } else {
        setSaveStatus({
          type: "error",
          message: json.error || "Không thể cập nhật thông tin. Vui lòng thử lại.",
        });
      }
    } catch (err: any) {
      setSaveStatus({
        type: "error",
        message: "Lỗi kết nối máy chủ: " + (err?.message || "Không xác định"),
      });
    } finally {
      setSaving(false);
    }
  };

  const textbookOptions = [
    {
      code: "KNTT",
      name: "Kết nối tri thức",
      desc: "Chương trình GDPT 2018 NXB Giáo Dục",
      badgeColor: "border-[#00F5D4]/40 text-[#00F5D4] bg-[#00F5D4]/10",
    },
    {
      code: "CTST",
      name: "Chân trời sáng tạo",
      desc: "Chương trình GDPT 2018 NXB Giáo Dục",
      badgeColor: "border-sky-500/40 text-sky-400 bg-sky-500/10",
    },
    {
      code: "CD",
      name: "Cánh diều",
      desc: "Chương trình GDPT 2018 NXB ĐH Sư Phạm",
      badgeColor: "border-purple-500/40 text-purple-400 bg-purple-500/10",
    },
  ];

  const gradeOptions = [
    {
      grade: 10,
      label: "Lớp 10",
      desc: "Nguyên tử, Liên kết hóa học, Năng lượng hóa học & Tốc độ phản ứng",
    },
    {
      grade: 11,
      label: "Lớp 11",
      desc: "Cân bằng hóa học, Nitrogen - Sulfur, Hóa học hữu cơ & Hydrocarbon",
    },
    {
      grade: 12,
      label: "Lớp 12 (Trọng tâm)",
      desc: "Ester - Lipid, Carbohydrate, Hợp chất chứa Nitơ, Polyme & Kim loại",
    },
  ];

  const submissionsCount = profileData?.submissions?.length || 0;
  const classroomsCount = profileData?.classrooms?.length || 0;
  const avgScore =
    submissionsCount > 0
      ? (
          profileData!.submissions!.reduce((sum, s) => sum + (s.totalScore || 0), 0) /
          submissionsCount
        ).toFixed(1)
      : "Chưa có";

  if (loading) {
    return (
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-12 text-center text-slate-400">
        <RefreshCw className="w-8 h-8 text-[#00F5D4] animate-spin mx-auto mb-3" />
        <p className="text-sm font-medium">Đang tải hồ sơ tài khoản học sinh...</p>
      </main>
    );
  }

  const currentUser = profileData?.user || authUser;

  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 pb-24 space-y-8">
      {/* 1. Header Profile Banner */}
      <section className="relative overflow-hidden rounded-3xl lab-glass-card border border-[#00F5D4]/30 p-6 sm:p-8 bg-gradient-to-br from-slate-900/90 via-[#0A0F1D] to-slate-950">
        <div className="absolute -right-20 -top-20 w-80 h-80 bg-[#00F5D4]/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -left-20 -bottom-20 w-80 h-80 bg-purple-600/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="flex items-center gap-4 sm:gap-5 min-w-0">
            {/* Avatar chữ cái đầu với hiệu ứng Neon */}
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-gradient-to-tr from-[#00F5D4] via-cyan-500 to-purple-600 p-0.5 shadow-xl shadow-[#00F5D4]/20 shrink-0">
              <div className="w-full h-full rounded-[14px] bg-slate-950 flex items-center justify-center text-2xl sm:text-3xl font-black text-[#00F5D4]">
                {currentUser?.fullName?.charAt(0)?.toUpperCase() || "H"}
              </div>
            </div>

            <div className="space-y-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight">
                  {currentUser?.fullName || "Học Sinh ChemVerse"}
                </h1>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#00F5D4]/15 text-[#00F5D4] border border-[#00F5D4]/40 whitespace-nowrap shrink-0">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#00F5D4] shrink-0" />
                  Tài khoản Học sinh
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400">
                {currentUser?.email ? (
                  <>
                    <span className="flex items-center gap-1.5 text-slate-300 min-w-0">
                      <Mail className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                      <span className="truncate">{currentUser.email}</span>
                    </span>
                    <span>•</span>
                  </>
                ) : null}
                <span className="text-slate-300 font-mono text-[11px] whitespace-nowrap">
                  ID: #{currentUser?.id?.slice(-8) || "CHEM2025"}
                </span>
                <span>•</span>
                <span className="text-slate-400">
                  Đang học: <strong className="text-white">Lớp {grade}</strong> ({textbookSeries})
                </span>
              </div>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="flex items-center gap-2 w-full md:w-auto shrink-0">
            <Link
              href="/auth/forgot-password"
              className="flex-1 md:flex-initial inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-800/80 hover:bg-slate-700 text-slate-200 border border-slate-700 transition"
            >
              <KeyRound className="w-3.5 h-3.5 text-amber-400" />
              <span>Đổi Mật Khẩu</span>
            </Link>
            <button
              type="button"
              onClick={() => logout()}
              className="flex-1 md:flex-initial inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/30 transition cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Đăng Xuất</span>
            </button>
          </div>
        </div>

        {/* Thống kê học tập nhanh */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 mt-6 pt-6 border-t border-slate-800/80">
          <div className="p-3.5 rounded-2xl bg-slate-950/70 border border-slate-800/80">
            <div className="text-[11px] font-medium text-slate-400 flex items-center gap-1.5">
              <GraduationCap className="w-3.5 h-3.5 text-pink-400" />
              Lớp trực tuyến
            </div>
            <div className="text-lg font-black text-white mt-1">{classroomsCount} lớp</div>
          </div>

          <div className="p-3.5 rounded-2xl bg-slate-950/70 border border-slate-800/80">
            <div className="text-[11px] font-medium text-slate-400 flex items-center gap-1.5">
              <FileCheck2 className="w-3.5 h-3.5 text-amber-400" />
              Bài thi hoàn thành
            </div>
            <div className="text-lg font-black text-white mt-1">{submissionsCount} bài</div>
          </div>

          <div className="p-3.5 rounded-2xl bg-slate-950/70 border border-slate-800/80">
            <div className="text-[11px] font-medium text-slate-400 flex items-center gap-1.5">
              <Award className="w-3.5 h-3.5 text-[#00F5D4]" />
              Điểm trung bình
            </div>
            <div className="text-lg font-black text-[#00F5D4] mt-1">{avgScore}</div>
          </div>

          <div className="p-3.5 rounded-2xl bg-slate-950/70 border border-slate-800/80">
            <div className="text-[11px] font-medium text-slate-400 flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              Khóa bảo mật phiên
            </div>
            <div className="text-xs font-bold text-emerald-400 mt-1 flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              1 Thiết bị duy nhất
            </div>
          </div>
        </div>
      </section>

      {/* 2. Main Content Grid: Form Chỉnh Sửa & Thông Tin Bảo Mật */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Cột trái & giữa: Form Chỉnh Sửa Thông Tin Cá Nhân (2/3) */}
        <section className="lg:col-span-2 space-y-6">
          <form
            onSubmit={handleSaveProfile}
            className="rounded-3xl lab-glass-card border border-slate-800 p-6 sm:p-7 space-y-6"
          >
            <div className="border-b border-slate-800/80 pb-4">
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <IdCard className="w-5 h-5 text-[#00F5D4]" />
                Chỉnh Sửa Thông Tin Cá Nhân
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                Cập nhật họ tên hiển thị và định hướng chương trình học tập (GDPT 2018) của bạn.
              </p>
            </div>

            {/* Thông báo cập nhật */}
            {saveStatus && (
              <div
                className={`flex items-start gap-3 p-4 rounded-2xl text-xs font-medium border ${
                  saveStatus.type === "success"
                    ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
                    : "bg-rose-500/10 border-rose-500/30 text-rose-300"
                }`}
              >
                {saveStatus.type === "success" ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                )}
                <span>{saveStatus.message}</span>
              </div>
            )}

            {/* Trường Họ và Tên */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-300 flex flex-wrap items-center justify-between gap-1">
                <span>Họ và Tên Học Sinh *</span>
                <span className="text-[11px] text-slate-400 font-normal">
                  Hiển thị trên bảng xếp hạng và bài thi
                </span>
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Nhập họ và tên của bạn (ví dụ: Lập Hàn, Nguyễn Văn A)"
                  required
                  maxLength={60}
                  className="w-full pl-4 pr-10 py-3 rounded-xl bg-slate-950/80 border border-slate-800 text-white text-sm focus:outline-none focus:border-[#00F5D4] focus:ring-1 focus:ring-[#00F5D4] transition"
                />
                <User className="w-4 h-4 text-slate-500 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>

            {/* Trường Email (Read-only để bảo mật đăng nhập Google) */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-300 flex flex-wrap items-center justify-between gap-1">
                <span>Địa Chỉ Gmail Đăng Nhập</span>
                <span className="text-[11px] text-emerald-400 flex items-center gap-1 font-semibold">
                  <CheckCircle2 className="w-3 h-3 shrink-0" /> Đã liên kết &amp; bảo mật
                </span>
              </label>
              <div className="relative">
                <input
                  type="email"
                  value={currentUser?.email || ""}
                  disabled
                  className="w-full pl-4 pr-10 py-3 rounded-xl bg-slate-900/50 border border-slate-800 text-slate-400 text-sm cursor-not-allowed"
                />
                <Mail className="w-4 h-4 text-slate-600 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
              <p className="text-[11px] text-slate-400 italic">
                * Email được liên kết cố định với Google OAuth / Mã OTP để bảo vệ tài khoản và lịch sử bài thi của bạn.
              </p>
            </div>

            {/* Chọn Khối Lớp */}
            <div className="space-y-3 pt-2">
              <label className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                <GraduationCap className="w-4 h-4 text-[#00F5D4]" />
                Khối Lớp Học Tập Trọng Tâm
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {gradeOptions.map((opt) => {
                  const isSelected = grade === opt.grade;
                  return (
                    <button
                      key={opt.grade}
                      type="button"
                      onClick={() => setGrade(opt.grade)}
                      className={`p-3.5 rounded-2xl text-left border transition-all cursor-pointer ${
                        isSelected
                          ? "bg-[#00F5D4]/15 border-[#00F5D4] text-white shadow-lg shadow-[#00F5D4]/10"
                          : "bg-slate-950/70 border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-200"
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className={`text-sm font-bold ${isSelected ? "text-[#00F5D4]" : "text-white"}`}>
                          {opt.label}
                        </span>
                        {isSelected && <CheckCircle2 className="w-4 h-4 text-[#00F5D4]" />}
                      </div>
                      <p className="text-[11px] leading-tight text-slate-400 line-clamp-2">
                        {opt.desc}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Chọn Bộ Sách Giáo Khoa */}
            <div className="space-y-3 pt-2">
              <label className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                <BookOpen className="w-4 h-4 text-purple-400" />
                Bộ Sách Giáo Khoa Trọng Tâm (Chuẩn GDPT 2018)
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {textbookOptions.map((book) => {
                  const isSelected = textbookSeries === book.code;
                  return (
                    <button
                      key={book.code}
                      type="button"
                      onClick={() => setTextbookSeries(book.code)}
                      className={`p-3.5 rounded-2xl text-left border transition-all cursor-pointer ${
                        isSelected
                          ? "bg-purple-600/15 border-purple-500 text-white shadow-lg shadow-purple-600/10"
                          : "bg-slate-950/70 border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-200"
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className={`text-sm font-bold ${isSelected ? "text-purple-300" : "text-white"}`}>
                          {book.name}
                        </span>
                        {isSelected && <CheckCircle2 className="w-4 h-4 text-purple-400" />}
                      </div>
                      <span className={`inline-block px-1.5 py-0.5 rounded text-[10px] font-mono font-bold mb-1 ${book.badgeColor}`}>
                        {book.code}
                      </span>
                      <p className="text-[11px] leading-tight text-slate-400">
                        {book.desc}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Thông Tin Trường Học & Địa Phương */}
            <div className="pt-2 border-t border-slate-800/80 space-y-4">
              <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                <School className="w-4 h-4 text-teal-400" />
                Thông Tin Trường Học &amp; Nơi Ở
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Tỉnh / Thành phố */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-rose-400" />
                    Tỉnh / Thành phố
                  </label>
                  <select
                    value={province}
                    onChange={(e) => setProvince(e.target.value)}
                    className="h-11 w-full px-3.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-[#00F5D4] transition"
                  >
                    <option value="">-- Chọn Tỉnh / Thành phố --</option>
                    {VIETNAM_PROVINCES.map((prov) => (
                      <option key={prov} value={prov}>
                        {prov}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Số điện thoại */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                    <Phone className="w-3.5 h-3.5 text-teal-400 shrink-0" />
                    Số điện thoại liên hệ
                  </label>
                  <input
                    type="text"
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                    placeholder="Ví dụ: 0987 654 321"
                    className="h-11 w-full px-3.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-[#00F5D4] transition"
                  />
                </div>
              </div>

              {/* Trường THPT */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                  <Building className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  Trường THPT đang theo học
                </label>
                <input
                  type="text"
                  value={school}
                  onChange={(e) => setSchool(e.target.value)}
                  placeholder="Ví dụ: THPT Chuyên Lê Hồng Phong, THPT Kim Liên, THPT Bùi Thị Xuân..."
                  className="h-11 w-full px-3.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-[#00F5D4] transition"
                />
              </div>

              {/* Mục tiêu học tập / Lời nhắn nhủ */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-purple-400" />
                  Mục tiêu điểm số &amp; Lời giới thiệu
                </label>
                <textarea
                  rows={2}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Ví dụ: Mục tiêu 9+ môn Hóa trong kỳ thi Tốt nghiệp THPT 2025, mong muốn đỗ Đại học Y Dược..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-[#00F5D4] transition"
                />
              </div>
            </div>

            {/* Nút Submit */}
            <div className="pt-4 border-t border-slate-800/80 flex items-center justify-end">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-bold bg-gradient-to-r from-[#00F5D4] to-cyan-400 text-slate-950 hover:brightness-110 shadow-lg shadow-[#00F5D4]/20 transition disabled:opacity-50 cursor-pointer"
              >
                {saving ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Đang lưu thông tin...</span>
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    <span>Lưu Thay Đổi Thông Tin</span>
                  </>
                )}
              </button>
            </div>
          </form>

          {/* Danh sách lớp học trực tuyến của tôi */}
          <div className="rounded-3xl lab-glass-card border border-slate-800 p-6 sm:p-7 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <School className="w-4 h-4 text-pink-400" />
                Lớp Học Trực Tuyến Đang Tham Gia ({classroomsCount})
              </h3>
              <Link
                href="/student/classrooms"
                className="text-xs font-semibold text-[#00F5D4] hover:underline flex items-center gap-1"
              >
                <span>Vào lớp học</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {classroomsCount === 0 ? (
              <div className="p-6 rounded-2xl bg-slate-950/60 border border-slate-800/60 text-center text-xs text-slate-400">
                <p>Bạn chưa tham gia lớp học trực tuyến nào.</p>
                <Link
                  href="/student/classrooms"
                  className="mt-3 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-[#00F5D4]/15 text-[#00F5D4] border border-[#00F5D4]/30 hover:bg-[#00F5D4]/25 transition"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Nhập mã tham gia lớp học ngay
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {profileData?.classrooms?.map((cls) => (
                  <Link
                    key={cls.id}
                    href={`/student/classrooms`}
                    className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 hover:border-pink-500/40 transition group"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-bold text-sm text-white group-hover:text-pink-300 transition">
                        {cls.name}
                      </span>
                      <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-pink-500/15 text-pink-300 border border-pink-500/30">
                        {cls.classCode || cls.code}
                      </span>
                    </div>
                    <div className="text-xs text-slate-400 mt-2 space-y-0.5">
                      <div>GV phụ trách: <span className="text-slate-200">{cls.teacher?.fullName || "Thầy/Cô"}</span></div>
                      <div>Khối {cls.grade} • Sách {cls.textbookSeries}</div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Cột phải: Trung tâm Bảo mật Phiên & Thiết bị Đăng nhập (1/3) */}
        <section className="space-y-6">
          <div className="rounded-3xl lab-glass-card border border-slate-800 p-6 space-y-5">
            <div className="border-b border-slate-800/80 pb-3">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-emerald-400" />
                Bảo Mật &amp; Phiên Đăng Nhập
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Cơ chế Single-Device Active Session Lock bảo vệ đề thi và kết quả học tập.
              </p>
            </div>

            {/* Thông tin phiên hiện tại */}
            <div className="p-4 rounded-2xl bg-slate-950/90 border border-emerald-500/30 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-emerald-400 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  Phiên Hiện Tại Đang Khóa
                </span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                  ACTIVE
                </span>
              </div>

              <div className="text-xs text-slate-300 space-y-1.5 font-mono text-[11px]">
                <div className="flex items-center gap-2">
                  <Laptop className="w-3.5 h-3.5 text-slate-400" />
                  <span>Trình duyệt &amp; Thiết bị này</span>
                </div>
                <div className="flex items-center gap-2">
                  <Globe className="w-3.5 h-3.5 text-slate-400" />
                  <span>Cơ chế SSE Heartbeat (3s/lần)</span>
                </div>
              </div>
            </div>

            {/* Nhật ký thiết bị gần nhất */}
            <div className="space-y-3">
              <h4 className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-sky-400" />
                Lịch Sử Đăng Nhập Gần Đây
              </h4>

              {(!profileData?.recentSessions || profileData.recentSessions.length === 0) ? (
                <p className="text-xs text-slate-500 italic">Chưa có nhật ký phiên đăng nhập.</p>
              ) : (
                <div className="space-y-2">
                  {profileData.recentSessions.slice(0, 4).map((s) => (
                    <div
                      key={s.id}
                      className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 text-xs space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-slate-200 min-w-0 truncate">
                          {s.deviceName || `${s.os} - ${s.browser}`}
                        </span>
                        <span
                          className={`text-[10px] font-mono px-1.5 py-0.5 rounded shrink-0 whitespace-nowrap ${
                            s.status === "ACTIVE"
                              ? "bg-emerald-500/15 text-emerald-400"
                              : s.status === "REVOKED_BY_NEW_DEVICE"
                              ? "bg-amber-500/15 text-amber-300"
                              : s.status === "EMERGENCY_ACCOUNT_LOCK"
                              ? "bg-rose-500/15 text-rose-400"
                              : "bg-slate-800 text-slate-400"
                          }`}
                        >
                          {s.status === "ACTIVE"
                            ? "Đang hoạt động"
                            : s.status === "REVOKED_BY_NEW_DEVICE"
                            ? "Thu hồi (Thiết bị mới)"
                            : s.status === "EMERGENCY_ACCOUNT_LOCK"
                            ? "Khóa khẩn cấp"
                            : s.status === "LOGGED_OUT"
                            ? "Đã đăng xuất"
                            : s.status}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-400 flex items-center justify-between gap-2">
                        <span className="min-w-0 truncate">{s.ipAddress}</span>
                        <span className="shrink-0 whitespace-nowrap">{new Date(s.loginAt).toLocaleDateString("vi-VN", { hour: "2-digit", minute: "2-digit" })}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Hướng dẫn an toàn */}
            <div className="p-3.5 rounded-2xl bg-slate-900/50 border border-slate-800/80 text-[11px] text-slate-400 space-y-1">
              <div className="font-bold text-slate-300">💡 Lưu ý bảo mật:</div>
              <p>
                Nếu phát hiện thiết bị lạ đăng nhập, hệ thống sẽ tự động khóa và gửi cảnh báo về hộp thư Gmail của bạn ngay lập tức.
              </p>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}