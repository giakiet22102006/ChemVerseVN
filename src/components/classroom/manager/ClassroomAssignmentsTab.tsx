"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Calendar, ExternalLink, FileCheck2, Trash2 } from "lucide-react";
import {
  AvailableExam,
  ClassroomAssignment,
  extractErrorMessage,
  getDefaultDueDateString,
  getLocalDateTimeString,
} from "./types";

type DateTimeInputElement = HTMLInputElement & {
  showPicker?: () => void;
};

interface ClassroomAssignmentsTabProps {
  classroomId: string;
  availableExams: AvailableExam[];
  assignments: ClassroomAssignment[];
  onRefresh: () => void;
  onSuccess: (message: string) => void;
  onError: (message: string) => void;
}

const DUE_DATE_PRESETS = [
  { days: 3, label: "+3 Ngày" },
  { days: 7, label: "+7 Ngày (1 tuần)" },
  { days: 14, label: "+14 Ngày (2 tuần)" },
  { days: 30, label: "+1 Tháng" },
] as const;

export function ClassroomAssignmentsTab({
  classroomId,
  availableExams,
  assignments,
  onRefresh,
  onSuccess,
  onError,
}: ClassroomAssignmentsTabProps) {
  const [selectedExamId, setSelectedExamId] = useState(availableExams[0]?.id || "");
  const [assignmentTitle, setAssignmentTitle] = useState(availableExams[0]?.title || "");
  const [assignmentInstructions, setAssignmentInstructions] = useState(
    "Hoàn thành đầy đủ 3 phần của đề thi trong 50 phút. Lưu ý kiểm tra kỹ mệnh đề Đúng/Sai và làm tròn số thập phân theo yêu cầu."
  );
  const [assignmentDueDate, setAssignmentDueDate] = useState(getDefaultDueDateString);
  const [allowLate, setAllowLate] = useState(true);
  const [showAnswer, setShowAnswer] = useState(true);
  const [assignmentMaxAttempts, setAssignmentMaxAttempts] = useState<number>(1);
  const [assigningExam, setAssigningExam] = useState(false);

  useEffect(() => {
    if (availableExams.length > 0) {
      const firstExam = availableExams[0];
      setSelectedExamId((prev) => prev || firstExam.id);
      setAssignmentTitle((prev) => prev || firstExam.title);
    }
  }, [availableExams]);

  const openDatePicker = (input: DateTimeInputElement | null) => {
    if (!input) return;
    if (typeof input.showPicker === "function") {
      try {
        input.showPicker();
      } catch {
        input.focus();
      }
    } else {
      input.focus();
    }
  };

  const applyDueDatePreset = (daysOffset: number) => {
    const d = new Date(Date.now() + daysOffset * 86400 * 1000);
    d.setHours(23, 59, 0, 0);
    setAssignmentDueDate(getLocalDateTimeString(d));
  };

  const handleAssignExam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!classroomId || !selectedExamId) return;
    setAssigningExam(true);
    try {
      const res = await fetch(`/api/classrooms/${classroomId}/assignments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          examId: selectedExamId,
          title: assignmentTitle.trim(),
          instructions: assignmentInstructions.trim(),
          dueDate: new Date(assignmentDueDate).toISOString(),
          allowLateSubmission: allowLate,
          showAnswerAfterSubmit: showAnswer,
          maxAttempts: Number(assignmentMaxAttempts),
          gradingMethod: "HIGHEST",
        }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string; message?: string };
      if (json.ok) {
        onSuccess(json.message || "Đã giao đề kiểm tra cho lớp.");
        onRefresh();
      } else {
        onError(json.error || "Không thể giao đề kiểm tra.");
      }
    } catch (err: unknown) {
      onError(extractErrorMessage(err, "Lỗi kết nối máy chủ khi giao đề kiểm tra."));
    } finally {
      setAssigningExam(false);
    }
  };

  const handleDeleteAssignment = async (assignmentId: string) => {
    if (!classroomId) return;
    try {
      const res = await fetch(
        `/api/classrooms/${classroomId}/assignments?assignmentId=${assignmentId}`,
        { method: "DELETE" }
      );
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (json.ok) {
        onSuccess("Đã xóa bài kiểm tra khỏi lớp.");
        onRefresh();
      } else {
        onError(json.error || "Không thể xóa bài kiểm tra.");
      }
    } catch (err: unknown) {
      onError(extractErrorMessage(err, "Lỗi kết nối máy chủ khi xóa bài kiểm tra."));
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <form
        onSubmit={handleAssignExam}
        className="lg:col-span-1 p-5 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-4 h-fit"
      >
        <h4 className="text-sm font-bold text-white flex items-center gap-2">
          <FileCheck2 className="w-4 h-4 text-[#00F5D4]" />
          Giao Đề Kiểm Tra Mới Cho Lớp
        </h4>

        <div className="space-y-1.5">
          <label className="block text-xs font-semibold text-slate-300">Chọn Đề Kiểm Tra *</label>
          <select
            value={selectedExamId}
            onChange={(e) => {
              const exId = e.target.value;
              setSelectedExamId(exId);
              const found = availableExams.find((x) => x.id === exId);
              if (found) setAssignmentTitle(found.title);
            }}
            className="w-full h-10 px-3 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:border-[#00F5D4] focus:outline-none"
          >
            {availableExams.map((ex) => (
              <option key={ex.id} value={ex.id}>
                [{ex.code}] {ex.title} ({ex.questionCount} câu)
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-semibold text-slate-300">Tiêu đề bài giao *</label>
          <input
            type="text"
            required
            value={assignmentTitle}
            onChange={(e) => setAssignmentTitle(e.target.value)}
            placeholder="VD: Bài kiểm tra định kỳ Chuyên đề Ester - Lipid"
            className="w-full h-10 px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:border-[#00F5D4] focus:outline-none"
          />
        </div>

        <div className="space-y-2 p-3 rounded-2xl bg-slate-950 border border-slate-800">
          <div className="flex flex-wrap items-center justify-between gap-1">
            <label className="text-xs font-bold text-slate-200 flex flex-wrap items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-[#00F5D4] shrink-0" />
              <span>Hạn chót nộp bài (Due Date) *</span>
            </label>
            <span className="text-[11px] font-mono text-[#00F5D4] font-bold">
              {assignmentDueDate
                ? new Date(assignmentDueDate).toLocaleString("vi-VN", {
                    weekday: "short",
                    day: "2-digit",
                    month: "2-digit",
                    year: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  })
                : ""}
            </span>
          </div>

          <div className="relative">
            <input
              type="datetime-local"
              required
              value={assignmentDueDate}
              onChange={(e) => setAssignmentDueDate(e.target.value)}
              onClick={(e) => openDatePicker(e.currentTarget as DateTimeInputElement)}
              style={{ colorScheme: "dark" }}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white focus:border-[#00F5D4] focus:outline-none cursor-pointer pr-10 font-mono hover:border-slate-500 transition"
            />
            <button
              type="button"
              onClick={(e) =>
                openDatePicker(e.currentTarget.previousElementSibling as DateTimeInputElement | null)
              }
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-[#00F5D4] cursor-pointer"
              title="Mở lịch chọn ngày giờ"
            >
              <Calendar className="w-4 h-4" />
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 pt-1 text-[11px]">
            <span className="text-slate-400 text-[10px] mr-0.5">Gợi ý nhanh:</span>
            {DUE_DATE_PRESETS.map((preset) => (
              <button
                key={preset.days}
                type="button"
                onClick={() => applyDueDatePreset(preset.days)}
                className="px-2 py-0.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-[#00F5D4] text-[10px] font-bold cursor-pointer transition"
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-semibold text-slate-300">Hướng dẫn làm bài</label>
          <textarea
            rows={3}
            value={assignmentInstructions}
            onChange={(e) => setAssignmentInstructions(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:border-[#00F5D4] focus:outline-none"
          />
        </div>

        <div className="space-y-1.5 p-3 rounded-2xl bg-slate-950 border border-slate-800">
          <div className="flex flex-wrap items-center justify-between gap-1">
            <label className="text-xs font-bold text-slate-200">Số lần làm bài cho phép *</label>
            <span className="text-[11px] font-mono text-[#00F5D4] font-bold">
              {assignmentMaxAttempts === 1
                ? "1 lần duy nhất"
                : assignmentMaxAttempts === 0
                ? "Không giới hạn"
                : `Tối đa ${assignmentMaxAttempts} lần`}
            </span>
          </div>
          <select
            value={assignmentMaxAttempts}
            onChange={(e) => setAssignmentMaxAttempts(Number(e.target.value))}
            className="w-full h-10 px-3 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white focus:border-[#00F5D4] focus:outline-none cursor-pointer"
          >
            <option value={1}>1 lần duy nhất (Thi chính thức — Khóa làm lại)</option>
            <option value={2}>2 lần (Được làm lại 1 lần để cải thiện điểm)</option>
            <option value={3}>3 lần (Tối đa 3 lượt thi)</option>
            <option value={0}>Không giới hạn (Luyện tập tự do)</option>
          </select>
          <p className="text-[11px] text-slate-400">
            ⚡ Hệ thống tự động lấy điểm của <strong>lần làm cao nhất</strong> vào Sổ điểm lớp.
          </p>
        </div>

        <div className="space-y-2 text-xs text-slate-300">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={allowLate}
              onChange={(e) => setAllowLate(e.target.checked)}
              className="rounded border-slate-700"
            />
            <span>Cho phép nộp bài sau hạn chót (có đánh dấu nộp muộn)</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={showAnswer}
              onChange={(e) => setShowAnswer(e.target.checked)}
              className="rounded border-slate-700"
            />
            <span>Hiển thị đáp án &amp; giải thích chi tiết ngay sau khi nộp</span>
          </label>
        </div>

        <button
          type="submit"
          disabled={assigningExam}
          className="w-full py-2.5 rounded-xl bg-[#00F5D4] text-slate-950 font-bold text-xs hover:brightness-110 transition cursor-pointer disabled:opacity-50"
        >
          {assigningExam ? "Đang giao bài..." : "Giao Đề Kiểm Tra Cho Lớp"}
        </button>
      </form>

      <div className="lg:col-span-2 space-y-3">
        {assignments.length === 0 ? (
          <div className="p-8 rounded-2xl bg-slate-900/50 border border-slate-800 text-center text-xs text-slate-400">
            Chưa có bài kiểm tra nào được giao cho lớp.
          </div>
        ) : (
          assignments.map((asg) => (
            <div
              key={asg.id}
              className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-3"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 flex-wrap mb-1">
                    <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[10px] font-mono font-bold">
                      {asg.exam?.code}
                    </span>
                    <span className="text-[11px] text-slate-400">
                      {asg.exam?.questionCount} câu • {asg.exam?.durationMinutes} phút
                    </span>
                    {asg.maxAttempts === 1 ? (
                      <span className="px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 border border-rose-500/30 text-[10px] font-bold">
                        1 lần duy nhất
                      </span>
                    ) : asg.maxAttempts === 0 ? (
                      <span className="px-2 py-0.5 rounded bg-blue-500/20 text-blue-300 border border-blue-500/30 text-[10px] font-bold">
                        Làm lại tự do
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[10px] font-bold">
                        Tối đa {asg.maxAttempts} lượt thi
                      </span>
                    )}
                  </div>
                  <h5 className="text-sm font-bold text-white">{asg.title}</h5>
                </div>

                <button
                  type="button"
                  onClick={() => handleDeleteAssignment(asg.id)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition cursor-pointer"
                  title="Xóa bài tập đã giao"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              <p className="text-xs text-slate-300">{asg.instructions}</p>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-800/80 text-xs">
                <div className="flex items-center gap-4 text-slate-400">
                  <span className="flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-[#00F5D4]" />
                    Hạn nộp:{" "}
                    <strong className="text-slate-200">
                      {new Date(asg.dueDate).toLocaleString("vi-VN")}
                    </strong>
                  </span>
                  <span>
                    Đã làm:{" "}
                    <strong className="text-[#00F5D4]">
                      {asg.submittedStudentsCount}/{asg.totalStudentsCount}
                    </strong>{" "}
                    học sinh
                  </span>
                </div>

                <Link
                  href={`/student/exam/${asg.examId}`}
                  className="text-xs font-bold text-[#00F5D4] hover:underline flex items-center gap-1"
                >
                  <span>Xem đề thi</span>
                  <ExternalLink className="w-3 h-3" />
                </Link>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
