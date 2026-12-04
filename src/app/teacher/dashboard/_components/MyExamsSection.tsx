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
    <section className="lab-glass-card rounded-3xl p-6 border border-slate-800 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-extrabold text-white flex items-center gap-2">
            <FileSpreadsheet className="w-5 h-5 text-purple-400 shrink-0" />
            <span>Kho Đề Thi Do Giáo Viên Quản Lý ({myExams.length} đề)</span>
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Học sinh có thể truy cập trực tiếp bằng mã đề hoặc link chia sẻ để làm
            online.
          </p>
        </div>
        <button
          type="button"
          onClick={onRefresh}
          className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs font-semibold text-slate-300 hover:text-white transition flex items-center gap-1 cursor-pointer shrink-0 whitespace-nowrap"
        >
          <RefreshCw
            className={`w-3.5 h-3.5 shrink-0 ${loadingMyExams ? "animate-spin" : ""}`}
          />
          <span>Làm mới</span>
        </button>
      </div>

      {myExamsError && (
        <div className="px-3.5 py-2.5 rounded-xl bg-rose-950/40 border border-rose-500/40 text-xs text-rose-300">
          {myExamsError}
        </div>
      )}

      {loadingMyExams ? (
        <div className="p-8 text-center text-slate-400 text-xs">
          Đang tải danh sách đề thi...
        </div>
      ) : myExams.length === 0 ? (
        <div className="p-8 text-center text-slate-500 text-xs">
          Chưa có đề thi nào được tạo. Hãy tải file lên hoặc dùng AI để tạo đề đầu tiên
          của bạn!
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {myExams.map((ex) => (
            <div
              key={ex.id}
              className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 hover:border-purple-500/40 transition flex flex-col h-full justify-between gap-3.5"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-mono font-bold text-xs px-2 py-0.5 rounded bg-purple-500/20 text-purple-300 border border-purple-500/30 whitespace-nowrap">
                    {ex.code}
                  </span>
                  <span className="text-[11px] text-slate-400 whitespace-nowrap">
                    Khối {ex.grade} • {ex.durationMinutes} phút
                  </span>
                </div>
                <h4 className="font-bold text-sm text-white line-clamp-2">
                  {ex.title}
                </h4>
                <p className="text-xs text-slate-400 line-clamp-2">
                  {ex.description}
                </p>
              </div>

              <div className="space-y-3 pt-2 border-t border-slate-800/80 mt-auto">
                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  <span>
                    Câu hỏi: <strong className="text-white">{ex.questionCount}</strong>
                  </span>
                  <span>
                    Đã nộp bài:{" "}
                    <strong className="text-[#00F5D4]">{ex.submissionCount}</strong>
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {ex.isMine && (
                    <Link
                      href={`/teacher/questions?examId=${ex.id}`}
                      className="py-1.5 px-2.5 rounded-lg bg-[#8B5CF6]/15 hover:bg-[#8B5CF6]/25 border border-[#8B5CF6]/40 text-xs font-semibold text-purple-300 transition flex items-center justify-center gap-1 whitespace-nowrap"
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
                      className="py-1.5 px-2 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-amber-400 hover:text-amber-300 transition flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
                      title="Đổi tên đề thi"
                    >
                      <Pencil className="w-3.5 h-3.5 shrink-0" />
                      <span>Đổi tên</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => onCopyShareLink(ex.id)}
                    className="flex-1 py-1.5 px-2.5 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-slate-300 hover:text-white transition flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
                  >
                    {copiedExamId === ex.id ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        <span className="text-emerald-400">Đã copy!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5 text-[#00F5D4] shrink-0" />
                        <span>Copy link</span>
                      </>
                    )}
                  </button>

                  <a
                    href={`/student/exam/${ex.id}`}
                    target="_blank"
                    rel="noreferrer"
                    className="py-1.5 px-3 rounded-lg bg-[#00F5D4]/15 hover:bg-[#00F5D4]/25 text-[#00F5D4] border border-[#00F5D4]/30 text-xs font-bold transition flex items-center gap-1 whitespace-nowrap"
                  >
                    <span>Làm thử</span>
                    <ExternalLink className="w-3 h-3 shrink-0" />
                  </a>

                  {ex.isMine && (
                    <button
                      type="button"
                      onClick={() => onDeleteExam(ex.id)}
                      className="p-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-400 border border-rose-500/30 transition cursor-pointer shrink-0"
                      title="Xóa đề thi"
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
