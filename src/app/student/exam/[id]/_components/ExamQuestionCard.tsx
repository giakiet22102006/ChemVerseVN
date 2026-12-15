"use client";

import React from "react";
import {
  AlertTriangle,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Lightbulb,
  PencilLine,
  XCircle,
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
    <div className="bg-surface rounded-2xl p-6 sm:p-7 border border-line space-y-6">
      {/* Question Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
        <div className="flex items-center gap-3 min-w-0">
          <span className="px-3 py-1 rounded-xl bg-accent-soft border border-accent/25 text-accent-ink font-display font-bold text-sm whitespace-nowrap shrink-0 tabular-nums">
            Câu {question.orderIndex}
          </span>
          <div className="text-xs min-w-0">
            <span className="font-semibold text-ink">
              {question.partNumber === 1 && "Phần I — Trắc nghiệm 4 phương án (0,25đ)"}
              {question.partNumber === 2 &&
                "Phần II — Trắc nghiệm Đúng/Sai chùm 4 mệnh đề (1,00đ)"}
              {question.partNumber === 3 &&
                "Phần III — Trắc nghiệm trả lời ngắn điền số (0,25đ)"}
            </span>
            <span className="text-ink-muted block mt-0.5">
              Mức độ: {COGNITIVE_LEVEL_LABELS[question.cognitiveLevel] || question.cognitiveLevel}
            </span>
          </div>
        </div>

        {gradingResult && !answersHidden && (
          <div>
            {qResult?.isCorrect ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-success-soft border border-success/30 text-success-ink text-xs font-semibold tabular-nums">
                <CheckCircle2 className="w-4 h-4 shrink-0" /> Đúng • +{qResult.score.toFixed(2)}đ
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-phenol-soft border border-phenol/30 text-phenol-ink text-xs font-semibold tabular-nums">
                <XCircle className="w-4 h-4 shrink-0" /> Chưa đúng • +
                {(qResult?.score ?? 0).toFixed(2)}đ
              </span>
            )}
          </div>
        )}
      </div>

      {/* Question Stem */}
      <div className="text-base text-ink font-medium leading-relaxed">
        <ChemFormula content={question.stem} />
      </div>

      {/* PHẦN I: 4 OPTIONS */}
      {question.partNumber === 1 && question.options && (
        <div className="space-y-3 pt-1">
          {Object.entries(question.options).map(([optKey, optText]) => {
            const isSelected = part1Answer === optKey;
            const isCorrectAnswer = !answersHidden && qResult?.correctAnswer === optKey;

            let btnStyle =
              "bg-surface border-line-strong text-ink hover:border-accent/50 hover:bg-subtle";
            let keyBadgeStyle = "bg-subtle text-ink-secondary border border-line-strong";

            if (gradingResult && !answersHidden) {
              if (isCorrectAnswer) {
                btnStyle = "bg-success-soft border-success text-ink font-semibold";
                keyBadgeStyle = "bg-success text-white border border-success";
              } else if (isSelected && !isCorrectAnswer) {
                btnStyle = "bg-phenol-soft border-phenol text-ink";
                keyBadgeStyle = "bg-phenol text-white border border-phenol";
              }
            } else if (isSelected) {
              btnStyle = "bg-accent-soft border-accent text-ink font-semibold";
              keyBadgeStyle = "bg-accent text-white border border-accent";
            }

            return (
              <button
                key={optKey}
                type="button"
                onClick={() => onSelectPart1(question.orderIndex, optKey)}
                disabled={Boolean(gradingResult)}
                className={`w-full p-4 rounded-xl border text-left text-sm sm:text-base transition-colors flex items-start gap-3 cursor-pointer ${btnStyle}`}
              >
                <span
                  className={`w-7 h-7 rounded-lg flex items-center justify-center font-semibold text-xs shrink-0 ${keyBadgeStyle}`}
                >
                  {optKey}
                </span>
                <div className="flex-1 pt-0.5">
                  <ChemFormula content={optText} />
                </div>
                {gradingResult && !answersHidden && isCorrectAnswer && (
                  <CheckCircle2 className="w-5 h-5 text-success shrink-0 mt-0.5" />
                )}
                {gradingResult && !answersHidden && isSelected && !isCorrectAnswer && (
                  <XCircle className="w-5 h-5 text-phenol shrink-0 mt-0.5" />
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* PHẦN II: 4 SUB-STATEMENTS */}
      {question.partNumber === 2 && question.statements && (
        <div className="space-y-3 pt-1">
          {question.statements.map((stmt) => {
            const userVal = part2Answer?.[stmt.key];
            const subResult = qResult?.subResults?.[stmt.key];
            const effectiveChoice = subResult ? subResult.user : userVal;

            return (
              <div
                key={stmt.key}
                className={`p-4 rounded-xl border transition-colors ${
                  subResult && !answersHidden
                    ? subResult.isMatch
                      ? "bg-success-soft/50 border-success/35"
                      : subResult.user === null
                      ? "bg-warning-soft/50 border-warning/35"
                      : "bg-phenol-soft/50 border-phenol/35"
                    : "bg-subtle border-line"
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-3 flex-1 text-sm sm:text-base text-ink">
                    <span className="w-6 h-6 rounded-lg bg-surface border border-line-strong font-semibold text-xs flex items-center justify-center text-ink shrink-0 mt-0.5">
                      {stmt.key}
                    </span>
                    <div className="flex-1 leading-relaxed">
                      <ChemFormula content={stmt.text} />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0 self-end sm:self-center">
                    {subResult && (
                      <span
                        className={`px-2.5 py-1 rounded-lg border text-xs font-semibold ${
                          subResult.user === null
                            ? "bg-warning-soft border-warning/30 text-warning-ink"
                            : subResult.user
                            ? "bg-success-soft border-success/30 text-success-ink"
                            : "bg-phenol-soft border-phenol/30 text-phenol-ink"
                        }`}
                      >
                        {subResult.user === null
                          ? "Chưa chọn"
                          : subResult.user
                          ? "Em chọn: Đúng"
                          : "Em chọn: Sai"}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => onTogglePart2(question.orderIndex, stmt.key, true)}
                      disabled={Boolean(gradingResult)}
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer border ${
                        effectiveChoice === true
                          ? "bg-accent text-white border-accent"
                          : "bg-surface text-ink-secondary hover:text-ink border-line-strong"
                      }`}
                    >
                      <Check className="w-3.5 h-3.5 shrink-0" />
                      <span>Đúng</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onTogglePart2(question.orderIndex, stmt.key, false)}
                      disabled={Boolean(gradingResult)}
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer border ${
                        effectiveChoice === false
                          ? "bg-ink text-white border-ink"
                          : "bg-surface text-ink-secondary hover:text-ink border-line-strong"
                      }`}
                    >
                      <XCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>Sai</span>
                    </button>
                  </div>
                </div>

                {!answersHidden && subResult && !subResult.isMatch && (
                  <div
                    className={`mt-3 pt-2.5 border-t text-xs flex items-start gap-2 ${
                      subResult.user === null
                        ? "border-warning/25 text-warning-ink"
                        : "border-phenol/25 text-phenol-ink"
                    }`}
                  >
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                    <div className="leading-relaxed">
                      <strong className="mr-1">
                        {subResult.user === null ? "Chưa chọn — " : ""}Đáp án chuẩn:{" "}
                        {stmt.isTrue ? "Đúng" : "Sai"}.
                      </strong>
                      <span className="text-ink">
                        <ChemFormula
                          content={
                            stmt.trapExplanation || "Em cần xem lại kiến thức ở mệnh đề này."
                          }
                        />
                      </span>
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
        <div className="p-5 rounded-2xl bg-subtle border border-line space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <label
              htmlFor={`short-answer-${question.id}`}
              className="text-ink font-semibold flex items-center gap-1.5"
            >
              <PencilLine className="w-4 h-4 text-accent shrink-0" />
              Ô điền đáp án (tối đa 8 ký tự)
            </label>
            <span className="text-ink-muted">
              Cho phép chữ số 0-9, dấu âm &apos;-&apos; và dấu chấm &apos;.&apos; hoặc phẩy
              &apos;,&apos;
            </span>
          </div>

          <div className="flex items-center gap-3 max-w-sm">
            <div className="relative flex-1">
              <input
                id={`short-answer-${question.id}`}
                type="text"
                maxLength={8}
                placeholder="VD: 10.25"
                value={part3Answer}
                onChange={(e) => onInputPart3(question.orderIndex, e.target.value)}
                disabled={Boolean(gradingResult)}
                className="w-full px-4 py-3 rounded-xl bg-surface border-2 border-line-strong focus:border-accent text-ink font-code text-lg font-bold tracking-widest text-center outline-none transition-colors disabled:opacity-60 tabular-nums"
              />
            </div>
            {question.shortAnswerUnit && (
              <span className="text-sm text-ink-secondary font-semibold whitespace-nowrap shrink-0">
                {question.shortAnswerUnit}
              </span>
            )}
          </div>

          {gradingResult && (
            <div className="p-3.5 rounded-xl bg-surface border border-line text-sm space-y-1 tabular-nums">
              <div className="text-ink-secondary">
                Đáp án của em:{" "}
                <strong className="text-ink font-code">{part3Answer || "(Trống)"}</strong>
              </div>
              {!answersHidden && (
                <div className="text-success-ink font-semibold">
                  Đáp án chuẩn xác: <span className="font-code">{qResult?.correctAnswer}</span>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* POST-SUBMISSION DETAILED EXPLANATION */}
      {gradingResult && !answersHidden && (
        <div className="p-5 rounded-2xl bg-accent-soft/50 border border-accent/25 space-y-3">
          <div className="text-sm font-semibold text-accent-ink flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-accent shrink-0" />
            Lời giải chi tiết &amp; phương pháp bảo toàn
          </div>

          <div className="text-sm text-ink leading-relaxed">
            <ChemFormula content={qResult?.explanation || question.explanation || ""} />
          </div>

          {(qResult?.conservationMethod || question.conservationMethod) && (
            <div className="p-3.5 rounded-xl bg-warning-soft border border-warning/25 text-xs text-ink flex items-start gap-2">
              <Lightbulb className="w-4 h-4 text-warning shrink-0 mt-0.5" />
              <div className="leading-relaxed">
                <strong className="text-warning-ink font-semibold">
                  Phương pháp bảo toàn cốt lõi:
                </strong>{" "}
                <ChemFormula
                  content={qResult?.conservationMethod || question.conservationMethod || ""}
                />
              </div>
            </div>
          )}
        </div>
      )}

      {/* Pagination Controls */}
      <div className="flex items-center justify-between gap-2 pt-4 border-t border-line">
        <button
          type="button"
          disabled={currentIndex <= 0}
          onClick={onPrev}
          className="btn-secondary !min-h-10 !py-2 !px-3.5 text-sm whitespace-nowrap shrink-0"
        >
          <ChevronLeft className="w-4 h-4 shrink-0" /> Câu trước
        </button>

        <span className="text-xs text-ink-muted text-center font-medium tabular-nums">
          Câu {question.orderIndex} ({currentIndex + 1} / {totalQuestions})
        </span>

        <button
          type="button"
          disabled={currentIndex >= totalQuestions - 1}
          onClick={onNext}
          className="btn-secondary !min-h-10 !py-2 !px-3.5 text-sm whitespace-nowrap shrink-0"
        >
          Câu kế tiếp <ChevronRight className="w-4 h-4 shrink-0" />
        </button>
      </div>
    </div>
  );
}
