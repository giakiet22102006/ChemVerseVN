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
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="submit-exam-title"
      className="fixed inset-0 z-[60] bg-ink/40 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div className="bg-surface max-w-md w-full rounded-3xl p-6 sm:p-7 border border-line shadow-sm space-y-5 animate-panel-in">
        <div className="flex items-center gap-3 text-accent">
          <div className="w-10 h-10 rounded-xl bg-accent-soft flex items-center justify-center shrink-0">
            <Award className="w-5 h-5 text-accent" />
          </div>
          <h3 id="submit-exam-title" className="font-display text-lg font-bold text-ink">
            Xác nhận nộp bài thi
          </h3>
        </div>

        <p className="text-sm text-ink-secondary leading-relaxed tabular-nums">
          Bạn đã hoàn thành{" "}
          <strong className="text-accent-ink font-semibold">
            {answeredCount} / {totalQuestions} câu hỏi
          </strong>
          . Thời gian làm bài còn lại là{" "}
          <strong className="text-ink font-semibold">{formatExamTime(timeLeftSeconds)}</strong>. Bạn
          có chắc chắn muốn nộp bài để hệ thống chấm điểm theo chuẩn Bộ GD&amp;ĐT 2025?
        </p>

        <div className="flex items-center justify-end gap-3 pt-2">
          <button type="button" onClick={onCancel} className="btn-secondary text-sm">
            Làm tiếp
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={submitting}
            className="btn-primary text-sm"
          >
            {submitting ? "Đang chấm..." : "Xác nhận nộp bài"}
          </button>
        </div>
      </div>
    </div>
  );
}
