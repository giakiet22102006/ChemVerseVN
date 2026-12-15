"use client";

import React, { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { apiFetch } from "@/lib/api-client";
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

  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  const loadLogs = useCallback(async () => {
    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setLoading(true);
    const query = new URLSearchParams();
    if (statusFilter !== "ALL") query.set("status", statusFilter);
    if (debouncedSearch) query.set("search", debouncedSearch);
    query.set("limit", "50");

    const result = await apiFetch<{
      ok?: boolean;
      error?: string;
      sessionLogs?: SessionLogItem[];
      recentTokens?: VerificationTokenItem[];
      securityEmails?: SimulatedEmailItem[];
      stats?: { total: number; revoked: number; active: number };
    }>(`/api/admin/security-logs?${query.toString()}`, {
      signal: controller.signal,
    });

    if (result.aborted) return;

    if (result.ok && result.data?.ok) {
      setLogs(result.data.sessionLogs || []);
      setTokens(result.data.recentTokens || []);
      setAlertEmails(result.data.securityEmails || []);
      setStats(result.data.stats || { total: 0, revoked: 0, active: 0 });
      setLoadError(null);
    } else {
      setLoadError(result.error || result.data?.error || "Không thể tải nhật ký an ninh.");
    }
    setLoading(false);
  }, [statusFilter, debouncedSearch]);

  useEffect(() => {
    void loadLogs();
    const interval = setInterval(() => {
      if (typeof document !== "undefined" && document.hidden) return;
      void loadLogs();
    }, 6000);
    return () => {
      clearInterval(interval);
      abortControllerRef.current?.abort();
    };
  }, [loadLogs]);

  return (
    <div className="space-y-6 min-w-0">
      {loadError && (
        <div
          role="alert"
          className="p-3.5 rounded-xl bg-phenol-soft border border-phenol/30 text-sm text-phenol-ink"
        >
          {loadError}
        </div>
      )}

      {/* 1. Header */}
      <section className="surface-card rounded-3xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0 space-y-1">
          <h1 className="font-display text-2xl font-bold text-ink">
            Nhật ký phiên đăng nhập và bảo mật thiết bị
          </h1>
          <p className="text-sm text-ink-secondary">
            Kiểm toán phiên đăng nhập theo thời gian thực, phát hiện xung đột thiết bị và tự động
            thu hồi phiên đơn thiết bị.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex flex-wrap items-center gap-3 px-3.5 py-2 rounded-xl bg-subtle text-xs tabular-nums">
            <span className="text-success-ink font-semibold whitespace-nowrap">
              {stats.active} phiên hoạt động
            </span>
            <span className="text-line-strong hidden sm:inline">|</span>
            <span className="text-phenol-ink font-semibold whitespace-nowrap">
              {stats.revoked} đã thu hồi
            </span>
          </div>

          <button
            type="button"
            onClick={loadLogs}
            className="btn-secondary text-sm shrink-0"
            title="Làm mới dữ liệu"
          >
            <RefreshCw className={`w-4 h-4 text-accent ${loading ? "animate-spin" : ""}`} />
            <span>Làm mới</span>
          </button>
        </div>
      </section>

      {/* 2. Bảng kiểm toán phiên */}
      <section className="surface-card overflow-hidden space-y-4 p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div
            role="tablist"
            aria-label="Lọc trạng thái phiên đăng nhập"
            className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-subtle border border-line text-xs font-medium"
          >
            <button
              type="button"
              role="tab"
              aria-selected={statusFilter === "ALL"}
              onClick={() => setStatusFilter("ALL")}
              className={`h-9 px-3 rounded-lg inline-flex items-center whitespace-nowrap transition-colors cursor-pointer tabular-nums ${
                statusFilter === "ALL"
                  ? "bg-surface text-accent-ink border border-line shadow-sm font-semibold"
                  : "text-ink-secondary hover:text-ink"
              }`}
            >
              Tất cả ({stats.total})
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={statusFilter === "ACTIVE"}
              onClick={() => setStatusFilter("ACTIVE")}
              className={`h-9 px-3 rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer tabular-nums ${
                statusFilter === "ACTIVE"
                  ? "bg-success-soft text-success-ink border border-success/20 font-semibold"
                  : "text-ink-secondary hover:text-ink"
              }`}
            >
              <Activity className="w-3.5 h-3.5 shrink-0" />
              Đang hoạt động ({stats.active})
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={statusFilter === "REVOKED_BY_NEW_DEVICE"}
              onClick={() => setStatusFilter("REVOKED_BY_NEW_DEVICE")}
              className={`h-9 px-3 rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer tabular-nums ${
                statusFilter === "REVOKED_BY_NEW_DEVICE"
                  ? "bg-phenol-soft text-phenol-ink border border-phenol/20 font-semibold"
                  : "text-ink-secondary hover:text-ink"
              }`}
            >
              <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
              Bị thu hồi do thiết bị mới ({stats.revoked})
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={statusFilter === "LOGGED_OUT"}
              onClick={() => setStatusFilter("LOGGED_OUT")}
              className={`h-9 px-3 rounded-lg inline-flex items-center whitespace-nowrap transition-colors cursor-pointer ${
                statusFilter === "LOGGED_OUT"
                  ? "bg-surface text-ink border border-line shadow-sm font-semibold"
                  : "text-ink-secondary hover:text-ink"
              }`}
            >
              Đã đăng xuất
            </button>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder="Tìm theo Gmail, IP, thiết bị..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-10 w-full pl-9 pr-3 rounded-xl bg-surface border border-line-strong text-sm text-ink placeholder:text-ink-muted focus:outline-none focus:border-accent transition-colors"
            />
          </div>
        </div>

        <div className="overflow-x-auto border border-line rounded-xl">
          <table className="w-full min-w-[780px] text-left text-sm">
            <thead className="bg-subtle text-ink-secondary text-xs font-medium border-b border-line">
              <tr>
                <th className="py-2.5 px-2.5 whitespace-nowrap">Thời gian</th>
                <th className="py-2.5 px-2.5 whitespace-nowrap">Tài khoản</th>
                <th className="py-2.5 px-2.5 whitespace-nowrap">Thiết bị</th>
                <th className="py-2.5 px-2.5 whitespace-nowrap">IP</th>
                <th className="py-2.5 px-2.5 whitespace-nowrap">Trạng thái</th>
                <th className="py-2.5 px-2.5 whitespace-nowrap">Gmail</th>
                <th className="py-2.5 px-2.5 text-right whitespace-nowrap">Thu hồi bởi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {logs.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-sm text-ink-muted">
                    {loading ? "Đang tải dữ liệu nhật ký an ninh..." : "Không tìm thấy sự kiện nào."}
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr
                    key={log.id}
                    className={`hover:bg-subtle/60 transition-colors ${
                      log.status === "REVOKED_BY_NEW_DEVICE"
                        ? "bg-phenol-soft/30"
                        : log.status === "ACTIVE"
                        ? "bg-success-soft/20"
                        : ""
                    }`}
                  >
                    {/* Time */}
                    <td className="py-2.5 px-2.5 text-xs tabular-nums whitespace-nowrap">
                      <div className="text-ink font-semibold">
                        {new Date(log.loginAt).toLocaleTimeString("vi-VN", {
                          hour: "2-digit",
                          minute: "2-digit",
                          second: "2-digit",
                        })}
                      </div>
                      <div className="text-ink-muted">
                        {new Date(log.loginAt).toLocaleDateString("vi-VN")}
                      </div>
                    </td>

                    {/* User */}
                    <td className="py-2.5 px-2.5">
                      <div className="font-semibold text-ink text-xs flex flex-wrap items-center gap-1">
                        <span className="truncate max-w-[130px]" title={log.user.fullName}>
                          {log.user.fullName}
                        </span>
                        <span
                          className={`px-1.5 py-0.5 whitespace-nowrap shrink-0 rounded text-xs font-medium ${
                            log.user.role === "TEACHER"
                              ? "bg-copper-soft text-copper-ink"
                              : log.user.role === "ADMIN"
                              ? "bg-phenol-soft text-phenol-ink"
                              : "bg-accent-soft text-accent-ink"
                          }`}
                        >
                          {log.user.role === "STUDENT"
                            ? "Học sinh"
                            : log.user.role === "TEACHER"
                            ? "Giáo viên"
                            : "Quản trị"}
                        </span>
                      </div>
                      <div className="text-xs text-ink-muted truncate max-w-[155px]" title={log.user.email}>
                        {log.user.email}
                      </div>
                    </td>

                    {/* Device & Browser */}
                    <td className="py-2.5 px-2.5">
                      <div className="font-medium text-ink text-xs flex items-center gap-1">
                        <Laptop className="w-3.5 h-3.5 text-ink-muted shrink-0" />
                        <span className="truncate max-w-[130px]" title={log.deviceName}>
                          {log.deviceName}
                        </span>
                      </div>
                      <div className="text-xs text-ink-muted whitespace-nowrap mt-0.5">
                        {log.browser} • {log.os}
                      </div>
                    </td>

                    {/* IP */}
                    <td className="py-2.5 px-2.5 font-code text-xs text-ink-secondary tabular-nums whitespace-nowrap">
                      {log.ipAddress}
                    </td>

                    {/* Status */}
                    <td className="py-2.5 px-2.5 whitespace-nowrap text-xs">
                      {log.status === "ACTIVE" ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-success-soft text-success-ink font-medium whitespace-nowrap">
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                          Hoạt động
                        </span>
                      ) : log.status === "REVOKED_BY_NEW_DEVICE" ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-phenol-soft text-phenol-ink font-medium whitespace-nowrap">
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                          Đã thu hồi
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-subtle text-ink-secondary font-medium whitespace-nowrap">
                          Đăng xuất
                        </span>
                      )}
                    </td>

                    {/* Alert sent */}
                    <td className="py-2.5 px-2.5 text-xs whitespace-nowrap">
                      {log.alertSent ? (
                        <span className="inline-flex items-center gap-1 text-success-ink font-medium whitespace-nowrap">
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" /> Đã gửi
                        </span>
                      ) : (
                        <span className="text-ink-muted">—</span>
                      )}
                    </td>

                    {/* Revoked by */}
                    <td className="py-2.5 px-2.5 text-right text-xs text-ink-muted max-w-[125px] truncate">
                      {log.revokedByDevice ? (
                        <span className="text-phenol-ink font-medium" title={log.revokedByDevice}>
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

      {/* 3. Lịch sử mã OTP & Cảnh báo an ninh */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Verification Tokens */}
        <div className="surface-card p-6 space-y-4 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-base font-bold text-ink flex items-center gap-2 min-w-0">
              <KeyRound className="w-4 h-4 text-accent shrink-0" />
              <span>Mã xác thực OTP phát hành gần đây</span>
            </h2>
            <span className="text-xs text-ink-muted shrink-0 whitespace-nowrap tabular-nums">
              Hiệu lực 5 phút
            </span>
          </div>

          <div className="space-y-2 max-h-72 overflow-y-auto">
            {tokens.length === 0 ? (
              <p className="text-sm text-ink-muted">Chưa có mã xác thực nào phát hành.</p>
            ) : (
              tokens.map((t) => (
                <div
                  key={t.id}
                  className="p-3 rounded-xl bg-subtle text-xs flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <span className="font-code text-accent-ink font-semibold whitespace-nowrap">
                        {t.type}
                      </span>
                      <span className="text-ink-muted tabular-nums whitespace-nowrap">
                        Nhập sai: {t.attempts}/5
                      </span>
                    </div>
                    <div className="text-ink truncate mt-0.5">{t.email}</div>
                  </div>

                  <div className="text-right text-ink-muted tabular-nums shrink-0 whitespace-nowrap">
                    Hết hạn: {new Date(t.expiresAt).toLocaleTimeString("vi-VN")}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Security Alert Emails */}
        <div className="surface-card p-6 space-y-4 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-base font-bold text-ink flex items-center gap-2 min-w-0">
              <BellRing className="w-4 h-4 text-phenol-ink shrink-0" />
              <span>Lịch sử cảnh báo an ninh tự động</span>
            </h2>
            <span className="text-xs text-ink-muted shrink-0 whitespace-nowrap">
              Hệ thống SMTP
            </span>
          </div>

          <div className="space-y-2 max-h-72 overflow-y-auto">
            {alertEmails.length === 0 ? (
              <p className="text-sm text-ink-muted">Chưa ghi nhận cảnh báo nào.</p>
            ) : (
              alertEmails.map((mail) => (
                <div
                  key={mail.id}
                  className="p-3 rounded-xl bg-phenol-soft/60 border border-phenol/20 text-xs flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-phenol-ink truncate">{mail.subject}</div>
                    <div className="text-ink-secondary truncate mt-0.5">
                      Gửi tới: {mail.toEmail}
                    </div>
                  </div>

                  <div className="text-right shrink-0 whitespace-nowrap tabular-nums text-ink-muted">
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
    <Suspense
      fallback={
        <div className="py-20 text-center text-sm text-ink-muted">
          Đang tải nhật ký bảo mật...
        </div>
      }
    >
      <SecurityLogsContent />
    </Suspense>
  );
}
