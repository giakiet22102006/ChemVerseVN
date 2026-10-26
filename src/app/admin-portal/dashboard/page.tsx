"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  Atom,
  Ban,
  BookOpen,
  CheckCircle2,
  FileCheck2,
  Flame,
  GraduationCap,
  KeyRound,
  Lock,
  Mail,
  Radio,
  RefreshCw,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Sparkles,
  UserCheck,
  Users,
} from "lucide-react";
import { triggerOpenSimulatedGmail } from "@/lib/client-device";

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
  const [simulationBanner, setSimulationBanner] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/dashboard", { cache: "no-store" });
      const json = await res.json();
      if (json.ok) {
        setData(json);
      }
    } catch (err) {
      console.error("Lỗi tải dashboard:", err);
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

  const handleSimulateQuick = async () => {
    setSimulationBanner("Đang kích hoạt mô phỏng thiết bị thứ 2 đăng nhập...");
    try {
      const res = await fetch("/api/admin/security/simulate-concurrent-login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          deviceName: "iPhone 16 Pro Max — Apple Safari 18.2",
          browser: "Safari Mobile 18.2",
          os: "iOS 18.2",
          ipAddress: "113.161.45.22 (TP. Hồ Chí Minh)",
        }),
      });
      const json = await res.json();
      if (json.ok) {
        setSimulationBanner(`⚡ ${json.message}`);
        setTimeout(() => {
          triggerOpenSimulatedGmail();
        }, 1200);
      } else {
        setSimulationBanner(`❌ ${json.error}`);
      }
    } catch {
      setSimulationBanner("❌ Không thể kết nối API mô phỏng.");
    }
    loadData();
  };

  if (loading && !data) {
    return (
      <div className="py-24 text-center space-y-4">
        <div className="w-12 h-12 mx-auto rounded-2xl bg-[#00F5D4]/15 border border-[#00F5D4]/40 flex items-center justify-center text-[#00F5D4] animate-spin">
          <Atom className="w-6 h-6" />
        </div>
        <p className="text-sm font-mono text-slate-400">
          Đang khởi tạo Trung tâm Điều hành An ninh ChemVerse VN (SOC)...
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
    <div className="space-y-8">
      {/* 1. HERO BANNER CHỦ ĐẠO - CHEMICAL CONTROL ROOM */}
      <section className="relative overflow-hidden rounded-3xl p-6 sm:p-8 bg-gradient-to-br from-[#0E1626] via-[#0A0F1D] to-[#160B1F] border border-slate-800 shadow-2xl">
        <div className="absolute top-0 right-0 w-96 h-96 bg-gradient-to-bl from-[#FF2A85]/10 via-[#00F5D4]/5 to-transparent rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-wrap items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-black bg-[#FF2A85]/20 text-[#FF2A85] border border-[#FF2A85]/40 tracking-wider">
                <Radio className="w-3.5 h-3.5 text-[#FF2A85] animate-pulse" />
                ADMIN COMMAND CENTER
              </span>
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-mono bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                <ShieldCheck className="w-3.5 h-3.5" />
                SINGLE-DEVICE LOCK ENFORCED
              </span>
            </div>
            <h1 className="text-2xl sm:text-4xl font-black text-white tracking-tight">
              Tổng Quan Hệ Thống &amp; Giám Sát An Ninh SOC
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 max-w-2xl leading-relaxed">
              Quản trị toàn diện tài khoản Học sinh, Giáo viên và giám sát thời gian thực phiên hoạt động đơn thiết bị theo chuẩn GDPT 2018 &amp; Cấu trúc Đề thi THPT 2025.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                setRefreshing(true);
                loadData();
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-slate-200 transition cursor-pointer"
            >
              <RefreshCw
                className={`w-4 h-4 text-[#00F5D4] ${
                  refreshing ? "animate-spin" : ""
                }`}
              />
              <span>Cập nhật số liệu</span>
            </button>

            <button
              type="button"
              onClick={handleSimulateQuick}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#FF2A85] to-rose-600 hover:brightness-110 text-xs font-black text-white shadow-lg shadow-[#FF2A85]/25 transition cursor-pointer"
              title="Kích hoạt ngay một thiết bị lạ đăng nhập để test kick-out và email cảnh báo"
            >
              <Flame className="w-4 h-4" />
              <span>Mô Phỏng Đá Phiên (Demo)</span>
            </button>
          </div>
        </div>

        {simulationBanner && (
          <div className="mt-4 p-3.5 rounded-2xl bg-[#00F5D4]/10 border border-[#00F5D4]/40 text-xs text-[#00F5D4] font-semibold flex items-center justify-between">
            <span>{simulationBanner}</span>
            <button
              type="button"
              onClick={() => setSimulationBanner(null)}
              className="text-slate-400 hover:text-white font-mono ml-3"
            >
              ✕
            </button>
          </div>
        )}
      </section>

      {/* 2. CÁC THẺ THỐNG KÊ BẮT BUỘC (KPI STAT CARDS) */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {/* Thẻ 1: Tổng số Học sinh (kèm Khối 10, 11, 12) */}
        <div className="p-5 rounded-3xl bg-[#0B1120]/90 border border-slate-800 shadow-xl space-y-3 relative overflow-hidden group hover:border-[#00F5D4]/40 transition-colors">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono text-slate-400 font-bold uppercase">
              Học Sinh THPT
            </span>
            <div className="w-8 h-8 rounded-xl bg-[#00F5D4]/15 border border-[#00F5D4]/40 flex items-center justify-center text-[#00F5D4]">
              <GraduationCap className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl font-black text-white font-mono">
            {data?.stats.users.students.total ?? 0}
          </div>
          <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-[11px] font-mono text-slate-400">
            <span title="Khối 10">K10: <strong className="text-white">{data?.stats.users.students.grade10 ?? 0}</strong></span>
            <span title="Khối 11">K11: <strong className="text-white">{data?.stats.users.students.grade11 ?? 0}</strong></span>
            <span title="Khối 12">K12: <strong className="text-[#00F5D4]">{data?.stats.users.students.grade12 ?? 0}</strong></span>
          </div>
        </div>

        {/* Thẻ 2: Tổng số Giáo viên */}
        <div className="p-5 rounded-3xl bg-[#0B1120]/90 border border-slate-800 shadow-xl space-y-3 relative overflow-hidden group hover:border-[#8B5CF6]/40 transition-colors">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono text-slate-400 font-bold uppercase">
              Giáo Viên Hóa Học
            </span>
            <div className="w-8 h-8 rounded-xl bg-[#8B5CF6]/15 border border-[#8B5CF6]/40 flex items-center justify-center text-[#8B5CF6]">
              <UserCheck className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl font-black text-white font-mono">
            {data?.stats.users.teachers ?? 0}
          </div>
          <div className="pt-2 border-t border-slate-800/80 text-[11px] font-mono text-slate-400 flex items-center justify-between">
            <span>Phân quyền GDPT 2018</span>
            <span className="text-[#8B5CF6] font-bold">100% Phê duyệt</span>
          </div>
        </div>

        {/* Thẻ 3: Số tài khoản đã xác thực Gmail */}
        <div className="p-5 rounded-3xl bg-[#0B1120]/90 border border-slate-800 shadow-xl space-y-3 relative overflow-hidden group hover:border-emerald-500/40 transition-colors">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono text-slate-400 font-bold uppercase">
              Đã Xác Thực Gmail
            </span>
            <div className="w-8 h-8 rounded-xl bg-emerald-500/15 border border-emerald-500/40 flex items-center justify-center text-emerald-400">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl font-black text-white font-mono flex items-baseline gap-2">
            <span>{data?.stats.users.verifiedEmails ?? 0}</span>
            <span className="text-xs font-bold text-emerald-400">
              ({verifiedPercent}%)
            </span>
          </div>
          <div className="pt-2 border-t border-slate-800/80 text-[11px] font-mono text-slate-400 flex items-center justify-between">
            <span>Chờ OTP: {data?.stats.users.unverifiedEmails ?? 0}</span>
            <span className="text-amber-400 font-semibold">Băm SHA-256</span>
          </div>
        </div>

        {/* Thẻ 4: Phiên đăng nhập đang hoạt động (Active Single-Sessions) */}
        <div className="p-5 rounded-3xl bg-[#0B1120]/90 border border-slate-800 shadow-xl space-y-3 relative overflow-hidden group hover:border-sky-500/40 transition-colors">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono text-slate-400 font-bold uppercase">
              Active Single-Sessions
            </span>
            <div className="w-8 h-8 rounded-xl bg-sky-500/15 border border-sky-500/40 flex items-center justify-center text-sky-400">
              <Activity className="w-4 h-4 animate-pulse" />
            </div>
          </div>
          <div className="text-3xl font-black text-white font-mono flex items-center gap-2">
            <span>{data?.stats.security.activeSessions ?? 0}</span>
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping" />
          </div>
          <div className="pt-2 border-t border-slate-800/80 text-[11px] font-mono text-slate-400 flex items-center justify-between">
            <span>Khóa 1 Thiết Bị</span>
            <span className="text-sky-400 font-bold">Heartbeat 3s</span>
          </div>
        </div>

        {/* Thẻ 5: Cảnh báo đăng nhập đa thiết bị 24h qua (REVOKED_BY_NEW_DEVICE) */}
        <div className="p-5 rounded-3xl bg-gradient-to-br from-slate-900 to-[#1F0A15] border border-[#FF2A85]/50 shadow-xl space-y-3 relative overflow-hidden group">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono text-[#FF2A85] font-black uppercase">
              Đá Thiết Bị (24h)
            </span>
            <div className="w-8 h-8 rounded-xl bg-[#FF2A85]/20 border border-[#FF2A85]/60 flex items-center justify-center text-[#FF2A85]">
              <ShieldAlert className="w-4 h-4 animate-bounce" />
            </div>
          </div>
          <div className="text-3xl font-black text-[#FF2A85] font-mono">
            {data?.stats.security.revokedLast24h ?? 0}
          </div>
          <div className="pt-2 border-t border-[#FF2A85]/30 text-[11px] font-mono text-rose-300 flex items-center justify-between">
            <span>Xung đột phiên</span>
            <span className="font-bold underline">REVOKED</span>
          </div>
        </div>
      </section>

      {/* 3. BẢNG PHÂN BỐ & CHỈ SỐ HỌC TẬP THI THỬ 2025 */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Cột 1: Thống kê Ngân hàng Đề thi 2025 */}
        <div className="p-6 rounded-3xl bg-[#0B1120]/90 border border-slate-800 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
              <FileCheck2 className="w-4 h-4 text-[#F59E0B]" />
              Ngân Hàng Đề Thi THPT 2025
            </h2>
            <Link
              href="/admin-portal/exams"
              className="text-xs font-mono text-[#00F5D4] hover:underline flex items-center gap-1"
            >
              Quản lý <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="space-y-3 text-xs">
            <div className="flex items-center justify-between p-3 rounded-2xl bg-slate-950 border border-slate-800">
              <span className="text-slate-400">Tổng số đề thi:</span>
              <span className="font-mono font-bold text-white text-sm">
                {data?.stats.exams.total ?? 0} đề
              </span>
            </div>
            <div className="flex items-center justify-between p-3 rounded-2xl bg-slate-950 border border-slate-800">
              <span className="text-slate-400">Đã kiểm duyệt &amp; Công khai:</span>
              <span className="font-mono font-bold text-emerald-400">
                {data?.stats.exams.published ?? 0} đề
              </span>
            </div>
            <div className="flex items-center justify-between p-3 rounded-2xl bg-slate-950 border border-slate-800">
              <span className="text-slate-400">Số lượt học sinh nộp bài:</span>
              <span className="font-mono font-bold text-[#00F5D4]">
                {data?.stats.exams.submissions ?? 0} lượt
              </span>
            </div>
            <div className="flex items-center justify-between p-3 rounded-2xl bg-slate-950 border border-slate-800">
              <span className="text-slate-400">Điểm trung bình hệ thống:</span>
              <span className="font-mono font-black text-[#F59E0B] text-sm">
                {data?.stats.exams.avgScore ?? 0} / 10.0
              </span>
            </div>
          </div>
        </div>

        {/* Cột 2: Danh mục Chương trình & Bài giảng GDPT 2018 */}
        <div className="p-6 rounded-3xl bg-[#0B1120]/90 border border-slate-800 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-[#8B5CF6]" />
              Chương Trình Hóa Học THPT
            </h2>
            <span className="text-xs font-mono text-purple-400">
              3 Bộ Sách
            </span>
          </div>

          <div className="space-y-3 text-xs">
            <div className="flex items-center justify-between p-3 rounded-2xl bg-slate-950 border border-slate-800">
              <span className="text-slate-400">Tổng chuyên đề (Topics):</span>
              <span className="font-mono font-bold text-white text-sm">
                {data?.stats.curriculum.topics ?? 0} chuyên đề
              </span>
            </div>
            <div className="flex items-center justify-between p-3 rounded-2xl bg-slate-950 border border-slate-800">
              <span className="text-slate-400">Bài giảng lý thuyết (Lessons):</span>
              <span className="font-mono font-bold text-[#8B5CF6]">
                {data?.stats.curriculum.lessons ?? 0} bài giảng
              </span>
            </div>
            <div className="flex items-center justify-between p-3 rounded-2xl bg-slate-950 border border-slate-800">
              <span className="text-slate-400">Danh pháp IUPAC mới:</span>
              <span className="font-mono font-bold text-[#00F5D4]">
                100% Sodium, Potassium, Ester...
              </span>
            </div>
            <div className="flex items-center justify-between p-3 rounded-2xl bg-slate-950 border border-slate-800">
              <span className="text-slate-400">Định luật Bảo toàn:</span>
              <span className="font-mono font-bold text-[#F59E0B]">
                e, Khối lượng, Mol, Điện tích
              </span>
            </div>
          </div>
        </div>

        {/* Cột 3: Tình trạng Khóa tài khoản & Lối tắt tác vụ */}
        <div className="p-6 rounded-3xl bg-[#0B1120]/90 border border-slate-800 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
              <Shield className="w-4 h-4 text-[#FF2A85]" />
              Kiểm Soát Rủi Ro &amp; Khẩn Cấp
            </h2>
            <span className="text-xs font-mono text-rose-400 font-bold">
              SOC STATUS
            </span>
          </div>

          <div className="space-y-3 text-xs">
            <div className="flex items-center justify-between p-3 rounded-2xl bg-slate-950 border border-slate-800">
              <span className="text-slate-400">Tài khoản đang bị khóa:</span>
              <span className="font-mono font-bold text-rose-400 text-sm">
                {data?.stats.users.lockedUsers ?? 0} tài khoản
              </span>
            </div>

            <div className="p-3 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-[11px] text-rose-200 leading-relaxed">
              Tài khoản bị khóa sẽ lập tức bị hủy phiên hoạt động trên toàn bộ thiết bị và phải thông qua xác thực OTP khẩn cấp để mở lại.
            </div>

            <div className="pt-1 flex gap-2">
              <Link
                href="/admin-portal/users?status=LOCKED"
                className="flex-1 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-center font-bold text-xs transition"
              >
                Xem TK Bị Khóa
              </Link>
              <Link
                href="/admin-portal/security-logs"
                className="flex-1 py-2 rounded-xl bg-[#FF2A85]/20 hover:bg-[#FF2A85]/30 border border-[#FF2A85]/40 text-[#FF2A85] text-center font-bold text-xs transition"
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
        <div className="lg:col-span-8 p-6 rounded-3xl bg-[#0B1120]/90 border border-slate-800 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
              <Activity className="w-4 h-4 text-[#00F5D4]" />
              Hoạt Động An Ninh Thời Gian Thực (SessionLog Stream)
            </h2>
            <Link
              href="/admin-portal/security-logs"
              className="text-xs font-mono text-[#00F5D4] hover:underline flex items-center gap-1"
            >
              Xem tất cả <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="text-slate-400 border-b border-slate-800/80 font-mono">
                <tr>
                  <th className="py-2.5 pr-3">Thời gian</th>
                  <th className="py-2.5 pr-3">Tài khoản</th>
                  <th className="py-2.5 pr-3">Thiết bị &amp; IP</th>
                  <th className="py-2.5 pr-3">Trạng thái</th>
                  <th className="py-2.5 text-right">Chiếm quyền bởi</th>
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
                    <td className="py-3 pr-3">
                      <div className="font-bold text-white text-[12px]">
                        {log.user.fullName}
                      </div>
                      <div className="text-[11px] font-mono text-slate-400 truncate max-w-[150px]">
                        {log.user.email}
                      </div>
                    </td>
                    <td className="py-3 pr-3">
                      <div className="font-semibold text-slate-200 truncate max-w-[160px]">
                        {log.deviceName}
                      </div>
                      <div className="text-[10px] font-mono text-[#F59E0B]">
                        {log.ipAddress}
                      </div>
                    </td>
                    <td className="py-3 pr-3 whitespace-nowrap font-mono text-[10px]">
                      {log.status === "ACTIVE" ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/40 font-bold">
                          ● ACTIVE
                        </span>
                      ) : log.status === "REVOKED_BY_NEW_DEVICE" ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#FF2A85]/20 text-[#FF2A85] border border-[#FF2A85]/50 font-bold">
                          ⚡ REVOKED
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full bg-slate-800 text-slate-400 border border-slate-700">
                          {log.status}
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
        <div className="lg:col-span-4 p-6 rounded-3xl bg-[#0B1120]/90 border border-slate-800 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
              <Users className="w-4 h-4 text-sky-400" />
              Tài Khoản Mới Nhất
            </h2>
            <Link
              href="/admin-portal/users"
              className="text-xs font-mono text-[#00F5D4] hover:underline flex items-center gap-1"
            >
              Xem tất cả <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="space-y-3">
            {data?.recentUsers.map((u) => (
              <div
                key={u.id}
                className="p-3 rounded-2xl bg-slate-950/80 border border-slate-800/80 flex items-center justify-between gap-3 text-xs"
              >
                <div className="min-w-0">
                  <div className="font-bold text-white truncate flex items-center gap-1.5">
                    {u.fullName}
                    {u.isLocked && (
                      <span className="px-1.5 py-0.2 rounded bg-rose-500/20 text-rose-400 text-[9px] font-mono">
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
                    className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${
                      u.role === "TEACHER"
                        ? "bg-purple-500/20 text-purple-300 border border-purple-500/30"
                        : u.role === "ADMIN"
                        ? "bg-rose-500/20 text-rose-300 border border-rose-500/30"
                        : "bg-[#00F5D4]/15 text-[#00F5D4] border border-[#00F5D4]/30"
                    }`}
                  >
                    {u.role === "STUDENT" ? `K${u.grade}` : u.role}
                  </span>
                  <div className="text-[10px] font-mono text-slate-400 mt-1">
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
