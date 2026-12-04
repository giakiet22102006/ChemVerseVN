"use client";

import React from "react";
import Image from "next/image";
import {
  AlertTriangle,
  Camera,
  CameraOff,
  Eye,
  MessageSquare,
  RefreshCw,
  ShieldAlert,
  Trash2,
  Video,
} from "lucide-react";
import type { ProctorSession } from "../_types";
import { formatCountdown } from "../_utils";

interface ProctorTabProps {
  proctorFilter: "ACTIVE" | "ALL";
  onFilterChange: (filter: "ACTIVE" | "ALL") => void;
  autoRefresh: boolean;
  onAutoRefreshChange: (enabled: boolean) => void;
  loading: boolean;
  disqualifying: boolean;
  uniqueSessions: ProctorSession[];
  activeSessions: ProctorSession[];
  displayedSessions: ProctorSession[];
  onRefresh: () => void;
  onClearSessions: () => void;
  onSelectDetail: (session: ProctorSession) => void;
  onOpenWarning: (session: ProctorSession) => void;
  onForceSubmit: (sessionId: string, studentName: string) => void;
}

export function ProctorTab({
  proctorFilter,
  onFilterChange,
  autoRefresh,
  onAutoRefreshChange,
  loading,
  disqualifying,
  uniqueSessions,
  activeSessions,
  displayedSessions,
  onRefresh,
  onClearSessions,
  onSelectDetail,
  onOpenWarning,
  onForceSubmit,
}: ProctorTabProps) {
  const avgIntegrity =
    activeSessions.length > 0
      ? Math.round(
          activeSessions.reduce((acc, s) => acc + (s.integrityScore ?? 100), 0) /
            activeSessions.length
        )
      : 100;

  return (
    <div className="space-y-6 animate-in fade-in duration-150 min-w-0">
      {/* Control Bar & Live Stats */}
      <div className="lab-glass-card rounded-3xl p-5 sm:p-6 border border-rose-500/30 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-rose-500/20 border border-rose-500/40 flex items-center justify-center text-rose-400">
            <Video className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-base sm:text-lg font-black text-white">
                Phòng Giám Sát Trực Tiếp (Live Proctoring Center)
              </h2>
              <span className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-[11px] font-mono font-bold">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
                </span>
                AI &amp; CAMERA ĐANG QUAN SÁT
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Ảnh chụp webcam cập nhật tự động định kỳ 20–25s và chụp tức thời khi phát hiện chuyển tab, thoát toàn màn hình hoặc copy/paste.
            </p>
          </div>
        </div>

        {/* Action toggles */}
        <div className="flex items-center gap-2 flex-wrap">
          <div className="h-9 inline-flex items-center gap-1 bg-slate-900 p-0.5 px-1 rounded-xl border border-slate-800 text-xs font-semibold">
            <button
              type="button"
              onClick={() => onFilterChange("ACTIVE")}
              className={`h-8 px-3 rounded-lg transition cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap ${
                proctorFilter === "ACTIVE"
                  ? "bg-rose-500/20 text-rose-300 font-bold border border-rose-500/30"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
              <span>Đang thi ({activeSessions.length})</span>
            </button>
            <button
              type="button"
              onClick={() => onFilterChange("ALL")}
              className={`h-8 px-3 rounded-lg transition cursor-pointer inline-flex items-center whitespace-nowrap ${
                proctorFilter === "ALL"
                  ? "bg-slate-800 text-white font-bold"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              <span>Tất cả ({uniqueSessions.length})</span>
            </button>
          </div>

          <label className="h-9 px-3 rounded-xl bg-slate-900 border border-slate-800 inline-flex items-center gap-2 text-xs text-slate-300 font-semibold cursor-pointer whitespace-nowrap">
            <input
              type="checkbox"
              checked={autoRefresh}
              onChange={(e) => onAutoRefreshChange(e.target.checked)}
              className="rounded border-slate-700 text-rose-500 focus:ring-rose-500 shrink-0"
            />
            <span>Tự động (5s)</span>
          </label>

          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            className="h-9 px-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition disabled:opacity-50 whitespace-nowrap"
            title="Tải lại ngay lập tức dữ liệu camera và phòng thi"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 text-[#00F5D4] shrink-0 ${loading ? "animate-spin" : ""}`}
            />
            <span>Làm mới</span>
          </button>

          <button
            type="button"
            onClick={onClearSessions}
            disabled={loading || uniqueSessions.length === 0}
            className="h-9 px-3 rounded-xl bg-slate-900 hover:bg-rose-950/40 border border-slate-700 hover:border-rose-500/50 text-slate-300 hover:text-rose-300 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition disabled:opacity-40 whitespace-nowrap"
            title="Dọn dẹp và xóa các camera/phiên giám sát cũ của lớp"
          >
            <Trash2 className="w-3.5 h-3.5 text-rose-400 shrink-0" />
            <span>Dọn dẹp</span>
          </button>
        </div>
      </div>

      {/* Quick Metrics Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800">
          <span className="text-slate-400 text-xs">Tổng học sinh đang thi</span>
          <div className="text-2xl font-black text-white mt-1">
            {activeSessions.length}
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800">
          <span className="text-slate-400 text-xs">Camera đang mở</span>
          <div className="text-2xl font-black text-emerald-400 mt-1">
            {activeSessions.filter((s) => s.cameraActive).length} /{" "}
            {activeSessions.length || 0}
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800">
          <span className="text-slate-400 text-xs">
            Phát hiện dấu hiệu gian lận
          </span>
          <div className="text-2xl font-black text-rose-400 mt-1">
            {activeSessions.filter((s) => (s.violationsCount || 0) > 0).length} em
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800">
          <span className="text-slate-400 text-xs">Điểm trung thực TB</span>
          <div className="text-2xl font-black text-[#00F5D4] mt-1">
            {avgIntegrity}%
          </div>
        </div>
      </div>

      {/* Live Camera Grid */}
      {displayedSessions.length === 0 ? (
        <div className="p-12 rounded-3xl bg-slate-900/50 border border-dashed border-slate-800 text-center space-y-4">
          <div className="w-16 h-16 rounded-3xl bg-slate-800/80 flex items-center justify-center mx-auto text-slate-500">
            <CameraOff className="w-8 h-8" />
          </div>
          <div className="space-y-1">
            <h3 className="text-sm font-bold text-slate-300">
              {proctorFilter === "ACTIVE"
                ? "Chưa có học sinh nào đang làm bài thi"
                : "Chưa có dữ liệu giám sát phòng thi"}
            </h3>
            <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
              {proctorFilter === "ACTIVE"
                ? "Hiện tại không có học sinh nào trong lớp đang mở đề thi. Khi học sinh truy cập vào làm đề, webcam và hệ thống chống gian lận AI sẽ tự động xuất hiện tại đây."
                : "Lớp học chưa có phiên giám sát nào được lưu lại."}
            </p>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {displayedSessions.map((session) => {
            const violations = session.violationsCount || 0;
            const integrity = session.integrityScore ?? 100;
            const isViolated = violations > 0;
            const isHighRisk = violations >= 2 || integrity < 60;

            return (
              <div
                key={session.id}
                className={`group rounded-2xl overflow-hidden bg-slate-950 border transition-all duration-200 flex flex-col justify-between ${
                  isHighRisk
                    ? "border-rose-500/80 shadow-lg shadow-rose-500/10 ring-1 ring-rose-500/50"
                    : isViolated
                      ? "border-amber-500/60"
                      : "border-slate-800 hover:border-slate-700"
                }`}
              >
                {/* Card Header */}
                <div className="p-3 bg-slate-900/90 border-b border-slate-800/80 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <h4
                      className="text-xs font-bold text-white truncate"
                      title={session.studentName}
                    >
                      {session.studentName}
                    </h4>
                    <span className="text-[10px] text-slate-400 block truncate">
                      {session.studentEmail}
                    </span>
                  </div>

                  {session.cameraActive ? (
                    <span className="shrink-0 px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-[10px] font-mono font-bold flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                      Cam Bật
                    </span>
                  ) : (
                    <span className="shrink-0 px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-400 border border-rose-500/30 text-[10px] font-mono font-bold flex items-center gap-1">
                      Cam Tắt
                    </span>
                  )}
                </div>

                {/* Card Video/Snapshot Feed */}
                <div className="relative aspect-video bg-slate-900 flex items-center justify-center overflow-hidden">
                  {session.latestSnapshot ? (
                    <Image
                      src={session.latestSnapshot}
                      alt={session.studentName}
                      fill
                      unoptimized
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                      className="object-cover"
                    />
                  ) : (
                    <div className="text-center p-4 space-y-1">
                      <Camera className="w-8 h-8 text-slate-600 mx-auto" />
                      <span className="text-[10px] text-slate-500 block">
                        Chờ tín hiệu webcam...
                      </span>
                    </div>
                  )}

                  {/* Top Overlay: Progress & Time Left */}
                  <div className="absolute top-2 left-2 right-2 flex items-center justify-between text-[10px] font-mono font-bold text-white pointer-events-none">
                    <span className="px-2 py-0.5 rounded-md bg-black/70 backdrop-blur-sm border border-white/10">
                      Câu {session.currentQuestion || 1}/
                      {session.totalQuestions || 28}
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-black/70 backdrop-blur-sm border border-white/10 text-[#00F5D4]">
                      {formatCountdown(session.timeLeftSeconds || 0)}
                    </span>
                  </div>

                  {/* High Risk Ribbon */}
                  {isHighRisk && (
                    <div className="absolute inset-x-0 bottom-0 py-1 bg-rose-600/90 backdrop-blur-sm text-center text-[10px] font-bold text-white flex items-center justify-center gap-1">
                      <AlertTriangle className="w-3 h-3" />
                      CẢNH BÁO: NGUY CƠ GIAN LẬN CAO
                    </div>
                  )}
                </div>

                {/* Card Footer Metrics & Actions */}
                <div className="p-3 bg-slate-900/60 space-y-2.5">
                  <div className="flex items-center justify-between text-xs font-mono">
                    <div className="flex items-center gap-1">
                      <span className="text-slate-400 text-[10px]">
                        Vi phạm:
                      </span>
                      <span
                        className={`px-1.5 py-0.5 whitespace-nowrap shrink-0 rounded text-[11px] font-bold ${
                          violations > 0
                            ? "bg-rose-500/20 text-rose-400 border border-rose-500/30"
                            : "text-slate-300"
                        }`}
                      >
                        {violations} lần
                      </span>
                    </div>

                    <div className="flex items-center gap-1">
                      <span className="text-slate-400 text-[10px]">
                        Trung thực:
                      </span>
                      <span
                        className={`font-bold ${
                          integrity >= 80
                            ? "text-emerald-400"
                            : integrity >= 50
                              ? "text-amber-400"
                              : "text-rose-400"
                        }`}
                      >
                        {integrity}%
                      </span>
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="grid grid-cols-3 gap-1.5 pt-1 border-t border-slate-800">
                    <button
                      type="button"
                      onClick={() => onSelectDetail(session)}
                      className="px-2 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[10px] font-bold flex items-center justify-center gap-1 cursor-pointer transition"
                      title="Xem chi tiết ảnh webcam phóng to và nhật ký vi phạm"
                    >
                      <Eye className="w-3 h-3 text-[#00F5D4]" />
                      <span>Nhật ký</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onOpenWarning(session)}
                      className="px-2 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-300 text-[10px] font-bold flex items-center justify-center gap-1 cursor-pointer transition"
                      title="Gửi nhắc nhở trực tiếp đến màn hình học sinh"
                    >
                      <MessageSquare className="w-3 h-3 text-amber-400" />
                      <span>Nhắc nhở</span>
                    </button>

                    <button
                      type="button"
                      disabled={disqualifying}
                      onClick={() =>
                        onForceSubmit(session.id, session.studentName)
                      }
                      className="px-2 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-400 text-[10px] font-bold flex items-center justify-center gap-1 cursor-pointer transition disabled:opacity-50"
                      title="Đình chỉ thi &amp; ép nộp bài ngay"
                    >
                      <ShieldAlert className="w-3 h-3 text-rose-500" />
                      <span>Đình chỉ</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
