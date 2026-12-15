"use client";

import React from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { ChemFormula } from "@/components/chem/ChemFormula";
import type { PartFilter, QuestionItem } from "./types";

interface QuestionListPanelProps {
  totalQuestions: number;
  filteredQuestions: QuestionItem[];
  partFilter: PartFilter;
  onPartFilterChange: (part: PartFilter) => void;
  editingQuestionId: string | null;
  onAddNewQuestion: () => void;
  onEditQuestion: (q: QuestionItem) => void;
  onDeleteQuestion: (questionId: string, orderIndex: number) => void;
}

export function QuestionListPanel({
  totalQuestions,
  filteredQuestions,
  partFilter,
  onPartFilterChange,
  editingQuestionId,
  onAddNewQuestion,
  onEditQuestion,
  onDeleteQuestion,
}: QuestionListPanelProps) {
  return (
    <section className="lg:col-span-5 min-w-0 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div
          role="tablist"
          aria-label="Lọc câu hỏi theo phần"
          className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-subtle border border-line text-xs"
        >
          {([0, 1, 2, 3] as const).map((p) => (
            <button
              key={p}
              type="button"
              role="tab"
              aria-selected={partFilter === p}
              onClick={() => onPartFilterChange(p)}
              className={`px-3 py-1.5 rounded-lg font-semibold cursor-pointer transition-colors tabular-nums ${
                partFilter === p
                  ? "bg-accent text-white shadow-sm"
                  : "text-ink-secondary hover:text-ink hover:bg-surface/80"
              }`}
            >
              {p === 0 ? `Tất cả (${totalQuestions})` : `Phần ${p}`}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={onAddNewQuestion}
          className="btn-secondary !min-h-9 !py-1.5 !px-3 text-xs"
        >
          <Plus className="w-3.5 h-3.5 text-accent" />
          <span>Thêm câu mới</span>
        </button>
      </div>

      {filteredQuestions.length === 0 ? (
        <div className="surface-card p-8 text-center text-sm text-ink-secondary">
          Chưa có câu hỏi nào trong mục này. Sử dụng trình soạn thảo bên cạnh để thêm câu hỏi đầu tiên.
        </div>
      ) : (
        <div className="space-y-3 max-h-[820px] overflow-y-auto pr-1">
          {filteredQuestions.map((q) => (
            <div
              key={q.id}
              className={`p-4 rounded-2xl border transition-colors space-y-2.5 text-sm ${
                editingQuestionId === q.id
                  ? "bg-accent-soft border-accent"
                  : "bg-surface border-line hover:border-line-strong"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2 min-w-0">
                  <span className="px-2.5 py-0.5 rounded-lg bg-accent-soft text-accent-ink text-xs font-semibold tabular-nums whitespace-nowrap">
                    Câu {q.orderIndex}
                  </span>
                  <span className="text-xs text-ink-secondary font-medium tabular-nums">
                    Phần {q.partNumber} ·{" "}
                    {q.type === "MULTIPLE_CHOICE"
                      ? "Trắc nghiệm"
                      : q.type === "TRUE_FALSE_GROUP"
                      ? "Đúng/Sai"
                      : "Trả lời ngắn"}
                  </span>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onEditQuestion(q)}
                    className="p-1.5 rounded-lg bg-subtle hover:bg-accent-soft text-ink-secondary hover:text-accent transition-colors cursor-pointer"
                    title="Chỉnh sửa câu hỏi"
                    aria-label={`Chỉnh sửa câu ${q.orderIndex}`}
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteQuestion(q.id, q.orderIndex)}
                    className="p-1.5 rounded-lg bg-phenol-soft hover:bg-phenol/15 text-phenol-ink transition-colors cursor-pointer"
                    title="Xóa câu hỏi"
                    aria-label={`Xóa câu ${q.orderIndex}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="text-ink line-clamp-3 overflow-x-auto max-w-full break-words leading-relaxed">
                <ChemFormula content={q.stem} />
              </div>

              {q.type === "MULTIPLE_CHOICE" && (
                <div className="text-xs font-semibold text-success-ink tabular-nums">
                  Đáp án đúng: {q.correctOption}
                </div>
              )}
              {q.type === "TRUE_FALSE_GROUP" && q.statements && (
                <div className="text-xs font-code text-ink-secondary tabular-nums">
                  {q.statements
                    .map((s) => `${s.key}:${s.isTrue ? "Đ" : "S"}`)
                    .join(" | ")}
                </div>
              )}
              {q.type === "SHORT_ANSWER" && (
                <div className="text-xs font-semibold text-copper-ink tabular-nums">
                  Đáp số: {q.shortAnswerValue} {q.shortAnswerUnit} (±
                  {q.shortAnswerTolerance ?? 0.05})
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
