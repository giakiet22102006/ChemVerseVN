"use client";

import React from "react";
import Link from "next/link";
import { Bot, Check, GraduationCap, HelpCircle, Layers, RotateCcw, X } from "lucide-react";
import { ChemFormula } from "@/components/chem/ChemFormula";
import { parseJsonRecord, type LessonQuestion } from "../_data/types";

interface LessonQuizTabProps {
  lessonTitle: string;
  questions: LessonQuestion[];
  selectedAnswers: Record<string, string>;
  submittedQuiz: boolean;
  onSelectAnswer: (questionId: string, optionKey: string) => void;
  onSubmitQuiz: () => void;
  onResetQuiz: () => void;
  onGoToFlashcards: () => void;
  onAskAiForQuiz: () => void;
}

export function LessonQuizTab({
  lessonTitle,
  questions,
  selectedAnswers,
  submittedQuiz,
  onSelectAnswer,
  onSubmitQuiz,
  onResetQuiz,
  onGoToFlashcards,
  onAskAiForQuiz,
}: LessonQuizTabProps) {
  return (
    <div className="rounded-3xl lab-glass-card border border-slate-800 p-6 sm:p-8 space-y-6">
      <div className="border-b border-slate-800/80 pb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <HelpCircle className="w-5 h-5 text-amber-400 shrink-0" />
            Kiểm Tra Nhanh Độ Hiểu Bài (Checkpoint Quiz)
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Trả lời nhanh các câu hỏi để kiểm tra kiến thức vừa học chuẩn ma trận 2025.
          </p>
        </div>
        {submittedQuiz && (
          <button
            type="button"
            onClick={onResetQuiz}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs font-bold text-slate-300 hover:text-white transition cursor-pointer shrink-0 whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5 text-[#00F5D4] shrink-0" />
            Làm Lại
          </button>
        )}
      </div>

      {questions.length === 0 ? (
        <div className="p-8 text-center text-xs text-slate-300 bg-slate-950/60 rounded-2xl border border-slate-800 space-y-5">
          <div className="space-y-1.5 max-w-lg mx-auto">
            <p className="text-sm font-bold text-white">
              Chưa có câu hỏi luyện tập trực tiếp cho bài này
            </p>
            <p className="text-xs text-slate-400 leading-relaxed">
              Em có thể chọn ngay một trong 3 cách ôn tập nhanh bên dưới để củng cố kiến thức bài
              &ldquo;{lessonTitle}&rdquo;.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <Link
              href="/student/exams"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 text-slate-950 font-bold text-xs shadow-md shadow-amber-500/20 hover:brightness-110 transition"
            >
              <GraduationCap className="w-4 h-4" />
              <span>Luyện Bộ Đề Chuẩn 2025</span>
            </Link>
            <button
              type="button"
              onClick={onGoToFlashcards}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/40 text-sky-300 font-bold text-xs transition cursor-pointer"
            >
              <Layers className="w-4 h-4" />
              <span>Ôn nhanh với Thẻ Ghi Nhớ</span>
            </button>
            <button
              type="button"
              onClick={onAskAiForQuiz}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-purple-500/20 hover:bg-purple-500/30 border border-purple-500/40 text-purple-200 font-bold text-xs transition cursor-pointer"
            >
              <Bot className="w-4 h-4" />
              <span>Nhờ Gia Sư AI tạo 3 câu hỏi ôn bài</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {questions.map((q, qIndex) => {
            const options = parseJsonRecord(q.optionsJson);
            const studentAns = selectedAnswers[q.id];
            const isCorrect = studentAns === q.correctOption;

            return (
              <div
                key={q.id}
                className="p-5 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-4"
              >
                <div className="flex items-start gap-3">
                  <span className="w-7 h-7 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-400 font-mono text-xs font-bold flex items-center justify-center shrink-0">
                    #{qIndex + 1}
                  </span>
                  <div className="text-sm font-semibold text-white leading-relaxed">
                    <ChemFormula content={q.stem} />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                  {Object.entries(options).map(([key, val]) => {
                    const isChosen = studentAns === key;
                    let optionStyle =
                      "bg-slate-900/80 border-slate-800 text-slate-300 hover:border-slate-700 hover:text-white";

                    if (submittedQuiz) {
                      if (key === q.correctOption) {
                        optionStyle =
                          "bg-emerald-500/20 border-emerald-500 text-emerald-300 font-bold";
                      } else if (isChosen && !isCorrect) {
                        optionStyle = "bg-rose-500/20 border-rose-500 text-rose-300 font-bold";
                      }
                    } else if (isChosen) {
                      optionStyle = "bg-[#00F5D4]/15 border-[#00F5D4] text-[#00F5D4] font-bold";
                    }

                    return (
                      <button
                        key={key}
                        type="button"
                        disabled={submittedQuiz}
                        onClick={() => onSelectAnswer(q.id, key)}
                        className={`p-3 rounded-xl border text-left text-xs transition cursor-pointer flex items-center gap-2.5 ${optionStyle}`}
                      >
                        <span className="w-6 h-6 rounded-lg bg-slate-950 border border-slate-700 flex items-center justify-center font-mono font-bold shrink-0">
                          {key}
                        </span>
                        <span className="flex-1">
                          <ChemFormula content={val} />
                        </span>
                      </button>
                    );
                  })}
                </div>

                {submittedQuiz && (
                  <div
                    className={`p-4 rounded-xl text-xs space-y-1.5 border ${
                      isCorrect
                        ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-200"
                        : "bg-rose-500/10 border-rose-500/30 text-rose-200"
                    }`}
                  >
                    <div className="font-bold flex items-center gap-1.5">
                      {isCorrect ? (
                        <>
                          <Check className="w-4 h-4 text-emerald-400" />
                          <span>Chính xác! (+1 điểm)</span>
                        </>
                      ) : (
                        <>
                          <X className="w-4 h-4 text-rose-400" />
                          <span>Chưa chính xác! Đáp án đúng là {q.correctOption}</span>
                        </>
                      )}
                    </div>
                    <div className="text-slate-300 pt-1 leading-relaxed">
                      <strong>Lời giải chi tiết:</strong> <ChemFormula content={q.explanation} />
                    </div>
                    {q.commonMisconception && (
                      <div className="text-[11px] text-amber-300 pt-1">
                        ⚠️ <strong>Bẫy học sinh hay mắc phải:</strong>{" "}
                        <ChemFormula content={q.commonMisconception} />
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}

          {!submittedQuiz && (
            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={onSubmitQuiz}
                className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 text-slate-950 font-bold text-xs shadow-lg shadow-amber-500/20 hover:brightness-110 transition cursor-pointer"
              >
                Kiểm Tra Kết Quả Trắc Nghiệm
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
