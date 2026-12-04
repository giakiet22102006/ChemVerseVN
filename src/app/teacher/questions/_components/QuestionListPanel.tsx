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
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          {([0, 1, 2, 3] as const).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => onPartFilterChange(p)}
              className={`px-3 py-1.5 rounded-xl font-bold cursor-pointer transition ${
                partFilter === p
                  ? "bg-[#00F5D4] text-slate-950"
                  : "bg-slate-900 text-slate-300 border border-slate-800 hover:bg-slate-800"
              }`}
            >
              {p === 0 ? `Tất cả (${totalQuestions})` : `Phần ${p}`}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={onAddNewQuestion}
          className="px-3 py-1.5 rounded-xl bg-[#8B5CF6] hover:brightness-110 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Thêm Câu Mới</span>
        </button>
      </div>

      {filteredQuestions.length === 0 ? (
        <div className="p-8 rounded-2xl bg-slate-900/60 border border-slate-800 text-center text-xs text-slate-400">
          Chưa có câu hỏi nào trong mục này. Hãy dùng trình soạn thảo bên cạnh để thêm câu hỏi đầu tiên!
        </div>
      ) : (
        <div className="space-y-3 max-h-[820px] overflow-y-auto pr-1">
          {filteredQuestions.map((q) => (
            <div
              key={q.id}
              className={`p-4 rounded-2xl border transition space-y-2.5 text-xs ${
                editingQuestionId === q.id
                  ? "bg-[#8B5CF6]/15 border-[#8B5CF6]"
                  : "bg-slate-900/80 border-slate-800 hover:border-slate-700"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2 min-w-0">
                  <span className="px-2 py-0.5 rounded bg-slate-800 text-[#00F5D4] font-mono font-bold whitespace-nowrap">
                    Câu {q.orderIndex}
                  </span>
                  <span className="text-[11px] text-purple-300 font-semibold">
                    Phần {q.partNumber} •{" "}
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
                    className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-[#00F5D4] cursor-pointer"
                    title="Chỉnh sửa câu hỏi"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteQuestion(q.id, q.orderIndex)}
                    className="p-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 cursor-pointer"
                    title="Xóa câu hỏi"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="text-slate-200 line-clamp-3 overflow-x-auto max-w-full break-words">
                <ChemFormula content={q.stem} />
              </div>

              {q.type === "MULTIPLE_CHOICE" && (
                <div className="text-[11px] font-mono text-emerald-400">
                  Đáp án đúng: {q.correctOption}
                </div>
              )}
              {q.type === "TRUE_FALSE_GROUP" && q.statements && (
                <div className="text-[11px] font-mono text-slate-400">
                  {q.statements
                    .map((s) => `${s.key}:${s.isTrue ? "Đ" : "S"}`)
                    .join(" | ")}
                </div>
              )}
              {q.type === "SHORT_ANSWER" && (
                <div className="text-[11px] font-mono text-[#00F5D4]">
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
