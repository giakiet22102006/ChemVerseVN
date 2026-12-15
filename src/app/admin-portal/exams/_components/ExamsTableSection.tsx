"use client";

import React from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Clock,
  Edit,
  Eye,
  Search,
  Sparkles,
  Trash2,
} from "lucide-react";
import type { ExamItem } from "./types";

interface ExamsTableSectionProps {
  exams: ExamItem[];
  loadingExams: boolean;
  gradeFilter: string;
  setGradeFilter: (v: string) => void;
  publishedFilter: string;
  setPublishedFilter: (v: string) => void;
  examSearch: string;
  setExamSearch: (v: string) => void;
  onOpenDetail: (examId: string) => void;
  onTogglePublish: (examId: string, currentStatus: boolean, questionCount?: number) => void;
  onDeleteExam: (examId: string, title: string) => void;
}

export function ExamsTableSection({
  exams,
  loadingExams,
  gradeFilter,
  setGradeFilter,
  publishedFilter,
  setPublishedFilter,
  examSearch,
  setExamSearch,
  onOpenDetail,
  onTogglePublish,
  onDeleteExam,
}: ExamsTableSectionProps) {
  return (
    <div className="space-y-4">
      <div className="surface-card p-4 flex flex-wrap items-center justify-between gap-3 text-sm">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <label htmlFor="admin-exam-grade" className="text-xs font-medium text-ink-secondary whitespace-nowrap">
              Khối:
            </label>
            <select
              id="admin-exam-grade"
              value={gradeFilter}
              onChange={(e) => setGradeFilter(e.target.value)}
              className="h-10 px-3 rounded-xl bg-surface border border-line-strong text-sm text-ink focus:outline-none focus:border-accent transition-colors"
            >
              <option value="ALL">Tất cả (10, 11, 12)</option>
              <option value="10">Lớp 10</option>
              <option value="11">Lớp 11</option>
              <option value="12">Lớp 12 (Đề tốt nghiệp)</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="admin-exam-published" className="text-xs font-medium text-ink-secondary whitespace-nowrap">
              Trạng thái:
            </label>
            <select
              id="admin-exam-published"
              value={publishedFilter}
              onChange={(e) => setPublishedFilter(e.target.value)}
              className="h-10 px-3 rounded-xl bg-surface border border-line-strong text-sm text-ink focus:outline-none focus:border-accent transition-colors"
            >
              <option value="ALL">Tất cả trạng thái</option>
              <option value="TRUE">Đã duyệt / Công khai</option>
              <option value="FALSE">Tạm khóa / Chờ duyệt</option>
            </select>
          </div>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            placeholder="Tìm mã đề, tiêu đề..."
            value={examSearch}
            onChange={(e) => setExamSearch(e.target.value)}
            className="h-10 w-full pl-9 pr-3 rounded-xl bg-surface border border-line-strong text-sm text-ink placeholder:text-ink-muted focus:outline-none focus:border-accent transition-colors"
          />
        </div>
      </div>

      <div className="surface-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[920px] text-left text-sm">
            <thead className="bg-subtle text-ink-secondary text-xs font-medium border-b border-line">
              <tr>
                <th className="py-3.5 px-4 whitespace-nowrap">Mã đề &amp; tiêu đề</th>
                <th className="py-3.5 px-3 whitespace-nowrap">Khối / Sách</th>
                <th className="py-3.5 px-3 whitespace-nowrap">Thời lượng</th>
                <th className="py-3.5 px-3 whitespace-nowrap">Tác giả</th>
                <th className="py-3.5 px-3 whitespace-nowrap">Số câu &amp; lượt làm</th>
                <th className="py-3.5 px-3 whitespace-nowrap">Điểm TB</th>
                <th className="py-3.5 px-3 whitespace-nowrap">Kiểm duyệt</th>
                <th className="py-3.5 px-4 text-right whitespace-nowrap">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {exams.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-sm text-ink-muted">
                    {loadingExams ? "Đang tải đề thi..." : "Không tìm thấy đề thi nào."}
                  </td>
                </tr>
              ) : (
                exams.map((ex) => (
                  <tr key={ex.id} className="hover:bg-subtle/60 transition-colors">
                    <td className="py-3.5 px-4 max-w-sm">
                      <button
                        type="button"
                        onClick={() => onOpenDetail(ex.id)}
                        className="text-left font-semibold text-ink text-sm hover:text-accent cursor-pointer transition-colors"
                      >
                        {ex.title}
                      </button>
                      <div className="flex flex-wrap items-center gap-2 mt-1 text-xs">
                        <code className="font-code text-accent-ink font-semibold whitespace-nowrap">
                          {ex.code}
                        </code>
                        {ex.isAiGenerated && (
                          <span className="px-2 py-0.5 whitespace-nowrap shrink-0 rounded-md bg-copper-soft text-copper-ink text-xs font-medium inline-flex items-center gap-1">
                            <Sparkles className="w-3 h-3 shrink-0" /> AI Socratic
                          </span>
                        )}
                      </div>
                    </td>

                    <td className="py-3.5 px-3 text-xs whitespace-nowrap tabular-nums">
                      <div className="font-medium text-ink">Khối {ex.grade}</div>
                      <div className="text-ink-muted">{ex.textbookSeries}</div>
                    </td>

                    <td className="py-3.5 px-3 text-xs text-ink-secondary tabular-nums whitespace-nowrap">
                      {ex.durationMinutes} phút
                    </td>

                    <td className="py-3.5 px-3 text-xs">
                      {ex.createdBy ? (
                        <div>
                          <div className="font-medium text-ink truncate max-w-[140px]">
                            {ex.createdBy.fullName}
                          </div>
                          <div className="text-ink-muted whitespace-nowrap">
                            {ex.createdBy.role === "TEACHER"
                              ? "Giáo viên"
                              : ex.createdBy.role === "ADMIN"
                              ? "Quản trị"
                              : ex.createdBy.role}
                          </div>
                        </div>
                      ) : (
                        <span className="text-ink-muted whitespace-nowrap">Hệ thống</span>
                      )}
                    </td>

                    <td className="py-3.5 px-3 text-xs whitespace-nowrap tabular-nums">
                      <div className="text-ink font-semibold">{ex.questionCount} câu hỏi</div>
                      <div className="text-accent-ink">{ex.submissionCount} bài nộp</div>
                    </td>

                    <td className="py-3.5 px-3 text-sm font-semibold text-sodium-ink tabular-nums whitespace-nowrap">
                      {ex.avgScore > 0 ? `${ex.avgScore} đ` : "—"}
                    </td>

                    <td className="py-3.5 px-3 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onTogglePublish(ex.id, ex.isPublished, ex.questionCount)}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                          ex.isPublished
                            ? "bg-success-soft text-success-ink border border-success/20 hover:bg-success/15"
                            : "bg-warning-soft text-warning-ink border border-warning/20 hover:bg-warning/15"
                        }`}
                      >
                        {ex.isPublished ? (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                            <span>Công khai</span>
                          </>
                        ) : (
                          <>
                            <Clock className="w-3.5 h-3.5 shrink-0" />
                            <span>{ex.questionCount === 0 ? "Nháp (0 câu)" : "Chờ duyệt"}</span>
                          </>
                        )}
                      </button>
                    </td>

                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <Link
                          href={`/teacher/questions?examId=${ex.id}`}
                          className="p-2 rounded-lg bg-accent-soft hover:bg-accent/15 border border-accent/20 text-accent-ink transition-colors"
                          title="Biên tập câu hỏi đề thi"
                          aria-label="Biên tập câu hỏi"
                        >
                          <Edit className="w-4 h-4" />
                        </Link>

                        <button
                          type="button"
                          onClick={() => onOpenDetail(ex.id)}
                          className="p-2 rounded-lg bg-subtle hover:bg-line text-ink-secondary hover:text-ink transition-colors cursor-pointer"
                          title="Xem chi tiết câu hỏi và bài nộp"
                          aria-label="Xem chi tiết đề thi"
                        >
                          <Eye className="w-4 h-4" />
                        </button>

                        <button
                          type="button"
                          onClick={() => onDeleteExam(ex.id, ex.title)}
                          className="p-2 rounded-lg bg-phenol-soft hover:bg-phenol/15 border border-phenol/20 text-phenol-ink transition-colors cursor-pointer"
                          title="Xóa đề thi"
                          aria-label="Xóa đề thi"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
