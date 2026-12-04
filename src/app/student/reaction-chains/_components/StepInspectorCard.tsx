"use client";

import React from "react";
import { CheckCircle2, Droplet, Flame, HelpCircle, Sparkles, XCircle } from "lucide-react";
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
    <section className="lab-glass-card rounded-3xl p-6 sm:p-8 border border-cyan-500/40 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-800">
        <div className="flex items-center gap-3">
          <span className="w-9 h-9 rounded-xl bg-[#00F5D4]/15 border border-[#00F5D4]/40 flex items-center justify-center text-[#00F5D4] font-mono font-black text-sm">
            #{activeStep.stepIndex}
          </span>
          <div>
            <h3 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
              <span>
                Giai Đoạn {activeStep.stepIndex}: {endpoints.fromName} ➔ {endpoints.toName}
              </span>
            </h3>
            <span className="text-xs text-cyan-300 font-mono">
              Phân loại: {activeStep.reactionType}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 bg-slate-900 px-3 py-1.5 rounded-xl border border-slate-800 text-xs font-mono text-slate-300">
          <Flame className="w-3.5 h-3.5 text-amber-400" />
          <span>{activeStep.conditionLabel}</span>
        </div>
      </div>

      {/* Balanced Chemical Equation Box */}
      <div className="p-5 rounded-2xl bg-slate-950/90 border border-slate-800 space-y-2">
        <div className="text-xs font-mono font-bold text-[#00F5D4] uppercase tracking-wider flex items-center gap-2">
          <Sparkles className="w-3.5 h-3.5" />
          {touchesMasked
            ? "PHƯƠNG TRÌNH BƯỚC CHUYỂN HÓA (ĐANG ẨN CHẤT [X]):"
            : "PHƯƠNG TRÌNH HÓA HỌC CHUẨN CÂN BẰNG:"}
        </div>
        <div className="text-base sm:text-lg font-mono text-white overflow-x-auto py-2">
          <ChemFormula content={previewEquation} block />
        </div>
      </div>

      {/* Reaction Conditions & Lab Phenomenon */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-1.5">
          <div className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
            <Flame className="w-3.5 h-3.5 text-amber-400" />
            Điều kiện xúc tác &amp; Nhiệt độ:
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            <ChemFormula content={previewConditions} />
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-1.5">
          <div className="text-xs font-bold text-cyan-300 flex items-center gap-1.5">
            <Droplet className="w-3.5 h-3.5 text-cyan-400" />
            Hiện tượng phòng thí nghiệm:
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            <ChemFormula content={previewPhenomenon} />
          </p>
        </div>
      </div>

      {/* Practice Question (Luyện thi trắc nghiệm THPT 2025) */}
      {displayedQuiz && (
        <div className="p-5 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-4">
          <div className="flex items-center justify-between">
            <div className="text-xs font-bold text-purple-300 flex items-center gap-1.5 uppercase font-mono">
              <HelpCircle className="w-4 h-4 text-purple-400" />
              CÂU HỎI VẬN DỤNG CỦNG CỐ KIẾN THỨC:
            </div>
            <span className="text-[10px] text-slate-400 font-mono">Chuẩn GDPT 2018</span>
          </div>

          <p className="text-xs sm:text-sm font-semibold text-white leading-relaxed">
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
                  className={`p-3 rounded-xl border text-xs text-left transition flex items-start gap-2.5 cursor-pointer ${
                    showSuccess
                      ? "bg-emerald-500/20 border-emerald-500 text-emerald-200"
                      : showError
                        ? "bg-rose-500/20 border-rose-500 text-rose-200"
                        : isSelected
                          ? "bg-purple-500/20 border-purple-500 text-white"
                          : "bg-slate-900/90 border-slate-800 text-slate-300 hover:text-white hover:border-slate-700"
                  }`}
                >
                  <span className="w-5 h-5 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center font-mono font-bold text-[10px] shrink-0 mt-0.5">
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
                className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:opacity-40 text-white font-bold text-xs flex items-center gap-2 transition cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                Kiểm tra đáp án
              </button>
            </div>
          ) : (
            <div
              className={`p-4 rounded-xl border text-xs space-y-1.5 animate-in fade-in duration-200 ${
                userQuizChoice === displayedQuiz.correctIndex
                  ? "bg-emerald-500/10 border-emerald-500/40 text-emerald-200"
                  : "bg-rose-500/10 border-rose-500/40 text-rose-200"
              }`}
            >
              <div className="font-bold flex items-center gap-1.5">
                {userQuizChoice === displayedQuiz.correctIndex ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    <span>Chính xác! Chúc mừng bạn đã nắm vững kiến thức giai đoạn này.</span>
                  </>
                ) : (
                  <>
                    <XCircle className="w-4 h-4 text-rose-400" />
                    <span>
                      Chưa chính xác! Đáp án đúng là{" "}
                      {String.fromCharCode(65 + displayedQuiz.correctIndex)}.
                    </span>
                  </>
                )}
              </div>
              <p className="text-slate-300 pl-5 leading-relaxed">
                <strong>Giải thích:</strong> <ChemFormula content={displayedQuiz.explanation} />
              </p>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
