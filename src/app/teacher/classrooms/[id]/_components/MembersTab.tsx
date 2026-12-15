"use client";

import React, { useState } from "react";
import { CheckCircle2, Clock, UserCheck, UserPlus } from "lucide-react";
import type { ClassroomMember, ToastState } from "../_types";
import { getErrorMessage } from "../_utils";

interface MembersTabProps {
  classroomId: string;
  members: ClassroomMember[];
  pendingMembersCount: number;
  onRefresh: () => Promise<void>;
  showToast: (message: string, tone?: ToastState["tone"]) => void;
}

export function MembersTab({
  classroomId,
  members,
  pendingMembersCount,
  onRefresh,
  showToast,
}: MembersTabProps) {
  const [studentEmail, setStudentEmail] = useState("");
  const [addingStudent, setAddingStudent] = useState(false);

  const handleAddStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentEmail.trim()) return;
    setAddingStudent(true);
    try {
      const res = await fetch(`/api/classrooms/${classroomId}/members`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: studentEmail.trim() }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        message?: string;
        error?: string;
      };
      if (json.ok) {
        setStudentEmail("");
        showToast(json.message || "Đã thêm học sinh vào lớp.");
        await onRefresh();
      } else {
        showToast(
          json.error || "Không tìm thấy học sinh với email này.",
          "error"
        );
      }
    } catch (err: unknown) {
      showToast(
        getErrorMessage(err, "Lỗi kết nối khi thêm học sinh."),
        "error"
      );
    } finally {
      setAddingStudent(false);
    }
  };

  const handleApproveStudent = async (memberId: string) => {
    try {
      const res = await fetch(`/api/classrooms/${classroomId}/members`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ memberId, status: "APPROVED" }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        message?: string;
        error?: string;
      };
      if (json.ok) {
        showToast(json.message || "Đã duyệt học sinh vào lớp.");
        await onRefresh();
      } else {
        showToast(json.error || "Không thể duyệt học sinh.", "error");
      }
    } catch (err: unknown) {
      showToast(
        getErrorMessage(err, "Lỗi kết nối khi duyệt học sinh."),
        "error"
      );
    }
  };

  const handleApproveAll = async () => {
    try {
      const res = await fetch(`/api/classrooms/${classroomId}/members`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "APPROVE_ALL" }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        message?: string;
        error?: string;
      };
      if (json.ok) {
        showToast(json.message || "Đã duyệt toàn bộ học sinh chờ duyệt.");
        await onRefresh();
      } else {
        showToast(json.error || "Không thể duyệt toàn bộ học sinh.", "error");
      }
    } catch (err: unknown) {
      showToast(
        getErrorMessage(err, "Lỗi kết nối khi duyệt toàn bộ học sinh."),
        "error"
      );
    }
  };

  const handleRemoveMember = async (memberId: string, studentName: string) => {
    if (!confirm(`Xác nhận xóa học sinh "${studentName}" khỏi lớp học này?`))
      return;
    try {
      const res = await fetch(
        `/api/classrooms/${classroomId}/members?memberId=${memberId}`,
        { method: "DELETE" }
      );
      const json = (await res.json()) as {
        ok?: boolean;
        message?: string;
        error?: string;
      };
      if (json.ok) {
        showToast(json.message || "Đã xóa học sinh khỏi lớp.");
        await onRefresh();
      } else {
        showToast(json.error || "Không thể xóa học sinh.", "error");
      }
    } catch (err: unknown) {
      showToast(
        getErrorMessage(err, "Lỗi kết nối khi xóa học sinh."),
        "error"
      );
    }
  };

  return (
    <div className="space-y-5 animate-panel-in min-w-0">
      {/* Top Bar thêm học sinh & duyệt tất cả */}
      <div className="surface-card p-4 flex flex-wrap items-center justify-between gap-4 min-w-0">
        <form
          onSubmit={handleAddStudent}
          className="flex flex-wrap items-center gap-2.5 flex-1 min-w-0 w-full sm:w-auto"
        >
          <input
            type="email"
            required
            value={studentEmail}
            onChange={(e) => setStudentEmail(e.target.value)}
            placeholder="Thêm học sinh qua địa chỉ email..."
            className="flex-1 min-w-[220px] h-11 px-3.5 rounded-xl bg-surface border border-line-strong text-sm text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none transition-colors"
          />
          <button
            type="submit"
            disabled={addingStudent}
            className="btn-primary text-sm shrink-0"
          >
            <UserPlus className="w-4 h-4 shrink-0" />
            <span>{addingStudent ? "Đang thêm..." : "Thêm vào lớp"}</span>
          </button>
        </form>

        {pendingMembersCount > 0 && (
          <button
            type="button"
            onClick={() => void handleApproveAll()}
            className="h-11 px-4 rounded-xl bg-warning-soft hover:bg-warning/20 text-warning-ink border border-warning/30 font-semibold text-sm inline-flex items-center gap-2 cursor-pointer transition-colors shrink-0 whitespace-nowrap tabular-nums"
          >
            <UserCheck className="w-4 h-4 shrink-0" />
            <span>Duyệt tất cả ({pendingMembersCount} học sinh chờ)</span>
          </button>
        )}
      </div>

      {/* Table danh sách học sinh */}
      <div className="surface-card overflow-hidden">
        <div className="w-full max-w-full overflow-x-auto">
          <table className="w-full min-w-[680px] text-left border-collapse text-sm">
            <thead>
              <tr className="bg-subtle text-ink-secondary border-b border-line text-xs">
                <th className="py-3 px-4 font-semibold whitespace-nowrap">
                  Họ và tên học sinh
                </th>
                <th className="py-3 px-4 font-semibold whitespace-nowrap">
                  Email
                </th>
                <th className="py-3 px-4 font-semibold whitespace-nowrap">
                  Khối / bộ sách
                </th>
                <th className="py-3 px-4 font-semibold whitespace-nowrap">
                  Trạng thái
                </th>
                <th className="py-3 px-4 font-semibold whitespace-nowrap">
                  Tiến độ làm bài
                </th>
                <th className="py-3 px-4 font-semibold whitespace-nowrap">
                  Điểm TB lớp
                </th>
                <th className="py-3 px-4 font-semibold text-right whitespace-nowrap">
                  Thao tác
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line bg-surface">
              {members.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="py-10 px-4 text-center text-ink-muted"
                  >
                    Chưa có học sinh nào trong lớp học này. Hãy chia sẻ mã lớp
                    hoặc thêm học sinh bằng email.
                  </td>
                </tr>
              ) : (
                members.map((m) => (
                  <tr
                    key={m.id}
                    className="hover:bg-subtle/60 transition-colors"
                  >
                    <td className="py-3.5 px-4 font-semibold text-ink whitespace-nowrap">
                      {m.student.fullName}
                    </td>
                    <td className="py-3.5 px-4 text-ink-secondary whitespace-nowrap">
                      {m.student.email}
                    </td>
                    <td className="py-3.5 px-4 text-ink-secondary whitespace-nowrap tabular-nums">
                      Lớp {m.student.grade} · {m.student.textbookSeries}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      {m.status === "APPROVED" ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-success-soft text-success-ink border border-success/30 text-xs font-medium whitespace-nowrap">
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                          <span>Chính thức</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-warning-soft text-warning-ink border border-warning/30 text-xs font-medium whitespace-nowrap">
                          <Clock className="w-3.5 h-3.5 shrink-0" />
                          <span>Chờ giáo viên duyệt</span>
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-ink-secondary whitespace-nowrap tabular-nums">
                      {m.stats
                        ? `${m.stats.completedAssignments}/${m.stats.totalAssignments} đề (${m.stats.completionRate}%)`
                        : "0 đề"}
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-accent-ink whitespace-nowrap tabular-nums">
                      {m.stats ? `${m.stats.averageScore.toFixed(2)} đ` : "—"}
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        {m.status === "PENDING" && (
                          <button
                            type="button"
                            onClick={() => void handleApproveStudent(m.id)}
                            className="px-3 py-1.5 rounded-lg bg-accent hover:bg-accent-hover text-white font-semibold text-xs transition-colors cursor-pointer whitespace-nowrap"
                          >
                            Duyệt vào lớp
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            void handleRemoveMember(m.id, m.student.fullName)
                          }
                          className="px-2.5 py-1.5 rounded-lg bg-phenol-soft hover:bg-phenol/15 text-phenol-ink border border-phenol/30 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
                        >
                          Xóa khỏi lớp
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
