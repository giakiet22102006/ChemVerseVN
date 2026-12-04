"use client";

import React from "react";
import Link from "next/link";
import { ArrowLeft, Check, Clock, Printer, RotateCcw, Send } from "lucide-react";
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
      className={`lab-glass-card rounded-2xl p-4 sm:p-5 border border-slate-800 flex flex-wrap items-center justify-between gap-4 relative sm:sticky ${
        inActiveExam ? "sm:top-16" : "sm:top-28"
      } z-30 shadow-xl`}
    >
      <div className="flex items-center gap-3 min-w-0 max-w-full">
        <Link
          href="/student/exams"
          className="p-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white transition shrink-0"
          title="Quay lại danh sách đề thi"
        >
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2 py-0.5 rounded-md bg-amber-500/15 border border-amber-500/30 text-amber-300 font-mono text-[11px] font-bold">
              {exam.code}
            </span>
            <span className="text-xs text-slate-400 font-mono hidden sm:inline">
              {totalQuestions} CÂU • {exam.durationMinutes || 50} PHÚT
            </span>
            {!gradingResult && (hasRestoredDraft || lastDraftSavedAt) && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 font-mono text-[10px]">
                <Check className="w-3 h-3" />
                {hasRestoredDraft ? "Đã khôi phục nháp" : `Đã lưu nháp ${lastDraftSavedAt}`}
              </span>
            )}
          </div>
          <h1 className="text-sm sm:text-base font-bold text-white truncate max-w-md sm:max-w-xl">
            {exam.title}
          </h1>
        </div>
      </div>

      {/* Live Proctoring & Anti-Cheat Status */}
      {!gradingResult && (
        <div className="hidden lg:flex items-center gap-2.5 px-3 py-1.5 rounded-xl bg-slate-900/90 border border-slate-700/80 text-xs font-mono">
          <span className="flex items-center gap-1.5 text-emerald-400 font-semibold">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </span>
            Camera &amp; Giám Sát AI
          </span>
          <span className="text-slate-600">|</span>
          <span className={violationsCount > 0 ? "text-rose-400 font-bold" : "text-slate-400"}>
            Vi phạm: {violationsCount}/3
          </span>
          <span className="text-slate-600">|</span>
          <span className={integrityScore < 70 ? "text-amber-400 font-bold" : "text-cyan-400"}>
            Điểm trung thực: {integrityScore}%
          </span>
        </div>
      )}

      {/* Đồng hồ đếm ngược & Nút nộp bài */}
      <div className="flex items-center gap-3 flex-wrap">
        {!gradingResult ? (
          <>
            <div
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl border font-mono font-bold text-xs sm:text-sm ${
                isLowTime
                  ? "bg-rose-500/20 border-[#FF2A85] text-[#FF2A85] animate-pulse"
                  : "bg-slate-900 border-slate-700 text-[#00F5D4]"
              }`}
            >
              <Clock className="w-4 h-4" />
              <span>{formatExamTime(timeLeftSeconds)}</span>
            </div>

            <button
              type="button"
              onClick={onOpenConfirm}
              disabled={submitting}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 shadow-lg shadow-emerald-500/20 cursor-pointer disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Nộp Bài Thi</span>
            </button>

            <button
              type="button"
              onClick={onOpenExport}
              className="p-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-amber-400 transition cursor-pointer"
              title="In / Xuất Đề Thi Chuẩn Bộ GD&ĐT (A4/Word)"
            >
              <Printer className="w-4 h-4" />
            </button>
          </>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            <div className="px-3.5 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 font-mono font-bold text-sm">
              ĐIỂM: {gradingResult.totalScore.toFixed(2)} / {totalMaxScore.toFixed(1)}
            </div>
            <button
              type="button"
              onClick={onOpenExport}
              className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-amber-400 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              title="In Đề Thi"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>{answersHidden ? "Xuất Đề Thi" : "Xuất Đề & Lời Giải"}</span>
            </button>
            {exam.canRetake === false ? (
              <span className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-400 text-xs font-semibold">
                {exam.isOverdueLocked
                  ? "Đã quá hạn nộp bài"
                  : `Đã hết lượt thi (${exam.attemptsCount ?? exam.maxAttempts}/${exam.maxAttempts} lần)`}
              </span>
            ) : (
              <button
                type="button"
                onClick={onRetake}
                className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-cyan-500/20 to-teal-500/20 hover:from-cyan-500/30 hover:to-teal-500/30 border border-cyan-500/40 text-cyan-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5 text-[#00F5D4]" />
                <span>
                  Làm Lại Đề Này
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
