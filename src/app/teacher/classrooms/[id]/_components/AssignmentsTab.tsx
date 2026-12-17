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

function AttemptPolicyBadge({ assignment }: { assignment: ClassroomAssignment }) {
  const methodLabel =
    assignment.gradingMethod === "LATEST"
      ? "Lấy điểm lần cuối"
      : "Lấy điểm cao nhất";

  if (assignment.maxAttempts === 1) {
    return (
      <span className="px-2 py-0.5 rounded-md bg-phenol-soft text-phenol-ink border border-phenol/30 text-xs font-medium">
        Chỉ làm 1 lần duy nhất
      </span>
    );
  }
  if (assignment.maxAttempts === 0) {
    return (
      <span className="px-2 py-0.5 rounded-md bg-accent-soft text-accent-ink border border-accent/20 text-xs font-medium">
        Làm lại tự do ({methodLabel})
      </span>
    );
  }
  return (
    <span className="px-2 py-0.5 rounded-md bg-warning-soft text-warning-ink border border-warning/30 text-xs font-medium tabular-nums">
      Tối đa {assignment.maxAttempts} lượt ({methodLabel})
    </span>
  );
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
    <div className="space-y-4 animate-panel-in min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="font-display text-lg font-bold text-ink flex items-center gap-2">
          <FileCheck2 className="w-5 h-5 shrink-0 text-accent" />
          <span>
            Bài kiểm tra &amp; đề thi đã giao{" "}
            <span className="text-ink-muted font-medium tabular-nums">
              ({assignments.length})
            </span>
          </span>
        </h3>

        <button
          type="button"
          onClick={onOpenAssignModal}
          className="btn-primary text-sm shrink-0"
        >
          <Plus className="w-4 h-4 shrink-0" />
          <span>Giao đề kiểm tra mới</span>
        </button>
      </div>

      {assignments.length === 0 ? (
        <div className="surface-card p-10 text-center text-sm text-ink-muted">
          Lớp học chưa được giao bài kiểm tra nào. Bấm &quot;Giao đề kiểm tra
          mới&quot; để chọn đề từ ngân hàng.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {assignments.map((asg) => {
            const pct =
              asg.totalStudentsCount > 0
                ? Math.round(
                    (asg.submittedStudentsCount / asg.totalStudentsCount) * 100
                  )
                : 0;

            return (
              <div
                key={asg.id}
                className="surface-card p-5 space-y-4 flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="px-2 py-0.5 rounded-md bg-subtle text-ink border border-line text-xs font-code font-semibold">
                          {asg.exam?.code}
                        </span>
                        <span className="text-xs text-ink-muted tabular-nums">
                          {asg.exam?.questionCount} câu ·{" "}
                          {asg.exam?.durationMinutes} phút
                        </span>
                        <AttemptPolicyBadge assignment={asg} />
                      </div>
                      <h4 className="font-display text-base font-bold text-ink">
                        {asg.title}
                      </h4>
                    </div>

                    <button
                      type="button"
                      onClick={() => void handleDeleteAssignment(asg.id)}
                      className="p-1.5 rounded-lg text-ink-muted hover:text-phenol-ink hover:bg-phenol-soft transition-colors cursor-pointer shrink-0"
                      title="Thu hồi bài tập đã giao"
                      aria-label="Thu hồi bài tập đã giao"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  {asg.instructions && (
                    <p className="text-sm text-ink-secondary leading-relaxed">
                      {asg.instructions}
                    </p>
                  )}

                  {/* Progress Bar & Submissions Count */}
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs text-ink-secondary">
                      <span>Học sinh đã nộp bài</span>
                      <strong className="font-semibold text-ink tabular-nums">
                        {asg.submittedStudentsCount} / {asg.totalStudentsCount}{" "}
                        học sinh ({pct}%)
                      </strong>
                    </div>
                    <div className="w-full bg-subtle rounded-full h-2 overflow-hidden">
                      <div
                        className="h-full bg-copper rounded-full transition-[width] duration-200"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-line text-xs text-ink-secondary">
                  <span className="flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-ink-muted shrink-0" />
                    <span>
                      Hạn chót:{" "}
                      <strong className="font-semibold text-ink tabular-nums">
                        {new Date(asg.dueDate).toLocaleString("vi-VN")}
                      </strong>
                    </span>
                  </span>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onEditAssignment(asg)}
                      className="h-8 px-3 rounded-lg bg-subtle hover:bg-accent-soft text-ink hover:text-accent-ink border border-line text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                      title="Gia hạn hoặc đổi số lần làm bài"
                    >
                      <Clock className="w-3.5 h-3.5 shrink-0" />
                      <span>Gia hạn / Thiết lập</span>
                    </button>

                    <Link
                      href={`/student/exam/${asg.examId}?classroomId=${resolvedClassroomId}&assignmentId=${asg.id}`}
                      className="h-8 px-3 inline-flex items-center gap-1.5 rounded-lg bg-surface hover:bg-subtle border border-line-strong text-xs font-semibold text-ink transition-colors whitespace-nowrap"
                    >
                      <span>Xem đề</span>
                      <ExternalLink className="w-3.5 h-3.5 shrink-0 text-ink-muted" />
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
