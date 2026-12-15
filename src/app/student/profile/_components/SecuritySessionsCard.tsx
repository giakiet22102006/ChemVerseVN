"use client";

import React from "react";
import { Clock, Globe, Info, Laptop, ShieldCheck } from "lucide-react";

export interface SessionLogItem {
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

interface SecuritySessionsCardProps {
  recentSessions?: SessionLogItem[];
}

export function SecuritySessionsCard({ recentSessions }: SecuritySessionsCardProps) {
  return (
    <section className="space-y-6">
      <div className="rounded-3xl bg-surface border border-line p-6 space-y-5">
        <div className="border-b border-line pb-4">
          <h3 className="font-display text-base font-bold text-ink flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-success shrink-0" />
            Bảo mật &amp; phiên đăng nhập
          </h3>
          <p className="text-xs text-ink-secondary mt-1">
            Cơ chế khóa phiên một thiết bị bảo vệ đề thi và kết quả học tập.
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-success-soft border border-success/25 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-success-ink flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-success shrink-0" />
              Phiên hiện tại đang khóa
            </span>
            <span className="text-[11px] font-code font-semibold px-2 py-0.5 rounded-md bg-surface text-success-ink border border-success/30">
              ACTIVE
            </span>
          </div>

          <div className="text-xs text-ink-secondary space-y-1.5">
            <div className="flex items-center gap-2">
              <Laptop className="w-3.5 h-3.5 text-ink-muted shrink-0" />
              <span>Trình duyệt &amp; thiết bị này</span>
            </div>
            <div className="flex items-center gap-2">
              <Globe className="w-3.5 h-3.5 text-ink-muted shrink-0" />
              <span>Cơ chế SSE Heartbeat (3s/lần)</span>
            </div>
          </div>
        </div>

        <div className="space-y-3">
          <h4 className="text-xs font-semibold text-ink flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-accent shrink-0" />
            Lịch sử đăng nhập gần đây
          </h4>

          {!recentSessions || recentSessions.length === 0 ? (
            <p className="text-xs text-ink-muted">Chưa có nhật ký phiên đăng nhập.</p>
          ) : (
            <div className="space-y-2">
              {recentSessions.slice(0, 4).map((s) => (
                <div
                  key={s.id}
                  className="p-3 rounded-xl bg-subtle border border-line text-xs space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-ink min-w-0 truncate">
                      {s.deviceName || `${s.os} - ${s.browser}`}
                    </span>
                    <span
                      className={`text-[11px] font-semibold px-2 py-0.5 rounded-md shrink-0 whitespace-nowrap ${
                        s.status === "ACTIVE"
                          ? "bg-success-soft text-success-ink"
                          : s.status === "REVOKED_BY_NEW_DEVICE"
                          ? "bg-warning-soft text-warning-ink"
                          : s.status === "EMERGENCY_ACCOUNT_LOCK"
                          ? "bg-phenol-soft text-phenol-ink"
                          : "bg-surface text-ink-muted border border-line"
                      }`}
                    >
                      {s.status === "ACTIVE"
                        ? "Đang hoạt động"
                        : s.status === "REVOKED_BY_NEW_DEVICE"
                        ? "Thu hồi (Thiết bị mới)"
                        : s.status === "EMERGENCY_ACCOUNT_LOCK"
                        ? "Khóa khẩn cấp"
                        : s.status === "LOGGED_OUT"
                        ? "Đã đăng xuất"
                        : s.status}
                    </span>
                  </div>
                  <div className="text-xs text-ink-muted flex items-center justify-between gap-2 tabular-nums">
                    <span className="min-w-0 truncate font-code">{s.ipAddress}</span>
                    <span className="shrink-0 whitespace-nowrap">
                      {new Date(s.loginAt).toLocaleDateString("vi-VN", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="p-3.5 rounded-2xl bg-subtle border border-line text-xs text-ink-secondary space-y-1">
          <div className="font-semibold text-ink flex items-center gap-1.5">
            <Info className="w-3.5 h-3.5 text-accent shrink-0" />
            Lưu ý bảo mật
          </div>
          <p className="leading-relaxed">
            Nếu phát hiện thiết bị lạ đăng nhập, hệ thống sẽ tự động khóa và gửi cảnh báo về hộp thư
            Gmail của bạn.
          </p>
        </div>
      </div>
    </section>
  );
}
