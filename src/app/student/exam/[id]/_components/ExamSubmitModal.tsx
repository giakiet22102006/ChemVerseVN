"use client";

import React from "react";
import { Award } from "lucide-react";
import { formatExamTime } from "../_data/types";

interface ExamSubmitModalProps {
  answeredCount: number;
  totalQuestions: number;
  timeLeftSeconds: number;
  submitting: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function ExamSubmitModal({
  answeredCount,
  totalQuestions,
  timeLeftSeconds,
  submitting,
  onCancel,
  onConfirm,
}: ExamSubmitModalProps) {
  return (
    <div className="fixed inset-0 z-[60] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="lab-glass-card max-w-md w-full rounded-3xl p-6 sm:p-7 border border-[#00F5D4]/40 space-y-5 animate-in fade-in zoom-in-95 duration-200">
        <div className="flex items-center gap-3 text-emerald-400">
          <Award className="w-6 h-6" />
          <h3 className="text-lg font-bold text-white">Xác Nhận Nộp Bài Thi</h3>
        </div>

        <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
          Bạn đã hoàn thành{" "}
          <strong className="text-[#00F5D4]">
            {answeredCount} / {totalQuestions} câu hỏi
          </strong>
          . Thời gian làm bài còn lại là <strong>{formatExamTime(timeLeftSeconds)}</strong>. Bạn có
          chắc chắn muốn nộp bài để hệ thống chấm điểm theo chuẩn Bộ GD&amp;ĐT 2025?
        </p>

        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 text-xs font-bold transition cursor-pointer"
          >
            Làm Tiếp
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={submitting}
            className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black transition cursor-pointer shadow-lg shadow-emerald-500/25"
          >
            {submitting ? "Đang Chấm..." : "Xác Nhận Nộp Bài"}
          </button>
        </div>
      </div>
    </div>
  );
}
