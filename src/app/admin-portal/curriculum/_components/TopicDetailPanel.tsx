"use client";

import React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Clock,
  ExternalLink,
  Loader2,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { parseTopicIupacTerms, type TopicWithLessons } from "./types";

export interface DeleteTarget {
  type: "TOPIC" | "LESSON";
  id: string;
  title: string;
  lessonCount?: number;
  questionCount?: number;
}

interface TopicDetailPanelProps {
  selectedTopic: TopicWithLessons | null;
  loadingLessonId: string | null;
  onAddLesson: () => void;
  onEditLesson: (lessonId: string) => void;
  onDeleteLesson: (target: DeleteTarget) => void;
}

export function TopicDetailPanel({
  selectedTopic,
  loadingLessonId,
  onAddLesson,
  onEditLesson,
  onDeleteLesson,
}: TopicDetailPanelProps) {
  if (!selectedTopic) {
    return (
      <div className="surface-card p-10 text-center text-sm text-ink-secondary">
        Chọn một chuyên đề bên trái để quản lý bài giảng.
      </div>
    );
  }

  const iupacTerms = parseTopicIupacTerms(selectedTopic.iupacTermsJson);

  return (
    <div className="surface-card p-6 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-line">
        <div className="space-y-1">
          <div className="text-xs font-code text-accent-ink font-semibold">
            {selectedTopic.code} · Khối {selectedTopic.grade} · {selectedTopic.textbookSeries} ·{" "}
            {selectedTopic.atomicMass}
          </div>
          <h2 className="font-display text-lg font-bold text-ink">{selectedTopic.title}</h2>
          <p className="text-sm text-ink-secondary">{selectedTopic.description}</p>
        </div>
        <button type="button" onClick={onAddLesson} className="btn-primary text-xs !py-2 !px-3.5">
          <Plus className="w-3.5 h-3.5" />
          <span>Thêm bài giảng</span>
        </button>
      </div>

      {iupacTerms.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {iupacTerms.map((term, idx) => (
            <span
              key={idx}
              className="px-2.5 py-1 rounded-lg bg-copper-soft border border-copper/30 text-xs text-copper-ink"
            >
              {term.oldName} → <strong>{term.iupacName}</strong>
            </span>
          ))}
        </div>
      )}

      <div className="space-y-2.5">
        <div className="text-xs font-semibold text-ink tabular-nums">
          Danh sách bài giảng thuộc chuyên đề ({selectedTopic.lessons.length})
        </div>
        {selectedTopic.lessons.length === 0 ? (
          <div className="p-6 rounded-2xl bg-subtle border border-line text-center text-xs text-ink-secondary">
            Chuyên đề này chưa có bài giảng nào. Nhấn &ldquo;Thêm bài giảng&rdquo; để bắt đầu biên
            tập.
          </div>
        ) : (
          <div className="space-y-2">
            {selectedTopic.lessons.map((lesson, idx) => (
              <div
                key={lesson.id}
                className="p-3.5 rounded-2xl bg-canvas border border-line flex items-start justify-between gap-3"
              >
                <div className="min-w-0 space-y-1">
                  <div className="text-sm font-semibold text-ink">{lesson.title}</div>
                  <div className="text-xs text-ink-secondary line-clamp-2">
                    {lesson.summary || "Chưa có mô tả ngắn."}
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-xs text-ink-muted tabular-nums">
                    <span className="font-code">/{lesson.slug}</span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {lesson.durationMinutes} phút
                    </span>
                    <span>Thứ tự #{lesson.orderIndex || idx + 1}</span>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <Link
                    href={`/student/learn/${lesson.slug}`}
                    target="_blank"
                    aria-label="Mở trang học sinh"
                    className="p-2 rounded-xl bg-surface hover:bg-subtle border border-line text-ink-muted hover:text-ink transition-colors"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </Link>
                  <button
                    type="button"
                    disabled={loadingLessonId === lesson.id}
                    onClick={() => onEditLesson(lesson.id)}
                    className="px-2.5 py-2 rounded-xl bg-accent-soft hover:bg-accent/15 border border-accent/25 text-xs font-semibold text-accent-ink inline-flex items-center gap-1 cursor-pointer transition-colors"
                  >
                    {loadingLessonId === lesson.id ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Pencil className="w-3.5 h-3.5" />
                    )}
                    <span>Sửa</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onDeleteLesson({
                        type: "LESSON",
                        id: lesson.id,
                        title: lesson.title,
                      })
                    }
                    aria-label="Xóa bài giảng"
                    className="p-2 rounded-xl bg-phenol-soft hover:bg-phenol/15 border border-phenol/20 text-phenol-ink cursor-pointer transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

interface DeleteConfirmDialogProps {
  target: DeleteTarget;
  deleting: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function DeleteConfirmDialog({
  target,
  deleting,
  onCancel,
  onConfirm,
}: DeleteConfirmDialogProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/40">
      <div
        role="dialog"
        aria-modal="true"
        className="w-full max-w-md bg-surface border border-line rounded-3xl p-6 space-y-4 shadow-sm"
      >
        <div className="flex items-start gap-3">
          <div className="p-2.5 rounded-xl bg-phenol-soft text-phenol-ink shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <h3 className="font-display text-base font-bold text-ink">
              Xác nhận xóa {target.type === "TOPIC" ? "chuyên đề" : "bài giảng"}?
            </h3>
            <p className="text-xs text-ink-secondary leading-relaxed">
              Bạn sắp xóa <strong className="text-ink">{target.title}</strong>.
              {target.type === "TOPIC" && (
                <>
                  {" "}
                  Thao tác này sẽ cascade xóa{" "}
                  <strong className="text-phenol-ink">
                    {target.lessonCount ?? 0} bài giảng
                  </strong>{" "}
                  và gỡ liên kết khỏi{" "}
                  <strong className="text-ink">{target.questionCount ?? 0} câu hỏi</strong> trong
                  ngân hàng đề.
                </>
              )}
            </p>
          </div>
        </div>
        <div className="flex items-center justify-end gap-2 pt-2 border-t border-line">
          <button type="button" onClick={onCancel} className="btn-secondary text-sm">
            Hủy
          </button>
          <button
            type="button"
            disabled={deleting}
            onClick={onConfirm}
            className="px-4 py-2 rounded-xl bg-phenol hover:bg-phenol/90 text-white text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            {deleting && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>Xóa vĩnh viễn</span>
          </button>
        </div>
      </div>
    </div>
  );
}
