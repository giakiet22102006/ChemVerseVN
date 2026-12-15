"use client";

import React from "react";
import { Check, Minus, Send, X } from "lucide-react";
import { type FullGradingResult } from "@/lib/exam-grading";
import { type QuestionData } from "../_data/types";

interface ExamNavigatorGridProps {
  totalQuestions: number;
  answeredCount: number;
  activeQuestionNumber: number;
  part1Questions: QuestionData[];
  part2Questions: QuestionData[];
  part3Questions: QuestionData[];
  part1Answers: Record<string, string>;
  part2Answers: Record<string, Record<string, boolean>>;
  part3Answers: Record<string, string>;
  gradingResult: FullGradingResult | null;
  answersHidden: boolean;
  submitting: boolean;
  onSelectQuestion: (orderIndex: number) => void;
  onOpenConfirm: () => void;
}

export function ExamNavigatorGrid({
  totalQuestions,
  answeredCount,
  activeQuestionNumber,
  part1Questions,
  part2Questions,
  part3Questions,
  part1Answers,
  part2Answers,
  part3Answers,
  gradingResult,
  answersHidden,
  submitting,
  onSelectQuestion,
  onOpenConfirm,
}: ExamNavigatorGridProps) {
  return (
    <div className="bg-surface rounded-2xl p-5 border border-line space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display text-sm font-bold text-ink tabular-nums">
          Bảng câu hỏi ({totalQuestions} câu)
        </h2>
        <span className="text-xs text-accent-ink font-semibold whitespace-nowrap shrink-0 tabular-nums">
          {answeredCount}/{totalQuestions} đã làm
        </span>
      </div>

      {/* Chú giải trạng thái bằng hình dạng + màu sắc */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[11px] text-ink-secondary pb-2 border-b border-line">
        {gradingResult && !answersHidden ? (
          <>
            <span className="inline-flex items-center gap-1">
              <span className="w-4 h-4 rounded bg-success-soft border border-success/40 text-success-ink inline-flex items-center justify-center">
                <Check className="w-2.5 h-2.5" />
              </span>
              Đúng
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-4 h-4 rounded bg-warning-soft border border-warning/40 text-warning-ink inline-flex items-center justify-center">
                <Minus className="w-2.5 h-2.5" />
              </span>
              Đúng một phần
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-4 h-4 rounded bg-phenol-soft border border-phenol/40 text-phenol-ink inline-flex items-center justify-center">
                <X className="w-2.5 h-2.5" />
              </span>
              Chưa đúng
            </span>
          </>
        ) : (
          <>
            <span className="inline-flex items-center gap-1">
              <span className="w-3.5 h-3.5 rounded bg-accent inline-block" />
              Đang chọn
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-3.5 h-3.5 rounded bg-accent-soft border border-accent/40 text-accent-ink inline-flex items-center justify-center">
                <Check className="w-2.5 h-2.5" />
              </span>
              Đã trả lời
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-3.5 h-3.5 rounded bg-subtle border border-line-strong inline-block" />
              Chưa làm
            </span>
          </>
        )}
      </div>

      {/* PHẦN I */}
      {part1Questions.length > 0 && (
        <div className="space-y-2">
          <div className="text-xs font-semibold text-ink flex flex-wrap items-center justify-between gap-2 tabular-nums">
            <span>
              Phần I (Câu {part1Questions[0].orderIndex} –{" "}
              {part1Questions[part1Questions.length - 1].orderIndex})
            </span>
            <span className="text-ink-muted font-normal whitespace-nowrap">0,25đ/câu</span>
          </div>
          <div className="grid grid-cols-6 gap-1.5">
            {part1Questions.map((q) => {
              const qNum = q.orderIndex;
              const isCurrent = activeQuestionNumber === qNum;
              const isAnswered = Boolean(part1Answers[String(qNum)]);
              const qResult = gradingResult?.questionResults[qNum];

              let btnStyle = "bg-subtle text-ink-secondary border-line hover:border-line-strong";
              let statusBadge: React.ReactNode = null;

              if (gradingResult && !answersHidden) {
                if (qResult?.isCorrect) {
                  btnStyle = "bg-success-soft text-success-ink border-success/40 font-semibold";
                  statusBadge = <Check className="w-2.5 h-2.5 shrink-0" />;
                } else {
                  btnStyle = "bg-phenol-soft text-phenol-ink border-phenol/40 font-semibold";
                  statusBadge = <X className="w-2.5 h-2.5 shrink-0" />;
                }
              } else if (isCurrent) {
                btnStyle = "bg-accent text-white border-accent font-bold";
              } else if (isAnswered) {
                btnStyle = "bg-accent-soft text-accent-ink border-accent/40 font-semibold";
                statusBadge = <Check className="w-2.5 h-2.5 shrink-0" />;
              }

              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => onSelectQuestion(qNum)}
                  aria-current={isCurrent ? "step" : undefined}
                  className={`h-9 rounded-xl border text-xs tabular-nums transition-colors cursor-pointer flex items-center justify-center gap-0.5 ${btnStyle} ${
                    isCurrent && gradingResult ? "ring-2 ring-accent ring-offset-1" : ""
                  }`}
                >
                  <span>{qNum}</span>
                  {statusBadge}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* PHẦN II */}
      {part2Questions.length > 0 && (
        <div className="space-y-2 pt-3 border-t border-line">
          <div className="text-xs font-semibold text-ink flex flex-wrap items-center justify-between gap-2 tabular-nums">
            <span>
              Phần II: Đúng/Sai ({part2Questions[0].orderIndex} –{" "}
              {part2Questions[part2Questions.length - 1].orderIndex})
            </span>
            <span className="text-ink-muted font-normal whitespace-nowrap">Lũy tiến 1,0đ</span>
          </div>
          <div className="grid grid-cols-4 gap-1.5">
            {part2Questions.map((q) => {
              const qNum = q.orderIndex;
              const isCurrent = activeQuestionNumber === qNum;
              const requiredSubs = q.statements?.length || 4;
              const subsCount = Object.keys(part2Answers[String(qNum)] || {}).length;
              const isFullyAnswered = subsCount >= requiredSubs && requiredSubs > 0;
              const qResult = gradingResult?.questionResults[qNum];

              let btnStyle = "bg-subtle text-ink-secondary border-line hover:border-line-strong";
              let statusBadge: React.ReactNode = null;

              if (gradingResult && !answersHidden) {
                if (qResult?.isCorrect) {
                  btnStyle = "bg-success-soft text-success-ink border-success/40 font-semibold";
                  statusBadge = <Check className="w-2.5 h-2.5 shrink-0" />;
                } else if ((qResult?.score || 0) > 0) {
                  btnStyle = "bg-warning-soft text-warning-ink border-warning/40 font-semibold";
                  statusBadge = <Minus className="w-2.5 h-2.5 shrink-0" />;
                } else {
                  btnStyle = "bg-phenol-soft text-phenol-ink border-phenol/40 font-semibold";
                  statusBadge = <X className="w-2.5 h-2.5 shrink-0" />;
                }
              } else if (isCurrent) {
                btnStyle = "bg-accent text-white border-accent font-bold";
              } else if (isFullyAnswered) {
                btnStyle = "bg-accent-soft text-accent-ink border-accent/40 font-semibold";
              } else if (subsCount > 0) {
                btnStyle = "bg-warning-soft text-warning-ink border-warning/40 font-medium";
              }

              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => onSelectQuestion(qNum)}
                  aria-current={isCurrent ? "step" : undefined}
                  className={`h-10 rounded-xl border text-xs tabular-nums transition-colors cursor-pointer flex flex-col items-center justify-center ${btnStyle} ${
                    isCurrent && gradingResult ? "ring-2 ring-accent ring-offset-1" : ""
                  }`}
                >
                  <span className="inline-flex items-center gap-0.5 leading-none">
                    {qNum}
                    {statusBadge}
                  </span>
                  {!gradingResult && (
                    <span className="text-[10px] opacity-80 leading-none mt-0.5">
                      {subsCount}/{requiredSubs}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* PHẦN III */}
      {part3Questions.length > 0 && (
        <div className="space-y-2 pt-3 border-t border-line">
          <div className="text-xs font-semibold text-ink flex flex-wrap items-center justify-between gap-2 tabular-nums">
            <span>
              Phần III: Điền số ({part3Questions[0].orderIndex} –{" "}
              {part3Questions[part3Questions.length - 1].orderIndex})
            </span>
            <span className="text-ink-muted font-normal whitespace-nowrap">0,25đ/câu</span>
          </div>
          <div className="grid grid-cols-6 gap-1.5">
            {part3Questions.map((q) => {
              const qNum = q.orderIndex;
              const isCurrent = activeQuestionNumber === qNum;
              const isAnswered = (part3Answers[String(qNum)] || "").trim().length > 0;
              const qResult = gradingResult?.questionResults[qNum];

              let btnStyle = "bg-subtle text-ink-secondary border-line hover:border-line-strong";
              let statusBadge: React.ReactNode = null;

              if (gradingResult && !answersHidden) {
                if (qResult?.isCorrect) {
                  btnStyle = "bg-success-soft text-success-ink border-success/40 font-semibold";
                  statusBadge = <Check className="w-2.5 h-2.5 shrink-0" />;
                } else {
                  btnStyle = "bg-phenol-soft text-phenol-ink border-phenol/40 font-semibold";
                  statusBadge = <X className="w-2.5 h-2.5 shrink-0" />;
                }
              } else if (isCurrent) {
                btnStyle = "bg-accent text-white border-accent font-bold";
              } else if (isAnswered) {
                btnStyle = "bg-accent-soft text-accent-ink border-accent/40 font-semibold";
                statusBadge = <Check className="w-2.5 h-2.5 shrink-0" />;
              }

              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => onSelectQuestion(qNum)}
                  aria-current={isCurrent ? "step" : undefined}
                  className={`h-9 rounded-xl border text-xs tabular-nums transition-colors cursor-pointer flex items-center justify-center gap-0.5 ${btnStyle} ${
                    isCurrent && gradingResult ? "ring-2 ring-accent ring-offset-1" : ""
                  }`}
                >
                  <span>{qNum}</span>
                  {statusBadge}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {!gradingResult && (
        <button
          type="button"
          onClick={onOpenConfirm}
          disabled={submitting}
          className="btn-primary w-full mt-2 text-sm"
        >
          <Send className="w-4 h-4 shrink-0" />
          <span>Nộp bài &amp; chấm điểm</span>
        </button>
      )}
    </div>
  );
}
