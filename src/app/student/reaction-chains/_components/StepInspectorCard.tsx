"use client";

import React from "react";
import { CheckCircle2, Droplet, Flame, HelpCircle, FlaskConical, XCircle } from "lucide-react";
import { ChemFormula } from "@/components/chem/ChemFormula";
import type { PracticeQuestion, ReactionStep } from "../_data/types";

interface StepInspectorCardProps {
  activeStep: ReactionStep;
  endpoints: { fromName: string; toName: string };
  touchesMasked: boolean;
  previewEquation: string;
  previewConditions: string;
  previewPhenomenon: string;
  displayedQuiz: PracticeQuestion | null;
  userQuizChoice: number | null;
  quizSubmitted: boolean;
  onSelectQuizChoice: (idx: number) => void;
  onSubmitQuiz: () => void;
}

export function StepInspectorCard({
  activeStep,
  endpoints,
  touchesMasked,
  previewEquation,
  previewConditions,
  previewPhenomenon,
  displayedQuiz,
  userQuizChoice,
  quizSubmitted,
  onSelectQuizChoice,
  onSubmitQuiz,
}: StepInspectorCardProps) {
  return (
    <section className="surface-card rounded-3xl p-6 sm:p-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-line">
        <div className="flex items-center gap-3">
          <span className="w-10 h-10 rounded-xl bg-accent-soft border border-accent/25 flex items-center justify-center text-accent-ink font-display font-bold text-sm tabular-nums shrink-0">
            #{activeStep.stepIndex}
          </span>
          <div>
            <h3 className="font-display text-base sm:text-lg font-bold text-ink flex items-center gap-2">
              <span>
                Giai đoạn {activeStep.stepIndex}: {endpoints.fromName} → {endpoints.toName}
              </span>
            </h3>
            <span className="text-xs text-copper-ink font-medium">
              Phân loại: {activeStep.reactionType}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 bg-subtle px-3 py-1.5 rounded-xl border border-line text-xs font-medium text-ink-secondary">
          <Flame className="w-3.5 h-3.5 text-sodium shrink-0" />
          <span>{activeStep.conditionLabel}</span>
        </div>
      </div>

      {/* Balanced Chemical Equation Box */}
      <div className="p-5 rounded-2xl bg-subtle/70 border border-line space-y-2.5">
        <div className="text-xs font-semibold text-accent-ink flex items-center gap-1.5">
          <FlaskConical className="w-4 h-4 shrink-0" />
          <span>
            {touchesMasked
              ? "Phương trình bước chuyển hóa (đang ẩn chất [X])"
              : "Phương trình hóa học cân bằng"}
          </span>
        </div>
        <div className="text-base sm:text-lg text-ink bg-surface border border-line rounded-xl px-4 py-3 overflow-x-auto">
          <ChemFormula content={previewEquation} block />
        </div>
      </div>

      {/* Reaction Conditions & Lab Phenomenon */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="p-4 rounded-2xl bg-warning-soft/60 border border-warning/25 space-y-1.5">
          <div className="text-xs font-semibold text-warning-ink flex items-center gap-1.5">
            <Flame className="w-4 h-4 text-warning shrink-0" />
            <span>Điều kiện xúc tác &amp; nhiệt độ</span>
          </div>
          <p className="text-sm text-ink-secondary leading-relaxed">
            <ChemFormula content={previewConditions} />
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-copper-soft/60 border border-copper/25 space-y-1.5">
          <div className="text-xs font-semibold text-copper-ink flex items-center gap-1.5">
            <Droplet className="w-4 h-4 text-copper shrink-0" />
            <span>Hiện tượng phòng thí nghiệm</span>
          </div>
          <p className="text-sm text-ink-secondary leading-relaxed">
            <ChemFormula content={previewPhenomenon} />
          </p>
        </div>
      </div>

      {/* Practice Question (Luyện thi trắc nghiệm THPT 2025) */}
      {displayedQuiz && (
        <div className="p-5 rounded-2xl bg-subtle/60 border border-line space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="text-xs sm:text-sm font-semibold text-accent-ink flex items-center gap-1.5">
              <HelpCircle className="w-4 h-4 shrink-0" />
              <span>Câu hỏi vận dụng củng cố kiến thức</span>
            </div>
            <span className="text-xs text-ink-muted font-medium">Chuẩn GDPT 2018</span>
          </div>

          <p className="text-sm sm:text-base font-semibold text-ink leading-relaxed">
            <ChemFormula content={displayedQuiz.question} className="font-semibold" />
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {displayedQuiz.options.map((opt, optIdx) => {
              const isSelected = userQuizChoice === optIdx;
              const isCorrect = optIdx === displayedQuiz.correctIndex;
              const showSuccess = quizSubmitted && isCorrect;
              const showError = quizSubmitted && isSelected && !isCorrect;

              return (
                <button
                  key={optIdx}
                  type="button"
                  onClick={() => {
                    if (!quizSubmitted) onSelectQuizChoice(optIdx);
                  }}
                  disabled={quizSubmitted}
                  className={`p-3.5 rounded-xl border text-sm text-left transition-colors flex items-start gap-2.5 cursor-pointer disabled:cursor-default ${
                    showSuccess
                      ? "bg-success-soft border-success text-success-ink font-semibold"
                      : showError
                        ? "bg-phenol-soft border-phenol text-phenol-ink font-semibold"
                        : isSelected
                          ? "bg-accent-soft border-accent text-accent-ink font-semibold"
                          : "bg-surface border-line-strong text-ink hover:bg-subtle"
                  }`}
                >
                  <span className="w-6 h-6 rounded-full bg-subtle border border-line flex items-center justify-center font-semibold text-xs shrink-0 mt-0.5">
                    {String.fromCharCode(65 + optIdx)}
                  </span>
                  <span className="leading-snug">
                    <ChemFormula content={opt} />
                  </span>
                </button>
              );
            })}
          </div>

          {/* Submit Quiz / Explanation Box */}
          {!quizSubmitted ? (
            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={onSubmitQuiz}
                disabled={userQuizChoice === null}
                className="btn-primary text-xs sm:text-sm py-2 px-4 min-h-10"
              >
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>Kiểm tra đáp án</span>
              </button>
            </div>
          ) : (
            <div
              className={`p-4 rounded-xl border text-sm space-y-1.5 animate-panel-in ${
                userQuizChoice === displayedQuiz.correctIndex
                  ? "bg-success-soft border-success/30 text-success-ink"
                  : "bg-phenol-soft border-phenol/30 text-phenol-ink"
              }`}
            >
              <div className="font-semibold flex items-center gap-1.5">
                {userQuizChoice === displayedQuiz.correctIndex ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-success shrink-0" />
                    <span>Chính xác. Bạn đã nắm vững kiến thức giai đoạn này.</span>
                  </>
                ) : (
                  <>
                    <XCircle className="w-4 h-4 text-phenol shrink-0" />
                    <span>
                      Chưa chính xác. Đáp án đúng là{" "}
                      {String.fromCharCode(65 + displayedQuiz.correctIndex)}.
                    </span>
                  </>
                )}
              </div>
              <p className="text-ink-secondary pl-5 leading-relaxed">
                <strong className="text-ink font-semibold">Giải thích: </strong>
                <ChemFormula content={displayedQuiz.explanation} />
              </p>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
