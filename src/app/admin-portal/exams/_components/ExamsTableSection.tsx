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
      <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-slate-950/80 border border-slate-800 text-xs">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5 font-mono">
            <span className="text-slate-400 whitespace-nowrap">Khối:</span>
            <select
              value={gradeFilter}
              onChange={(e) => setGradeFilter(e.target.value)}
              className="h-9 px-3 rounded-lg bg-slate-900 border border-slate-700 text-slate-200 focus:outline-none focus:border-[#00F5D4]"
            >
              <option value="ALL">Tất cả (10, 11, 12)</option>
              <option value="10">Lớp 10</option>
              <option value="11">Lớp 11</option>
              <option value="12">Lớp 12 (Đề tốt nghiệp)</option>
            </select>
          </div>

          <div className="flex items-center gap-1.5 font-mono">
            <span className="text-slate-400 whitespace-nowrap">Trạng thái:</span>
            <select
              value={publishedFilter}
              onChange={(e) => setPublishedFilter(e.target.value)}
              className="h-9 px-3 rounded-lg bg-slate-900 border border-slate-700 text-slate-200 focus:outline-none focus:border-[#00F5D4]"
            >
              <option value="ALL">Tất cả trạng thái</option>
              <option value="TRUE">Đã Duyệt / Công Khai</option>
              <option value="FALSE">Tạm Khóa / Chờ Duyệt</option>
            </select>
          </div>
        </div>

        <div className="relative w-full sm:w-56">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            placeholder="Tìm mã đề, tiêu đề..."
            value={examSearch}
            onChange={(e) => setExamSearch(e.target.value)}
            className="h-9 w-full pl-8 pr-3 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-[#00F5D4]"
          />
        </div>
      </div>

      <div className="rounded-3xl bg-[#0B1120]/90 border border-slate-800 overflow-hidden shadow-2xl">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[920px] text-left text-xs">
            <thead className="bg-slate-950/80 text-slate-400 font-mono border-b border-slate-800">
              <tr>
                <th className="py-3 px-4 whitespace-nowrap">Mã Đề &amp; Tiêu Đề</th>
                <th className="py-3 px-3 whitespace-nowrap">Khối / Sách</th>
                <th className="py-3 px-3 whitespace-nowrap">Thời lượng</th>
                <th className="py-3 px-3 whitespace-nowrap">Tác giả</th>
                <th className="py-3 px-3 whitespace-nowrap">Số câu &amp; Lượt làm</th>
                <th className="py-3 px-3 whitespace-nowrap">Điểm TB</th>
                <th className="py-3 px-3 whitespace-nowrap">Kiểm Duyệt</th>
                <th className="py-3 px-4 text-right whitespace-nowrap">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 font-sans">
              {exams.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-500 font-mono">
                    {loadingExams ? "Đang tải đề thi..." : "Không tìm thấy đề thi nào."}
                  </td>
                </tr>
              ) : (
                exams.map((ex) => (
                  <tr key={ex.id} className="hover:bg-slate-900/40 transition-colors">
                    <td className="py-3.5 px-4 max-w-sm">
                      <div
                        className="font-bold text-white text-[13px] hover:text-[#00F5D4] cursor-pointer"
                        onClick={() => onOpenDetail(ex.id)}
                      >
                        {ex.title}
                      </div>
                      <div className="flex flex-wrap items-center gap-2 mt-0.5 font-mono text-[11px]">
                        <span className="text-[#00F5D4] font-bold whitespace-nowrap">{ex.code}</span>
                        {ex.isAiGenerated && (
                          <span className="px-1.5 py-0.5 whitespace-nowrap shrink-0 rounded bg-purple-500/20 text-purple-300 border border-purple-500/30 text-[9px] flex items-center gap-1">
                            <Sparkles className="w-2.5 h-2.5 shrink-0" /> AI Socratic
                          </span>
                        )}
                      </div>
                    </td>

                    <td className="py-3.5 px-3 font-mono text-[11px] whitespace-nowrap">
                      <div className="font-bold text-slate-200">Khối {ex.grade}</div>
                      <div className="text-slate-400 text-[10px]">{ex.textbookSeries}</div>
                    </td>

                    <td className="py-3.5 px-3 font-mono text-[11px] text-slate-300 whitespace-nowrap">
                      {ex.durationMinutes} phút
                    </td>

                    <td className="py-3.5 px-3 text-[11px]">
                      {ex.createdBy ? (
                        <div>
                          <div className="font-semibold text-slate-200 truncate max-w-[140px]">
                            {ex.createdBy.fullName}
                          </div>
                          <div className="text-slate-400 font-mono text-[10px] whitespace-nowrap">
                            {ex.createdBy.role}
                          </div>
                        </div>
                      ) : (
                        <span className="text-slate-500 font-mono whitespace-nowrap">Hệ thống</span>
                      )}
                    </td>

                    <td className="py-3.5 px-3 font-mono text-[11px] whitespace-nowrap">
                      <div className="text-white font-semibold">{ex.questionCount} câu hỏi</div>
                      <div className="text-[#00F5D4] text-[10px]">{ex.submissionCount} bài nộp</div>
                    </td>

                    <td className="py-3.5 px-3 font-mono text-[12px] font-bold text-[#F59E0B] whitespace-nowrap">
                      {ex.avgScore > 0 ? `${ex.avgScore}đ` : "—"}
                    </td>

                    <td className="py-3.5 px-3 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onTogglePublish(ex.id, ex.isPublished, ex.questionCount)}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-mono font-bold whitespace-nowrap shrink-0 cursor-pointer transition ${
                          ex.isPublished
                            ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/40 hover:bg-emerald-500/25"
                            : "bg-amber-500/15 text-amber-400 border border-amber-500/40 hover:bg-amber-500/25"
                        }`}
                      >
                        {ex.isPublished ? (
                          <>
                            <CheckCircle2 className="w-3 h-3 shrink-0" />
                            <span>CÔNG KHAI</span>
                          </>
                        ) : (
                          <>
                            <Clock className="w-3 h-3 shrink-0" />
                            <span>{ex.questionCount === 0 ? "NHÁP (0 CÂU)" : "CHỜ DUYỆT"}</span>
                          </>
                        )}
                      </button>
                    </td>

                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <Link
                          href={`/teacher/questions?examId=${ex.id}`}
                          className="p-1.5 rounded-lg bg-[#8B5CF6]/15 hover:bg-[#8B5CF6]/25 border border-[#8B5CF6]/40 text-purple-300 transition"
                          title="Biên tập câu hỏi đề thi"
                        >
                          <Edit className="w-3.5 h-3.5" />
                        </Link>

                        <button
                          type="button"
                          onClick={() => onOpenDetail(ex.id)}
                          className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition cursor-pointer"
                          title="Xem chi tiết câu hỏi & bài nộp"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>

                        <button
                          type="button"
                          onClick={() => onDeleteExam(ex.id, ex.title)}
                          className="p-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/40 text-rose-300 transition cursor-pointer"
                          title="Xóa đề thi"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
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
