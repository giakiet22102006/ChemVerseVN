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

function ProctorSessionCard({
  session,
  disqualifying,
  onSelectDetail,
  onOpenWarning,
  onForceSubmit,
}: {
  session: ProctorSession;
  disqualifying: boolean;
  onSelectDetail: (session: ProctorSession) => void;
  onOpenWarning: (session: ProctorSession) => void;
  onForceSubmit: (sessionId: string, studentName: string) => void;
}) {
  const violations = session.violationsCount || 0;
  const integrity = session.integrityScore ?? 100;
  const isViolated = violations > 0;
  const isHighRisk = violations >= 2 || integrity < 60;

  const cardBorderClass = isHighRisk
    ? "border-phenol ring-1 ring-phenol/30"
    : isViolated
      ? "border-warning"
      : "border-line hover:border-line-strong";

  const integrityColorClass =
    integrity >= 80
      ? "text-success-ink"
      : integrity >= 50
        ? "text-warning-ink"
        : "text-phenol-ink";

  return (
    <div
      className={`group rounded-2xl overflow-hidden bg-surface border transition-colors flex flex-col justify-between ${cardBorderClass}`}
    >
      {/* Card Header */}
      <div className="p-3 bg-surface border-b border-line flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h4
            className="text-sm font-semibold text-ink truncate"
            title={session.studentName}
          >
            {session.studentName}
          </h4>
          <span className="text-xs text-ink-muted block truncate">
            {session.studentEmail}
          </span>
        </div>

        {session.cameraActive ? (
          <span className="shrink-0 px-2 py-0.5 rounded-full bg-success-soft text-success-ink border border-success/30 text-xs font-medium inline-flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-success" />
            <span>Cam bật</span>
          </span>
        ) : (
          <span className="shrink-0 px-2 py-0.5 rounded-full bg-phenol-soft text-phenol-ink border border-phenol/30 text-xs font-medium inline-flex items-center gap-1">
            <span>Cam tắt</span>
          </span>
        )}
      </div>

      {/* Card Video/Snapshot Feed (buồng quan sát tối cục bộ cho hình ảnh webcam) */}
      <div className="relative aspect-video surface-optical flex items-center justify-center overflow-hidden">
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
          <div className="text-center p-4 space-y-1.5">
            <Camera className="w-7 h-7 text-optical-ink/60 mx-auto" />
            <span className="text-xs text-optical-ink/70 block">
              Chờ tín hiệu webcam...
            </span>
          </div>
        )}

        {/* Top Overlay: Progress & Time Left */}
        <div className="absolute top-2 left-2 right-2 flex items-center justify-between text-xs font-medium text-white pointer-events-none tabular-nums">
          <span className="px-2 py-0.5 rounded-md bg-optical/80 border border-white/15">
            Câu {session.currentQuestion || 1}/{session.totalQuestions || 28}
          </span>
          <span className="px-2 py-0.5 rounded-md bg-optical/80 border border-white/15 font-code">
            {formatCountdown(session.timeLeftSeconds || 0)}
          </span>
        </div>

        {/* High Risk Ribbon */}
        {isHighRisk && (
          <div className="absolute inset-x-0 bottom-0 py-1.5 px-2 bg-phenol text-center text-xs font-semibold text-white flex items-center justify-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
            <span>Cảnh báo: Nguy cơ gian lận cao</span>
          </div>
        )}
      </div>

      {/* Card Footer Metrics & Actions */}
      <div className="p-3 bg-surface space-y-2.5">
        <div className="flex items-center justify-between text-xs tabular-nums">
          <div className="flex items-center gap-1.5">
            <span className="text-ink-muted">Vi phạm:</span>
            <span
              className={`px-1.5 py-0.5 whitespace-nowrap shrink-0 rounded font-semibold ${
                violations > 0
                  ? "bg-phenol-soft text-phenol-ink border border-phenol/30"
                  : "text-ink-secondary"
              }`}
            >
              {violations} lần
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-ink-muted">Trung thực:</span>
            <span className={`font-bold ${integrityColorClass}`}>
              {integrity}%
            </span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="grid grid-cols-3 gap-1.5 pt-2 border-t border-line">
          <button
            type="button"
            onClick={() => onSelectDetail(session)}
            className="px-2 py-1.5 rounded-lg bg-subtle hover:bg-accent-soft text-ink hover:text-accent-ink border border-line text-xs font-medium flex items-center justify-center gap-1 cursor-pointer transition-colors"
            title="Xem chi tiết ảnh webcam phóng to và nhật ký vi phạm"
          >
            <Eye className="w-3.5 h-3.5 shrink-0" />
            <span>Nhật ký</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenWarning(session)}
            className="px-2 py-1.5 rounded-lg bg-warning-soft hover:bg-warning/20 border border-warning/30 text-warning-ink text-xs font-medium flex items-center justify-center gap-1 cursor-pointer transition-colors"
            title="Gửi nhắc nhở trực tiếp đến màn hình học sinh"
          >
            <MessageSquare className="w-3.5 h-3.5 shrink-0" />
            <span>Nhắc nhở</span>
          </button>

          <button
            type="button"
            disabled={disqualifying}
            onClick={() => onForceSubmit(session.id, session.studentName)}
            className="px-2 py-1.5 rounded-lg bg-phenol-soft hover:bg-phenol/20 border border-phenol/30 text-phenol-ink text-xs font-medium flex items-center justify-center gap-1 cursor-pointer transition-colors disabled:opacity-50"
            title="Đình chỉ thi và ép nộp bài ngay"
          >
            <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
            <span>Đình chỉ</span>
          </button>
        </div>
      </div>
    </div>
  );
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
    <div className="space-y-6 animate-panel-in min-w-0">
      {/* Control Bar & Live Stats */}
      <div className="surface-card p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-phenol-soft border border-phenol/30 flex items-center justify-center text-phenol shrink-0">
            <Video className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h2 className="font-display text-lg font-bold text-ink">
                Phòng giám sát thi trực tiếp
              </h2>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-success-soft text-success-ink border border-success/30 text-xs font-medium">
                <span className="h-2 w-2 rounded-full bg-success" />
                <span>AI &amp; camera đang quan sát</span>
              </span>
            </div>
            <p className="text-xs text-ink-secondary mt-1">
              Ảnh chụp webcam cập nhật tự động định kỳ 20–25s và chụp tức thời
              khi phát hiện chuyển tab, thoát toàn màn hình hoặc copy/paste.
            </p>
          </div>
        </div>

        {/* Action toggles */}
        <div className="flex items-center gap-2 flex-wrap">
          <div
            role="tablist"
            aria-label="Lọc phiên giám sát"
            className="h-9 inline-flex items-center gap-1 bg-subtle p-1 rounded-xl border border-line text-xs font-medium"
          >
            <button
              type="button"
              role="tab"
              aria-selected={proctorFilter === "ACTIVE"}
              onClick={() => onFilterChange("ACTIVE")}
              className={`h-7 px-3 rounded-lg transition-colors cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap tabular-nums ${
                proctorFilter === "ACTIVE"
                  ? "bg-surface text-ink font-semibold shadow-sm"
                  : "text-ink-secondary hover:text-ink"
              }`}
            >
              <span className="w-2 h-2 rounded-full bg-success shrink-0" />
              <span>Đang thi ({activeSessions.length})</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={proctorFilter === "ALL"}
              onClick={() => onFilterChange("ALL")}
              className={`h-7 px-3 rounded-lg transition-colors cursor-pointer inline-flex items-center whitespace-nowrap tabular-nums ${
                proctorFilter === "ALL"
                  ? "bg-surface text-ink font-semibold shadow-sm"
                  : "text-ink-secondary hover:text-ink"
              }`}
            >
              <span>Tất cả ({uniqueSessions.length})</span>
            </button>
          </div>

          <label className="h-9 px-3 rounded-xl bg-surface border border-line-strong inline-flex items-center gap-2 text-xs text-ink-secondary font-medium cursor-pointer whitespace-nowrap">
            <input
              type="checkbox"
              checked={autoRefresh}
              onChange={(e) => onAutoRefreshChange(e.target.checked)}
              className="rounded border-line-strong text-accent focus:ring-accent shrink-0"
            />
            <span>Tự động (5s)</span>
          </label>

          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            className="h-9 px-3.5 rounded-xl bg-surface hover:bg-subtle border border-line-strong text-ink text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors disabled:opacity-50 whitespace-nowrap"
            title="Tải lại ngay lập tức dữ liệu camera và phòng thi"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 text-accent shrink-0 ${loading ? "animate-spin" : ""}`}
            />
            <span>Làm mới</span>
          </button>

          <button
            type="button"
            onClick={onClearSessions}
            disabled={loading || uniqueSessions.length === 0}
            className="h-9 px-3 rounded-xl bg-surface hover:bg-phenol-soft border border-line-strong hover:border-phenol/30 text-ink-secondary hover:text-phenol-ink text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors disabled:opacity-40 whitespace-nowrap"
            title="Dọn dẹp và xóa các camera/phiên giám sát cũ của lớp"
          >
            <Trash2 className="w-3.5 h-3.5 text-phenol shrink-0" />
            <span>Dọn dẹp</span>
          </button>
        </div>
      </div>

      {/* Quick Metrics Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="surface-card p-4">
          <span className="text-ink-secondary text-xs">
            Tổng học sinh đang thi
          </span>
          <div className="font-display text-2xl font-bold text-ink tabular-nums mt-1">
            {activeSessions.length}
          </div>
        </div>

        <div className="surface-card p-4">
          <span className="text-ink-secondary text-xs">Camera đang mở</span>
          <div className="font-display text-2xl font-bold text-success-ink tabular-nums mt-1">
            {activeSessions.filter((s) => s.cameraActive).length} /{" "}
            {activeSessions.length || 0}
          </div>
        </div>

        <div className="surface-card p-4">
          <span className="text-ink-secondary text-xs">
            Phát hiện dấu hiệu gian lận
          </span>
          <div className="font-display text-2xl font-bold text-phenol-ink tabular-nums mt-1">
            {activeSessions.filter((s) => (s.violationsCount || 0) > 0).length}{" "}
            em
          </div>
        </div>

        <div className="surface-card p-4">
          <span className="text-ink-secondary text-xs">
            Điểm trung thực TB
          </span>
          <div className="font-display text-2xl font-bold text-accent-ink tabular-nums mt-1">
            {avgIntegrity}%
          </div>
        </div>
      </div>

      {/* Live Camera Grid */}
      {displayedSessions.length === 0 ? (
        <div className="surface-card p-12 border-dashed border-line-strong text-center space-y-3">
          <div className="w-14 h-14 rounded-2xl bg-subtle flex items-center justify-center mx-auto text-ink-muted">
            <CameraOff className="w-7 h-7" />
          </div>
          <div className="space-y-1">
            <h3 className="font-display text-base font-bold text-ink">
              {proctorFilter === "ACTIVE"
                ? "Chưa có học sinh nào đang làm bài thi"
                : "Chưa có dữ liệu giám sát phòng thi"}
            </h3>
            <p className="text-sm text-ink-secondary max-w-md mx-auto leading-relaxed">
              {proctorFilter === "ACTIVE"
                ? "Hiện tại không có học sinh nào trong lớp đang mở đề thi. Khi học sinh truy cập vào làm đề, webcam và hệ thống chống gian lận AI sẽ tự động xuất hiện tại đây."
                : "Lớp học chưa có phiên giám sát nào được lưu lại."}
            </p>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {displayedSessions.map((session) => (
            <ProctorSessionCard
              key={session.id}
              session={session}
              disqualifying={disqualifying}
              onSelectDetail={onSelectDetail}
              onOpenWarning={onOpenWarning}
              onForceSubmit={onForceSubmit}
            />
          ))}
        </div>
      )}
    </div>
  );
}
