"use client";

import React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  Clock,
  Printer,
  RotateCcw,
  Send,
  ShieldCheck,
} from "lucide-react";
import { type FullGradingResult } from "@/lib/exam-grading";
import { formatExamTime, type ExamData } from "../_data/types";

interface ExamControlBarProps {
  exam: ExamData;
  inActiveExam: boolean;
  totalQuestions: number;
  gradingResult: FullGradingResult | null;
  hasRestoredDraft: boolean;
  lastDraftSavedAt: string | null;
  violationsCount: number;
  integrityScore: number;
  timeLeftSeconds: number;
  isLowTime: boolean;
  submitting: boolean;
  totalMaxScore: number;
  answersHidden: boolean;
  onOpenConfirm: () => void;
  onOpenExport: () => void;
  onRetake: () => void;
}

export function ExamControlBar({
  exam,
  inActiveExam,
  totalQuestions,
  gradingResult,
  hasRestoredDraft,
  lastDraftSavedAt,
  violationsCount,
  integrityScore,
  timeLeftSeconds,
  isLowTime,
  submitting,
  totalMaxScore,
  answersHidden,
  onOpenConfirm,
  onOpenExport,
  onRetake,
}: ExamControlBarProps) {
  return (
    <section
      className={`bg-surface rounded-2xl p-4 sm:p-5 border border-line flex flex-wrap items-center justify-between gap-4 relative sm:sticky ${
        inActiveExam ? "sm:top-16" : "sm:top-28"
      } z-30 shadow-sm`}
    >
      <div className="flex items-center gap-3 min-w-0 max-w-full">
        <Link
          href="/student/exams"
          className="p-2 rounded-xl bg-subtle hover:bg-line/70 text-ink-secondary hover:text-ink transition-colors shrink-0 border border-line"
          title="Quay lại danh sách đề thi"
          aria-label="Quay lại danh sách đề thi"
        >
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2 py-0.5 rounded-md bg-accent-soft border border-accent/25 text-accent-ink font-code text-xs font-semibold">
              {exam.code}
            </span>
            <span className="text-xs text-ink-muted hidden sm:inline tabular-nums">
              {totalQuestions} câu • {exam.durationMinutes || 50} phút
            </span>
            {!gradingResult && (hasRestoredDraft || lastDraftSavedAt) && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-success-soft border border-success/25 text-success-ink text-xs font-medium tabular-nums">
                <Check className="w-3 h-3 shrink-0" />
                {hasRestoredDraft ? "Đã khôi phục nháp" : `Đã lưu nháp ${lastDraftSavedAt}`}
              </span>
            )}
          </div>
          <h1 className="font-display text-sm sm:text-base font-bold text-ink truncate max-w-md sm:max-w-xl mt-0.5">
            {exam.title}
          </h1>
        </div>
      </div>

      {/* Live Proctoring & Anti-Cheat Status */}
      {!gradingResult && (
        <div className="hidden lg:flex items-center gap-2.5 px-3 py-1.5 rounded-xl bg-subtle border border-line text-xs tabular-nums">
          <span className="flex items-center gap-1.5 text-success-ink font-semibold">
            <ShieldCheck className="w-4 h-4 text-success shrink-0" />
            Giám sát trực tuyến
          </span>
          <span className="text-line-strong">|</span>
          <span
            className={
              violationsCount > 0
                ? "text-phenol-ink font-semibold flex items-center gap-1"
                : "text-ink-secondary"
            }
          >
            {violationsCount > 0 && <AlertTriangle className="w-3.5 h-3.5 text-phenol shrink-0" />}
            Vi phạm: {violationsCount}/3
          </span>
          <span className="text-line-strong">|</span>
          <span
            className={
              integrityScore < 70
                ? "text-warning-ink font-semibold"
                : "text-ink-secondary font-medium"
            }
          >
            Trung thực: {integrityScore}%
          </span>
        </div>
      )}

      {/* Đồng hồ đếm ngược & Nút nộp bài */}
      <div className="flex items-center gap-2.5 flex-wrap">
        {!gradingResult ? (
          <>
            <div
              role="timer"
              aria-live="off"
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl border font-semibold text-sm tabular-nums ${
                isLowTime
                  ? "bg-phenol-soft border-phenol text-phenol-ink"
                  : "bg-subtle border-line-strong text-ink"
              }`}
            >
              {isLowTime ? (
                <AlertTriangle className="w-4 h-4 text-phenol shrink-0" />
              ) : (
                <Clock className="w-4 h-4 text-accent shrink-0" />
              )}
              <span>{formatExamTime(timeLeftSeconds)}</span>
            </div>

            <button
              type="button"
              onClick={onOpenConfirm}
              disabled={submitting}
              className="btn-primary !min-h-10 !py-2 !px-4 text-sm"
            >
              <Send className="w-4 h-4 shrink-0" />
              <span>Nộp bài thi</span>
            </button>

            <button
              type="button"
              onClick={onOpenExport}
              className="btn-secondary !min-h-10 !p-2.5"
              title="In / Xuất đề thi chuẩn Bộ GD&ĐT (A4/Word)"
              aria-label="In hoặc xuất đề thi"
            >
              <Printer className="w-4 h-4 text-ink-secondary" />
            </button>
          </>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            <div className="px-3.5 py-2 rounded-xl bg-success-soft border border-success/30 text-success-ink font-display font-bold text-sm tabular-nums">
              Điểm: {gradingResult.totalScore.toFixed(2)} / {totalMaxScore.toFixed(1)}
            </div>
            <button
              type="button"
              onClick={onOpenExport}
              className="btn-secondary !min-h-10 !py-2 !px-3.5 text-xs"
              title="In đề thi"
            >
              <Printer className="w-4 h-4 text-ink-secondary shrink-0" />
              <span>{answersHidden ? "Xuất đề thi" : "Xuất đề & lời giải"}</span>
            </button>
            {exam.canRetake === false ? (
              <span className="px-3 py-2 rounded-xl bg-subtle border border-line text-ink-muted text-xs font-medium tabular-nums">
                {exam.isOverdueLocked
                  ? "Đã quá hạn nộp bài"
                  : `Đã hết lượt thi (${exam.attemptsCount ?? exam.maxAttempts}/${exam.maxAttempts} lần)`}
              </span>
            ) : (
              <button
                type="button"
                onClick={onRetake}
                className="btn-primary !min-h-10 !py-2 !px-3.5 text-xs"
              >
                <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                <span className="tabular-nums">
                  Làm lại đề này
                  {exam.remainingAttempts !== null && exam.remainingAttempts !== undefined
                    ? ` (Còn ${exam.remainingAttempts} lượt)`
                    : ""}
                </span>
              </button>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
