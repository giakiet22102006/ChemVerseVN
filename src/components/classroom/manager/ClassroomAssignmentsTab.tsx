"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Calendar, ExternalLink, FileCheck2, Info, Trash2 } from "lucide-react";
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
  { days: 3, label: "+3 ngày" },
  { days: 7, label: "+7 ngày (1 tuần)" },
  { days: 14, label: "+14 ngày (2 tuần)" },
  { days: 30, label: "+1 tháng" },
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
        className="lg:col-span-1 p-5 rounded-2xl bg-subtle/60 border border-line space-y-4 h-fit"
      >
        <h4 className="font-display text-base font-bold text-ink flex items-center gap-2">
          <FileCheck2 className="w-4 h-4 text-accent" />
          <span>Giao đề kiểm tra mới cho lớp</span>
        </h4>

        <div className="space-y-1.5 text-sm">
          <label className="block font-medium text-ink">Chọn đề kiểm tra *</label>
          <select
            value={selectedExamId}
            onChange={(e) => {
              const exId = e.target.value;
              setSelectedExamId(exId);
              const found = availableExams.find((x) => x.id === exId);
              if (found) setAssignmentTitle(found.title);
            }}
            className="w-full h-10 px-3 rounded-xl bg-surface border border-line-strong text-ink focus:border-accent focus:outline-none"
          >
            {availableExams.map((ex) => (
              <option key={ex.id} value={ex.id}>
                [{ex.code}] {ex.title} ({ex.questionCount} câu)
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5 text-sm">
          <label className="block font-medium text-ink">Tiêu đề bài giao *</label>
          <input
            type="text"
            required
            value={assignmentTitle}
            onChange={(e) => setAssignmentTitle(e.target.value)}
            placeholder="VD: Bài kiểm tra định kỳ Chuyên đề Ester - Lipid"
            className="w-full h-10 px-3.5 rounded-xl bg-surface border border-line-strong text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none"
          />
        </div>

        <div className="space-y-2 p-3.5 rounded-2xl bg-surface border border-line">
          <div className="flex flex-wrap items-center justify-between gap-1">
            <label className="text-xs font-semibold text-ink flex flex-wrap items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-accent shrink-0" />
              <span>Hạn chót nộp bài *</span>
            </label>
            <span className="text-xs text-accent-ink font-semibold tabular-nums">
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
              style={{ colorScheme: "light" }}
              className="w-full px-3.5 py-2 rounded-xl bg-surface border border-line-strong text-xs text-ink focus:border-accent focus:outline-none cursor-pointer pr-10 tabular-nums hover:border-ink-muted transition-colors"
            />
            <button
              type="button"
              onClick={(e) =>
                openDatePicker(e.currentTarget.previousElementSibling as DateTimeInputElement | null)
              }
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-ink-muted hover:text-accent cursor-pointer"
              title="Mở lịch chọn ngày giờ"
              aria-label="Mở lịch chọn ngày giờ"
            >
              <Calendar className="w-4 h-4" />
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 pt-1 text-xs">
            <span className="text-ink-muted text-[11px] mr-0.5">Gợi ý nhanh:</span>
            {DUE_DATE_PRESETS.map((preset) => (
              <button
                key={preset.days}
                type="button"
                onClick={() => applyDueDatePreset(preset.days)}
                className="px-2 py-0.5 rounded-lg bg-subtle hover:bg-accent-soft border border-line text-ink-secondary hover:text-accent-ink text-[11px] font-medium cursor-pointer transition-colors"
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1.5 text-sm">
          <label className="block font-medium text-ink">Hướng dẫn làm bài</label>
          <textarea
            rows={3}
            value={assignmentInstructions}
            onChange={(e) => setAssignmentInstructions(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-line-strong text-ink focus:border-accent focus:outline-none"
          />
        </div>

        <div className="space-y-2 p-3.5 rounded-2xl bg-surface border border-line">
          <div className="flex flex-wrap items-center justify-between gap-1">
            <label className="text-xs font-semibold text-ink">Số lần làm bài cho phép *</label>
            <span className="text-xs text-accent-ink font-semibold tabular-nums">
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
            className="w-full h-10 px-3 rounded-xl bg-surface border border-line-strong text-xs text-ink focus:border-accent focus:outline-none cursor-pointer"
          >
            <option value={1}>1 lần duy nhất (Thi chính thức — Khóa làm lại)</option>
            <option value={2}>2 lần (Được làm lại 1 lần để cải thiện điểm)</option>
            <option value={3}>3 lần (Tối đa 3 lượt thi)</option>
            <option value={0}>Không giới hạn (Luyện tập tự do)</option>
          </select>
          <p className="text-xs text-ink-secondary flex items-start gap-1.5">
            <Info className="w-3.5 h-3.5 text-accent shrink-0 mt-0.5" />
            <span>
              Hệ thống tự động lấy điểm của <strong className="text-ink font-semibold">lần làm cao nhất</strong> vào sổ điểm lớp.
            </span>
          </p>
        </div>

        <div className="space-y-2 text-xs text-ink-secondary">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={allowLate}
              onChange={(e) => setAllowLate(e.target.checked)}
              className="w-4 h-4 rounded border-line-strong accent-accent"
            />
            <span>Cho phép nộp bài sau hạn chót (có đánh dấu nộp muộn)</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={showAnswer}
              onChange={(e) => setShowAnswer(e.target.checked)}
              className="w-4 h-4 rounded border-line-strong accent-accent"
            />
            <span>Hiển thị đáp án &amp; giải thích chi tiết ngay sau khi nộp</span>
          </label>
        </div>

        <button
          type="submit"
          disabled={assigningExam}
          className="btn-primary w-full !min-h-10 !py-2 !text-sm"
        >
          {assigningExam ? "Đang giao bài..." : "Giao đề kiểm tra cho lớp"}
        </button>
      </form>

      <div className="lg:col-span-2 space-y-3">
        {assignments.length === 0 ? (
          <div className="p-8 rounded-2xl bg-subtle/50 border border-line text-center text-sm text-ink-secondary">
            Chưa có bài kiểm tra nào được giao cho lớp.
          </div>
        ) : (
          assignments.map((asg) => (
            <div
              key={asg.id}
              className="p-5 rounded-2xl bg-subtle/40 border border-line space-y-3"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 flex-wrap mb-1.5">
                    <span className="px-2 py-0.5 rounded-md bg-accent-soft text-accent-ink border border-accent/25 text-xs font-code font-semibold">
                      {asg.exam?.code}
                    </span>
                    <span className="text-xs text-ink-muted tabular-nums">
                      {asg.exam?.questionCount} câu · {asg.exam?.durationMinutes} phút
                    </span>
                    {asg.maxAttempts === 1 ? (
                      <span className="px-2 py-0.5 rounded-md bg-phenol-soft text-phenol-ink border border-phenol/25 text-xs font-medium">
                        1 lần duy nhất
                      </span>
                    ) : asg.maxAttempts === 0 ? (
                      <span className="px-2 py-0.5 rounded-md bg-accent-soft text-accent-ink border border-accent/25 text-xs font-medium">
                        Làm lại tự do
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-md bg-warning-soft text-warning-ink border border-warning/25 text-xs font-medium tabular-nums">
                        Tối đa {asg.maxAttempts} lượt thi
                      </span>
                    )}
                  </div>
                  <h5 className="text-base font-bold text-ink">{asg.title}</h5>
                </div>

                <button
                  type="button"
                  onClick={() => handleDeleteAssignment(asg.id)}
                  className="p-1.5 rounded-lg text-ink-muted hover:text-phenol hover:bg-phenol-soft transition-colors cursor-pointer"
                  title="Xóa bài tập đã giao"
                  aria-label="Xóa bài tập đã giao"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              <p className="text-sm text-ink-secondary">{asg.instructions}</p>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-line text-xs">
                <div className="flex flex-wrap items-center gap-4 text-ink-secondary tabular-nums">
                  <span className="flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-accent" />
                    <span>Hạn nộp:</span>
                    <strong className="text-ink font-semibold">
                      {new Date(asg.dueDate).toLocaleString("vi-VN")}
                    </strong>
                  </span>
                  <span>
                    Đã làm:{" "}
                    <strong className="text-accent-ink font-semibold">
                      {asg.submittedStudentsCount}/{asg.totalStudentsCount}
                    </strong>{" "}
                    học sinh
                  </span>
                </div>

                <Link
                  href={`/student/exam/${asg.examId}?classroomId=${classroomId}&assignmentId=${asg.id}`}
                  className="text-xs font-semibold text-accent-ink hover:underline flex items-center gap-1"
                >
                  <span>Xem đề thi</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
