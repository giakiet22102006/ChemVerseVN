"use client";

import React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Bot,
  Check,
  GraduationCap,
  HelpCircle,
  Layers,
  RotateCcw,
  X,
} from "lucide-react";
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
    <div className="rounded-3xl bg-surface border border-line p-6 sm:p-8 space-y-6">
      <div className="border-b border-line pb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-lg font-bold text-ink flex items-center gap-2">
            <HelpCircle className="w-5 h-5 text-accent shrink-0" />
            Kiểm tra nhanh độ hiểu bài
          </h3>
          <p className="text-sm text-ink-secondary mt-0.5">
            Trả lời nhanh các câu hỏi để kiểm tra kiến thức vừa học theo ma trận 2025.
          </p>
        </div>
        {submittedQuiz && (
          <button
            type="button"
            onClick={onResetQuiz}
            className="btn-secondary !min-h-9 !py-1.5 !px-3 text-xs shrink-0 whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5 text-accent shrink-0" />
            Làm lại
          </button>
        )}
      </div>

      {questions.length === 0 ? (
        <div className="p-8 text-center bg-subtle rounded-2xl border border-line space-y-5">
          <div className="space-y-1.5 max-w-lg mx-auto">
            <p className="text-base font-semibold text-ink">
              Chưa có câu hỏi luyện tập trực tiếp cho bài này
            </p>
            <p className="text-sm text-ink-secondary leading-relaxed">
              Em có thể chọn một trong 3 cách ôn tập bên dưới để củng cố kiến thức bài &ldquo;
              {lessonTitle}&rdquo;.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <Link href="/student/exams" className="btn-primary text-sm">
              <GraduationCap className="w-4 h-4 shrink-0" />
              <span>Luyện bộ đề chuẩn 2025</span>
            </Link>
            <button type="button" onClick={onGoToFlashcards} className="btn-secondary text-sm">
              <Layers className="w-4 h-4 text-accent shrink-0" />
              <span>Ôn nhanh với thẻ ghi nhớ</span>
            </button>
            <button type="button" onClick={onAskAiForQuiz} className="btn-secondary text-sm">
              <Bot className="w-4 h-4 text-accent shrink-0" />
              <span>Nhờ gia sư AI tạo 3 câu hỏi</span>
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
                className="p-5 rounded-2xl bg-subtle border border-line space-y-4"
              >
                <div className="flex items-start gap-3">
                  <span className="w-8 h-8 rounded-xl bg-accent-soft border border-accent/25 text-accent-ink text-xs font-semibold flex items-center justify-center shrink-0 tabular-nums">
                    #{qIndex + 1}
                  </span>
                  <div className="text-base font-semibold text-ink leading-relaxed">
                    <ChemFormula content={q.stem} />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                  {Object.entries(options).map(([key, val]) => {
                    const isChosen = studentAns === key;
                    let optionStyle =
                      "bg-surface border-line-strong text-ink hover:border-accent/50 hover:bg-accent-soft/30";

                    if (submittedQuiz) {
                      if (key === q.correctOption) {
                        optionStyle =
                          "bg-success-soft border-success text-success-ink font-semibold";
                      } else if (isChosen && !isCorrect) {
                        optionStyle = "bg-phenol-soft border-phenol text-phenol-ink font-semibold";
                      }
                    } else if (isChosen) {
                      optionStyle = "bg-accent-soft border-accent text-accent-ink font-semibold";
                    }

                    return (
                      <button
                        key={key}
                        type="button"
                        disabled={submittedQuiz}
                        onClick={() => onSelectAnswer(q.id, key)}
                        className={`p-3.5 rounded-xl border text-left text-sm transition-colors cursor-pointer flex items-center gap-2.5 ${optionStyle}`}
                      >
                        <span className="w-7 h-7 rounded-lg bg-subtle border border-line-strong flex items-center justify-center font-semibold shrink-0 text-xs">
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
                    className={`p-4 rounded-xl text-sm space-y-2 border ${
                      isCorrect
                        ? "bg-success-soft border-success/30 text-ink"
                        : "bg-phenol-soft border-phenol/30 text-ink"
                    }`}
                  >
                    <div
                      className={`font-semibold flex items-center gap-1.5 ${
                        isCorrect ? "text-success-ink" : "text-phenol-ink"
                      }`}
                    >
                      {isCorrect ? (
                        <>
                          <Check className="w-4 h-4 shrink-0" />
                          <span>Chính xác (+1 điểm)</span>
                        </>
                      ) : (
                        <>
                          <X className="w-4 h-4 shrink-0" />
                          <span>Chưa chính xác. Đáp án đúng là {q.correctOption}</span>
                        </>
                      )}
                    </div>
                    <div className="text-ink-secondary leading-relaxed">
                      <strong className="text-ink font-semibold">Lời giải chi tiết:</strong>{" "}
                      <ChemFormula content={q.explanation} />
                    </div>
                    {q.commonMisconception && (
                      <div className="text-xs text-warning-ink bg-warning-soft border border-warning/25 rounded-lg p-2.5 flex items-start gap-2">
                        <AlertTriangle className="w-4 h-4 text-warning shrink-0 mt-0.5" />
                        <span>
                          <strong>Bẫy thường gặp:</strong>{" "}
                          <ChemFormula content={q.commonMisconception} />
                        </span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}

          {!submittedQuiz && (
            <div className="flex justify-end pt-2">
              <button type="button" onClick={onSubmitQuiz} className="btn-primary text-sm">
                Kiểm tra kết quả trắc nghiệm
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
