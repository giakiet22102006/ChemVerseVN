"use client";

import React from "react";
import Link from "next/link";
import { ExternalLink, FileText, Pencil, RefreshCw } from "lucide-react";
import type { TeacherExamSummary } from "./types";

interface ExistingExamsListProps {
  exams: TeacherExamSummary[];
  loading: boolean;
  error: string | null;
  onRefresh: () => void;
}

export function ExistingExamsList({
  exams,
  loading,
  error,
  onRefresh,
}: ExistingExamsListProps) {
  return (
    <section className="lab-glass-card rounded-3xl p-6 border border-slate-800 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-base font-bold text-white flex items-center gap-2">
          <FileText className="w-4 h-4 text-[#00F5D4] shrink-0" />
          <span>Đề Thi Hiện Có Trong Kho ({exams.length})</span>
        </h2>
        <button
          type="button"
          onClick={onRefresh}
          className="h-9 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs text-slate-300 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
        >
          <RefreshCw className={`w-3.5 h-3.5 shrink-0 ${loading ? "animate-spin" : ""}`} />
          <span>Làm mới</span>
        </button>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/40 text-xs text-rose-200">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {exams.slice(0, 9).map((ex) => (
          <div
            key={ex.id}
            className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 flex flex-col h-full justify-between gap-3"
          >
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                <span className="text-[#00F5D4] font-bold truncate">{ex.code}</span>
                <span
                  className={`shrink-0 whitespace-nowrap px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    ex.isPublished
                      ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30"
                      : "bg-amber-500/15 text-amber-300 border border-amber-500/30"
                  }`}
                >
                  {ex.isPublished ? "ĐÃ XUẤT BẢN" : "BẢN NHÁP"}
                </span>
              </div>
              <h3 className="text-xs font-bold text-white min-h-[2.5rem] line-clamp-2">
                {ex.title}
              </h3>
              <div className="text-[11px] text-slate-400">
                Khối {ex.grade} • {ex.questionCount} câu • {ex.durationMinutes} phút
              </div>
            </div>

            {ex.canEdit || ex.isMine ? (
              <Link
                href={`/teacher/questions?examId=${ex.id}`}
                className="w-full py-2 rounded-xl bg-[#8B5CF6]/15 hover:bg-[#8B5CF6]/25 border border-[#8B5CF6]/40 text-purple-200 text-xs font-bold flex items-center justify-center gap-1.5 transition mt-auto whitespace-nowrap"
              >
                <Pencil className="w-3.5 h-3.5 shrink-0" />
                <span>Biên Tập Câu Hỏi</span>
              </Link>
            ) : (
              <Link
                href={`/student/exam/${ex.id}`}
                className="w-full py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold flex items-center justify-center gap-1.5 transition mt-auto whitespace-nowrap"
              >
                <span>Xem Đề Thi</span>
                <ExternalLink className="w-3.5 h-3.5 shrink-0" />
              </Link>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
