"use client";

import React, { useEffect, useState } from "react";
import {
  AlertCircle,
  BookOpen,
  Building,
  CheckCircle2,
  GraduationCap,
  IdCard,
  Loader2,
  Mail,
  MapPin,
  Phone,
  Save,
  School,
  Target,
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
          message: "Thông tin tài khoản đã được cập nhật thành công.",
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
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-16 text-center text-ink-secondary">
        <Loader2 className="w-7 h-7 text-accent animate-spin mx-auto mb-3" />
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
            className="rounded-3xl bg-surface border border-line p-6 sm:p-7 space-y-6"
          >
            <div className="border-b border-line pb-4">
              <h2 className="font-display text-lg font-bold text-ink flex items-center gap-2">
                <IdCard className="w-5 h-5 text-accent shrink-0" />
                Chỉnh sửa thông tin cá nhân
              </h2>
              <p className="text-sm text-ink-secondary mt-1">
                Cập nhật họ tên hiển thị và định hướng chương trình học tập (GDPT 2018).
              </p>
            </div>

            {saveStatus && (
              <div
                className={`flex items-start gap-3 p-4 rounded-2xl text-sm font-medium border ${
                  saveStatus.type === "success"
                    ? "bg-success-soft border-success/30 text-success-ink"
                    : "bg-phenol-soft border-phenol/30 text-phenol-ink"
                }`}
              >
                {saveStatus.type === "success" ? (
                  <CheckCircle2 className="w-4 h-4 text-success shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-phenol shrink-0 mt-0.5" />
                )}
                <span>{saveStatus.message}</span>
              </div>
            )}

            <div className="space-y-2">
              <label
                htmlFor="student-full-name"
                className="text-sm font-semibold text-ink flex flex-wrap items-center justify-between gap-1"
              >
                <span>Họ và tên học sinh *</span>
                <span className="text-xs text-ink-muted font-normal">
                  Hiển thị trên bảng xếp hạng và bài thi
                </span>
              </label>
              <div className="relative">
                <input
                  id="student-full-name"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Nhập họ và tên của bạn (ví dụ: Nguyễn Văn A)"
                  required
                  maxLength={60}
                  className="w-full pl-4 pr-10 py-3 rounded-xl bg-surface border border-line-strong text-ink text-sm focus:outline-none focus:border-accent transition-colors"
                />
                <User className="w-4 h-4 text-ink-muted absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>

            <div className="space-y-2">
              <label
                htmlFor="student-email"
                className="text-sm font-semibold text-ink flex flex-wrap items-center justify-between gap-1"
              >
                <span>Địa chỉ Gmail đăng nhập</span>
                <span className="text-xs text-success-ink flex items-center gap-1 font-semibold">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" /> Đã liên kết &amp; bảo mật
                </span>
              </label>
              <div className="relative">
                <input
                  id="student-email"
                  type="email"
                  value={currentUser?.email || ""}
                  disabled
                  className="w-full pl-4 pr-10 py-3 rounded-xl bg-subtle border border-line text-ink-muted text-sm cursor-not-allowed"
                />
                <Mail className="w-4 h-4 text-ink-muted absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
              <p className="text-xs text-ink-muted">
                Email được liên kết cố định với Google OAuth / Mã OTP để bảo vệ tài khoản và lịch sử
                bài thi.
              </p>
            </div>

            <div className="space-y-3 pt-2">
              <div className="text-sm font-semibold text-ink flex items-center gap-1.5">
                <GraduationCap className="w-4 h-4 text-accent shrink-0" />
                Khối lớp học tập trọng tâm
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {GRADE_OPTIONS.map((opt) => {
                  const isSelected = grade === opt.grade;
                  return (
                    <button
                      key={opt.grade}
                      type="button"
                      onClick={() => setGrade(opt.grade)}
                      className={`p-3.5 rounded-2xl text-left border transition-colors cursor-pointer ${
                        isSelected
                          ? "bg-accent-soft border-accent text-ink"
                          : "bg-subtle border-line text-ink-secondary hover:border-line-strong"
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span
                          className={`text-sm font-semibold ${
                            isSelected ? "text-accent-ink" : "text-ink"
                          }`}
                        >
                          {opt.label}
                        </span>
                        {isSelected && <CheckCircle2 className="w-4 h-4 text-accent shrink-0" />}
                      </div>
                      <p className="text-xs leading-snug text-ink-secondary line-clamp-2">
                        {opt.desc}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-3 pt-2">
              <div className="text-sm font-semibold text-ink flex items-center gap-1.5">
                <BookOpen className="w-4 h-4 text-accent shrink-0" />
                Bộ sách giáo khoa trọng tâm (GDPT 2018)
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {TEXTBOOK_OPTIONS.map((book) => {
                  const isSelected = textbookSeries === book.code;
                  return (
                    <button
                      key={book.code}
                      type="button"
                      onClick={() => setTextbookSeries(book.code)}
                      className={`p-3.5 rounded-2xl text-left border transition-colors cursor-pointer ${
                        isSelected
                          ? "bg-accent-soft border-accent text-ink"
                          : "bg-subtle border-line text-ink-secondary hover:border-line-strong"
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span
                          className={`text-sm font-semibold ${
                            isSelected ? "text-accent-ink" : "text-ink"
                          }`}
                        >
                          {book.name}
                        </span>
                        {isSelected && <CheckCircle2 className="w-4 h-4 text-accent shrink-0" />}
                      </div>
                      <span
                        className={`inline-block px-2 py-0.5 rounded-md border text-[11px] font-code font-semibold mb-1.5 ${book.badgeColor}`}
                      >
                        {book.code}
                      </span>
                      <p className="text-xs leading-snug text-ink-secondary">{book.desc}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-4 border-t border-line space-y-4">
              <h3 className="text-sm font-semibold text-ink flex items-center gap-1.5">
                <School className="w-4 h-4 text-accent shrink-0" />
                Thông tin trường học &amp; liên hệ
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="student-province"
                    className="text-sm font-medium text-ink flex items-center gap-1.5"
                  >
                    <MapPin className="w-3.5 h-3.5 text-ink-muted shrink-0" />
                    Tỉnh / Thành phố
                  </label>
                  <select
                    id="student-province"
                    value={province}
                    onChange={(e) => setProvince(e.target.value)}
                    className="h-11 w-full px-3.5 rounded-xl bg-surface border border-line-strong text-sm text-ink focus:outline-none focus:border-accent transition-colors"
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
                  <label
                    htmlFor="student-phone"
                    className="text-sm font-medium text-ink flex items-center gap-1.5"
                  >
                    <Phone className="w-3.5 h-3.5 text-ink-muted shrink-0" />
                    Số điện thoại liên hệ
                  </label>
                  <input
                    id="student-phone"
                    type="text"
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                    placeholder="Ví dụ: 0987 654 321"
                    className="h-11 w-full px-3.5 rounded-xl bg-surface border border-line-strong text-sm text-ink focus:outline-none focus:border-accent transition-colors"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="student-school"
                  className="text-sm font-medium text-ink flex items-center gap-1.5"
                >
                  <Building className="w-3.5 h-3.5 text-ink-muted shrink-0" />
                  Trường THPT đang theo học
                </label>
                <input
                  id="student-school"
                  type="text"
                  value={school}
                  onChange={(e) => setSchool(e.target.value)}
                  placeholder="Ví dụ: THPT Chuyên Lê Hồng Phong, THPT Kim Liên..."
                  className="h-11 w-full px-3.5 rounded-xl bg-surface border border-line-strong text-sm text-ink focus:outline-none focus:border-accent transition-colors"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="student-bio"
                  className="text-sm font-medium text-ink flex items-center gap-1.5"
                >
                  <Target className="w-3.5 h-3.5 text-ink-muted shrink-0" />
                  Mục tiêu điểm số &amp; giới thiệu
                </label>
                <textarea
                  id="student-bio"
                  rows={2}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Ví dụ: Mục tiêu 9+ môn Hóa trong kỳ thi Tốt nghiệp THPT 2025..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-line-strong text-sm text-ink focus:outline-none focus:border-accent transition-colors"
                />
              </div>
            </div>

            <div className="pt-4 border-t border-line flex items-center justify-end">
              <button type="submit" disabled={saving} className="btn-primary text-sm">
                {saving ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                    <span>Đang lưu thông tin...</span>
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4 shrink-0" />
                    <span>Lưu thay đổi</span>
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
