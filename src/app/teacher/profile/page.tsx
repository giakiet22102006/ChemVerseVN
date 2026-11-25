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
  Phone,
  MapPin,
  Building,
  FileText,
  FileCheck2,
  Users,
} from "lucide-react";
import { useSessionGuard } from "@/components/security/SessionGuardProvider";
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
  const { logout } = useSessionGuard();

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
    } catch (err: any) {
      setError(err?.message || "Lỗi kết nối máy chủ.");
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
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-20 text-center text-slate-400">
        <RefreshCw className="w-8 h-8 text-purple-400 animate-spin mx-auto mb-3" />
        <p className="text-sm">Đang tải hồ sơ giảng dạy của Giáo viên...</p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <div className="p-4 rounded-2xl bg-rose-500/15 border border-rose-500/40 text-rose-300 text-sm">
          {error || "Lỗi tải thông tin."}
        </div>
        <button
          onClick={fetchProfile}
          className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs transition"
        >
          Thử Lại
        </button>
      </div>
    );
  }

  const u = data.user;

  return (
    <main className="min-h-screen bg-[#070B14] text-slate-100 px-4 pt-4 sm:px-6 sm:pt-6 lg:px-8 lg:pt-8 pb-24 space-y-8 max-w-6xl mx-auto overflow-x-hidden">
      {/* 1. Header Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-purple-950/60 via-slate-900 to-indigo-950/50 border border-purple-500/30 p-6 sm:p-8 shadow-2xl">
        <div className="absolute top-0 right-0 w-80 h-80 bg-purple-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="flex items-center gap-4 min-w-0">
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-3xl bg-gradient-to-br from-purple-500 to-indigo-600 flex items-center justify-center text-white text-2xl font-black shadow-xl shadow-purple-500/20 shrink-0">
              {u.fullName?.charAt(0) || "GV"}
            </div>
            <div className="space-y-1 min-w-0">
              <div className="inline-flex items-center gap-2 px-3 py-0.5 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/40 text-xs font-bold">
                <GraduationCap className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                <span>Giáo Viên Hóa Học THPT</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-black text-white break-words">{u.fullName}</h1>
              <p className="text-xs text-slate-300 flex items-center gap-2 flex-wrap">
                <span className="text-purple-300 font-mono break-all">{u.email}</span>
                {u.school && <span>• {u.school}</span>}
                {u.province && <span>• {u.province}</span>}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto shrink-0">
            <Link
              href="/teacher/dashboard"
              className="h-10 px-4 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs shadow-lg shadow-purple-600/20 transition inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <BookOpen className="w-4 h-4 shrink-0" />
              <span>Bảng Điều Khiển GV</span>
            </Link>
            <Link
              href="/teacher/classrooms"
              className="h-10 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-semibold text-xs transition inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Users className="w-4 h-4 text-purple-400 shrink-0" />
              <span>Lớp Học</span>
            </Link>
          </div>
        </div>
      </div>

      {/* 2. Three Metric Highlights */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-5 rounded-2xl bg-slate-900/90 border border-purple-500/30 flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-purple-500/15 border border-purple-500/40 flex items-center justify-center text-purple-400 shrink-0">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <div className="text-[11px] text-slate-400 uppercase font-semibold">Lớp Học Phụ Trách</div>
            <div className="text-2xl font-black text-white">{data.stats.classroomsCount} Lớp</div>
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-slate-900/90 border border-teal-500/30 flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-teal-500/15 border border-teal-500/40 flex items-center justify-center text-teal-400 shrink-0">
            <FileText className="w-6 h-6" />
          </div>
          <div>
            <div className="text-[11px] text-slate-400 uppercase font-semibold">Đề Thi Đã Biên Soạn</div>
            <div className="text-2xl font-black text-white">{data.stats.examsCount} Đề</div>
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-slate-900/90 border border-amber-500/30 flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-amber-500/15 border border-amber-500/40 flex items-center justify-center text-amber-400 shrink-0">
            <FileCheck2 className="w-6 h-6" />
          </div>
          <div>
            <div className="text-[11px] text-slate-400 uppercase font-semibold">Bài Nộp Của Học Sinh</div>
            <div className="text-2xl font-black text-white">{data.stats.submissionsCount} Lượt nộp</div>
          </div>
        </div>
      </div>

      {/* 3. Main Form: Thông tin tài khoản & Tỉnh thành, Trường học */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 min-w-0 rounded-3xl bg-slate-900/90 border border-slate-800 p-6 sm:p-7 space-y-6 shadow-xl">
          <div className="pb-4 border-b border-slate-800 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <IdCard className="w-5 h-5 text-purple-400" />
                <span>Thông Tin Hồ Sơ Cá Nhân &amp; Đơn Vị Công Tác</span>
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                Cập nhật đầy đủ họ tên, tỉnh thành và trường học để học sinh dễ dàng nhận diện lớp học của thầy/cô.
              </p>
            </div>
          </div>

          {saveSuccess && (
            <div className="p-3.5 rounded-2xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-xs font-semibold flex items-center gap-2 animate-in fade-in">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{saveSuccess}</span>
            </div>
          )}

          {saveError && (
            <div className="p-3.5 rounded-2xl bg-rose-500/15 border border-rose-500/40 text-rose-300 text-xs font-semibold flex items-center gap-2 animate-in fade-in">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{saveError}</span>
            </div>
          )}

          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Họ và tên */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                  Họ và tên giáo viên <span className="text-rose-400">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Ví dụ: Thầy Nguyễn Văn An"
                  className="w-full h-11 px-3.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-purple-500 transition"
                />
              </div>

              {/* Email (Chỉ đọc) */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  Email tài khoản (Google OAuth / Gmail)
                </label>
                <input
                  type="email"
                  disabled
                  value={u.email}
                  className="w-full h-11 px-3.5 rounded-xl bg-slate-950/60 border border-slate-800/80 text-sm text-slate-400 cursor-not-allowed"
                />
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
                  placeholder="Ví dụ: 0912 345 678"
                  className="w-full h-11 px-3.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-purple-500 transition"
                />
              </div>

              {/* Tỉnh / Thành phố */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                  Tỉnh / Thành phố công tác
                </label>
                <select
                  value={province}
                  onChange={(e) => setProvince(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-purple-500 transition"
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
              <label className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                <Building className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                Trường THPT / Đơn vị giảng dạy
              </label>
              <input
                type="text"
                value={school}
                onChange={(e) => setSchool(e.target.value)}
                placeholder="Ví dụ: THPT Chuyên Lê Hồng Phong, THPT Chu Văn An..."
                className="w-full h-11 px-3.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-purple-500 transition"
              />
            </div>

            {/* Giới thiệu / Lời nhắn nhủ */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                Giới thiệu bản thân &amp; Phương pháp giảng dạy
              </label>
              <textarea
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Ví dụ: Giáo viên Hóa học 10 năm kinh nghiệm luyện thi tốt nghiệp THPT, hướng dẫn học sinh làm chủ 4 định luật bảo toàn..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-purple-500 transition"
              />
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                disabled={saving}
                className="h-11 px-6 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-bold text-sm shadow-lg shadow-purple-600/30 transition inline-flex items-center gap-2 cursor-pointer disabled:opacity-50 whitespace-nowrap"
              >
                {saving ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Đang lưu...</span>
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    <span>Lưu Cập Nhật Hồ Sơ</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>

        {/* 4. Security & Active Session Box */}
        <div className="space-y-4 min-w-0">
          <div className="p-6 rounded-3xl bg-slate-900/90 border border-slate-800 space-y-4 shadow-xl">
            <div className="flex items-center gap-2 text-white font-bold text-sm pb-3 border-b border-slate-800">
              <ShieldCheck className="w-5 h-5 text-emerald-400" />
              <span>Bảo Mật 1 Thiết Bị Duy Nhất</span>
            </div>

            <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-300 space-y-1 leading-relaxed">
              <p className="font-bold flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                Phiên đăng nhập đang an toàn
              </p>
              <p className="text-[11px] text-slate-300">
                Hệ thống tự động khóa phiên khi có thiết bị khác đăng nhập cùng lúc nhằm bảo vệ đề thi và dữ liệu điểm số của lớp học.
              </p>
            </div>

            <div className="space-y-2 text-xs font-mono text-slate-300">
              <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                <span className="text-slate-400">Trạng thái:</span>
                <span className="text-emerald-400 font-bold">Hoạt động</span>
              </div>
              <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                <span className="text-slate-400">Đăng ký ngày:</span>
                <span>{new Date(u.createdAt).toLocaleDateString("vi-VN")}</span>
              </div>
            </div>

            <div className="pt-2">
              <Link
                href="/auth/forgot-password"
                className="w-full h-11 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-bold text-xs transition inline-flex items-center justify-center gap-2 whitespace-nowrap"
              >
                <KeyRound className="w-4 h-4 text-purple-400 shrink-0" />
                <span>Đổi Mật Khẩu (Mã OTP Gmail)</span>
              </Link>
            </div>
          </div>

          {/* Lịch sử phiên đăng nhập gần nhất */}
          <div className="p-6 rounded-3xl bg-slate-900/90 border border-slate-800 space-y-3 shadow-xl">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-2">
              <Clock className="w-4 h-4 text-purple-400 shrink-0" />
              <span>Lịch sử phiên đăng nhập</span>
            </h3>

            <div className="space-y-2">
              {data.recentSessions.slice(0, 4).map((s) => (
                <div
                  key={s.id}
                  className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs flex items-center justify-between gap-2.5"
                >
                  <div className="space-y-0.5 min-w-0">
                    <div className="font-semibold text-white flex items-center gap-1.5 min-w-0">
                      <Laptop className="w-3 h-3 text-slate-400 shrink-0" />
                      <span className="truncate">{s.browser} • {s.os}</span>
                    </div>
                    <div className="text-[10px] text-slate-500 font-mono truncate">IP: {s.ipAddress}</div>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="text-[10px] text-slate-400 font-mono block whitespace-nowrap">
                      {new Date(s.loginAt).toLocaleDateString("vi-VN")}
                    </span>
                    <span
                      className={`text-[10px] font-semibold whitespace-nowrap inline-block ${
                        s.status === "ACTIVE"
                          ? "text-emerald-400"
                          : s.status === "REVOKED_BY_NEW_DEVICE"
                          ? "text-amber-400"
                          : "text-slate-400"
                      }`}
                    >
                      {s.status === "ACTIVE"
                        ? "Đang hoạt động"
                        : s.status === "REVOKED_BY_NEW_DEVICE"
                        ? "Thu hồi (Thiết bị mới)"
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
