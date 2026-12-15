"use client";

import React, { useState } from "react";
import { CheckCircle2, Clock, Upload, UserCheck, UserPlus } from "lucide-react";
import { ClassroomMember, extractErrorMessage } from "./types";

interface ClassroomMembersTabProps {
  classroomId: string;
  members: ClassroomMember[];
  pendingMembersCount: number;
  onOpenCsvModal: () => void;
  onRefresh: () => void;
  onSuccess: (message: string) => void;
  onError: (message: string) => void;
}

export function ClassroomMembersTab({
  classroomId,
  members,
  pendingMembersCount,
  onOpenCsvModal,
  onRefresh,
  onSuccess,
  onError,
}: ClassroomMembersTabProps) {
  const [addStudentEmail, setAddStudentEmail] = useState("");
  const [addingStudent, setAddingStudent] = useState(false);

  const handleAddStudentByEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!classroomId || !addStudentEmail.trim()) return;
    setAddingStudent(true);
    try {
      const res = await fetch(`/api/classrooms/${classroomId}/members`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: addStudentEmail.trim() }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string; message?: string };
      if (json.ok) {
        setAddStudentEmail("");
        onSuccess(json.message || "Đã thêm học sinh vào lớp.");
        onRefresh();
      } else {
        onError(json.error || "Không tìm thấy học sinh.");
      }
    } catch (err: unknown) {
      onError(extractErrorMessage(err, "Lỗi kết nối máy chủ khi thêm học sinh."));
    } finally {
      setAddingStudent(false);
    }
  };

  const handleApproveMember = async (memberId: string) => {
    if (!classroomId) return;
    try {
      const res = await fetch(`/api/classrooms/${classroomId}/members`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ memberId, status: "APPROVED" }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string; message?: string };
      if (json.ok) {
        onSuccess(json.message || "Đã duyệt học sinh vào lớp.");
        onRefresh();
      } else {
        onError(json.error || "Không thể duyệt học sinh.");
      }
    } catch (err: unknown) {
      onError(extractErrorMessage(err, "Lỗi kết nối máy chủ khi duyệt học sinh."));
    }
  };

  const handleApproveAllPending = async () => {
    if (!classroomId) return;
    try {
      const res = await fetch(`/api/classrooms/${classroomId}/members`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "APPROVE_ALL" }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string; message?: string };
      if (json.ok) {
        onSuccess(json.message || "Đã duyệt toàn bộ học sinh chờ duyệt.");
        onRefresh();
      } else {
        onError(json.error || "Không thể duyệt toàn bộ học sinh.");
      }
    } catch (err: unknown) {
      onError(extractErrorMessage(err, "Lỗi kết nối máy chủ khi duyệt toàn bộ học sinh."));
    }
  };

  const handleRemoveMember = async (memberId: string, fullName: string) => {
    if (!classroomId) return;
    if (!confirm(`Xác nhận xóa học sinh "${fullName}" khỏi lớp học này?`)) return;
    try {
      const res = await fetch(
        `/api/classrooms/${classroomId}/members?memberId=${memberId}`,
        { method: "DELETE" }
      );
      const json = (await res.json()) as { ok?: boolean; error?: string; message?: string };
      if (json.ok) {
        onSuccess(json.message || "Đã xóa học sinh khỏi lớp.");
        onRefresh();
      } else {
        onError(json.error || "Không thể xóa học sinh khỏi lớp.");
      }
    } catch (err: unknown) {
      onError(extractErrorMessage(err, "Lỗi kết nối máy chủ khi xóa học sinh."));
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-2xl bg-subtle/60 border border-line">
        <form
          onSubmit={handleAddStudentByEmail}
          className="flex flex-wrap items-center gap-2 flex-1 min-w-0 w-full sm:w-auto"
        >
          <input
            type="email"
            value={addStudentEmail}
            onChange={(e) => setAddStudentEmail(e.target.value)}
            placeholder="Thêm học sinh bằng địa chỉ @gmail.com..."
            className="flex-1 min-w-0 h-10 px-3.5 rounded-xl bg-surface border border-line-strong text-sm text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none"
          />
          <button
            type="submit"
            disabled={addingStudent}
            className="btn-primary !min-h-10 !py-2 !px-4 !text-xs shrink-0"
          >
            <UserPlus className="w-4 h-4 shrink-0" />
            <span>Thêm học sinh</span>
          </button>
        </form>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenCsvModal}
            className="btn-secondary !min-h-10 !py-2 !px-4 !text-xs shrink-0"
          >
            <Upload className="w-3.5 h-3.5 text-accent shrink-0" />
            <span>Nhập danh sách CSV</span>
          </button>

          {pendingMembersCount > 0 && (
            <button
              type="button"
              onClick={handleApproveAllPending}
              className="h-10 px-4 rounded-xl bg-warning-soft hover:bg-warning/20 text-warning-ink border border-warning/35 font-semibold text-xs inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 whitespace-nowrap tabular-nums"
            >
              <UserCheck className="w-4 h-4 shrink-0" />
              <span>Duyệt tất cả ({pendingMembersCount} chờ)</span>
            </button>
          )}
        </div>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-line bg-surface">
        <table className="w-full min-w-[640px] text-left border-collapse text-sm">
          <thead>
            <tr className="bg-subtle text-ink-secondary border-b border-line text-xs font-semibold">
              <th className="py-3 px-4 whitespace-nowrap">Họ và tên học sinh</th>
              <th className="py-3 px-4 whitespace-nowrap">Tài khoản email</th>
              <th className="py-3 px-4 whitespace-nowrap">Khối / bộ sách</th>
              <th className="py-3 px-4 whitespace-nowrap">Trạng thái</th>
              <th className="py-3 px-4 whitespace-nowrap">Tiến độ bài tập</th>
              <th className="py-3 px-4 whitespace-nowrap text-right">Điểm TB lớp</th>
              <th className="py-3 px-4 text-right whitespace-nowrap">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {members.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-10 px-4 text-center text-ink-secondary text-sm">
                  Chưa có học sinh nào trong lớp học này. Hãy chia sẻ mã lớp hoặc thêm học sinh bằng email.
                </td>
              </tr>
            ) : (
              members.map((m) => (
                <tr key={m.id} className="hover:bg-subtle/60 transition-colors">
                  <td className="py-3 px-4 font-semibold text-ink whitespace-nowrap">
                    {m.student.fullName}
                  </td>
                  <td className="py-3 px-4 text-ink-secondary text-xs whitespace-nowrap">
                    {m.student.email}
                  </td>
                  <td className="py-3 px-4 text-ink-secondary text-xs whitespace-nowrap tabular-nums">
                    Lớp {m.student.grade} · {m.student.textbookSeries}
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap">
                    {m.status === "APPROVED" ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-success-soft text-success-ink border border-success/25 text-xs font-semibold whitespace-nowrap">
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" /> Chính thức
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-warning-soft text-warning-ink border border-warning/30 text-xs font-semibold whitespace-nowrap">
                        <Clock className="w-3.5 h-3.5 shrink-0" /> Chờ duyệt
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-ink-secondary text-xs whitespace-nowrap tabular-nums">
                    {m.stats
                      ? `${m.stats.completedAssignments}/${m.stats.totalAssignments} bài (${m.stats.completionRate}%)`
                      : "0 bài"}
                  </td>
                  <td className="py-3 px-4 text-right font-semibold text-accent-ink whitespace-nowrap tabular-nums">
                    {m.stats ? `${m.stats.averageScore.toFixed(2)} đ` : "—"}
                  </td>
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-2">
                      {m.status === "PENDING" && (
                        <button
                          type="button"
                          onClick={() => handleApproveMember(m.id)}
                          className="px-3 py-1 rounded-lg bg-accent hover:bg-accent-hover text-white font-semibold text-xs transition-colors cursor-pointer whitespace-nowrap"
                        >
                          Duyệt vào lớp
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleRemoveMember(m.id, m.student.fullName)}
                        className="px-2.5 py-1 rounded-lg bg-phenol-soft text-phenol-ink border border-phenol/25 hover:bg-phenol/15 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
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
  );
}
