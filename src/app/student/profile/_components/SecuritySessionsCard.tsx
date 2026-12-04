"use client";

import React from "react";
import { Clock, Globe, Laptop, ShieldCheck } from "lucide-react";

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
      <div className="rounded-3xl lab-glass-card border border-slate-800 p-6 space-y-5">
        <div className="border-b border-slate-800/80 pb-3">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-emerald-400" />
            Bảo Mật &amp; Phiên Đăng Nhập
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Cơ chế Single-Device Active Session Lock bảo vệ đề thi và kết quả học tập.
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-slate-950/90 border border-emerald-500/30 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-emerald-400 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              Phiên Hiện Tại Đang Khóa
            </span>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
              ACTIVE
            </span>
          </div>

          <div className="text-xs text-slate-300 space-y-1.5 font-mono text-[11px]">
            <div className="flex items-center gap-2">
              <Laptop className="w-3.5 h-3.5 text-slate-400" />
              <span>Trình duyệt &amp; Thiết bị này</span>
            </div>
            <div className="flex items-center gap-2">
              <Globe className="w-3.5 h-3.5 text-slate-400" />
              <span>Cơ chế SSE Heartbeat (3s/lần)</span>
            </div>
          </div>
        </div>

        <div className="space-y-3">
          <h4 className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-sky-400" />
            Lịch Sử Đăng Nhập Gần Đây
          </h4>

          {!recentSessions || recentSessions.length === 0 ? (
            <p className="text-xs text-slate-500 italic">Chưa có nhật ký phiên đăng nhập.</p>
          ) : (
            <div className="space-y-2">
              {recentSessions.slice(0, 4).map((s) => (
                <div
                  key={s.id}
                  className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-slate-200 min-w-0 truncate">
                      {s.deviceName || `${s.os} - ${s.browser}`}
                    </span>
                    <span
                      className={`text-[10px] font-mono px-1.5 py-0.5 rounded shrink-0 whitespace-nowrap ${
                        s.status === "ACTIVE"
                          ? "bg-emerald-500/15 text-emerald-400"
                          : s.status === "REVOKED_BY_NEW_DEVICE"
                          ? "bg-amber-500/15 text-amber-300"
                          : s.status === "EMERGENCY_ACCOUNT_LOCK"
                          ? "bg-rose-500/15 text-rose-400"
                          : "bg-slate-800 text-slate-400"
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
                  <div className="text-[11px] text-slate-400 flex items-center justify-between gap-2">
                    <span className="min-w-0 truncate">{s.ipAddress}</span>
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

        <div className="p-3.5 rounded-2xl bg-slate-900/50 border border-slate-800/80 text-[11px] text-slate-400 space-y-1">
          <div className="font-bold text-slate-300">💡 Lưu ý bảo mật:</div>
          <p>
            Nếu phát hiện thiết bị lạ đăng nhập, hệ thống sẽ tự động khóa và gửi cảnh báo về hộp thư Gmail của bạn ngay lập tức.
          </p>
        </div>
      </div>
    </section>
  );
}
