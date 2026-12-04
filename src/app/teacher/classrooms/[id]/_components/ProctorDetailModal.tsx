"use client";

import React from "react";
import Image from "next/image";
import { CameraOff, Eye, MessageSquare, ShieldAlert } from "lucide-react";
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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-in fade-in duration-200">
      <div className="max-w-3xl w-full p-6 sm:p-7 rounded-3xl bg-slate-900 border border-slate-700 shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-slate-800 flex items-center justify-center text-[#00F5D4]">
              <Eye className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-white">
                Chi Tiết Giám Sát: {session.studentName}
              </h3>
              <span className="text-xs text-slate-400">
                {session.studentEmail} • Đang ở câu {session.currentQuestion || 1}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-white text-lg p-1 cursor-pointer"
          >
            ✕
          </button>
        </div>

        {/* Split: Large Image & Event Log */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Image Preview */}
          <div className="space-y-2">
            <span className="text-xs font-bold text-slate-300 block">
              Ảnh Chụp Webcam Gần Nhất
            </span>
            <div className="relative rounded-2xl overflow-hidden bg-slate-950 border border-slate-800 aspect-video flex items-center justify-center">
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
                <div className="text-slate-500 text-xs text-center p-4">
                  <CameraOff className="w-8 h-8 mx-auto mb-2 text-slate-600" />
                  Học sinh chưa cấp quyền hoặc camera đang bị tắt
                </div>
              )}

              <div className="absolute bottom-2 left-2 px-2 py-1 rounded bg-black/70 text-[10px] font-mono text-slate-300 backdrop-blur-sm">
                Cập nhật:{" "}
                {new Date(session.updatedAt).toLocaleTimeString("vi-VN")}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1 font-mono text-xs">
              <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-center">
                <span className="text-[10px] text-slate-500 block">
                  Vi phạm ghi nhận
                </span>
                <strong className="text-sm font-bold text-rose-400">
                  {session.violationsCount || 0} lần
                </strong>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-center">
                <span className="text-[10px] text-slate-500 block">
                  Điểm trung thực
                </span>
                <strong className="text-sm font-bold text-[#00F5D4]">
                  {session.integrityScore ?? 100}%
                </strong>
              </div>
            </div>
          </div>

          {/* Event Logs Timeline */}
          <div className="space-y-2">
            <span className="text-xs font-bold text-slate-300 block">
              Nhật Ký Hành Vi Phòng Thi (Auditing Trail)
            </span>
            <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800 h-64 overflow-y-auto space-y-2 text-xs">
              {!session.eventsLog || session.eventsLog.length === 0 ? (
                <div className="h-full flex items-center justify-center text-slate-500 text-xs">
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
                      className="p-2.5 rounded-xl bg-slate-900/90 border border-slate-800 space-y-1"
                    >
                      <div className="flex items-center justify-between text-[11px]">
                        <span
                          className={`px-1.5 py-0.5 rounded font-mono font-bold text-[10px] ${
                            isWarn
                              ? "bg-rose-500/20 text-rose-400 border border-rose-500/30"
                              : "bg-amber-500/20 text-amber-300"
                          }`}
                        >
                          {ev.type || "VIOLATION"}
                        </span>
                        <span className="text-[10px] text-slate-500 font-mono">
                          {ev.timestamp
                            ? new Date(ev.timestamp).toLocaleTimeString("vi-VN")
                            : ""}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-300 leading-tight">
                        {ev.detail ||
                          ev.details ||
                          "Phát hiện hành vi rời màn hình bài thi."}
                      </p>
                      {ev.durationSeconds && (
                        <span className="text-[10px] text-rose-300 font-mono block">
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
        <div className="flex items-center justify-between pt-3 border-t border-slate-800 flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenWarning(session);
              }}
              className="px-3.5 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-300 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <MessageSquare className="w-3.5 h-3.5" /> Gửi Nhắc Nhở Trực Tiếp
            </button>

            <button
              type="button"
              disabled={disqualifying}
              onClick={() => {
                onForceSubmit(session.id, session.studentName);
                onClose();
              }}
              className="px-3.5 py-2 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/40 text-rose-300 text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <ShieldAlert className="w-3.5 h-3.5" /> Đình Chỉ Bài Thi
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold cursor-pointer"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
}
