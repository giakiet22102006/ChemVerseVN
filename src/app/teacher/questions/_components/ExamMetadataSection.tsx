"use client";

import React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  FlaskConical,
  Globe,
  Lock,
  Save,
} from "lucide-react";
import type {
  ExamDetail,
  ExamSummary,
  StatusMessage,
  TextbookSeries,
} from "./types";

interface ExamMetadataSectionProps {
  examsList: ExamSummary[];
  selectedExamId: string;
  onSelectExamChange: (newId: string) => void;
  statusMsg: StatusMessage | null;
  exam: ExamDetail | null;
  metaTitle: string;
  onMetaTitleChange: (value: string) => void;
  metaGrade: number;
  onMetaGradeChange: (value: number) => void;
  metaSeries: TextbookSeries;
  onMetaSeriesChange: (value: TextbookSeries) => void;
  metaDuration: number;
  onMetaDurationChange: (value: number) => void;
  savingMeta: boolean;
  onSaveExamMeta: (e: React.FormEvent) => void;
  onTogglePublish: () => void;
}

export function ExamMetadataSection({
  examsList,
  selectedExamId,
  onSelectExamChange,
  statusMsg,
  exam,
  metaTitle,
  onMetaTitleChange,
  metaGrade,
  onMetaGradeChange,
  metaSeries,
  onMetaSeriesChange,
  metaDuration,
  onMetaDurationChange,
  savingMeta,
  onSaveExamMeta,
  onTogglePublish,
}: ExamMetadataSectionProps) {
  return (
    <section className="surface-card p-6 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-accent-soft text-accent-ink">
            <FlaskConical className="w-3.5 h-3.5 shrink-0" />
            <span>Ngân hàng và biên tập câu hỏi KaTeX</span>
          </div>
          <h1 className="font-display text-xl sm:text-2xl font-bold text-ink">
            Trình soạn thảo từng câu hỏi chuẩn THPT 2025
          </h1>
        </div>

        <div className="w-full sm:w-80 space-y-1.5">
          <label className="text-sm font-medium text-ink block">
            Chọn đề thi cần biên tập
          </label>
          <select
            value={selectedExamId}
            onChange={(e) => onSelectExamChange(e.target.value)}
            className="w-full h-10 px-3 rounded-xl bg-surface border border-line-strong text-sm text-ink focus:border-accent focus:outline-none transition-colors"
          >
            <option value="">-- Chọn đề thi --</option>
            {examsList.map((ex) => (
              <option key={ex.id} value={ex.id}>
                [{ex.code}] {ex.title} ({ex.questionCount} câu)
              </option>
            ))}
          </select>
        </div>
      </div>

      {statusMsg && (
        <div
          className={`p-3.5 rounded-2xl border text-sm font-medium flex items-center gap-2 ${
            statusMsg.type === "success"
              ? "bg-success-soft border-success/30 text-success-ink"
              : "bg-phenol-soft border-phenol/30 text-phenol-ink"
          }`}
        >
          {statusMsg.type === "success" ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertTriangle className="w-4 h-4 shrink-0" />
          )}
          <span>{statusMsg.text}</span>
        </div>
      )}

      {exam && (
        <form
          onSubmit={onSaveExamMeta}
          className="pt-5 border-t border-line space-y-4 text-sm"
        >
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
            <div className="md:col-span-4 space-y-1.5">
              <label className="text-sm font-medium text-ink block">
                Tiêu đề đề thi (<span className="font-code text-accent-ink">{exam.code}</span>)
              </label>
              <input
                type="text"
                value={metaTitle}
                onChange={(e) => onMetaTitleChange(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-surface border border-line-strong text-sm text-ink focus:border-accent focus:outline-none transition-colors"
              />
            </div>
            <div className="md:col-span-2 space-y-1.5">
              <label className="text-sm font-medium text-ink block">Khối lớp</label>
              <select
                value={metaGrade}
                onChange={(e) => onMetaGradeChange(Number(e.target.value))}
                className="w-full h-10 px-3 rounded-xl bg-surface border border-line-strong text-sm text-ink focus:border-accent focus:outline-none transition-colors"
              >
                <option value={12}>Lớp 12</option>
                <option value={11}>Lớp 11</option>
                <option value={10}>Lớp 10</option>
              </select>
            </div>
            <div className="md:col-span-2 space-y-1.5">
              <label className="text-sm font-medium text-ink block">Bộ sách</label>
              <select
                value={metaSeries}
                onChange={(e) => onMetaSeriesChange(e.target.value as TextbookSeries)}
                className="w-full h-10 px-3 rounded-xl bg-surface border border-line-strong text-sm text-ink focus:border-accent focus:outline-none transition-colors"
              >
                <option value="KNTT">KNTT</option>
                <option value="CTST">CTST</option>
                <option value="CD">CD</option>
              </select>
            </div>
            <div className="md:col-span-2 space-y-1.5">
              <label className="text-sm font-medium text-ink block">Thời lượng (phút)</label>
              <input
                type="number"
                min={1}
                max={300}
                value={metaDuration}
                onChange={(e) => onMetaDurationChange(Number(e.target.value))}
                className="w-full h-10 px-3 rounded-xl bg-surface border border-line-strong text-sm text-ink tabular-nums focus:border-accent focus:outline-none transition-colors"
              />
            </div>
            <div className="md:col-span-2 flex items-center gap-2">
              <button
                type="submit"
                disabled={savingMeta}
                className="btn-secondary w-full !min-h-10 !py-2 !px-3 text-sm"
              >
                <Save className="w-4 h-4 text-accent shrink-0" />
                <span>{savingMeta ? "Đang lưu..." : "Lưu đề"}</span>
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <div className="flex flex-wrap items-center gap-3">
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${
                  exam.isPublished
                    ? "bg-success-soft text-success-ink border-success/30"
                    : "bg-warning-soft text-warning-ink border-warning/30"
                }`}
              >
                {exam.isPublished ? (
                  <>
                    <Globe className="w-3.5 h-3.5" />
                    <span>Đang công khai</span>
                  </>
                ) : (
                  <>
                    <Lock className="w-3.5 h-3.5" />
                    <span>Bản nháp (chưa công khai)</span>
                  </>
                )}
              </span>
              <span className="text-sm text-ink-secondary">
                Tổng số câu hiện tại:{" "}
                <strong className="text-ink font-semibold tabular-nums">
                  {exam.questions.length}
                </strong>{" "}
                câu
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onTogglePublish}
                className={
                  exam.isPublished
                    ? "h-10 px-4 rounded-xl bg-warning-soft hover:bg-warning/15 border border-warning/30 text-warning-ink font-semibold text-sm inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                    : exam.questions.length === 0
                    ? "h-10 px-4 rounded-xl bg-subtle text-ink-muted border border-line font-semibold text-sm inline-flex items-center gap-1.5 cursor-not-allowed"
                    : "btn-primary !min-h-10 !py-2 text-sm"
                }
              >
                {exam.isPublished ? (
                  <>
                    <Lock className="w-4 h-4" />
                    <span>Thu hồi về nháp</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Xuất bản đề thi</span>
                  </>
                )}
              </button>

              {exam.isPublished && (
                <Link
                  href={`/student/exam/${exam.id}`}
                  target="_blank"
                  className="btn-secondary !min-h-10 !py-2 !px-3.5 text-sm"
                >
                  <span>Xem thử phòng thi</span>
                  <ExternalLink className="w-4 h-4 text-accent" />
                </Link>
              )}
            </div>
          </div>
        </form>
      )}
    </section>
  );
}
