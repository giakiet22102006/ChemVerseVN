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
    <section className="surface-card p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-lg font-bold text-ink flex items-center gap-2">
          <FileText className="w-5 h-5 text-accent shrink-0" />
          <span>
            Đề thi hiện có trong kho (<span className="tabular-nums">{exams.length}</span>)
          </span>
        </h2>
        <button
          type="button"
          onClick={onRefresh}
          className="btn-secondary !min-h-9 !py-1.5 !px-3 text-xs shrink-0"
        >
          <RefreshCw className={`w-3.5 h-3.5 text-ink-muted shrink-0 ${loading ? "animate-spin" : ""}`} />
          <span>Làm mới</span>
        </button>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-phenol-soft border border-phenol/30 text-sm text-phenol-ink font-medium">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {exams.slice(0, 9).map((ex) => (
          <div
            key={ex.id}
            className="p-4 rounded-2xl bg-subtle/60 border border-line flex flex-col h-full justify-between gap-3"
          >
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-code text-accent-ink font-semibold truncate">
                  {ex.code}
                </span>
                <span
                  className={`shrink-0 whitespace-nowrap px-2.5 py-0.5 rounded-full text-xs font-medium border ${
                    ex.isPublished
                      ? "bg-success-soft text-success-ink border-success/30"
                      : "bg-warning-soft text-warning-ink border-warning/30"
                  }`}
                >
                  {ex.isPublished ? "Đã xuất bản" : "Bản nháp"}
                </span>
              </div>
              <h3 className="text-sm font-semibold text-ink min-h-[2.5rem] line-clamp-2 leading-snug">
                {ex.title}
              </h3>
              <div className="text-xs text-ink-secondary tabular-nums">
                Khối {ex.grade} · {ex.questionCount} câu · {ex.durationMinutes} phút
              </div>
            </div>

            {ex.canEdit || ex.isMine ? (
              <Link
                href={`/teacher/questions?examId=${ex.id}`}
                className="w-full py-2 px-3 rounded-xl bg-surface hover:bg-accent-soft border border-line-strong hover:border-accent/40 text-ink hover:text-accent-ink text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors mt-auto whitespace-nowrap"
              >
                <Pencil className="w-3.5 h-3.5 text-accent shrink-0" />
                <span>Biên tập câu hỏi</span>
              </Link>
            ) : (
              <Link
                href={`/student/exam/${ex.id}`}
                className="w-full py-2 px-3 rounded-xl bg-surface hover:bg-subtle border border-line-strong text-ink-secondary hover:text-ink text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors mt-auto whitespace-nowrap"
              >
                <span>Xem đề thi</span>
                <ExternalLink className="w-3.5 h-3.5 shrink-0" />
              </Link>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
