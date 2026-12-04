"use client";

import React from "react";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Flame,
  Sparkles,
  XCircle,
  Zap,
} from "lucide-react";
import { ChemFormula } from "@/components/chem/ChemFormula";
import { type FullGradingResult } from "@/lib/exam-grading";
import { COGNITIVE_LEVEL_LABELS, type QuestionData } from "../_data/types";

interface ExamQuestionCardProps {
  question: QuestionData;
  currentIndex: number;
  totalQuestions: number;
  part1Answer?: string;
  part2Answer?: Record<string, boolean>;
  part3Answer: string;
  gradingResult: FullGradingResult | null;
  answersHidden: boolean;
  onSelectPart1: (qNum: number, optKey: string) => void;
  onTogglePart2: (qNum: number, subKey: "a" | "b" | "c" | "d", value: boolean) => void;
  onInputPart3: (qNum: number, rawValue: string) => void;
  onPrev: () => void;
  onNext: () => void;
}

export function ExamQuestionCard({
  question,
  currentIndex,
  totalQuestions,
  part1Answer,
  part2Answer,
  part3Answer,
  gradingResult,
  answersHidden,
  onSelectPart1,
  onTogglePart2,
  onInputPart3,
  onPrev,
  onNext,
}: ExamQuestionCardProps) {
  const qResult = gradingResult?.questionResults[question.orderIndex];

  return (
    <div className="lab-glass-card rounded-3xl p-6 sm:p-7 border border-slate-800 space-y-6">
      {/* Question Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
        <div className="flex items-center gap-3 min-w-0">
          <span className="px-3 py-1 rounded-xl bg-slate-900 border border-slate-700 text-[#00F5D4] font-mono font-black text-sm whitespace-nowrap shrink-0">
            CÂU {question.orderIndex}
          </span>
          <div className="text-xs min-w-0">
            <span className="font-bold text-white">
              {question.partNumber === 1 && "Phần I — Trắc nghiệm 4 phương án (0.25đ)"}
              {question.partNumber === 2 && "Phần II — Trắc nghiệm Đúng/Sai chùm 4 mệnh đề (1.00đ)"}
              {question.partNumber === 3 && "Phần III — Trắc nghiệm Trả lời ngắn điền số (0.25đ)"}
            </span>
            <span className="text-slate-400 block font-mono text-[11px]">
              Mức độ: {COGNITIVE_LEVEL_LABELS[question.cognitiveLevel] || question.cognitiveLevel}
            </span>
          </div>
        </div>

        {gradingResult && !answersHidden && (
          <div>
            {qResult?.isCorrect ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-400 text-xs font-mono font-bold">
                <CheckCircle2 className="w-3.5 h-3.5" /> +{qResult.score.toFixed(2)}đ
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-400 text-xs font-mono font-bold">
                <XCircle className="w-3.5 h-3.5" /> +{(qResult?.score ?? 0).toFixed(2)}đ
              </span>
            )}
          </div>
        )}
      </div>

      {/* Question Stem */}
      <div className="text-sm sm:text-base text-slate-100 font-medium leading-relaxed">
        <ChemFormula content={question.stem} />
      </div>

      {/* PHẦN I: 4 OPTIONS */}
      {question.partNumber === 1 && question.options && (
        <div className="space-y-3 pt-2">
          {Object.entries(question.options).map(([optKey, optText]) => {
            const isSelected = part1Answer === optKey;
            const isCorrectAnswer = !answersHidden && qResult?.correctAnswer === optKey;

            let btnStyle =
              "bg-slate-950/70 border-slate-800 text-slate-200 hover:border-slate-700 hover:bg-slate-900";
            if (gradingResult && !answersHidden) {
              if (isCorrectAnswer) {
                btnStyle = "bg-emerald-500/20 border-emerald-500 text-emerald-200 font-bold";
              } else if (isSelected && !isCorrectAnswer) {
                btnStyle = "bg-rose-500/20 border-rose-500 text-rose-200";
              }
            } else if (isSelected) {
              btnStyle =
                "bg-[#00F5D4]/15 border-[#00F5D4] text-[#00F5D4] font-bold shadow-md shadow-[#00F5D4]/15";
            }

            return (
              <button
                key={optKey}
                type="button"
                onClick={() => onSelectPart1(question.orderIndex, optKey)}
                disabled={Boolean(gradingResult)}
                className={`w-full p-4 rounded-2xl border text-left text-xs sm:text-sm transition flex items-start gap-3 cursor-pointer ${btnStyle}`}
              >
                <span
                  className={`w-7 h-7 rounded-xl flex items-center justify-center font-mono font-bold text-xs shrink-0 ${
                    isSelected
                      ? "bg-[#00F5D4] text-slate-950"
                      : "bg-slate-900 text-slate-300 border border-slate-700"
                  }`}
                >
                  {optKey}
                </span>
                <div className="flex-1 pt-0.5">
                  <ChemFormula content={optText} />
                </div>
                {gradingResult && !answersHidden && isCorrectAnswer && (
                  <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                )}
                {gradingResult && !answersHidden && isSelected && !isCorrectAnswer && (
                  <XCircle className="w-5 h-5 text-rose-400 shrink-0" />
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* PHẦN II: 4 SUB-STATEMENTS */}
      {question.partNumber === 2 && question.statements && (
        <div className="space-y-3.5 pt-2">
          {question.statements.map((stmt) => {
            const userVal = part2Answer?.[stmt.key];
            const subResult = qResult?.subResults?.[stmt.key];
            const effectiveChoice = subResult ? subResult.user : userVal;

            return (
              <div
                key={stmt.key}
                className={`p-4 rounded-2xl border transition-all ${
                  subResult && !answersHidden
                    ? subResult.isMatch
                      ? "bg-emerald-950/20 border-emerald-500/40"
                      : subResult.user === null
                      ? "bg-amber-950/20 border-amber-500/40"
                      : "bg-rose-950/25 border-rose-500/40"
                    : "bg-slate-950/70 border-slate-800"
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-3 flex-1 text-xs sm:text-sm text-slate-200">
                    <span className="w-6 h-6 rounded-lg bg-slate-900 border border-slate-700 font-mono font-bold text-xs flex items-center justify-center text-[#FF2A85] shrink-0">
                      {stmt.key}
                    </span>
                    <div className="flex-1">
                      <ChemFormula content={stmt.text} />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0 self-end sm:self-center font-mono">
                    {subResult && (
                      <span
                        className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold ${
                          subResult.user === null
                            ? "bg-amber-500/15 border-amber-500/40 text-amber-300"
                            : subResult.user
                            ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-300"
                            : "bg-rose-500/15 border-rose-500/40 text-rose-300"
                        }`}
                      >
                        {subResult.user === null
                          ? "Chưa chọn"
                          : subResult.user
                          ? "Em chọn: ĐÚNG"
                          : "Em chọn: SAI"}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => onTogglePart2(question.orderIndex, stmt.key, true)}
                      disabled={Boolean(gradingResult)}
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                        effectiveChoice === true
                          ? "bg-emerald-500 text-slate-950 font-black shadow-md shadow-emerald-500/20"
                          : "bg-slate-900 text-slate-400 hover:text-white border border-slate-800"
                      }`}
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>ĐÚNG</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onTogglePart2(question.orderIndex, stmt.key, false)}
                      disabled={Boolean(gradingResult)}
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                        effectiveChoice === false
                          ? "bg-rose-500 text-white font-black shadow-md shadow-rose-500/20"
                          : "bg-slate-900 text-slate-400 hover:text-white border border-slate-800"
                      }`}
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      <span>SAI</span>
                    </button>
                  </div>
                </div>

                {!answersHidden && subResult && !subResult.isMatch && (
                  <div
                    className={`mt-2.5 pt-2 border-t text-[11px] flex items-start gap-2 ${
                      subResult.user === null
                        ? "border-amber-900/40 text-amber-200"
                        : "border-rose-900/40 text-rose-300"
                    }`}
                  >
                    <AlertTriangle
                      className={`w-4 h-4 shrink-0 mt-0.5 ${
                        subResult.user === null ? "text-amber-400" : "text-[#FF2A85]"
                      }`}
                    />
                    <div>
                      <strong className="mr-1">
                        {subResult.user === null ? "Chưa chọn — " : ""}Đáp án chuẩn:{" "}
                        {stmt.isTrue ? "ĐÚNG" : "SAI"}.
                      </strong>
                      <ChemFormula
                        content={
                          stmt.trapExplanation || "Em cần xem lại kiến thức ở mệnh đề này."
                        }
                      />
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* PHẦN III: SHORT ANSWER INPUT */}
      {question.partNumber === 3 && (
        <div className="p-5 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-4 pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-mono text-amber-400 font-bold flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5" />
              Ô ĐIỀN ĐÁP ÁN (TỐI ĐA 8 KÝ TỰ SỐ/DẤU):
            </span>
            <span className="text-slate-400 font-mono text-[11px]">
              Chỉ cho phép số 0-9, dấu âm &apos;-&apos; và dấu chấm &apos;.&apos; hoặc phẩy
              &apos;,&apos;
            </span>
          </div>

          <div className="flex items-center gap-3 max-w-sm">
            <div className="relative flex-1">
              <input
                type="text"
                maxLength={8}
                placeholder="VD: 10.25"
                value={part3Answer}
                onChange={(e) => onInputPart3(question.orderIndex, e.target.value)}
                disabled={Boolean(gradingResult)}
                className="w-full px-4 py-3 rounded-xl bg-slate-900 border-2 border-slate-700 focus:border-[#F59E0B] text-white font-mono text-lg font-bold tracking-widest text-center outline-none transition disabled:opacity-60"
              />
            </div>
            {question.shortAnswerUnit && (
              <span className="text-sm font-mono text-slate-300 font-bold whitespace-nowrap shrink-0">
                {question.shortAnswerUnit}
              </span>
            )}
          </div>

          {gradingResult && (
            <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800 text-xs font-mono space-y-1">
              <div className="text-slate-400">
                Đáp án của em: <strong className="text-white">{part3Answer || "(Trống)"}</strong>
              </div>
              {!answersHidden && (
                <div className="text-emerald-400 font-bold">
                  Đáp án chuẩn xác: {qResult?.correctAnswer}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* POST-SUBMISSION DETAILED EXPLANATION */}
      {gradingResult && !answersHidden && (
        <div className="p-5 rounded-2xl bg-slate-950 border border-cyan-500/30 space-y-3 pt-4">
          <div className="text-xs font-bold text-[#00F5D4] flex items-center gap-2">
            <Sparkles className="w-4 h-4" />
            LỜI GIẢI CHI TIẾT &amp; PHƯƠNG PHÁP BẢO TOÀN GIẢI NHANH:
          </div>

          <div className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            <ChemFormula content={qResult?.explanation || question.explanation || ""} />
          </div>

          {(qResult?.conservationMethod || question.conservationMethod) && (
            <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 text-xs text-amber-300 flex items-start gap-2">
              <Flame className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <div>
                <strong>Phương pháp bảo toàn cốt lõi:</strong>{" "}
                <ChemFormula
                  content={qResult?.conservationMethod || question.conservationMethod || ""}
                />
              </div>
            </div>
          )}
        </div>
      )}

      {/* Pagination Controls */}
      <div className="flex items-center justify-between gap-2 pt-4 border-t border-slate-800">
        <button
          type="button"
          disabled={currentIndex <= 0}
          onClick={onPrev}
          className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-30 text-slate-300 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
        >
          <ChevronLeft className="w-4 h-4 shrink-0" /> Câu Trước
        </button>

        <span className="text-xs font-mono text-slate-400 text-center">
          Câu {question.orderIndex} ({currentIndex + 1} / {totalQuestions})
        </span>

        <button
          type="button"
          disabled={currentIndex >= totalQuestions - 1}
          onClick={onNext}
          className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-30 text-slate-300 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
        >
          Câu Kế Tiếp <ChevronRight className="w-4 h-4 shrink-0" />
        </button>
      </div>
    </div>
  );
}
