"use client";

import React from "react";
import Link from "next/link";
import {
  Check,
  Copy,
  ExternalLink,
  FileSpreadsheet,
  Pencil,
  RefreshCw,
  Trash2,
} from "lucide-react";
import { EditingExamState, TeacherExamSummary } from "../_types";

interface MyExamsSectionProps {
  myExams: TeacherExamSummary[];
  loadingMyExams: boolean;
  myExamsError: string | null;
  copiedExamId: string | null;
  onRefresh: () => void;
  onEditExam: (exam: EditingExamState) => void;
  onCopyShareLink: (examId: string) => void;
  onDeleteExam: (examId: string) => void;
}

export function MyExamsSection({
  myExams,
  loadingMyExams,
  myExamsError,
  copiedExamId,
  onRefresh,
  onEditExam,
  onCopyShareLink,
  onDeleteExam,
}: MyExamsSectionProps) {
  return (
    <section className="surface-card rounded-3xl p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-lg font-bold text-ink flex items-center gap-2">
            <FileSpreadsheet className="w-5 h-5 text-accent shrink-0" />
            <span>
              Kho đề thi giáo viên quản lý{" "}
              <span className="tabular-nums text-ink-secondary font-semibold">
                ({myExams.length} đề)
              </span>
            </span>
          </h3>
          <p className="text-sm text-ink-secondary mt-0.5">
            Học sinh có thể truy cập trực tiếp bằng mã đề hoặc liên kết chia sẻ để làm
            bài trực tuyến.
          </p>
        </div>
        <button
          type="button"
          onClick={onRefresh}
          className="btn-secondary !min-h-9 !py-1.5 !px-3.5 !text-xs shrink-0"
        >
          <RefreshCw
            className={`w-3.5 h-3.5 shrink-0 text-ink-muted ${loadingMyExams ? "animate-spin" : ""}`}
          />
          <span>Làm mới</span>
        </button>
      </div>

      {myExamsError && (
        <div className="px-4 py-3 rounded-xl bg-phenol-soft border border-phenol/30 text-sm text-phenol-ink">
          {myExamsError}
        </div>
      )}

      {loadingMyExams ? (
        <div className="p-8 text-center text-ink-muted text-sm">
          Đang tải danh sách đề thi...
        </div>
      ) : myExams.length === 0 ? (
        <div className="p-8 rounded-2xl bg-subtle/60 border border-line text-center text-ink-secondary text-sm">
          Chưa có đề thi nào được tạo. Hãy tải file lên hoặc dùng AI để tạo đề đầu tiên
          của bạn.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {myExams.map((ex) => (
            <div
              key={ex.id}
              className="p-5 rounded-2xl bg-subtle/40 border border-line hover:border-line-strong transition-colors flex flex-col h-full justify-between gap-4"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-code font-medium px-2 py-0.5 rounded-md bg-accent-soft text-accent-ink border border-accent/20 whitespace-nowrap">
                    {ex.code}
                  </span>
                  <span className="text-xs text-ink-muted whitespace-nowrap tabular-nums">
                    Khối {ex.grade} · {ex.durationMinutes} phút
                  </span>
                </div>
                <h4 className="font-semibold text-base text-ink line-clamp-2">
                  {ex.title}
                </h4>
                <p className="text-xs text-ink-secondary line-clamp-2">
                  {ex.description}
                </p>
              </div>

              <div className="space-y-3 pt-3 border-t border-line mt-auto">
                <div className="flex items-center justify-between text-xs text-ink-secondary tabular-nums">
                  <span>
                    Câu hỏi: <strong className="font-semibold text-ink">{ex.questionCount}</strong>
                  </span>
                  <span>
                    Đã nộp bài:{" "}
                    <strong className="font-semibold text-accent-ink">{ex.submissionCount}</strong>
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {ex.isMine && (
                    <Link
                      href={`/teacher/questions?examId=${ex.id}`}
                      className="py-1.5 px-2.5 rounded-xl bg-accent-soft hover:bg-accent/15 border border-accent/25 text-xs font-semibold text-accent-ink transition-colors flex items-center justify-center gap-1 whitespace-nowrap"
                      title="Mở trình biên tập câu hỏi"
                    >
                      <Pencil className="w-3.5 h-3.5 shrink-0" />
                      <span>Soạn câu hỏi</span>
                    </Link>
                  )}
                  {ex.isMine && (
                    <button
                      type="button"
                      onClick={() =>
                        onEditExam({
                          id: ex.id,
                          title: ex.title,
                          description: ex.description || "",
                        })
                      }
                      className="py-1.5 px-2.5 rounded-xl bg-surface hover:bg-subtle border border-line-strong text-xs font-semibold text-ink-secondary hover:text-ink transition-colors flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
                      title="Đổi tên đề thi"
                    >
                      <Pencil className="w-3.5 h-3.5 shrink-0 text-ink-muted" />
                      <span>Đổi tên</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => onCopyShareLink(ex.id)}
                    className="flex-1 py-1.5 px-2.5 rounded-xl bg-surface hover:bg-subtle border border-line-strong text-xs font-semibold text-ink-secondary hover:text-ink transition-colors flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
                  >
                    {copiedExamId === ex.id ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-success shrink-0" />
                        <span className="text-success-ink">Đã sao chép</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5 text-ink-muted shrink-0" />
                        <span>Sao chép link</span>
                      </>
                    )}
                  </button>

                  <a
                    href={`/student/exam/${ex.id}`}
                    target="_blank"
                    rel="noreferrer"
                    className="py-1.5 px-3 rounded-xl bg-surface hover:bg-accent-soft text-accent-ink border border-line-strong hover:border-accent/30 text-xs font-semibold transition-colors flex items-center gap-1 whitespace-nowrap"
                  >
                    <span>Làm thử</span>
                    <ExternalLink className="w-3 h-3 shrink-0" />
                  </a>

                  {ex.isMine && (
                    <button
                      type="button"
                      onClick={() => onDeleteExam(ex.id)}
                      className="p-1.5 rounded-xl bg-phenol-soft hover:bg-phenol/15 text-phenol-ink border border-phenol/25 transition-colors cursor-pointer shrink-0"
                      title="Xóa đề thi"
                      aria-label="Xóa đề thi"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
