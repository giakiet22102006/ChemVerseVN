"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import {
  Activity,
  AlertOctagon,
  AlertTriangle,
  ArrowRight,
  Atom,
  Ban,
  BellRing,
  CheckCircle2,
  Clock,
  Eye,
  Flame,
  Globe,
  KeyRound,
  Laptop,
  Lock,
  Mail,
  Radio,
  RefreshCw,
  Search,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Terminal,
  Zap,
} from "lucide-react";
import { useSessionGuard } from "@/components/security/SessionGuardProvider";
import { triggerOpenSimulatedGmail } from "@/lib/client-device";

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
  const { user: currentAdmin } = useSessionGuard();

  const [logs, setLogs] = useState<SessionLogItem[]>([]);
  const [tokens, setTokens] = useState<VerificationTokenItem[]>([]);
  const [alertEmails, setAlertEmails] = useState<SimulatedEmailItem[]>([]);
  const [stats, setStats] = useState({ total: 0, revoked: 0, active: 0 });
  const [loading, setLoading] = useState(true);

  // Filters
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [search, setSearch] = useState("");

  // Simulation Tool State
  const [simTargetUserId, setSimTargetUserId] = useState<string>("");
  const [simDevicePreset, setSimDevicePreset] = useState("IPHONE_16");
  const [simLoading, setSimLoading] = useState(false);
  const [simFeedback, setSimFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const devicePresets: Record<string, { deviceName: string; browser: string; os: string; ip: string }> = {
    IPHONE_16: {
      deviceName: "iPhone 16 Pro Max — Apple Safari 18.2",
      browser: "Apple Safari Mobile 18.2",
      os: "iOS 18.2",
      ip: "113.161.45.22 (TP. Hồ Chí Minh)",
    },
    GALAXY_S25: {
      deviceName: "Samsung Galaxy S25 Ultra — Chrome Mobile 134",
      browser: "Google Chrome 134",
      os: "Android 15 (One UI 7.0)",
      ip: "14.162.19.88 (Hà Nội)",
    },
    MACBOOK_M4: {
      deviceName: "MacBook Pro M4 Max — Safari 18",
      browser: "Safari 18.1 Desktop",
      os: "macOS Sequoia 15.2",
      ip: "171.244.33.10 (Đà Nẵng)",
    },
  };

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
      }
    } catch {
      console.error("Lỗi tải nhật ký an ninh");
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search]);

  useEffect(() => {
    loadLogs();
    const interval = setInterval(loadLogs, 6000);
    return () => clearInterval(interval);
  }, [loadLogs]);

  // Execute Simulation
  const handleSimulateConcurrentLogin = async () => {
    setSimLoading(true);
    setSimFeedback(null);

    const preset = devicePresets[simDevicePreset] || devicePresets.IPHONE_16;

    try {
      const res = await fetch("/api/admin/security/simulate-concurrent-login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetUserId: simTargetUserId || currentAdmin?.id,
          deviceName: preset.deviceName,
          browser: preset.browser,
          os: preset.os,
          ipAddress: preset.ip,
        }),
      });

      const json = await res.json();
      if (json.ok) {
        setSimFeedback({
          type: "success",
          text: json.message,
        });

        await loadLogs();

        // Mở hộp thư Gmail giả lập sau 1.5s
        setTimeout(() => {
          triggerOpenSimulatedGmail(json.simulation?.targetUser?.email || currentAdmin?.email);
        }, 1200);
      } else {
        setSimFeedback({
          type: "error",
          text: json.error || "Mô phỏng thất bại",
        });
      }
    } catch {
      setSimFeedback({
        type: "error",
        text: "Không thể kết nối API mô phỏng.",
      });
    } finally {
      setSimLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. HEADER CHÍNH */}
      <section className="p-6 rounded-3xl bg-[#0B1120]/90 border border-slate-800 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-[#FF2A85]/20 text-[#FF2A85] border border-[#FF2A85]/40">
              MODULE 3
            </span>
            <span className="text-xs font-mono text-slate-400">
              SECURITY OPERATIONS CENTER (SOC)
            </span>
          </div>
          <h1 className="text-2xl font-black text-white mt-1">
            Trung Tâm An Ninh &amp; Giám Sát Đăng Nhập Đa Thiết Bị
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Nhật ký kiểm toán thời gian thực: Tự động ngắt kết nối thiết bị cũ (<code>REVOKED_BY_NEW_DEVICE</code>) và gửi email cảnh báo bảo mật về Gmail.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 p-2.5 rounded-2xl bg-slate-950 border border-slate-800 font-mono text-xs">
            <div className="flex items-center gap-1.5 text-emerald-400 font-bold">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
              <span>{stats.active} Phiên Active</span>
            </div>
            <span className="text-slate-600">|</span>
            <div className="text-[#FF2A85] font-bold">
              {stats.revoked} Bị Đá Thiết Bị
            </div>
          </div>

          <button
            type="button"
            onClick={loadLogs}
            className="p-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 transition cursor-pointer"
            title="Làm mới dữ liệu"
          >
            <RefreshCw className={`w-4 h-4 text-[#00F5D4] ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>
      </section>

      {/* 2. KHU VỰC MÔ PHỎNG ĐĂNG NHẬP TỪ THIẾT BỊ LẠ (SIMULATION CONTROL ROOM) */}
      <section className="p-6 rounded-3xl bg-gradient-to-br from-[#180A1E] via-[#0E1322] to-[#0A0F1D] border-2 border-[#FF2A85]/50 shadow-2xl shadow-[#FF2A85]/15 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#FF2A85]/20 border border-[#FF2A85]/60 flex items-center justify-center text-[#FF2A85] shadow-lg shadow-[#FF2A85]/30">
              <Flame className="w-6 h-6 animate-bounce" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-black text-white">
                  Mô Phỏng Đăng Nhập Từ Thiết Bị Lạ (Concurrent Device Login Simulation)
                </h2>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-[#FF2A85] text-slate-950">
                  LIVE DEMO TOOL
                </span>
              </div>
              <p className="text-xs text-slate-300">
                Kiểm chứng cơ chế Single-Device Lock: Khi thiết bị thứ 2 đăng nhập, hệ thống lập tức đá văng thiết bị cũ bằng <strong>Modal cảnh báo đỏ Phenolphthalein</strong> và gửi email cảnh báo bảo mật về Gmail.
              </p>
            </div>
          </div>
        </div>

        {/* Cấu hình mô phỏng */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 pt-1 text-xs">
          {/* Chọn tài khoản mục tiêu */}
          <div>
            <label className="block text-slate-300 font-semibold mb-1">
              1. Tài khoản mục tiêu cần kiểm thử:
            </label>
            <select
              value={simTargetUserId}
              onChange={(e) => setSimTargetUserId(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono focus:outline-none focus:border-[#FF2A85]"
            >
              <option value="">
                Tài khoản Admin hiện tại ({currentAdmin?.email})
              </option>
              {logs.map((log) => (
                <option key={log.user.id} value={log.user.id}>
                  {log.user.fullName} ({log.user.email}) — [{log.user.role}]
                </option>
              ))}
            </select>
          </div>

          {/* Chọn thiết bị xâm nhập giả lập */}
          <div>
            <label className="block text-slate-300 font-semibold mb-1">
              2. Thiết bị lạ giả lập (Thiết bị thứ 2):
            </label>
            <select
              value={simDevicePreset}
              onChange={(e) => setSimDevicePreset(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono focus:outline-none focus:border-[#FF2A85]"
            >
              <option value="IPHONE_16">iPhone 16 Pro Max — Safari 18 (TP. HCM)</option>
              <option value="GALAXY_S25">Samsung Galaxy S25 — Chrome (Hà Nội)</option>
              <option value="MACBOOK_M4">MacBook Pro M4 — macOS Sequoia (Đà Nẵng)</option>
            </select>
          </div>

          {/* Nút hành động kích hoạt */}
          <div className="flex flex-col justify-end">
            <button
              type="button"
              disabled={simLoading}
              onClick={handleSimulateConcurrentLogin}
              className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#FF2A85] via-rose-600 to-pink-600 hover:brightness-110 disabled:opacity-50 text-white font-black shadow-lg shadow-[#FF2A85]/30 flex items-center justify-center gap-2 cursor-pointer transition-all"
            >
              {simLoading ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Đang thực thi mô phỏng...</span>
                </>
              ) : (
                <>
                  <Zap className="w-4 h-4" />
                  <span>Kích Hoạt Mô Phỏng Đá Phiên</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Thông báo kết quả mô phỏng */}
        {simFeedback && (
          <div
            className={`p-3.5 rounded-2xl border text-xs font-semibold flex items-center justify-between ${
              simFeedback.type === "success"
                ? "bg-[#00F5D4]/15 border-[#00F5D4]/40 text-[#00F5D4]"
                : "bg-rose-500/15 border-rose-500/40 text-rose-300"
            }`}
          >
            <span>⚡ {simFeedback.text}</span>
            <button
              type="button"
              onClick={() => triggerOpenSimulatedGmail()}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-slate-900 border border-[#00F5D4]/40 text-[#00F5D4] text-[11px] font-bold hover:bg-slate-800 ml-3"
            >
              <Mail className="w-3.5 h-3.5" />
              Mở Hộp Thư Gmail Giả Lập
            </button>
          </div>
        )}
      </section>

      {/* 3. BẢNG NHẬT KÝ KIỂM TOÁN AN NINH (SESSIONLOG AUDIT) */}
      <section className="rounded-3xl bg-[#0B1120]/90 border border-slate-800 overflow-hidden shadow-2xl space-y-4 p-6">
        {/* Bộ lọc thanh công cụ */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
            <span className="text-slate-400 font-mono flex items-center gap-1 mr-2">
              <Activity className="w-3.5 h-3.5 text-[#00F5D4]" />
              LỌC SỰ KIỆN:
            </span>

            <button
              type="button"
              onClick={() => setStatusFilter("ALL")}
              className={`px-3 py-1.5 rounded-xl transition ${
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
              className={`px-3 py-1.5 rounded-xl transition flex items-center gap-1 ${
                statusFilter === "ACTIVE"
                  ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/40"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              ACTIVE ({stats.active})
            </button>

            <button
              type="button"
              onClick={() => setStatusFilter("REVOKED_BY_NEW_DEVICE")}
              className={`px-3 py-1.5 rounded-xl transition flex items-center gap-1 ${
                statusFilter === "REVOKED_BY_NEW_DEVICE"
                  ? "bg-[#FF2A85]/20 text-[#FF2A85] border border-[#FF2A85]/40"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              <ShieldAlert className="w-3 h-3 text-[#FF2A85]" />
              REVOKED_BY_NEW_DEVICE ({stats.revoked})
            </button>

            <button
              type="button"
              onClick={() => setStatusFilter("LOGGED_OUT")}
              className={`px-3 py-1.5 rounded-xl transition ${
                statusFilter === "LOGGED_OUT"
                  ? "bg-slate-800 text-slate-300 border border-slate-700"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              LOGGED_OUT
            </button>
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              placeholder="Tìm theo Gmail, IP, Thiết bị..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-8 pr-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-[#00F5D4] w-64"
            />
          </div>
        </div>

        {/* Bảng dữ liệu SessionLog */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-950/80 text-slate-400 font-mono border-b border-slate-800">
              <tr>
                <th className="py-3 px-3">Thời gian</th>
                <th className="py-3 px-3">Tài khoản &amp; Role</th>
                <th className="py-3 px-3">Thiết bị &amp; Trình duyệt</th>
                <th className="py-3 px-3">Địa chỉ IP</th>
                <th className="py-3 px-3">Trạng thái phiên</th>
                <th className="py-3 px-3">Cảnh báo Gmail</th>
                <th className="py-3 px-3 text-right">Chiếm quyền bởi</th>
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
                      <div className="font-bold text-white text-[12px] flex items-center gap-1.5">
                        {log.user.fullName}
                        <span
                          className={`px-1.5 py-0.2 rounded text-[9px] font-mono font-bold ${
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
                      <div className="font-mono text-[11px] text-slate-400">{log.user.email}</div>
                    </td>

                    {/* Device & Browser */}
                    <td className="py-3 px-3">
                      <div className="font-semibold text-slate-200 text-[11px] flex items-center gap-1.5">
                        <Laptop className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="truncate max-w-[180px]">{log.deviceName}</span>
                      </div>
                      <div className="text-[10px] text-slate-400 font-mono">
                        {log.browser} • {log.os}
                      </div>
                    </td>

                    {/* IP */}
                    <td className="py-3 px-3 font-mono text-[11px] text-[#F59E0B]">
                      {log.ipAddress}
                    </td>

                    {/* Status */}
                    <td className="py-3 px-3 whitespace-nowrap font-mono text-[11px]">
                      {log.status === "ACTIVE" ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/40 font-bold">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                          ACTIVE
                        </span>
                      ) : log.status === "REVOKED_BY_NEW_DEVICE" ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FF2A85]/20 text-[#FF2A85] border border-[#FF2A85]/50 font-bold">
                          <AlertTriangle className="w-3 h-3" />
                          REVOKED_BY_NEW_DEVICE
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-800 text-slate-400 border border-slate-700">
                          LOGGED_OUT
                        </span>
                      )}
                    </td>

                    {/* Alert sent */}
                    <td className="py-3 px-3 font-mono text-[11px]">
                      {log.alertSent ? (
                        <span className="inline-flex items-center gap-1 text-emerald-400 font-semibold">
                          <CheckCircle2 className="w-3 h-3" /> Đã gửi Gmail
                        </span>
                      ) : (
                        <span className="text-slate-500">—</span>
                      )}
                    </td>

                    {/* Revoked by */}
                    <td className="py-3 px-3 text-right text-[11px] text-slate-400 max-w-xs truncate font-mono">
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

      {/* 4. SUBSECTION: RECENT OTP TOKENS & SECURITY EMAILS */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Verification Tokens */}
        <div className="p-6 rounded-3xl bg-[#0B1120]/90 border border-slate-800 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-[#00F5D4]" />
              Mã OTP Verification Tokens (Băm SHA-256)
            </h2>
            <span className="text-xs font-mono text-slate-400">
              Thời hạn 5 phút
            </span>
          </div>

          <div className="space-y-2 max-h-72 overflow-y-auto">
            {tokens.length === 0 ? (
              <p className="text-xs text-slate-500">Chưa có token nào.</p>
            ) : (
              tokens.map((t) => (
                <div
                  key={t.id}
                  className="p-3 rounded-2xl bg-slate-950/80 border border-slate-800 text-xs flex items-center justify-between font-mono"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-[#00F5D4] font-bold text-[11px]">{t.type}</span>
                      <span className="text-slate-400 text-[10px]">
                        Sai: {t.attempts}/5
                      </span>
                    </div>
                    <div className="text-slate-300 text-[11px] truncate max-w-xs">
                      {t.email}
                    </div>
                  </div>

                  <div className="text-right text-[10px] text-slate-500">
                    Hết hạn: {new Date(t.expiresAt).toLocaleTimeString("vi-VN")}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Security Alert Emails */}
        <div className="p-6 rounded-3xl bg-[#0B1120]/90 border border-slate-800 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
              <BellRing className="w-4 h-4 text-[#FF2A85]" />
              Email Cảnh Báo Thiết Bị Lạ (In-App Simulated Box)
            </h2>
            <button
              type="button"
              onClick={() => triggerOpenSimulatedGmail()}
              className="text-xs font-mono text-[#00F5D4] hover:underline"
            >
              Mở Hộp Thư
            </button>
          </div>

          <div className="space-y-2 max-h-72 overflow-y-auto">
            {alertEmails.length === 0 ? (
              <p className="text-xs text-slate-500">Chưa ghi nhận email cảnh báo nào.</p>
            ) : (
              alertEmails.map((mail) => (
                <div
                  key={mail.id}
                  className="p-3 rounded-2xl bg-rose-950/20 border border-[#FF2A85]/30 text-xs flex items-center justify-between"
                >
                  <div className="min-w-0 pr-2">
                    <div className="font-bold text-rose-300 truncate text-[11px]">
                      {mail.subject}
                    </div>
                    <div className="text-slate-400 text-[10px] font-mono truncate">
                      Gửi tới: {mail.toEmail}
                    </div>
                  </div>

                  <div className="text-right shrink-0 text-[10px] font-mono text-slate-500">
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
