"use client";

import React, { useEffect, useState } from "react";
import {
  AlertCircle,
  BookOpen,
  Building,
  CheckCircle2,
  GraduationCap,
  IdCard,
  Mail,
  MapPin,
  Phone,
  RefreshCw,
  Save,
  School,
  Sparkles,
  User,
} from "lucide-react";
import { useSessionGuard } from "@/components/security/SessionGuardProvider";
import { VIETNAM_PROVINCES } from "@/lib/provinces";
import { ProfileHeaderBanner } from "./_components/ProfileHeaderBanner";
import {
  GRADE_OPTIONS,
  ProfileClassroomsCard,
  TEXTBOOK_OPTIONS,
  type ProfileClassroomInfo,
} from "./_components/ProfileClassroomsCard";
import {
  SecuritySessionsCard,
  type SessionLogItem,
} from "./_components/SecuritySessionsCard";

interface SubmissionItem {
  id?: string;
  totalScore?: number | null;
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
  classrooms?: ProfileClassroomInfo[];
  submissions?: SubmissionItem[];
  recentSessions?: SessionLogItem[];
}

export default function StudentProfilePage() {
  const { user: authUser, refreshSession, logout } = useSessionGuard();

  const [loading, setLoading] = useState(true);
  const [profileData, setProfileData] = useState<ProfileData | null>(null);

  const [fullName, setFullName] = useState("");
  const [grade, setGrade] = useState<number>(12);
  const [textbookSeries, setTextbookSeries] = useState<string>("KNTT");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [province, setProvince] = useState("");
  const [school, setSchool] = useState("");
  const [bio, setBio] = useState("");

  const [saving, setSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  useEffect(() => {
    const fetchProfile = async () => {
      setLoading(true);
      try {
        const res = await fetch("/api/student/profile", { cache: "no-store" });
        const json: ProfileData & { ok?: boolean } = await res.json();
        if (json.ok && json.user) {
          setProfileData(json);
          setFullName(json.user.fullName || "");
          setGrade(json.user.grade || 12);
          setTextbookSeries(json.user.textbookSeries || "KNTT");
          setPhoneNumber(json.user.phoneNumber || "");
          setProvince(json.user.province || "");
          setSchool(json.user.school || "");
          setBio(json.user.bio || "");
        }
      } catch {
        setSaveStatus({
          type: "error",
          message: "Không thể tải đầy đủ hồ sơ từ máy chủ. Vui lòng thử tải lại trang.",
        });
      } finally {
        setLoading(false);
      }
    };
    void fetchProfile();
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
      const json: { ok?: boolean; error?: string } = await res.json();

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
        await refreshSession();
      } else {
        setSaveStatus({
          type: "error",
          message: json.error || "Không thể cập nhật thông tin. Vui lòng thử lại.",
        });
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Không xác định";
      setSaveStatus({
        type: "error",
        message: "Lỗi kết nối máy chủ: " + message,
      });
    } finally {
      setSaving(false);
    }
  };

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
      <ProfileHeaderBanner
        fullName={currentUser?.fullName}
        email={currentUser?.email}
        userId={currentUser?.id}
        grade={grade}
        textbookSeries={textbookSeries}
        classroomsCount={classroomsCount}
        submissionsCount={submissionsCount}
        avgScore={avgScore}
        onLogout={() => logout()}
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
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

            <div className="space-y-3 pt-2">
              <label className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                <GraduationCap className="w-4 h-4 text-[#00F5D4]" />
                Khối Lớp Học Tập Trọng Tâm
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {GRADE_OPTIONS.map((opt) => {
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

            <div className="space-y-3 pt-2">
              <label className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                <BookOpen className="w-4 h-4 text-purple-400" />
                Bộ Sách Giáo Khoa Trọng Tâm (Chuẩn GDPT 2018)
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {TEXTBOOK_OPTIONS.map((book) => {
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
                      <p className="text-[11px] leading-tight text-slate-400">{book.desc}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-2 border-t border-slate-800/80 space-y-4">
              <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                <School className="w-4 h-4 text-teal-400" />
                Thông Tin Trường Học &amp; Nơi Ở
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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

          <ProfileClassroomsCard classrooms={profileData?.classrooms} />
        </section>

        <SecuritySessionsCard recentSessions={profileData?.recentSessions} />
      </div>
    </main>
  );
}
