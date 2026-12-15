"use client";

import React from "react";
import Link from "next/link";
import { Edit, FileCheck2, X } from "lucide-react";
import { ChemFormula } from "@/components/chem/ChemFormula";
import { COGNITIVE_LEVEL_LABELS, ExamDetailData } from "./types";

interface ExamDetailModalProps {
  examDetail: ExamDetailData | null;
  detailLoading: boolean;
  detailSubTab: "QUESTIONS" | "SUBMISSIONS";
  setDetailSubTab: (tab: "QUESTIONS" | "SUBMISSIONS") => void;
  onTogglePublish: (examId: string, currentStatus: boolean, questionCount?: number) => void;
  onClose: () => void;
}

function ExamQuestionCard({ q }: { q: ExamDetailData["exam"]["questions"][number] }) {
  const options: Record<string, string> | null = q.optionsJson ? JSON.parse(q.optionsJson) : null;
  const statements: Array<{ key: string; text: string; isTrue: boolean }> | null =
    q.statementsJson ? JSON.parse(q.statementsJson) : null;

  return (
    <div className="p-5 rounded-2xl bg-surface border border-line space-y-3 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-semibold text-accent-ink tabular-nums">
          Câu {q.orderIndex} — Phần {q.partNumber} ({q.type})
        </span>
        <span className="text-ink-muted whitespace-nowrap">
          {COGNITIVE_LEVEL_LABELS[q.cognitiveLevel] || q.cognitiveLevel}
        </span>
      </div>

      <div className="text-ink text-sm leading-relaxed">
        <ChemFormula content={q.stem} />
      </div>

      {options && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 text-xs">
          {Object.entries(options).map(([optKey, optText]) => (
            <div
              key={optKey}
              className={`p-2.5 rounded-xl border flex items-baseline gap-2 ${
                q.correctOption === optKey
                  ? "bg-success-soft border-success/40 text-success-ink font-semibold"
                  : "bg-subtle border-line text-ink"
              }`}
            >
              <span className="font-semibold shrink-0">{optKey}.</span>
              <div className="min-w-0 flex-1">
                <ChemFormula content={String(optText)} />
              </div>
            </div>
          ))}
        </div>
      )}

      {statements && (
        <div className="space-y-1.5 pt-1 text-xs">
          {statements.map((st) => (
            <div
              key={st.key}
              className="p-2.5 rounded-xl bg-subtle flex items-center justify-between gap-3"
            >
              <div className="min-w-0 text-ink">
                <strong className="text-ink-secondary mr-2">{st.key})</strong>
                <ChemFormula content={st.text} />
              </div>
              <span
                className={`px-2 py-0.5 rounded-md text-xs font-semibold shrink-0 whitespace-nowrap ${
                  st.isTrue ? "bg-success-soft text-success-ink" : "bg-phenol-soft text-phenol-ink"
                }`}
              >
                {st.isTrue ? "Đúng" : "Sai"}
              </span>
            </div>
          ))}
        </div>
      )}

      {q.shortAnswerValue !== null && (
        <div className="p-3 rounded-xl bg-subtle text-xs flex flex-wrap items-center gap-3 tabular-nums">
          <span className="text-ink-secondary">Đáp án chuẩn:</span>
          <span className="font-semibold text-sodium-ink text-sm whitespace-nowrap">
            {q.shortAnswerValue} {q.shortAnswerUnit || ""}
          </span>
          <span className="text-ink-muted whitespace-nowrap">
            (Dung sai: ±{q.shortAnswerTolerance})
          </span>
        </div>
      )}

      {q.explanation && (
        <div className="pt-2.5 border-t border-line text-xs text-ink-secondary leading-relaxed">
          <strong className="text-ink font-semibold">Lời giải chi tiết: </strong>
          <ChemFormula content={q.explanation} />
        </div>
      )}
    </div>
  );
}

function ExamSubmissionsTable({
  submissions,
}: {
  submissions: ExamDetailData["exam"]["submissions"];
}) {
  if (submissions.length === 0) {
    return (
      <p className="text-sm text-ink-muted text-center py-12">
        Chưa có học sinh nào nộp bài cho đề thi này.
      </p>
    );
  }

  return (
    <div className="rounded-xl border border-line overflow-x-auto">
      <table className="w-full min-w-[680px] text-left text-sm">
        <thead className="bg-subtle text-ink-secondary text-xs font-medium border-b border-line">
          <tr>
            <th className="py-3 px-3 whitespace-nowrap">Học sinh</th>
            <th className="py-3 px-3 whitespace-nowrap">Khối</th>
            <th className="py-3 px-3 whitespace-nowrap">Điểm Phần I</th>
            <th className="py-3 px-3 whitespace-nowrap">Điểm Phần II</th>
            <th className="py-3 px-3 whitespace-nowrap">Điểm Phần III</th>
            <th className="py-3 px-3 font-semibold text-ink whitespace-nowrap">Tổng điểm</th>
            <th className="py-3 px-3 text-right whitespace-nowrap">Thời gian nộp</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line tabular-nums">
          {submissions.map((sub) => (
            <tr key={sub.id} className="hover:bg-subtle/60 transition-colors">
              <td className="py-3 px-3">
                <div className="font-semibold text-ink text-xs">{sub.user.fullName}</div>
                <div className="text-xs text-ink-muted">{sub.user.email}</div>
              </td>
              <td className="py-3 px-3 text-xs text-ink whitespace-nowrap">
                Khối {sub.user.grade}
              </td>
              <td className="py-3 px-3 text-xs text-ink-secondary whitespace-nowrap">
                {sub.part1Score} / 4.5
              </td>
              <td className="py-3 px-3 text-xs text-ink-secondary whitespace-nowrap">
                {sub.part2Score} / 4.0
              </td>
              <td className="py-3 px-3 text-xs text-ink-secondary whitespace-nowrap">
                {sub.part3Score} / 1.5
              </td>
              <td className="py-3 px-3 text-sm font-bold text-accent-ink whitespace-nowrap">
                {sub.totalScore} đ
              </td>
              <td className="py-3 px-3 text-right text-xs text-ink-muted whitespace-nowrap">
                {new Date(sub.submittedAt).toLocaleString("vi-VN")}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function ExamDetailModal({
  examDetail,
  detailLoading,
  detailSubTab,
  setDetailSubTab,
  onTogglePublish,
  onClose,
}: ExamDetailModalProps) {
  const exam = examDetail?.exam;
  const questions = exam?.questions ?? [];
  const submissions = exam?.submissions ?? [];
  const isPublished = Boolean(exam?.isPublished);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/40">
      <div
        role="dialog"
        aria-modal="true"
        className="max-w-4xl w-full max-h-[90dvh] bg-surface border border-line rounded-3xl flex flex-col shadow-sm overflow-hidden"
      >
        <div className="p-6 border-b border-line flex flex-wrap items-center justify-between gap-3 bg-subtle/50">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <code className="px-2 py-0.5 rounded-md text-xs font-code font-semibold bg-accent-soft text-accent-ink whitespace-nowrap">
                {exam?.code}
              </code>
              <span className="text-xs text-ink-muted tabular-nums whitespace-nowrap">
                Khối {exam?.grade} • {exam?.durationMinutes} phút
              </span>
            </div>
            <h3 className="font-display text-lg font-bold text-ink mt-1">
              {exam?.title || "Chi tiết đề thi"}
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {exam && (
              <Link
                href={`/teacher/questions?examId=${exam.id}`}
                className="px-3 py-1.5 rounded-xl bg-accent-soft hover:bg-accent/15 border border-accent/20 text-accent-ink text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 whitespace-nowrap transition-colors"
              >
                <Edit className="w-3.5 h-3.5 shrink-0" />
                <span>Biên tập câu hỏi</span>
              </Link>
            )}

            <button
              type="button"
              onClick={() =>
                exam && onTogglePublish(exam.id, exam.isPublished, exam.questions.length)
              }
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold shrink-0 whitespace-nowrap cursor-pointer transition-colors ${
                isPublished
                  ? "bg-success-soft text-success-ink border border-success/20"
                  : "bg-warning-soft text-warning-ink border border-warning/20"
              }`}
            >
              {isPublished ? "Đã phê duyệt" : "Chờ kiểm duyệt"}
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng cửa sổ"
              className="p-2 rounded-xl hover:bg-subtle text-ink-muted hover:text-ink shrink-0 cursor-pointer transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div
          role="tablist"
          aria-label="Chi tiết câu hỏi và bài nộp"
          className="flex flex-wrap items-center gap-1.5 px-6 py-2.5 border-b border-line bg-subtle text-xs font-medium"
        >
          <button
            type="button"
            role="tab"
            aria-selected={detailSubTab === "QUESTIONS"}
            onClick={() => setDetailSubTab("QUESTIONS")}
            className={`px-3.5 py-1.5 rounded-lg transition-colors whitespace-nowrap cursor-pointer tabular-nums ${
              detailSubTab === "QUESTIONS"
                ? "bg-surface text-accent-ink border border-line shadow-sm font-semibold"
                : "text-ink-secondary hover:text-ink"
            }`}
          >
            Cấu trúc 3 phần đề thi ({questions.length} câu)
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={detailSubTab === "SUBMISSIONS"}
            onClick={() => setDetailSubTab("SUBMISSIONS")}
            className={`px-3.5 py-1.5 rounded-lg transition-colors whitespace-nowrap cursor-pointer tabular-nums ${
              detailSubTab === "SUBMISSIONS"
                ? "bg-surface text-accent-ink border border-line shadow-sm font-semibold"
                : "text-ink-secondary hover:text-ink"
            }`}
          >
            Danh sách bài nộp của học sinh ({submissions.length})
          </button>
        </div>

        <div className="p-6 overflow-y-auto flex-1 space-y-5">
          {detailLoading ? (
            <div className="py-16 text-center text-ink-muted text-sm">
              Đang tải dữ liệu câu hỏi và bài làm...
            </div>
          ) : detailSubTab === "QUESTIONS" ? (
            <div className="space-y-4">
              <div className="p-3.5 rounded-xl bg-subtle text-xs text-ink-secondary flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2">
                  <FileCheck2 className="w-4 h-4 text-accent shrink-0" />
                  <span>
                    Cấu trúc đề chuẩn 2025: Phần I (18 câu trắc nghiệm), Phần II (4 câu Đúng/Sai
                    lũy tiến), Phần III (6 câu trả lời ngắn).
                  </span>
                </span>
                <span className="text-accent-ink font-semibold shrink-0 whitespace-nowrap tabular-nums">
                  Thang điểm 10.0
                </span>
              </div>

              {questions.map((q) => (
                <ExamQuestionCard key={q.id} q={q} />
              ))}
            </div>
          ) : (
            <div className="space-y-3">
              <ExamSubmissionsTable submissions={submissions} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
