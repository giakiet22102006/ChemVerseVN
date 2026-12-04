"use client";

import React from "react";
import Link from "next/link";
import {
  Calendar,
  Clock,
  ExternalLink,
  FileCheck2,
  Plus,
  Trash2,
} from "lucide-react";
import type { ClassroomAssignment, ToastState } from "../_types";
import { getErrorMessage } from "../_utils";

interface AssignmentsTabProps {
  classroomId: string;
  resolvedClassroomId: string;
  assignments: ClassroomAssignment[];
  onOpenAssignModal: () => void;
  onEditAssignment: (assignment: ClassroomAssignment) => void;
  onRefresh: () => Promise<void>;
  showToast: (message: string, tone?: ToastState["tone"]) => void;
}

export function AssignmentsTab({
  classroomId,
  resolvedClassroomId,
  assignments,
  onOpenAssignModal,
  onEditAssignment,
  onRefresh,
  showToast,
}: AssignmentsTabProps) {
  const handleDeleteAssignment = async (asgId: string) => {
    if (!confirm("Xác nhận thu hồi đề kiểm tra này khỏi lớp?")) return;
    try {
      const res = await fetch(
        `/api/classrooms/${classroomId}/assignments?assignmentId=${asgId}`,
        { method: "DELETE" }
      );
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (json.ok) {
        showToast("Đã xóa bài kiểm tra.");
        await onRefresh();
      } else {
        showToast(json.error || "Không thể thu hồi bài kiểm tra.", "error");
      }
    } catch (err: unknown) {
      showToast(
        getErrorMessage(err, "Lỗi kết nối khi thu hồi bài kiểm tra."),
        "error"
      );
    }
  };

  return (
    <div className="space-y-4 animate-in fade-in duration-150 min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-sm font-bold text-white flex items-center gap-2">
          <FileCheck2 className="w-4 h-4 shrink-0 text-[#00F5D4]" />
          Các Bài Kiểm Tra &amp; Đề Thi Đã Giao ({assignments.length})
        </h3>

        <button
          type="button"
          onClick={onOpenAssignModal}
          className="px-4 py-2 rounded-xl bg-[#00F5D4] text-slate-950 font-bold text-xs flex items-center gap-1.5 hover:brightness-110 cursor-pointer shadow-md shadow-[#00F5D4]/20 shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Giao Đề Kiểm Tra Mới</span>
        </button>
      </div>

      {assignments.length === 0 ? (
        <div className="p-10 rounded-3xl bg-slate-900/50 border border-slate-800 text-center text-xs text-slate-400">
          Lớp học chưa được giao bài kiểm tra nào. Bấm &quot;Giao Đề Kiểm Tra Mới&quot; để chọn đề từ ngân hàng.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {assignments.map((asg) => (
            <div
              key={asg.id}
              className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 mb-1 flex-wrap">
                    <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[10px] font-mono font-bold">
                      {asg.exam?.code}
                    </span>
                    <span className="text-[11px] text-slate-400">
                      {asg.exam?.questionCount} câu • {asg.exam?.durationMinutes} phút
                    </span>
                    {asg.maxAttempts === 1 ? (
                      <span className="px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 border border-rose-500/30 text-[10px] font-bold">
                        Chỉ làm 1 lần duy nhất
                      </span>
                    ) : asg.maxAttempts === 0 ? (
                      <span className="px-2 py-0.5 rounded bg-blue-500/20 text-blue-300 border border-blue-500/30 text-[10px] font-bold">
                        Làm lại tự do (
                        {asg.gradingMethod === "LATEST"
                          ? "Lấy điểm lần cuối"
                          : "Lấy điểm cao nhất"}
                        )
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[10px] font-bold">
                        Tối đa {asg.maxAttempts} lượt thi (
                        {asg.gradingMethod === "LATEST"
                          ? "Lấy điểm lần cuối"
                          : "Lấy điểm cao nhất"}
                        )
                      </span>
                    )}
                  </div>
                  <h4 className="text-sm font-bold text-white">{asg.title}</h4>
                </div>

                <button
                  type="button"
                  onClick={() => void handleDeleteAssignment(asg.id)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition cursor-pointer"
                  title="Thu hồi bài tập đã giao"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              <p className="text-xs text-slate-300">{asg.instructions}</p>

              {/* Progress Bar & Submissions Count */}
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs text-slate-400">
                  <span>Học sinh đã nộp bài:</span>
                  <strong className="text-white">
                    {asg.submittedStudentsCount} / {asg.totalStudentsCount} học sinh
                  </strong>
                </div>
                <div className="w-full bg-slate-800 rounded-full h-2 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-teal-400 to-[#00F5D4]"
                    style={{
                      width: `${
                        asg.totalStudentsCount > 0
                          ? Math.round(
                              (asg.submittedStudentsCount / asg.totalStudentsCount) *
                                100
                            )
                          : 0
                      }%`,
                    }}
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800/80 text-xs text-slate-400">
                <span className="flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-[#00F5D4] shrink-0" />
                  <span>
                    Hạn chót:{" "}
                    <strong className="text-slate-200">
                      {new Date(asg.dueDate).toLocaleString("vi-VN")}
                    </strong>
                  </span>
                </span>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onEditAssignment(asg)}
                    className="h-7 px-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-[#00F5D4] text-[11px] font-bold inline-flex items-center gap-1 transition cursor-pointer border border-[#00F5D4]/30 whitespace-nowrap"
                    title="Gia hạn hoặc đổi số lần làm bài"
                  >
                    <Clock className="w-3 h-3 shrink-0" />
                    <span>Gia hạn / Thiết lập</span>
                  </button>

                  <Link
                    href={`/student/exam/${asg.examId}?classroomId=${resolvedClassroomId}`}
                    className="h-7 px-2.5 inline-flex items-center gap-1 rounded-lg bg-slate-800/80 hover:bg-slate-800 border border-slate-700 text-[11px] font-bold text-slate-200 hover:text-white transition whitespace-nowrap"
                  >
                    <span>Xem đề</span>
                    <ExternalLink className="w-3 h-3 shrink-0" />
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
