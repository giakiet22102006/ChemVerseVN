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
      <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-2xl bg-slate-900/90 border border-slate-800">
        <form
          onSubmit={handleAddStudentByEmail}
          className="flex flex-wrap items-center gap-2 flex-1 min-w-0 w-full sm:w-auto"
        >
          <input
            type="email"
            value={addStudentEmail}
            onChange={(e) => setAddStudentEmail(e.target.value)}
            placeholder="Thêm học sinh bằng địa chỉ @gmail.com..."
            className="flex-1 min-w-0 h-10 px-3.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:border-[#00F5D4] focus:outline-none"
          />
          <button
            type="submit"
            disabled={addingStudent}
            className="h-10 px-4 rounded-xl bg-[#00F5D4] text-slate-950 font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap"
          >
            <UserPlus className="w-3.5 h-3.5 shrink-0" />
            <span>Thêm Học Sinh</span>
          </button>
        </form>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenCsvModal}
            className="h-10 px-4 rounded-xl bg-slate-950 hover:bg-slate-800 border border-[#00F5D4]/40 text-[#00F5D4] font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap transition"
          >
            <Upload className="w-3.5 h-3.5 shrink-0" />
            <span>Nhập danh sách CSV</span>
          </button>

          {pendingMembersCount > 0 && (
            <button
              type="button"
              onClick={handleApproveAllPending}
              className="h-10 px-4 rounded-xl bg-amber-400 text-slate-950 font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap"
            >
              <UserCheck className="w-4 h-4 shrink-0" />
              <span>Duyệt Tất Cả ({pendingMembersCount} học sinh chờ)</span>
            </button>
          )}
        </div>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-slate-800">
        <table className="w-full min-w-[640px] text-left border-collapse text-xs">
          <thead>
            <tr className="bg-slate-950/90 text-slate-400 border-b border-slate-800">
              <th className="py-3 px-4 whitespace-nowrap">Họ và Tên Học Sinh</th>
              <th className="py-3 px-4 whitespace-nowrap">Tài Khoản Gmail</th>
              <th className="py-3 px-4 whitespace-nowrap">Khối / Bộ Sách</th>
              <th className="py-3 px-4 whitespace-nowrap">Trạng Thái</th>
              <th className="py-3 px-4 whitespace-nowrap">Tiến Độ Bài Tập</th>
              <th className="py-3 px-4 whitespace-nowrap">Điểm TB Lớp</th>
              <th className="py-3 px-4 text-right whitespace-nowrap">Thao Tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/70 bg-slate-900/60">
            {members.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-8 px-4 text-center text-slate-400">
                  Chưa có học sinh nào trong lớp học này. Hãy chia sẻ mã lớp hoặc thêm học sinh bằng Gmail.
                </td>
              </tr>
            ) : (
              members.map((m) => (
                <tr key={m.id} className="hover:bg-slate-800/40 transition">
                  <td className="py-3 px-4 font-bold text-white whitespace-nowrap">{m.student.fullName}</td>
                  <td className="py-3 px-4 text-slate-300 font-mono whitespace-nowrap">{m.student.email}</td>
                  <td className="py-3 px-4 text-slate-300 whitespace-nowrap">
                    Lớp {m.student.grade} • {m.student.textbookSeries}
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap">
                    {m.status === "APPROVED" ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 text-[11px] font-bold whitespace-nowrap">
                        <CheckCircle2 className="w-3 h-3 shrink-0" /> Chính thức
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40 text-[11px] font-bold whitespace-nowrap">
                        <Clock className="w-3 h-3 shrink-0" /> Chờ giáo viên duyệt
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-slate-300 whitespace-nowrap">
                    {m.stats
                      ? `${m.stats.completedAssignments}/${m.stats.totalAssignments} bài (${m.stats.completionRate}%)`
                      : "0 bài"}
                  </td>
                  <td className="py-3 px-4 font-bold text-[#00F5D4] whitespace-nowrap">
                    {m.stats ? `${m.stats.averageScore.toFixed(2)} đ` : "—"}
                  </td>
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-2">
                      {m.status === "PENDING" && (
                        <button
                          type="button"
                          onClick={() => handleApproveMember(m.id)}
                          className="px-3 py-1 rounded-lg bg-[#00F5D4] text-slate-950 font-bold text-[11px] hover:brightness-110 cursor-pointer whitespace-nowrap"
                        >
                          Duyệt vào lớp
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleRemoveMember(m.id, m.student.fullName)}
                        className="px-2.5 py-1 rounded-lg bg-rose-500/15 text-rose-300 border border-rose-500/30 hover:bg-rose-500/25 text-[11px] font-semibold cursor-pointer whitespace-nowrap"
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
