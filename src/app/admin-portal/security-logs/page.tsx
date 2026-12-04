"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import {
  Activity,
  AlertTriangle,
  BellRing,
  CheckCircle2,
  KeyRound,
  Laptop,
  RefreshCw,
  Search,
  ShieldAlert,
} from "lucide-react";

interface SessionLogItem {
  id: string;
  sessionId: string;
  deviceName: string;
  browser: string;
  os: string;
  ipAddress: string;
  loginAt: string;
  logoutAt: string | null;
  status: "ACTIVE" | "REVOKED_BY_NEW_DEVICE" | "LOGGED_OUT";
  alertSent: boolean;
  revokedByDevice: string | null;
  user: {
    id: string;
    fullName: string;
    email: string;
    role: string;
    isLocked: boolean;
    activeSessionId: string | null;
  };
}

interface VerificationTokenItem {
  id: string;
  email: string;
  type: string;
  attempts: number;
  expiresAt: string;
  createdAt: string;
  user?: {
    fullName: string;
    role: string;
  };
}

interface SimulatedEmailItem {
  id: string;
  toEmail: string;
  subject: string;
  category: string;
  createdAt: string;
  deviceMetaJson: string | null;
}

function SecurityLogsContent() {
  const [logs, setLogs] = useState<SessionLogItem[]>([]);
  const [tokens, setTokens] = useState<VerificationTokenItem[]>([]);
  const [alertEmails, setAlertEmails] = useState<SimulatedEmailItem[]>([]);
  const [stats, setStats] = useState({ total: 0, revoked: 0, active: 0 });
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Filters
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [search, setSearch] = useState("");

  const loadLogs = useCallback(async () => {
    try {
      setLoading(true);
      const query = new URLSearchParams();
      if (statusFilter !== "ALL") query.set("status", statusFilter);
      if (search) query.set("search", search);
      query.set("limit", "50");

      const res = await fetch(`/api/admin/security-logs?${query.toString()}`, {
        cache: "no-store",
      });
      const json = await res.json();
      if (json.ok) {
        setLogs(json.sessionLogs || []);
        setTokens(json.recentTokens || []);
        setAlertEmails(json.securityEmails || []);
        setStats(json.stats || { total: 0, revoked: 0, active: 0 });
        setLoadError(null);
      } else {
        setLoadError(json.error || "Không thể tải nhật ký an ninh.");
      }
    } catch {
      setLoadError("Lỗi kết nối khi tải nhật ký an ninh.");
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search]);

  useEffect(() => {
    loadLogs();
    const interval = setInterval(loadLogs, 6000);
    return () => clearInterval(interval);
  }, [loadLogs]);

  return (
    <div className="space-y-6 min-w-0">
      {loadError && (
        <div className="p-3.5 rounded-2xl bg-red-500/10 border border-red-500/30 text-xs text-red-300">
          {loadError}
        </div>
      )}
      {/* 1. HEADER CHÍNH */}
      <section className="p-6 rounded-3xl bg-[#0B1120]/90 border border-slate-800 flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#8B5CF6]/20 text-[#8B5CF6] border border-[#8B5CF6]/40 whitespace-nowrap">
              KIỂM TOÁN HỆ THỐNG
            </span>
            <span className="text-xs text-slate-400">
              BẢO MẬT PHIÊN ĐĂNG NHẬP (SINGLE-DEVICE)
            </span>
          </div>
          <h1 className="text-2xl font-black text-white mt-1">
            Nhật Ký Phiên Đăng Nhập &amp; Bảo Mật Thiết Bị
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Kiểm toán thời gian thực các phiên đăng nhập, phát hiện xung đột thiết bị và tự động thu hồi phiên theo chính sách bảo mật.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex flex-wrap items-center gap-2 p-2.5 rounded-2xl bg-slate-950 border border-slate-800 text-xs">
            <div className="flex items-center gap-1.5 text-emerald-400 font-bold whitespace-nowrap">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping shrink-0" />
              <span>{stats.active} Phiên Đang Hoạt Động</span>
            </div>
            <span className="text-slate-600 hidden sm:inline">|</span>
            <div className="text-[#FF2A85] font-bold whitespace-nowrap">
              {stats.revoked} Đã Thu Hồi Phiên
            </div>
          </div>

          <button
            type="button"
            onClick={loadLogs}
            className="p-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 shrink-0 transition cursor-pointer"
            title="Làm mới dữ liệu"
          >
            <RefreshCw className={`w-4 h-4 text-[#00F5D4] ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>
      </section>

      {/* 2. BẢNG NHẬT KÝ KIỂM TOÁN AN NINH (SESSIONLOG AUDIT) */}
      <section className="rounded-3xl bg-[#0B1120]/90 border border-slate-800 overflow-hidden shadow-2xl space-y-4 p-6">
        {/* Bộ lọc thanh công cụ */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
            <span className="text-slate-400 flex items-center gap-1.5 mr-1 whitespace-nowrap">
              <Activity className="w-3.5 h-3.5 text-[#00F5D4] shrink-0" />
              LỌC TRẠNG THÁI:
            </span>

            <button
              type="button"
              onClick={() => setStatusFilter("ALL")}
              className={`h-9 px-3 rounded-xl inline-flex items-center whitespace-nowrap transition cursor-pointer ${
                statusFilter === "ALL"
                  ? "bg-slate-800 text-white border border-slate-700"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              Tất Cả ({stats.total})
            </button>

            <button
              type="button"
              onClick={() => setStatusFilter("ACTIVE")}
              className={`h-9 px-3 rounded-xl transition inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                statusFilter === "ACTIVE"
                  ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/40"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
              Đang Hoạt Động ({stats.active})
            </button>

            <button
              type="button"
              onClick={() => setStatusFilter("REVOKED_BY_NEW_DEVICE")}
              className={`h-9 px-3 rounded-xl transition inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                statusFilter === "REVOKED_BY_NEW_DEVICE"
                  ? "bg-[#FF2A85]/20 text-[#FF2A85] border border-[#FF2A85]/40"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              <ShieldAlert className="w-3.5 h-3.5 text-[#FF2A85] shrink-0" />
              Bị Thu Hồi Do Thiết Bị Mới ({stats.revoked})
            </button>

            <button
              type="button"
              onClick={() => setStatusFilter("LOGGED_OUT")}
              className={`h-9 px-3 rounded-xl inline-flex items-center whitespace-nowrap transition cursor-pointer ${
                statusFilter === "LOGGED_OUT"
                  ? "bg-slate-800 text-slate-300 border border-slate-700"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              Đã Đăng Xuất
            </button>
          </div>

          <div className="relative w-full sm:w-auto">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder="Tìm theo Gmail, IP, Thiết bị..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-9 w-full sm:w-64 pl-8 pr-3 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-[#00F5D4]"
            />
          </div>
        </div>

        {/* Bảng dữ liệu SessionLog */}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-left text-xs">
            <thead className="bg-slate-950/80 text-slate-400 font-mono border-b border-slate-800">
              <tr>
                <th className="py-3 px-3 whitespace-nowrap">Thời gian</th>
                <th className="py-3 px-3 whitespace-nowrap">Tài khoản &amp; Vai trò</th>
                <th className="py-3 px-3 whitespace-nowrap">Thiết bị &amp; Trình duyệt</th>
                <th className="py-3 px-3 whitespace-nowrap">Địa chỉ IP</th>
                <th className="py-3 px-3 whitespace-nowrap">Trạng thái phiên</th>
                <th className="py-3 px-3 whitespace-nowrap">Cảnh báo Gmail</th>
                <th className="py-3 px-3 text-right whitespace-nowrap">Chiếm quyền bởi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 font-sans">
              {logs.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-500 font-mono">
                    {loading ? "Đang tải dữ liệu nhật ký an ninh..." : "Không tìm thấy sự kiện nào."}
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr
                    key={log.id}
                    className={`hover:bg-slate-900/40 transition-colors ${
                      log.status === "REVOKED_BY_NEW_DEVICE"
                        ? "bg-rose-950/15"
                        : log.status === "ACTIVE"
                        ? "bg-emerald-950/10"
                        : ""
                    }`}
                  >
                    {/* Time */}
                    <td className="py-3 px-3 font-mono text-[11px] text-slate-400 whitespace-nowrap">
                      <div className="text-white font-semibold">
                        {new Date(log.loginAt).toLocaleTimeString("vi-VN", {
                          hour: "2-digit",
                          minute: "2-digit",
                          second: "2-digit",
                        })}
                      </div>
                      <div className="text-[10px] text-slate-500">
                        {new Date(log.loginAt).toLocaleDateString("vi-VN")}
                      </div>
                    </td>

                    {/* User */}
                    <td className="py-3 px-3">
                      <div className="font-bold text-white text-[12px] flex flex-wrap items-center gap-1.5">
                        <span>{log.user.fullName}</span>
                        <span
                          className={`px-1.5 py-0.5 whitespace-nowrap shrink-0 rounded text-[9px] font-mono font-bold ${
                            log.user.role === "TEACHER"
                              ? "bg-purple-500/20 text-purple-300"
                              : log.user.role === "ADMIN"
                              ? "bg-rose-500/20 text-rose-300"
                              : "bg-[#00F5D4]/15 text-[#00F5D4]"
                          }`}
                        >
                          {log.user.role}
                        </span>
                      </div>
                      <div className="font-mono text-[11px] text-slate-400 truncate max-w-[200px]">{log.user.email}</div>
                    </td>

                    {/* Device & Browser */}
                    <td className="py-3 px-3">
                      <div className="font-semibold text-slate-200 text-[11px] flex items-center gap-1.5">
                        <Laptop className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="truncate max-w-[165px]">{log.deviceName}</span>
                      </div>
                      <div className="text-[10px] text-slate-400 font-mono whitespace-nowrap">
                        {log.browser} • {log.os}
                      </div>
                    </td>

                    {/* IP */}
                    <td className="py-3 px-3 font-mono text-[11px] text-[#F59E0B] whitespace-nowrap">
                      {log.ipAddress}
                    </td>

                    {/* Status */}
                    <td className="py-3 px-3 whitespace-nowrap font-mono text-[11px]">
                      {log.status === "ACTIVE" ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/40 font-bold whitespace-nowrap">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping shrink-0" />
                          ACTIVE
                        </span>
                      ) : log.status === "REVOKED_BY_NEW_DEVICE" ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FF2A85]/20 text-[#FF2A85] border border-[#FF2A85]/50 font-bold whitespace-nowrap">
                          <AlertTriangle className="w-3 h-3 shrink-0" />
                          REVOKED
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-800 text-slate-400 border border-slate-700 whitespace-nowrap">
                          Đã đăng xuất
                        </span>
                      )}
                    </td>

                    {/* Alert sent */}
                    <td className="py-3 px-3 font-mono text-[11px] whitespace-nowrap">
                      {log.alertSent ? (
                        <span className="inline-flex items-center gap-1 text-emerald-400 font-semibold whitespace-nowrap">
                          <CheckCircle2 className="w-3 h-3 shrink-0" /> Đã gửi Gmail
                        </span>
                      ) : (
                        <span className="text-slate-500">—</span>
                      )}
                    </td>

                    {/* Revoked by */}
                    <td className="py-3 px-3 text-right text-[11px] text-slate-400 max-w-[165px] truncate font-mono">
                      {log.revokedByDevice ? (
                        <span className="text-rose-300 font-medium" title={log.revokedByDevice}>
                          {log.revokedByDevice}
                        </span>
                      ) : (
                        "—"
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* 3. LỊCH SỬ MÃ XÁC THỰC OTP & CẢNH BÁO */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Verification Tokens */}
        <div className="p-6 rounded-3xl bg-[#0B1120]/90 border border-slate-800 space-y-4 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2 min-w-0">
              <KeyRound className="w-4 h-4 text-[#00F5D4] shrink-0" />
              <span>Mã Xác Thực OTP Phát Hành Gần Đây</span>
            </h2>
            <span className="text-xs text-slate-400 shrink-0 whitespace-nowrap">
              Hiệu lực 5 phút
            </span>
          </div>

          <div className="space-y-2 max-h-72 overflow-y-auto">
            {tokens.length === 0 ? (
              <p className="text-xs text-slate-500">Chưa có mã xác thực nào phát hành.</p>
            ) : (
              tokens.map((t) => (
                <div
                  key={t.id}
                  className="p-3 rounded-2xl bg-slate-950/80 border border-slate-800 text-xs flex items-center justify-between gap-2 font-mono"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <span className="text-[#00F5D4] font-bold text-[11px] whitespace-nowrap">{t.type}</span>
                      <span className="text-slate-400 text-[10px] whitespace-nowrap">
                        Lần nhập sai: {t.attempts}/5
                      </span>
                    </div>
                    <div className="text-slate-300 text-[11px] truncate">
                      {t.email}
                    </div>
                  </div>

                  <div className="text-right text-[10px] text-slate-500 shrink-0 whitespace-nowrap">
                    Hết hạn: {new Date(t.expiresAt).toLocaleTimeString("vi-VN")}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Security Alert Emails */}
        <div className="p-6 rounded-3xl bg-[#0B1120]/90 border border-slate-800 space-y-4 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2 min-w-0">
              <BellRing className="w-4 h-4 text-[#FF2A85] shrink-0" />
              <span>Lịch Sử Cảnh Báo An Ninh Tự Động</span>
            </h2>
            <span className="text-xs text-slate-400 shrink-0 whitespace-nowrap">
              Hệ thống SMTP
            </span>
          </div>

          <div className="space-y-2 max-h-72 overflow-y-auto">
            {alertEmails.length === 0 ? (
              <p className="text-xs text-slate-500">Chưa ghi nhận cảnh báo nào.</p>
            ) : (
              alertEmails.map((mail) => (
                <div
                  key={mail.id}
                  className="p-3 rounded-2xl bg-rose-950/20 border border-[#FF2A85]/30 text-xs flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="font-bold text-rose-300 truncate text-[11px]">
                      {mail.subject}
                    </div>
                    <div className="text-slate-400 text-[10px] font-mono truncate">
                      Gửi tới: {mail.toEmail}
                    </div>
                  </div>

                  <div className="text-right shrink-0 whitespace-nowrap text-[10px] font-mono text-slate-500">
                    {new Date(mail.createdAt).toLocaleTimeString("vi-VN")}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </section>
    </div>
  );
}

export default function SecurityLogsPage() {
  return (
    <Suspense fallback={<div className="py-20 text-center text-slate-400 font-mono">Đang tải nhật ký bảo mật...</div>}>
      <SecurityLogsContent />
    </Suspense>
  );
}