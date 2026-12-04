"use client";

import React from "react";
import { Send } from "lucide-react";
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
    <div className="lab-glass-card rounded-3xl p-5 border border-slate-800 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300">
          Bảng Câu Hỏi ({totalQuestions} Câu)
        </h3>
        <span className="text-xs font-mono text-[#00F5D4] font-bold whitespace-nowrap shrink-0">
          {answeredCount}/{totalQuestions} đã làm
        </span>
      </div>

      {/* PHẦN I */}
      {part1Questions.length > 0 && (
        <div className="space-y-2">
          <div className="text-[11px] font-mono text-[#00F5D4] font-bold flex flex-wrap items-center justify-between gap-2">
            <span>
              PHẦN I (CÂU {part1Questions[0].orderIndex} -{" "}
              {part1Questions[part1Questions.length - 1].orderIndex}):
            </span>
            <span className="text-slate-500 font-normal whitespace-nowrap">0.25đ/câu</span>
          </div>
          <div className="grid grid-cols-6 gap-1.5">
            {part1Questions.map((q) => {
              const qNum = q.orderIndex;
              const isCurrent = activeQuestionNumber === qNum;
              const isAnswered = Boolean(part1Answers[String(qNum)]);
              const qResult = gradingResult?.questionResults[qNum];

              let btnColor = "bg-slate-900 text-slate-400 border-slate-800";
              if (gradingResult && !answersHidden) {
                btnColor = qResult?.isCorrect
                  ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/50 font-bold"
                  : "bg-rose-500/20 text-rose-300 border-rose-500/50";
              } else if (isCurrent) {
                btnColor = "bg-[#00F5D4] text-slate-950 border-[#00F5D4] font-black shadow-md";
              } else if (isAnswered) {
                btnColor = "bg-slate-800 text-[#00F5D4] border-cyan-500/40 font-bold";
              }

              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => onSelectQuestion(qNum)}
                  className={`h-9 rounded-xl border text-xs font-mono transition cursor-pointer flex items-center justify-center ${btnColor}`}
                >
                  {qNum}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* PHẦN II */}
      {part2Questions.length > 0 && (
        <div className="space-y-2 pt-2 border-t border-slate-800">
          <div className="text-[11px] font-mono text-[#FF2A85] font-bold flex flex-wrap items-center justify-between gap-2">
            <span>
              PHẦN II: ĐÚNG / SAI ({part2Questions[0].orderIndex} -{" "}
              {part2Questions[part2Questions.length - 1].orderIndex}):
            </span>
            <span className="text-slate-500 font-normal whitespace-nowrap">Lũy tiến 1.0đ</span>
          </div>
          <div className="grid grid-cols-4 gap-1.5">
            {part2Questions.map((q) => {
              const qNum = q.orderIndex;
              const isCurrent = activeQuestionNumber === qNum;
              const requiredSubs = q.statements?.length || 4;
              const subsCount = Object.keys(part2Answers[String(qNum)] || {}).length;
              const isFullyAnswered = subsCount >= requiredSubs && requiredSubs > 0;
              const qResult = gradingResult?.questionResults[qNum];

              let btnColor = "bg-slate-900 text-slate-400 border-slate-800";
              if (gradingResult && !answersHidden) {
                btnColor = qResult?.isCorrect
                  ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/50 font-bold"
                  : (qResult?.score || 0) > 0
                  ? "bg-amber-500/20 text-amber-300 border-amber-500/50"
                  : "bg-rose-500/20 text-rose-300 border-rose-500/50";
              } else if (isCurrent) {
                btnColor = "bg-[#FF2A85] text-white border-[#FF2A85] font-black shadow-md";
              } else if (isFullyAnswered) {
                btnColor = "bg-slate-800 text-[#FF2A85] border-[#FF2A85]/40 font-bold";
              } else if (subsCount > 0) {
                btnColor = "bg-slate-900 text-slate-300 border-amber-500/40";
              }

              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => onSelectQuestion(qNum)}
                  className={`h-9 rounded-xl border text-xs font-mono transition cursor-pointer flex flex-col items-center justify-center ${btnColor}`}
                >
                  <span>{qNum}</span>
                  {!gradingResult && (
                    <span className="text-[9px] opacity-70">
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
        <div className="space-y-2 pt-2 border-t border-slate-800">
          <div className="text-[11px] font-mono text-[#F59E0B] font-bold flex flex-wrap items-center justify-between gap-2">
            <span>
              PHẦN III: ĐIỀN SỐ ({part3Questions[0].orderIndex} -{" "}
              {part3Questions[part3Questions.length - 1].orderIndex}):
            </span>
            <span className="text-slate-500 font-normal whitespace-nowrap">0.25đ/câu</span>
          </div>
          <div className="grid grid-cols-6 gap-1.5">
            {part3Questions.map((q) => {
              const qNum = q.orderIndex;
              const isCurrent = activeQuestionNumber === qNum;
              const isAnswered = (part3Answers[String(qNum)] || "").trim().length > 0;
              const qResult = gradingResult?.questionResults[qNum];

              let btnColor = "bg-slate-900 text-slate-400 border-slate-800";
              if (gradingResult && !answersHidden) {
                btnColor = qResult?.isCorrect
                  ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/50 font-bold"
                  : "bg-rose-500/20 text-rose-300 border-rose-500/50";
              } else if (isCurrent) {
                btnColor = "bg-[#F59E0B] text-slate-950 border-[#F59E0B] font-black shadow-md";
              } else if (isAnswered) {
                btnColor = "bg-slate-800 text-[#F59E0B] border-amber-500/40 font-bold";
              }

              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => onSelectQuestion(qNum)}
                  className={`h-9 rounded-xl border text-xs font-mono transition cursor-pointer flex items-center justify-center ${btnColor}`}
                >
                  {qNum}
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
          className="w-full mt-4 py-3 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20 cursor-pointer disabled:opacity-50"
        >
          <Send className="w-4 h-4" />
          <span>Nộp Bài &amp; Xem Chấm Điểm AI</span>
        </button>
      )}
    </div>
  );
}
