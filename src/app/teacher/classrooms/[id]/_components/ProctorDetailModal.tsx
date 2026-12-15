"use client";

import React from "react";
import Image from "next/image";
import { CameraOff, Eye, MessageSquare, ShieldAlert, X } from "lucide-react";
import type { ProctorSession } from "../_types";

interface ProctorDetailModalProps {
  session: ProctorSession;
  disqualifying: boolean;
  onClose: () => void;
  onOpenWarning: (session: ProctorSession) => void;
  onForceSubmit: (sessionId: string, studentName: string) => void;
}

export function ProctorDetailModal({
  session,
  disqualifying,
  onClose,
  onOpenWarning,
  onForceSubmit,
}: ProctorDetailModalProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/40 backdrop-blur-sm animate-panel-in">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="proctor-detail-modal-title"
        className="max-w-3xl w-full p-6 sm:p-7 rounded-2xl bg-surface border border-line shadow-lg space-y-5 max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between pb-3.5 border-b border-line">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-accent-soft border border-accent/20 flex items-center justify-center text-accent shrink-0">
              <Eye className="w-5 h-5" />
            </div>
            <div>
              <h3
                id="proctor-detail-modal-title"
                className="font-display text-lg font-bold text-ink"
              >
                Chi tiết giám sát: {session.studentName}
              </h3>
              <span className="text-xs text-ink-secondary tabular-nums">
                {session.studentEmail} · Đang ở câu{" "}
                {session.currentQuestion || 1}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="p-1.5 rounded-lg text-ink-muted hover:text-ink hover:bg-subtle transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Split: Large Image & Event Log */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Image Preview */}
          <div className="space-y-3">
            <span className="text-sm font-semibold text-ink block">
              Ảnh chụp webcam gần nhất
            </span>
            <div className="relative rounded-xl overflow-hidden surface-optical border border-line aspect-video flex items-center justify-center">
              {session.latestSnapshot ? (
                <Image
                  src={session.latestSnapshot}
                  alt={session.studentName}
                  fill
                  unoptimized
                  sizes="(max-width: 768px) 100vw, 50vw"
                  className="object-cover"
                />
              ) : (
                <div className="text-optical-ink/75 text-xs text-center p-4">
                  <CameraOff className="w-7 h-7 mx-auto mb-2 text-optical-ink/60" />
                  Học sinh chưa cấp quyền hoặc camera đang bị tắt
                </div>
              )}

              <div className="absolute bottom-2 left-2 px-2 py-1 rounded-md bg-optical/80 text-xs font-code text-white tabular-nums">
                Cập nhật:{" "}
                {new Date(session.updatedAt).toLocaleTimeString("vi-VN")}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <div className="p-3 rounded-xl bg-subtle text-center">
                <span className="text-xs text-ink-secondary block">
                  Vi phạm ghi nhận
                </span>
                <strong className="font-display text-base font-bold text-phenol-ink tabular-nums mt-0.5 block">
                  {session.violationsCount || 0} lần
                </strong>
              </div>
              <div className="p-3 rounded-xl bg-subtle text-center">
                <span className="text-xs text-ink-secondary block">
                  Điểm trung thực
                </span>
                <strong className="font-display text-base font-bold text-accent-ink tabular-nums mt-0.5 block">
                  {session.integrityScore ?? 100}%
                </strong>
              </div>
            </div>
          </div>

          {/* Event Logs Timeline */}
          <div className="space-y-3">
            <span className="text-sm font-semibold text-ink block">
              Nhật ký hành vi phòng thi
            </span>
            <div className="p-3 rounded-xl bg-canvas border border-line h-64 overflow-y-auto space-y-2.5 text-xs">
              {!session.eventsLog || session.eventsLog.length === 0 ? (
                <div className="h-full flex items-center justify-center text-ink-muted text-sm text-center px-4">
                  Chưa ghi nhận sự kiện vi phạm nào. Học sinh làm bài nghiêm túc.
                </div>
              ) : (
                session.eventsLog.map((ev, idx) => {
                  const isWarn =
                    ev.type?.includes("TAB") ||
                    ev.type?.includes("BLUR") ||
                    ev.type?.includes("FULLSCREEN");
                  return (
                    <div
                      key={idx}
                      className="p-3 rounded-xl bg-surface border border-line space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`px-2 py-0.5 rounded font-code font-semibold text-xs border ${
                            isWarn
                              ? "bg-phenol-soft text-phenol-ink border-phenol/30"
                              : "bg-warning-soft text-warning-ink border-warning/30"
                          }`}
                        >
                          {ev.type || "VIOLATION"}
                        </span>
                        <span className="text-xs text-ink-muted tabular-nums">
                          {ev.timestamp
                            ? new Date(ev.timestamp).toLocaleTimeString("vi-VN")
                            : ""}
                        </span>
                      </div>
                      <p className="text-xs text-ink-secondary leading-relaxed">
                        {ev.detail ||
                          ev.details ||
                          "Phát hiện hành vi rời màn hình bài thi."}
                      </p>
                      {ev.durationSeconds && (
                        <span className="text-xs text-phenol-ink font-medium tabular-nums block">
                          Thời gian rời tab: {ev.durationSeconds}s
                        </span>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Bottom Actions */}
        <div className="flex items-center justify-between pt-3.5 border-t border-line flex-wrap gap-2">
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenWarning(session);
              }}
              className="h-10 px-3.5 rounded-xl bg-warning-soft hover:bg-warning/20 border border-warning/30 text-warning-ink text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <MessageSquare className="w-4 h-4 shrink-0" />
              <span>Gửi nhắc nhở trực tiếp</span>
            </button>

            <button
              type="button"
              disabled={disqualifying}
              onClick={() => {
                onForceSubmit(session.id, session.studentName);
                onClose();
              }}
              className="h-10 px-3.5 rounded-xl bg-phenol-soft hover:bg-phenol/20 border border-phenol/30 text-phenol-ink text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors disabled:opacity-50"
            >
              <ShieldAlert className="w-4 h-4 shrink-0" />
              <span>Đình chỉ bài thi</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="btn-secondary text-sm"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
}
