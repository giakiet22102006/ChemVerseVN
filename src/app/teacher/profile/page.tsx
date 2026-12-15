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
  Save,
  CheckCircle2,
  AlertCircle,
  Clock,
  Laptop,
  Sparkles,
  IdCard,
  RefreshCw,
  Phone,
  MapPin,
  Building,
  FileText,
  FileCheck2,
  Users,
} from "lucide-react";
import { VIETNAM_PROVINCES } from "@/lib/provinces";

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

interface TeacherProfileData {
  user: {
    id: string;
    email: string;
    fullName: string;
    role: string;
    phoneNumber?: string | null;
    province?: string | null;
    school?: string | null;
    bio?: string | null;
    isEmailVerified: boolean;
    createdAt: string;
    activeSessionId?: string | null;
    activeDeviceFingerprint?: string | null;
  };
  stats: {
    classroomsCount: number;
    examsCount: number;
    submissionsCount: number;
  };
  recentSessions: SessionLogItem[];
}

export default function TeacherProfilePage() {
  const [data, setData] = useState<TeacherProfileData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Form edit state
  const [fullName, setFullName] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [province, setProvince] = useState("");
  const [school, setSchool] = useState("");
  const [bio, setBio] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  const fetchProfile = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await fetch("/api/teacher/profile", { cache: "no-store" });
      const json = await res.json();
      if (json.ok && json.user) {
        setData(json);
        setFullName(json.user.fullName || "");
        setPhoneNumber(json.user.phoneNumber || "");
        setProvince(json.user.province || "");
        setSchool(json.user.school || "");
        setBio(json.user.bio || "");
      } else {
        setError(json.error || "Không thể tải hồ sơ giáo viên.");
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Lỗi kết nối máy chủ.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, []);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSaveSuccess(null);
    setSaveError(null);

    try {
      const res = await fetch("/api/teacher/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          phoneNumber,
          province,
          school,
          bio,
        }),
      });
      const json = await res.json();
      if (json.ok) {
        setSaveSuccess("Đã lưu thông tin hồ sơ giáo viên thành công!");
        if (data) {
          setData({
            ...data,
            user: {
              ...data.user,
              fullName,
              phoneNumber,
              province,
              school,
              bio,
            },
          });
        }
        setTimeout(() => setSaveSuccess(null), 4000);
      } else {
        setSaveError(json.error || "Không thể cập nhật hồ sơ.");
      }
    } catch {
      setSaveError("Lỗi kết nối khi lưu thông tin.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-20 text-center text-ink-muted">
        <RefreshCw className="w-7 h-7 text-accent animate-spin mx-auto mb-3" />
        <p className="text-sm">Đang tải hồ sơ giảng dạy của giáo viên...</p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <div className="p-4 rounded-2xl bg-phenol-soft border border-phenol/30 text-phenol-ink text-sm font-medium">
          {error || "Lỗi tải thông tin."}
        </div>
        <button
          type="button"
          onClick={fetchProfile}
          className="btn-secondary"
        >
          Thử lại
        </button>
      </div>
    );
  }

  const u = data.user;

  return (
    <main className="px-4 pt-6 sm:px-6 sm:pt-8 lg:px-8 pb-24 space-y-8 max-w-6xl mx-auto overflow-x-hidden">
      {/* 1. Header Banner */}
      <section className="surface-card p-6 sm:p-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="flex items-center gap-4 min-w-0">
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-accent-soft border border-accent/30 flex flex-col items-center justify-center text-accent-ink font-display shrink-0">
              <span className="text-[10px] font-semibold leading-none opacity-75">GV</span>
              <span className="text-2xl sm:text-3xl font-bold leading-tight">
                {u.fullName?.charAt(0)?.toUpperCase() || "G"}
              </span>
            </div>
            <div className="space-y-1.5 min-w-0">
              <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-accent-soft text-accent-ink border border-accent/20 text-xs font-semibold">
                <GraduationCap className="w-3.5 h-3.5 shrink-0" />
                <span>Giáo viên Hóa học THPT</span>
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-ink break-words">
                {u.fullName}
              </h1>
              <p className="text-sm text-ink-secondary flex items-center gap-2 flex-wrap">
                <span className="text-accent-ink font-code text-xs break-all">{u.email}</span>
                {u.school && <span>· {u.school}</span>}
                {u.province && <span>· {u.province}</span>}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto shrink-0">
            <Link href="/teacher/dashboard" className="btn-primary !min-h-10 !py-2 !px-4 text-sm">
              <BookOpen className="w-4 h-4 shrink-0" />
              <span>Bảng điều khiển</span>
            </Link>
            <Link href="/teacher/classrooms" className="btn-secondary !min-h-10 !py-2 !px-4 text-sm">
              <Users className="w-4 h-4 text-ink-muted shrink-0" />
              <span>Lớp học</span>
            </Link>
          </div>
        </div>
      </section>

      {/* 2. Three Metric Highlights */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="surface-card p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-accent-soft border border-accent/20 flex items-center justify-center text-accent-ink shrink-0">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs text-ink-secondary font-medium">Lớp học phụ trách</div>
            <div className="font-display text-2xl font-bold text-ink tabular-nums">
              {data.stats.classroomsCount} lớp
            </div>
          </div>
        </div>

        <div className="surface-card p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-copper-soft border border-copper/30 flex items-center justify-center text-copper-ink shrink-0">
            <FileText className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs text-ink-secondary font-medium">Đề thi đã biên soạn</div>
            <div className="font-display text-2xl font-bold text-ink tabular-nums">
              {data.stats.examsCount} đề
            </div>
          </div>
        </div>

        <div className="surface-card p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-sodium-soft border border-sodium/30 flex items-center justify-center text-sodium-ink shrink-0">
            <FileCheck2 className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs text-ink-secondary font-medium">Bài nộp của học sinh</div>
            <div className="font-display text-2xl font-bold text-ink tabular-nums">
              {data.stats.submissionsCount} lượt nộp
            </div>
          </div>
        </div>
      </div>

      {/* 3. Main Form: Thông tin tài khoản & Tỉnh thành, Trường học */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        <div className="lg:col-span-2 min-w-0 surface-card p-6 sm:p-7 space-y-6">
          <div className="pb-4 border-b border-line">
            <h2 className="font-display text-lg font-bold text-ink flex items-center gap-2">
              <IdCard className="w-5 h-5 text-accent shrink-0" />
              <span>Thông tin hồ sơ cá nhân và đơn vị công tác</span>
            </h2>
            <p className="text-sm text-ink-secondary mt-1">
              Cập nhật đầy đủ họ tên, tỉnh thành và trường học để học sinh dễ dàng nhận diện lớp học của thầy/cô.
            </p>
          </div>

          {saveSuccess && (
            <div className="p-3.5 rounded-2xl bg-success-soft border border-success/30 text-success-ink text-sm font-medium flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{saveSuccess}</span>
            </div>
          )}

          {saveError && (
            <div className="p-3.5 rounded-2xl bg-phenol-soft border border-phenol/30 text-phenol-ink text-sm font-medium flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{saveError}</span>
            </div>
          )}

          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Họ và tên */}
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-ink flex items-center gap-1.5">
                  <User className="w-4 h-4 text-ink-muted shrink-0" />
                  Họ và tên giáo viên <span className="text-phenol">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Ví dụ: Thầy Nguyễn Văn An"
                  className="w-full h-11 px-3.5 rounded-xl bg-surface border border-line-strong text-sm text-ink placeholder:text-ink-muted focus:outline-none focus:border-accent transition-colors"
                />
              </div>

              {/* Email (Chỉ đọc) */}
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-ink flex items-center gap-1.5">
                  <Mail className="w-4 h-4 text-ink-muted shrink-0" />
                  Email tài khoản (Google OAuth / Gmail)
                </label>
                <input
                  type="email"
                  disabled
                  value={u.email}
                  className="w-full h-11 px-3.5 rounded-xl bg-subtle border border-line text-sm text-ink-muted cursor-not-allowed"
                />
              </div>

              {/* Số điện thoại */}
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-ink flex items-center gap-1.5">
                  <Phone className="w-4 h-4 text-ink-muted shrink-0" />
                  Số điện thoại liên hệ
                </label>
                <input
                  type="text"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  placeholder="Ví dụ: 0912 345 678"
                  className="w-full h-11 px-3.5 rounded-xl bg-surface border border-line-strong text-sm text-ink placeholder:text-ink-muted tabular-nums focus:outline-none focus:border-accent transition-colors"
                />
              </div>

              {/* Tỉnh / Thành phố */}
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-ink flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-ink-muted shrink-0" />
                  Tỉnh / Thành phố công tác
                </label>
                <select
                  value={province}
                  onChange={(e) => setProvince(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-xl bg-surface border border-line-strong text-sm text-ink focus:outline-none focus:border-accent transition-colors"
                >
                  <option value="">-- Chọn Tỉnh / Thành phố --</option>
                  {VIETNAM_PROVINCES.map((prov) => (
                    <option key={prov} value={prov}>
                      {prov}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Trường học / Đơn vị công tác */}
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-ink flex items-center gap-1.5">
                <Building className="w-4 h-4 text-ink-muted shrink-0" />
                Trường THPT / Đơn vị giảng dạy
              </label>
              <input
                type="text"
                value={school}
                onChange={(e) => setSchool(e.target.value)}
                placeholder="Ví dụ: THPT Chuyên Lê Hồng Phong, THPT Chu Văn An..."
                className="w-full h-11 px-3.5 rounded-xl bg-surface border border-line-strong text-sm text-ink placeholder:text-ink-muted focus:outline-none focus:border-accent transition-colors"
              />
            </div>

            {/* Giới thiệu / Lời nhắn nhủ */}
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-ink flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-ink-muted shrink-0" />
                Giới thiệu bản thân và phương pháp giảng dạy
              </label>
              <textarea
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Ví dụ: Giáo viên Hóa học 10 năm kinh nghiệm luyện thi tốt nghiệp THPT, hướng dẫn học sinh làm chủ 4 định luật bảo toàn..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-line-strong text-sm text-ink placeholder:text-ink-muted focus:outline-none focus:border-accent transition-colors"
              />
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                disabled={saving}
                className="btn-primary"
              >
                {saving ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Đang lưu...</span>
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    <span>Lưu cập nhật hồ sơ</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>

        {/* 4. Security & Active Session Box */}
        <div className="space-y-4 min-w-0">
          <div className="surface-card p-6 space-y-4">
            <div className="flex items-center gap-2 text-ink font-display font-bold text-base pb-3 border-b border-line">
              <ShieldCheck className="w-5 h-5 text-success shrink-0" />
              <span>Bảo mật một thiết bị duy nhất</span>
            </div>

            <div className="p-3.5 rounded-2xl bg-success-soft border border-success/30 text-sm text-success-ink space-y-1 leading-relaxed">
              <p className="font-semibold flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                Phiên đăng nhập đang an toàn
              </p>
              <p className="text-xs text-ink-secondary">
                Hệ thống tự động khóa phiên khi có thiết bị khác đăng nhập cùng lúc nhằm bảo vệ đề thi và dữ liệu điểm số của lớp học.
              </p>
            </div>

            <div className="space-y-2 text-sm">
              <div className="flex items-center justify-between p-3 rounded-xl bg-subtle border border-line">
                <span className="text-ink-secondary">Trạng thái</span>
                <span className="text-success-ink font-semibold">Hoạt động</span>
              </div>
              <div className="flex items-center justify-between p-3 rounded-xl bg-subtle border border-line">
                <span className="text-ink-secondary">Đăng ký ngày</span>
                <span className="text-ink font-medium tabular-nums">
                  {new Date(u.createdAt).toLocaleDateString("vi-VN")}
                </span>
              </div>
            </div>

            <div className="pt-1">
              <Link
                href="/auth/forgot-password"
                className="btn-secondary w-full text-sm"
              >
                <KeyRound className="w-4 h-4 text-ink-muted shrink-0" />
                <span>Đổi mật khẩu (mã OTP Gmail)</span>
              </Link>
            </div>
          </div>

          {/* Lịch sử phiên đăng nhập gần nhất */}
          <div className="surface-card p-6 space-y-3">
            <h3 className="font-display text-sm font-bold text-ink flex items-center gap-2">
              <Clock className="w-4 h-4 text-ink-muted shrink-0" />
              <span>Lịch sử phiên đăng nhập</span>
            </h3>

            <div className="space-y-2">
              {data.recentSessions.slice(0, 4).map((s) => (
                <div
                  key={s.id}
                  className="p-3 rounded-xl bg-subtle/60 border border-line text-xs flex items-center justify-between gap-2.5"
                >
                  <div className="space-y-0.5 min-w-0">
                    <div className="font-semibold text-ink flex items-center gap-1.5 min-w-0">
                      <Laptop className="w-3.5 h-3.5 text-ink-muted shrink-0" />
                      <span className="truncate">
                        {s.browser} · {s.os}
                      </span>
                    </div>
                    <div className="text-xs text-ink-muted font-code tabular-nums truncate">
                      IP: {s.ipAddress}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="text-xs text-ink-muted tabular-nums block whitespace-nowrap">
                      {new Date(s.loginAt).toLocaleDateString("vi-VN")}
                    </span>
                    <span
                      className={`text-xs font-semibold whitespace-nowrap inline-block ${
                        s.status === "ACTIVE"
                          ? "text-success-ink"
                          : s.status === "REVOKED_BY_NEW_DEVICE"
                          ? "text-warning-ink"
                          : "text-ink-muted"
                      }`}
                    >
                      {s.status === "ACTIVE"
                        ? "Đang hoạt động"
                        : s.status === "REVOKED_BY_NEW_DEVICE"
                        ? "Thu hồi (thiết bị mới)"
                        : s.status === "LOGGED_OUT"
                        ? "Đã đăng xuất"
                        : "Đã kết thúc"}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
