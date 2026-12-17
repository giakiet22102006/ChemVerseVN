"use client";

import React, { Suspense, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowUpRight,
  BookOpen,
  Check,
  CheckCircle2,
  FileCheck2,
  GraduationCap,
  Loader2,
  RefreshCw,
  Shield,
  ShieldAlert,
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

function SessionStatusBadge({ status }: { status: string }) {
  if (status === "ACTIVE") {
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-success-soft text-success-ink font-medium whitespace-nowrap">
        Đang hoạt động
      </span>
    );
  }
  if (status === "REVOKED_BY_NEW_DEVICE") {
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-phenol-soft text-phenol-ink font-medium whitespace-nowrap">
        Đã thu hồi
      </span>
    );
  }
  return (
    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-subtle text-ink-secondary font-medium whitespace-nowrap">
      {status === "LOGGED_OUT" ? "Đã đăng xuất" : status}
    </span>
  );
}

function DashboardKpiSection({
  stats,
  verifiedPercent,
}: {
  stats: DashboardData["stats"] | undefined;
  verifiedPercent: number;
}) {
  const students = stats?.users.students;
  return (
    <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-5 gap-4">
      <div className="surface-card p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm font-medium text-ink-secondary">Học sinh THPT</span>
          <div className="w-8 h-8 shrink-0 rounded-xl bg-accent-soft text-accent-ink flex items-center justify-center">
            <GraduationCap className="w-4 h-4" />
          </div>
        </div>
        <div className="font-display text-3xl font-bold text-ink tabular-nums">
          {students?.total ?? 0}
        </div>
        <div className="pt-2.5 border-t border-line flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-xs text-ink-muted tabular-nums">
          <span title="Khối 10" className="whitespace-nowrap">
            K10: <strong className="text-ink font-semibold">{students?.grade10 ?? 0}</strong>
          </span>
          <span title="Khối 11" className="whitespace-nowrap">
            K11: <strong className="text-ink font-semibold">{students?.grade11 ?? 0}</strong>
          </span>
          <span title="Khối 12" className="whitespace-nowrap">
            K12: <strong className="text-accent-ink font-semibold">{students?.grade12 ?? 0}</strong>
          </span>
        </div>
      </div>

      <div className="surface-card p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm font-medium text-ink-secondary">Giáo viên Hóa học</span>
          <div className="w-8 h-8 shrink-0 rounded-xl bg-copper-soft text-copper-ink flex items-center justify-center">
            <UserCheck className="w-4 h-4" />
          </div>
        </div>
        <div className="font-display text-3xl font-bold text-ink tabular-nums">
          {stats?.users.teachers ?? 0}
        </div>
        <div className="pt-2.5 border-t border-line text-xs text-ink-muted flex flex-wrap items-center justify-between gap-2">
          <span className="whitespace-nowrap">Phân quyền GDPT 2018</span>
          <span className="text-copper-ink font-medium whitespace-nowrap">Đã xác minh</span>
        </div>
      </div>

      <div className="surface-card p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm font-medium text-ink-secondary">Đã xác thực email</span>
          <div className="w-8 h-8 shrink-0 rounded-xl bg-success-soft text-success-ink flex items-center justify-center">
            <CheckCircle2 className="w-4 h-4" />
          </div>
        </div>
        <div className="font-display text-3xl font-bold text-ink tabular-nums flex items-baseline gap-2">
          <span>{stats?.users.verifiedEmails ?? 0}</span>
          <span className="text-xs font-sans font-semibold text-success-ink whitespace-nowrap">
            ({verifiedPercent}%)
          </span>
        </div>
        <div className="pt-2.5 border-t border-line text-xs text-ink-muted flex flex-wrap items-center justify-between gap-2 tabular-nums">
          <span className="whitespace-nowrap">Chờ OTP: {stats?.users.unverifiedEmails ?? 0}</span>
          <span className="text-warning-ink font-medium whitespace-nowrap">Băm SHA-256</span>
        </div>
      </div>

      <div className="surface-card p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm font-medium text-ink-secondary">Phiên đang hoạt động</span>
          <div className="w-8 h-8 shrink-0 rounded-xl bg-accent-soft text-accent-ink flex items-center justify-center">
            <Activity className="w-4 h-4" />
          </div>
        </div>
        <div className="font-display text-3xl font-bold text-ink tabular-nums">
          {stats?.security.activeSessions ?? 0}
        </div>
        <div className="pt-2.5 border-t border-line text-xs text-ink-muted flex flex-wrap items-center justify-between gap-2">
          <span className="whitespace-nowrap">Bảo vệ phiên đơn</span>
          <span className="text-accent-ink font-medium whitespace-nowrap">Thời gian thực</span>
        </div>
      </div>

      <div className="surface-card p-5 space-y-3 border-phenol/30 bg-phenol-soft/40">
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm font-medium text-phenol-ink">Thu hồi phiên (24h)</span>
          <div className="w-8 h-8 shrink-0 rounded-xl bg-phenol-soft text-phenol-ink flex items-center justify-center">
            <ShieldAlert className="w-4 h-4" />
          </div>
        </div>
        <div className="font-display text-3xl font-bold text-phenol-ink tabular-nums">
          {stats?.security.revokedLast24h ?? 0}
        </div>
        <div className="pt-2.5 border-t border-phenol/20 text-xs text-phenol-ink flex flex-wrap items-center justify-between gap-2">
          <span className="whitespace-nowrap">Xung đột thiết bị</span>
          <span className="font-semibold whitespace-nowrap">Đã thu hồi</span>
        </div>
      </div>
    </section>
  );
}

function DashboardSummaryCards({ stats }: { stats: DashboardData["stats"] | undefined }) {
  return (
    <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div className="surface-card p-6 space-y-4 min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-base font-bold text-ink flex items-center gap-2 min-w-0">
            <FileCheck2 className="w-4 h-4 text-accent shrink-0" />
            <span>Ngân hàng đề thi THPT 2025</span>
          </h2>
          <Link
            href="/admin-portal/exams"
            className="text-xs font-medium text-accent hover:text-accent-hover hover:underline inline-flex items-center gap-1 shrink-0 whitespace-nowrap"
          >
            Quản lý <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
          </Link>
        </div>

        <div className="divide-y divide-line text-sm">
          <div className="flex items-center justify-between gap-2.5 py-2.5">
            <span className="text-ink-secondary">Tổng số đề thi</span>
            <span className="font-semibold text-ink tabular-nums whitespace-nowrap">
              {stats?.exams.total ?? 0} đề
            </span>
          </div>
          <div className="flex items-center justify-between gap-2.5 py-2.5">
            <span className="text-ink-secondary">Đã kiểm duyệt &amp; công khai</span>
            <span className="font-semibold text-success-ink tabular-nums whitespace-nowrap">
              {stats?.exams.published ?? 0} đề
            </span>
          </div>
          <div className="flex items-center justify-between gap-2.5 py-2.5">
            <span className="text-ink-secondary">Số lượt học sinh nộp bài</span>
            <span className="font-semibold text-accent-ink tabular-nums whitespace-nowrap">
              {stats?.exams.submissions ?? 0} lượt
            </span>
          </div>
          <div className="flex items-center justify-between gap-2.5 pt-2.5">
            <span className="text-ink-secondary">Điểm trung bình hệ thống</span>
            <span className="font-semibold text-sodium-ink tabular-nums whitespace-nowrap">
              {stats?.exams.avgScore ?? 0} / 10.0
            </span>
          </div>
        </div>
      </div>

      <div className="surface-card p-6 space-y-4 min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-base font-bold text-ink flex items-center gap-2 min-w-0">
            <BookOpen className="w-4 h-4 text-copper-ink shrink-0" />
            <span>Chương trình Hóa học THPT</span>
          </h2>
          <Link
            href="/teacher/lessons"
            className="text-xs font-medium text-accent hover:text-accent-hover hover:underline inline-flex items-center gap-1 shrink-0 whitespace-nowrap"
          >
            3 bộ sách <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
          </Link>
        </div>

        <div className="divide-y divide-line text-sm">
          <div className="flex items-center justify-between gap-2.5 py-2.5">
            <span className="text-ink-secondary">Tổng chuyên đề</span>
            <span className="font-semibold text-ink tabular-nums whitespace-nowrap">
              {stats?.curriculum.topics ?? 0} chuyên đề
            </span>
          </div>
          <div className="flex items-center justify-between gap-2.5 py-2.5">
            <span className="text-ink-secondary">Bài giảng lý thuyết</span>
            <span className="font-semibold text-copper-ink tabular-nums whitespace-nowrap">
              {stats?.curriculum.lessons ?? 0} bài giảng
            </span>
          </div>
          <div className="flex items-center justify-between gap-2.5 py-2.5">
            <span className="text-ink-secondary shrink-0">Danh pháp IUPAC</span>
            <span className="font-medium text-ink text-right min-w-0">
              Sodium, Potassium, Ester...
            </span>
          </div>
          <div className="flex items-center justify-between gap-2.5 pt-2.5">
            <span className="text-ink-secondary shrink-0">Định luật bảo toàn</span>
            <span className="font-medium text-ink text-right min-w-0">
              e, Khối lượng, Mol, Điện tích
            </span>
          </div>
        </div>
      </div>

      <div className="surface-card p-6 space-y-4 min-w-0 flex flex-col justify-between">
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-base font-bold text-ink flex items-center gap-2 min-w-0">
              <Shield className="w-4 h-4 text-phenol-ink shrink-0" />
              <span>Kiểm soát rủi ro &amp; khẩn cấp</span>
            </h2>
          </div>

          <div className="flex items-center justify-between gap-2.5 p-3.5 rounded-xl bg-subtle text-sm">
            <span className="text-ink-secondary">Tài khoản đang bị khóa</span>
            <span className="font-semibold text-phenol-ink tabular-nums whitespace-nowrap">
              {stats?.users.lockedUsers ?? 0} tài khoản
            </span>
          </div>

          <div className="p-3.5 rounded-xl bg-phenol-soft border border-phenol/20 text-xs text-phenol-ink leading-relaxed">
            Tài khoản bị khóa sẽ lập tức bị hủy phiên hoạt động trên toàn bộ thiết bị và cần xác
            thực OTP khẩn cấp để mở lại.
          </div>
        </div>

        <div className="flex flex-wrap gap-2.5 pt-1">
          <Link
            href="/admin-portal/users?status=LOCKED"
            className="flex-1 min-w-[120px] py-2 px-3 rounded-xl bg-surface hover:bg-subtle border border-line-strong text-ink text-center font-medium text-xs whitespace-nowrap transition-colors"
          >
            Xem tài khoản bị khóa
          </Link>
          <Link
            href="/admin-portal/security-logs"
            className="flex-1 min-w-[120px] py-2 px-3 rounded-xl bg-phenol-soft hover:bg-phenol/15 border border-phenol/30 text-phenol-ink text-center font-semibold text-xs whitespace-nowrap transition-colors"
          >
            Nhật ký an ninh
          </Link>
        </div>
      </div>
    </section>
  );
}

function AdminDashboardContent() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const inFlightRef = useRef(false);
  const abortControllerRef = useRef<AbortController | null>(null);

  const loadData = useCallback(async (force = false) => {
    if (inFlightRef.current && !force) return;
    if (force && abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    const controller = new AbortController();
    abortControllerRef.current = controller;
    inFlightRef.current = true;

    try {
      const res = await fetch("/api/admin/dashboard", {
        cache: "no-store",
        signal: controller.signal,
      });
      if (!res.ok) {
        setLoadError(`Không thể tải dữ liệu bảng điều khiển (HTTP ${res.status}).`);
        return;
      }
      const json = await res.json();
      if (json.ok) {
        setData(json);
        setLoadError(null);
      } else {
        setLoadError(json.error || "Không thể tải dữ liệu bảng điều khiển.");
      }
    } catch (err: unknown) {
      if (err instanceof DOMException && err.name === "AbortError") {
        return;
      }
      setLoadError("Không thể kết nối máy chủ để cập nhật bảng điều khiển.");
    } finally {
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
        inFlightRef.current = false;
      }
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadData();

    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        void loadData();
      }
    }, 6000);

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        void loadData();
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      abortControllerRef.current?.abort();
    };
  }, [loadData]);

  if (loading && !data) {
    return (
      <div className="py-24 text-center space-y-3">
        <div className="w-11 h-11 mx-auto rounded-2xl bg-accent-soft text-accent flex items-center justify-center">
          <Loader2 className="w-5 h-5 animate-spin" />
        </div>
        <p className="text-sm text-ink-secondary">
          Đang tải dữ liệu Trung tâm Quản trị ChemVerse VN...
        </p>
      </div>
    );
  }

  const verifiedPercent = data?.stats.users.total
    ? Math.round((data.stats.users.verifiedEmails / data.stats.users.total) * 100)
    : 0;

  return (
    <div className="space-y-6 min-w-0">
      {loadError && (
        <div
          role="alert"
          className="p-3.5 rounded-xl bg-phenol-soft border border-phenol/30 text-sm text-phenol-ink flex items-center gap-2.5"
        >
          <ShieldAlert className="w-4 h-4 shrink-0" />
          <span>{loadError}</span>
        </div>
      )}

      {/* 1. Header */}
      <section className="surface-card rounded-3xl p-6 sm:p-8 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1.5 min-w-0">
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-ink tracking-tight">
            Tổng quan hoạt động và quản trị hệ thống
          </h1>
          <p className="text-sm text-ink-secondary max-w-2xl leading-relaxed">
            Theo dõi số liệu người dùng, tiến độ ôn thi THPT 2025 và trạng thái bảo mật phiên
            đăng nhập theo chuẩn GDPT 2018.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setRefreshing(true);
            void loadData(true);
          }}
          className="btn-secondary text-sm shrink-0"
        >
          <RefreshCw className={`w-4 h-4 text-accent shrink-0 ${refreshing ? "animate-spin" : ""}`} />
          <span>Cập nhật số liệu</span>
        </button>
      </section>

      {/* 2. KPI Cards */}
      <DashboardKpiSection stats={data?.stats} verifiedPercent={verifiedPercent} />

      {/* 3. Phân bố học liệu, đề thi & Kiểm soát rủi ro */}
      <DashboardSummaryCards stats={data?.stats} />

      {/* 4. Hoạt động an ninh gần nhất & Tài khoản mới nhất */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Nhật ký phiên gần đây */}
        <div className="lg:col-span-8 min-w-0 surface-card p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-base font-bold text-ink flex items-center gap-2 min-w-0">
              <Activity className="w-4 h-4 text-accent shrink-0" />
              <span>Nhật ký phiên đăng nhập gần đây</span>
            </h2>
            <Link
              href="/admin-portal/security-logs"
              className="text-xs font-medium text-accent hover:text-accent-hover hover:underline inline-flex items-center gap-1 shrink-0 whitespace-nowrap"
            >
              Xem tất cả <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
            </Link>
          </div>

          <div className="w-full max-w-full overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead className="text-ink-muted border-b border-line text-xs font-medium">
                <tr>
                  <th className="py-2.5 pr-3 whitespace-nowrap">Thời gian</th>
                  <th className="py-2.5 pr-3 whitespace-nowrap">Tài khoản</th>
                  <th className="py-2.5 pr-3 whitespace-nowrap">Thiết bị &amp; IP</th>
                  <th className="py-2.5 pr-3 whitespace-nowrap">Trạng thái</th>
                  <th className="py-2.5 text-right whitespace-nowrap">Thu hồi bởi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {data?.recentLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-subtle/60 transition-colors">
                    <td className="py-3 pr-3 text-xs text-ink-secondary tabular-nums whitespace-nowrap">
                      {new Date(log.loginAt).toLocaleTimeString("vi-VN", {
                        hour: "2-digit",
                        minute: "2-digit",
                        second: "2-digit",
                      })}
                    </td>
                    <td className="py-3 pr-3 min-w-0">
                      <div className="font-semibold text-ink text-xs truncate max-w-[160px]">
                        {log.user.fullName}
                      </div>
                      <div className="text-xs text-ink-muted truncate max-w-[160px]">
                        {log.user.email}
                      </div>
                    </td>
                    <td className="py-3 pr-3 min-w-0">
                      <div className="font-medium text-ink text-xs truncate max-w-[160px]">
                        {log.deviceName}
                      </div>
                      <div className="text-xs font-code text-ink-muted tabular-nums whitespace-nowrap">
                        {log.ipAddress}
                      </div>
                    </td>
                    <td className="py-3 pr-3 whitespace-nowrap text-xs">
                      <SessionStatusBadge status={log.status} />
                    </td>
                    <td className="py-3 text-right text-xs text-ink-muted max-w-[150px] truncate">
                      {log.revokedByDevice || "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Tài khoản mới nhất */}
        <div className="lg:col-span-4 min-w-0 surface-card p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-base font-bold text-ink flex items-center gap-2 min-w-0">
              <Users className="w-4 h-4 text-accent shrink-0" />
              <span>Tài khoản mới nhất</span>
            </h2>
            <Link
              href="/admin-portal/users"
              className="text-xs font-medium text-accent hover:text-accent-hover hover:underline inline-flex items-center gap-1 shrink-0 whitespace-nowrap"
            >
              Xem tất cả <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
            </Link>
          </div>

          <div className="divide-y divide-line">
            {data?.recentUsers.map((u) => (
              <div
                key={u.id}
                className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-2.5 text-xs"
              >
                <div className="min-w-0">
                  <div className="font-semibold text-ink flex items-center gap-1.5 min-w-0">
                    <span className="truncate">{u.fullName}</span>
                    {u.isLocked && (
                      <span className="px-1.5 py-0.5 whitespace-nowrap shrink-0 rounded bg-phenol-soft text-phenol-ink text-xs font-medium">
                        Đang khóa
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-ink-muted truncate mt-0.5">{u.email}</div>
                </div>

                <div className="text-right shrink-0 space-y-1">
                  <span
                    className={`px-2 py-0.5 rounded-md text-xs font-medium whitespace-nowrap inline-block tabular-nums ${
                      u.role === "TEACHER"
                        ? "bg-copper-soft text-copper-ink"
                        : u.role === "ADMIN"
                        ? "bg-phenol-soft text-phenol-ink"
                        : "bg-accent-soft text-accent-ink"
                    }`}
                  >
                    {u.role === "STUDENT"
                      ? `Khối ${u.grade}`
                      : u.role === "TEACHER"
                      ? "Giáo viên"
                      : "Quản trị"}
                  </span>
                  <div className="text-xs whitespace-nowrap">
                    {u.isEmailVerified ? (
                      <span className="inline-flex items-center gap-1 text-success-ink">
                        <Check className="w-3 h-3 shrink-0" /> Email
                      </span>
                    ) : (
                      <span className="text-warning-ink">Chờ OTP</span>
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
        <div className="py-20 text-center text-sm text-ink-muted">
          Đang khởi động bảng điều khiển quản trị...
        </div>
      }
    >
      <AdminDashboardContent />
    </Suspense>
  );
}
