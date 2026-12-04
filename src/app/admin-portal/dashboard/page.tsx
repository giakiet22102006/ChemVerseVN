"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowUpRight,
  Atom,
  BookOpen,
  CheckCircle2,
  FileCheck2,
  GraduationCap,
  Radio,
  RefreshCw,
  Shield,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  Users,
} from "lucide-react";

interface DashboardData {
  ok: boolean;
  stats: {
    users: {
      total: number;
      students: {
        total: number;
        grade10: number;
        grade11: number;
        grade12: number;
      };
      teachers: number;
      admins: number;
      verifiedEmails: number;
      unverifiedEmails: number;
      lockedUsers: number;
      activeSessions: number;
    };
    security: {
      activeSessions: number;
      revokedLast24h: number;
    };
    exams: {
      total: number;
      published: number;
      draft: number;
      aiGenerated: number;
      submissions: number;
      avgScore: number;
    };
    curriculum: {
      topics: number;
      lessons: number;
    };
  };
  recentLogs: Array<{
    id: string;
    sessionId: string;
    deviceName: string;
    browser: string;
    os: string;
    ipAddress: string;
    loginAt: string;
    status: string;
    alertSent: boolean;
    revokedByDevice: string | null;
    user: {
      fullName: string;
      email: string;
      role: string;
    };
  }>;
  recentUsers: Array<{
    id: string;
    fullName: string;
    email: string;
    role: string;
    grade: number;
    isEmailVerified: boolean;
    isLocked: boolean;
    activeSessionId: string | null;
    createdAt: string;
  }>;
}

function AdminDashboardContent() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/dashboard", { cache: "no-store" });
      const json = await res.json();
      if (json.ok) {
        setData(json);
        setLoadError(null);
      } else {
        setLoadError(json.error || "Không thể tải dữ liệu bảng điều khiển.");
      }
    } catch {
      setLoadError("Không thể kết nối máy chủ để cập nhật bảng điều khiển.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadData();
    const timer = setInterval(loadData, 6000); // Tự động làm mới mỗi 6 giây
    return () => clearInterval(timer);
  }, [loadData]);

  if (loading && !data) {
    return (
      <div className="py-24 text-center space-y-4">
        <div className="w-12 h-12 mx-auto rounded-2xl bg-[#00F5D4]/15 border border-[#00F5D4]/40 flex items-center justify-center text-[#00F5D4] animate-spin">
          <Atom className="w-6 h-6" />
        </div>
        <p className="text-sm text-slate-400">
          Đang tải dữ liệu Trung tâm Quản trị ChemVerse VN...
        </p>
      </div>
    );
  }

  const verifiedPercent = data?.stats.users.total
    ? Math.round(
        (data.stats.users.verifiedEmails / data.stats.users.total) * 100
      )
    : 0;

  return (
    <div className="space-y-8 min-w-0 overflow-x-hidden">
      {loadError && (
        <div className="p-3.5 rounded-2xl bg-red-500/10 border border-red-500/30 text-xs text-red-300 flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 shrink-0" />
          <span>{loadError}</span>
        </div>
      )}
      {/* 1. HERO BANNER CHỦ ĐẠO */}
      <section className="relative overflow-hidden rounded-3xl p-6 sm:p-8 bg-gradient-to-br from-[#0E1626] via-[#0A0F1D] to-[#160B1F] border border-slate-800 shadow-2xl">
        <div className="absolute top-0 right-0 w-96 h-96 bg-gradient-to-bl from-[#8B5CF6]/10 via-[#00F5D4]/5 to-transparent rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-wrap items-center justify-between gap-6">
          <div className="space-y-2 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-[#8B5CF6]/20 text-purple-300 border border-[#8B5CF6]/40 tracking-wider whitespace-nowrap">
                <Radio className="w-3.5 h-3.5 text-[#00F5D4] animate-pulse shrink-0" />
                BẢNG ĐIỀU KHIỂN HỆ THỐNG
              </span>
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                PHIÊN ĐĂNG NHẬP 1 THIẾT BỊ: ACTIVE
              </span>
            </div>
            <h1 className="text-2xl sm:text-4xl font-black text-white tracking-tight">
              Tổng Quan Hoạt Động &amp; Quản Trị Hệ Thống
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 max-w-2xl leading-relaxed">
              Theo dõi số liệu người dùng, tiến độ ôn thi THPT 2025 và trạng thái hoạt động của nền tảng theo chuẩn GDPT 2018.
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                setRefreshing(true);
                loadData();
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-slate-200 whitespace-nowrap shrink-0 transition cursor-pointer"
            >
              <RefreshCw
                className={`w-4 h-4 text-[#00F5D4] shrink-0 ${
                  refreshing ? "animate-spin" : ""
                }`}
              />
              <span>Cập nhật số liệu</span>
            </button>
          </div>
        </div>
      </section>

      {/* 2. CÁC THẺ THỐNG KÊ BẮT BUỘC (KPI STAT CARDS) */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-5 gap-4">
        {/* Thẻ 1: Tổng số Học sinh (kèm Khối 10, 11, 12) */}
        <div className="p-5 rounded-3xl bg-[#0B1120]/90 border border-slate-800 shadow-xl space-y-3 relative overflow-hidden group hover:border-[#00F5D4]/40 transition-colors">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-mono text-slate-400 font-bold uppercase">
              Học Sinh THPT
            </span>
            <div className="w-8 h-8 shrink-0 rounded-xl bg-[#00F5D4]/15 border border-[#00F5D4]/40 flex items-center justify-center text-[#00F5D4]">
              <GraduationCap className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl font-black text-white font-mono">
            {data?.stats.users.students.total ?? 0}
          </div>
          <div className="pt-2 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-[11px] font-mono text-slate-400">
            <span title="Khối 10" className="whitespace-nowrap">K10: <strong className="text-white">{data?.stats.users.students.grade10 ?? 0}</strong></span>
            <span title="Khối 11" className="whitespace-nowrap">K11: <strong className="text-white">{data?.stats.users.students.grade11 ?? 0}</strong></span>
            <span title="Khối 12" className="whitespace-nowrap">K12: <strong className="text-[#00F5D4]">{data?.stats.users.students.grade12 ?? 0}</strong></span>
          </div>
        </div>

        {/* Thẻ 2: Tổng số Giáo viên */}
        <div className="p-5 rounded-3xl bg-[#0B1120]/90 border border-slate-800 shadow-xl space-y-3 relative overflow-hidden group hover:border-[#8B5CF6]/40 transition-colors">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-mono text-slate-400 font-bold uppercase">
              Giáo Viên Hóa Học
            </span>
            <div className="w-8 h-8 shrink-0 rounded-xl bg-[#8B5CF6]/15 border border-[#8B5CF6]/40 flex items-center justify-center text-[#8B5CF6]">
              <UserCheck className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl font-black text-white font-mono">
            {data?.stats.users.teachers ?? 0}
          </div>
          <div className="pt-2 border-t border-slate-800/80 text-[11px] font-mono text-slate-400 flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
            <span className="whitespace-nowrap">Phân quyền GDPT 2018</span>
            <span className="text-[#8B5CF6] font-bold whitespace-nowrap">100% Phê duyệt</span>
          </div>
        </div>

        {/* Thẻ 3: Số tài khoản đã xác thực Gmail */}
        <div className="p-5 rounded-3xl bg-[#0B1120]/90 border border-slate-800 shadow-xl space-y-3 relative overflow-hidden group hover:border-emerald-500/40 transition-colors">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-mono text-slate-400 font-bold uppercase">
              Đã Xác Thực Gmail
            </span>
            <div className="w-8 h-8 shrink-0 rounded-xl bg-emerald-500/15 border border-emerald-500/40 flex items-center justify-center text-emerald-400">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl font-black text-white font-mono flex items-baseline gap-2">
            <span>{data?.stats.users.verifiedEmails ?? 0}</span>
            <span className="text-xs font-bold text-emerald-400 whitespace-nowrap">
              ({verifiedPercent}%)
            </span>
          </div>
          <div className="pt-2 border-t border-slate-800/80 text-[11px] font-mono text-slate-400 flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
            <span className="whitespace-nowrap">Chờ OTP: {data?.stats.users.unverifiedEmails ?? 0}</span>
            <span className="text-amber-400 font-semibold whitespace-nowrap">Băm SHA-256</span>
          </div>
        </div>

        {/* Thẻ 4: Phiên đăng nhập đang hoạt động */}
        <div className="p-5 rounded-3xl bg-[#0B1120]/90 border border-slate-800 shadow-xl space-y-3 relative overflow-hidden group hover:border-sky-500/40 transition-colors">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-mono text-slate-400 font-bold uppercase">
              Phiên Đang Hoạt Động
            </span>
            <div className="w-8 h-8 shrink-0 rounded-xl bg-sky-500/15 border border-sky-500/40 flex items-center justify-center text-sky-400">
              <Activity className="w-4 h-4 animate-pulse" />
            </div>
          </div>
          <div className="text-3xl font-black text-white font-mono flex items-center gap-2">
            <span>{data?.stats.security.activeSessions ?? 0}</span>
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping" />
          </div>
          <div className="pt-2 border-t border-slate-800/80 text-[11px] font-mono text-slate-400 flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
            <span className="whitespace-nowrap">Bảo vệ phiên đơn</span>
            <span className="text-sky-400 font-bold whitespace-nowrap">Thời gian thực</span>
          </div>
        </div>

        {/* Thẻ 5: Thu hồi phiên do đăng nhập mới trong 24h */}
        <div className="p-5 rounded-3xl bg-gradient-to-br from-slate-900 to-[#1F0A15] border border-[#FF2A85]/50 shadow-xl space-y-3 relative overflow-hidden group">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-mono text-[#FF2A85] font-black uppercase">
              Thu Hồi Phiên (24h)
            </span>
            <div className="w-8 h-8 shrink-0 rounded-xl bg-[#FF2A85]/20 border border-[#FF2A85]/60 flex items-center justify-center text-[#FF2A85]">
              <ShieldAlert className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl font-black text-[#FF2A85] font-mono">
            {data?.stats.security.revokedLast24h ?? 0}
          </div>
          <div className="pt-2 border-t border-[#FF2A85]/30 text-[11px] font-mono text-rose-300 flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
            <span className="whitespace-nowrap">Xung đột thiết bị</span>
            <span className="font-bold whitespace-nowrap">ĐÃ THU HỒI</span>
          </div>
        </div>
      </section>

      {/* 3. BẢNG PHÂN BỐ & CHỈ SỐ HỌC TẬP THI THỬ 2025 */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Cột 1: Thống kê Ngân hàng Đề thi 2025 */}
        <div className="p-6 rounded-3xl bg-[#0B1120]/90 border border-slate-800 space-y-4 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2 min-w-0">
              <FileCheck2 className="w-4 h-4 text-[#F59E0B] shrink-0" />
              <span>Ngân Hàng Đề Thi THPT 2025</span>
            </h2>
            <Link
              href="/admin-portal/exams"
              className="text-xs font-mono text-[#00F5D4] hover:underline flex items-center gap-1 shrink-0 whitespace-nowrap"
            >
              Quản lý <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
            </Link>
          </div>

          <div className="space-y-3 text-xs">
            <div className="flex items-center justify-between gap-2.5 p-3 rounded-2xl bg-slate-950 border border-slate-800">
              <span className="text-slate-400 min-w-0">Tổng số đề thi:</span>
              <span className="font-mono font-bold text-white text-sm shrink-0 whitespace-nowrap">
                {data?.stats.exams.total ?? 0} đề
              </span>
            </div>
            <div className="flex items-center justify-between gap-2.5 p-3 rounded-2xl bg-slate-950 border border-slate-800">
              <span className="text-slate-400 min-w-0">Đã kiểm duyệt &amp; Công khai:</span>
              <span className="font-mono font-bold text-emerald-400 shrink-0 whitespace-nowrap">
                {data?.stats.exams.published ?? 0} đề
              </span>
            </div>
            <div className="flex items-center justify-between gap-2.5 p-3 rounded-2xl bg-slate-950 border border-slate-800">
              <span className="text-slate-400 min-w-0">Số lượt học sinh nộp bài:</span>
              <span className="font-mono font-bold text-[#00F5D4] shrink-0 whitespace-nowrap">
                {data?.stats.exams.submissions ?? 0} lượt
              </span>
            </div>
            <div className="flex items-center justify-between gap-2.5 p-3 rounded-2xl bg-slate-950 border border-slate-800">
              <span className="text-slate-400 min-w-0">Điểm trung bình hệ thống:</span>
              <span className="font-mono font-black text-[#F59E0B] text-sm shrink-0 whitespace-nowrap">
                {data?.stats.exams.avgScore ?? 0} / 10.0
              </span>
            </div>
          </div>
        </div>

        {/* Cột 2: Danh mục Chương trình & Bài giảng GDPT 2018 */}
        <div className="p-6 rounded-3xl bg-[#0B1120]/90 border border-slate-800 space-y-4 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2 min-w-0">
              <BookOpen className="w-4 h-4 text-[#8B5CF6] shrink-0" />
              <span>Chương Trình Hóa Học THPT</span>
            </h2>
            <Link
              href="/teacher/lessons"
              className="text-xs font-mono text-purple-300 hover:text-[#00F5D4] hover:underline flex items-center gap-1 shrink-0 whitespace-nowrap"
            >
              3 Bộ Sách <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
            </Link>
          </div>

          <div className="space-y-3 text-xs">
            <div className="flex items-center justify-between gap-2.5 p-3 rounded-2xl bg-slate-950 border border-slate-800">
              <span className="text-slate-400 min-w-0">Tổng chuyên đề (Topics):</span>
              <span className="font-mono font-bold text-white text-sm shrink-0 whitespace-nowrap">
                {data?.stats.curriculum.topics ?? 0} chuyên đề
              </span>
            </div>
            <div className="flex items-center justify-between gap-2.5 p-3 rounded-2xl bg-slate-950 border border-slate-800">
              <span className="text-slate-400 min-w-0">Bài giảng lý thuyết (Lessons):</span>
              <span className="font-mono font-bold text-[#8B5CF6] shrink-0 whitespace-nowrap">
                {data?.stats.curriculum.lessons ?? 0} bài giảng
              </span>
            </div>
            <div className="flex items-center justify-between gap-2.5 p-3 rounded-2xl bg-slate-950 border border-slate-800">
              <span className="text-slate-400 shrink-0">Danh pháp IUPAC mới:</span>
              <span className="font-mono font-bold text-[#00F5D4] text-right break-words min-w-0">
                100% Sodium, Potassium, Ester...
              </span>
            </div>
            <div className="flex items-center justify-between gap-2.5 p-3 rounded-2xl bg-slate-950 border border-slate-800">
              <span className="text-slate-400 shrink-0">Định luật Bảo toàn:</span>
              <span className="font-mono font-bold text-[#F59E0B] text-right break-words min-w-0">
                e, Khối lượng, Mol, Điện tích
              </span>
            </div>
          </div>
        </div>

        {/* Cột 3: Tình trạng Khóa tài khoản & Lối tắt tác vụ */}
        <div className="p-6 rounded-3xl bg-[#0B1120]/90 border border-slate-800 space-y-4 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2 min-w-0">
              <Shield className="w-4 h-4 text-[#FF2A85] shrink-0" />
              <span>Kiểm Soát Rủi Ro &amp; Khẩn Cấp</span>
            </h2>
            <span className="text-xs text-rose-400 font-bold shrink-0 whitespace-nowrap">
              TRẠNG THÁI KHẨN CẤP
            </span>
          </div>

          <div className="space-y-3 text-xs">
            <div className="flex items-center justify-between gap-2.5 p-3 rounded-2xl bg-slate-950 border border-slate-800">
              <span className="text-slate-400 min-w-0">Tài khoản đang bị khóa:</span>
              <span className="font-mono font-bold text-rose-400 text-sm shrink-0 whitespace-nowrap">
                {data?.stats.users.lockedUsers ?? 0} tài khoản
              </span>
            </div>

            <div className="p-3 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-[11px] text-rose-200 leading-relaxed">
              Tài khoản bị khóa sẽ lập tức bị hủy phiên hoạt động trên toàn bộ thiết bị và phải thông qua xác thực OTP khẩn cấp để mở lại.
            </div>

            <div className="pt-1 flex flex-wrap gap-2">
              <Link
                href="/admin-portal/users?status=LOCKED"
                className="flex-1 min-w-[120px] py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-center font-bold text-xs whitespace-nowrap transition"
              >
                Xem TK Bị Khóa
              </Link>
              <Link
                href="/admin-portal/security-logs"
                className="flex-1 min-w-[120px] py-2 px-3 rounded-xl bg-[#FF2A85]/20 hover:bg-[#FF2A85]/30 border border-[#FF2A85]/40 text-[#FF2A85] text-center font-bold text-xs whitespace-nowrap transition"
              >
                Nhật Ký An Ninh
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 4. HOẠT ĐỘNG AN NINH GẦN NHẤT & PHIÊN ĐĂNG NHẬP THỜI GIAN THỰC */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Bảng Nhật ký An ninh Gần nhất (8 cols) */}
        <div className="lg:col-span-8 min-w-0 p-6 rounded-3xl bg-[#0B1120]/90 border border-slate-800 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2 min-w-0">
              <Activity className="w-4 h-4 text-[#00F5D4] shrink-0" />
              <span>Nhật Ký Phiên Đăng Nhập Gần Đây</span>
            </h2>
            <Link
              href="/admin-portal/security-logs"
              className="text-xs font-mono text-[#00F5D4] hover:underline flex items-center gap-1 shrink-0 whitespace-nowrap"
            >
              Xem tất cả <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
            </Link>
          </div>

          <div className="w-full max-w-full overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-xs">
              <thead className="text-slate-400 border-b border-slate-800/80 font-mono">
                <tr>
                  <th className="py-2.5 pr-3 whitespace-nowrap">Thời gian</th>
                  <th className="py-2.5 pr-3 whitespace-nowrap">Tài khoản</th>
                  <th className="py-2.5 pr-3 whitespace-nowrap">Thiết bị &amp; IP</th>
                  <th className="py-2.5 pr-3 whitespace-nowrap">Trạng thái</th>
                  <th className="py-2.5 text-right whitespace-nowrap">Chiếm quyền bởi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 font-sans">
                {data?.recentLogs.map((log) => (
                  <tr key={log.id} className="text-slate-300 hover:bg-slate-900/40">
                    <td className="py-3 pr-3 font-mono text-[11px] text-slate-400 whitespace-nowrap">
                      {new Date(log.loginAt).toLocaleTimeString("vi-VN", {
                        hour: "2-digit",
                        minute: "2-digit",
                        second: "2-digit",
                      })}
                    </td>
                    <td className="py-3 pr-3 min-w-0">
                      <div className="font-bold text-white text-[12px] truncate max-w-[160px]">
                        {log.user.fullName}
                      </div>
                      <div className="text-[11px] font-mono text-slate-400 truncate max-w-[160px]">
                        {log.user.email}
                      </div>
                    </td>
                    <td className="py-3 pr-3 min-w-0">
                      <div className="font-semibold text-slate-200 truncate max-w-[160px]">
                        {log.deviceName}
                      </div>
                      <div className="text-[10px] font-mono text-[#F59E0B] whitespace-nowrap">
                        {log.ipAddress}
                      </div>
                    </td>
                    <td className="py-3 pr-3 whitespace-nowrap font-mono text-[10px]">
                      {log.status === "ACTIVE" ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/40 font-bold whitespace-nowrap">
                          ● ACTIVE
                        </span>
                      ) : log.status === "REVOKED_BY_NEW_DEVICE" ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#FF2A85]/20 text-[#FF2A85] border border-[#FF2A85]/50 font-bold whitespace-nowrap">
                          ⚡ REVOKED
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full bg-slate-800 text-slate-400 border border-slate-700 whitespace-nowrap">
                          {log.status === "LOGGED_OUT" ? "Đã đăng xuất" : log.status}
                        </span>
                      )}
                    </td>
                    <td className="py-3 text-right text-[11px] text-slate-400 max-w-[150px] truncate">
                      {log.revokedByDevice || "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Bảng Người dùng mới đăng ký (4 cols) */}
        <div className="lg:col-span-4 min-w-0 p-6 rounded-3xl bg-[#0B1120]/90 border border-slate-800 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2 min-w-0">
              <Users className="w-4 h-4 text-sky-400 shrink-0" />
              <span>Tài Khoản Mới Nhất</span>
            </h2>
            <Link
              href="/admin-portal/users"
              className="text-xs font-mono text-[#00F5D4] hover:underline flex items-center gap-1 shrink-0 whitespace-nowrap"
            >
              Xem tất cả <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
            </Link>
          </div>

          <div className="space-y-3">
            {data?.recentUsers.map((u) => (
              <div
                key={u.id}
                className="p-3 rounded-2xl bg-slate-950/80 border border-slate-800/80 flex items-center justify-between gap-2.5 text-xs"
              >
                <div className="min-w-0">
                  <div className="font-bold text-white flex items-center gap-1.5 min-w-0">
                    <span className="truncate">{u.fullName}</span>
                    {u.isLocked && (
                      <span className="px-1.5 py-0.5 whitespace-nowrap shrink-0 rounded bg-rose-500/20 text-rose-400 text-[9px] font-mono">
                        LOCKED
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] font-mono text-slate-400 truncate">
                    {u.email}
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold whitespace-nowrap inline-block ${
                      u.role === "TEACHER"
                        ? "bg-purple-500/20 text-purple-300 border border-purple-500/30"
                        : u.role === "ADMIN"
                        ? "bg-rose-500/20 text-rose-300 border border-rose-500/30"
                        : "bg-[#00F5D4]/15 text-[#00F5D4] border border-[#00F5D4]/30"
                    }`}
                  >
                    {u.role === "STUDENT" ? `K${u.grade}` : u.role}
                  </span>
                  <div className="text-[10px] font-mono text-slate-400 mt-1 whitespace-nowrap">
                    {u.isEmailVerified ? (
                      <span className="text-emerald-400">✓ Gmail</span>
                    ) : (
                      <span className="text-amber-400">Chờ OTP</span>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

export default function AdminPortalDashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="py-20 text-center font-mono text-slate-400">
          Đang khởi động Admin Dashboard...
        </div>
      }
    >
      <AdminDashboardContent />
    </Suspense>
  );
}
