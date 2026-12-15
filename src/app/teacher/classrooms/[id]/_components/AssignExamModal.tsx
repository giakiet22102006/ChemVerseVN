"use client";

import React, { useEffect, useState } from "react";
import { Bot, Calendar, FileCheck2, FileText, X } from "lucide-react";
import type { AvailableExam, GradingMethod, ToastState } from "../_types";
import {
  getErrorMessage,
  getOffsetEndOfDayString,
  openNativeDatePicker,
} from "../_utils";

interface AssignExamModalProps {
  classroomId: string;
  classroomName?: string;
  availableExams: AvailableExam[];
  onClose: () => void;
  onAssigned: () => Promise<void>;
  showToast: (message: string, tone?: ToastState["tone"]) => void;
}

const DEFAULT_INSTRUCTIONS =
  "Các em làm bài nghiêm túc theo cấu trúc chuẩn THPT 2025. Chú ý các câu hỏi Đúng/Sai chùm 4 mệnh đề ở Phần II.";

const DUE_DATE_PRESETS = [
  { days: 3, label: "+3 ngày" },
  { days: 7, label: "+7 ngày (1 tuần)" },
  { days: 14, label: "+14 ngày (2 tuần)" },
  { days: 30, label: "+1 tháng" },
];

export function AssignExamModal({
  classroomId,
  classroomName,
  availableExams,
  onClose,
  onAssigned,
  showToast,
}: AssignExamModalProps) {
  const [selectedExamId, setSelectedExamId] = useState(
    () => availableExams[0]?.id ?? ""
  );
  const [assignTitle, setAssignTitle] = useState(
    () => availableExams[0]?.title ?? ""
  );
  const [assignInstructions, setAssignInstructions] =
    useState(DEFAULT_INSTRUCTIONS);
  const [assignDueDate, setAssignDueDate] = useState(() =>
    getOffsetEndOfDayString(7)
  );
  const [allowLate, setAllowLate] = useState(true);
  const [showAnswers, setShowAnswers] = useState(true);
  const [assignMaxAttempts, setAssignMaxAttempts] = useState<number>(1);
  const [assignGradingMethod, setAssignGradingMethod] =
    useState<GradingMethod>("HIGHEST");
  const [assigning, setAssigning] = useState(false);

  useEffect(() => {
    if (!selectedExamId && availableExams.length > 0) {
      setSelectedExamId(availableExams[0].id);
      setAssignTitle(availableExams[0].title);
    }
  }, [availableExams, selectedExamId]);

  const selectedExam = availableExams.find((x) => x.id === selectedExamId);

  const handleAssignExam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedExamId) return;
    setAssigning(true);
    try {
      const res = await fetch(`/api/classrooms/${classroomId}/assignments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          examId: selectedExamId,
          title: assignTitle.trim(),
          instructions: assignInstructions.trim(),
          dueDate: new Date(assignDueDate).toISOString(),
          allowLateSubmission: allowLate,
          showAnswerAfterSubmit: showAnswers,
          maxAttempts: Number(assignMaxAttempts),
          gradingMethod: assignGradingMethod,
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        message?: string;
        error?: string;
      };
      if (json.ok) {
        onClose();
        showToast(json.message || "Đã giao đề kiểm tra cho lớp.");
        await onAssigned();
      } else {
        showToast(json.error || "Không thể giao đề thi.", "error");
      }
    } catch (err: unknown) {
      showToast(
        getErrorMessage(err, "Lỗi kết nối khi giao đề kiểm tra."),
        "error"
      );
    } finally {
      setAssigning(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/40 backdrop-blur-sm animate-panel-in">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="assign-exam-modal-title"
        className="max-w-lg w-full p-6 sm:p-7 rounded-2xl bg-surface border border-line shadow-lg space-y-5 max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between pb-3.5 border-b border-line">
          <h3
            id="assign-exam-modal-title"
            className="font-display text-lg font-bold text-ink flex items-center gap-2"
          >
            <FileCheck2 className="w-5 h-5 text-accent shrink-0" />
            <span>Giao đề kiểm tra cho lớp {classroomName}</span>
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="p-1.5 rounded-lg text-ink-muted hover:text-ink hover:bg-subtle transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleAssignExam} className="space-y-4">
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-ink">
              Chọn đề kiểm tra từ ngân hàng đề thi *
            </label>
            <select
              value={selectedExamId}
              onChange={(e) => {
                const exId = e.target.value;
                setSelectedExamId(exId);
                const found = availableExams.find((x) => x.id === exId);
                if (found) setAssignTitle(found.title);
              }}
              className="w-full h-10 px-3 rounded-xl bg-surface border border-line-strong text-sm text-ink focus:border-accent focus:outline-none transition-colors"
            >
              {availableExams.map((ex) => {
                const dateStr = ex.createdAt
                  ? new Date(ex.createdAt).toLocaleDateString("vi-VN", {
                      day: "2-digit",
                      month: "2-digit",
                      hour: "2-digit",
                      minute: "2-digit",
                    })
                  : "";
                const tag = ex.isAiGenerated ? "[AI]" : "[Gốc]";
                return (
                  <option key={ex.id} value={ex.id}>
                    {tag} [{ex.code}] {ex.title} {dateStr ? `· ${dateStr}` : ""}{" "}
                    ({ex.questionCount || 28} câu - {ex.durationMinutes}p)
                  </option>
                );
              })}
            </select>

            {selectedExam && (
              <div className="p-3.5 rounded-xl bg-subtle border border-line text-xs text-ink-secondary space-y-1">
                <div className="flex items-center justify-between gap-2 text-accent-ink font-semibold">
                  <span className="font-code">Mã đề: {selectedExam.code}</span>
                  <span className="inline-flex items-center gap-1">
                    {selectedExam.isAiGenerated ? (
                      <>
                        <Bot className="w-3.5 h-3.5 shrink-0" />
                        <span>Tạo bằng AI</span>
                      </>
                    ) : (
                      <>
                        <FileText className="w-3.5 h-3.5 shrink-0" />
                        <span>Đề tự tải lên / hệ thống</span>
                      </>
                    )}
                  </span>
                </div>
                <div className="text-ink font-semibold line-clamp-1">
                  {selectedExam.title}
                </div>
                <div className="text-ink-muted flex items-center justify-between flex-wrap gap-1 tabular-nums">
                  <span>
                    Khối {selectedExam.grade} ·{" "}
                    {selectedExam.questionCount || 28} câu (
                    {selectedExam.durationMinutes} phút)
                  </span>
                  {selectedExam.createdAt && (
                    <span>
                      Khởi tạo:{" "}
                      {new Date(selectedExam.createdAt).toLocaleString(
                        "vi-VN",
                        {
                          hour: "2-digit",
                          minute: "2-digit",
                          day: "2-digit",
                          month: "2-digit",
                          year: "numeric",
                        }
                      )}
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-ink">
              Tiêu đề bài kiểm tra giao cho lớp *
            </label>
            <input
              type="text"
              required
              value={assignTitle}
              onChange={(e) => setAssignTitle(e.target.value)}
              placeholder="VD: Bài kiểm tra định kỳ lần 1 - Khối 12"
              className="w-full h-10 px-3.5 rounded-xl bg-surface border border-line-strong text-sm text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none transition-colors"
            />
          </div>

          <div className="space-y-2.5 p-4 rounded-xl bg-subtle border border-line">
            <div className="flex flex-wrap items-center justify-between gap-1">
              <label className="text-sm font-medium text-ink flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-accent shrink-0" />
                <span>Hạn chót nộp bài *</span>
              </label>
              <span className="text-xs font-semibold text-accent-ink tabular-nums">
                {assignDueDate
                  ? new Date(assignDueDate).toLocaleString("vi-VN", {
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
                value={assignDueDate}
                onChange={(e) => setAssignDueDate(e.target.value)}
                onClick={(e) => openNativeDatePicker(e.currentTarget)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-line-strong text-sm text-ink focus:border-accent focus:outline-none cursor-pointer pr-10 tabular-nums transition-colors"
              />
              <button
                type="button"
                onClick={(e) => {
                  const input = e.currentTarget
                    .previousElementSibling as HTMLInputElement | null;
                  openNativeDatePicker(input);
                }}
                aria-label="Mở lịch chọn ngày giờ"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-ink-muted hover:text-accent cursor-pointer transition-colors"
                title="Nhấp để mở lịch chọn ngày giờ"
              >
                <Calendar className="w-4 h-4" />
              </button>
            </div>

            {/* Quick Presets */}
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <span className="text-ink-muted text-xs mr-0.5">Chọn nhanh:</span>
              {DUE_DATE_PRESETS.map((preset) => (
                <button
                  key={preset.days}
                  type="button"
                  onClick={() =>
                    setAssignDueDate(getOffsetEndOfDayString(preset.days))
                  }
                  className="px-2.5 py-1 rounded-lg bg-surface hover:bg-accent-soft border border-line-strong hover:border-accent/30 text-ink-secondary hover:text-accent-ink text-xs font-medium cursor-pointer transition-colors"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-ink">
              Dặn dò học sinh khi làm bài
            </label>
            <textarea
              rows={3}
              value={assignInstructions}
              onChange={(e) => setAssignInstructions(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-line-strong text-sm text-ink focus:border-accent focus:outline-none transition-colors"
            />
          </div>

          {/* Số lần làm bài cho phép & Quy tắc tính điểm */}
          <div className="space-y-2.5 p-4 rounded-xl bg-subtle border border-line">
            <div className="flex flex-wrap items-center justify-between gap-1">
              <label className="text-sm font-medium text-ink">
                Số lần làm bài cho phép *
              </label>
              <span className="text-xs font-semibold text-accent-ink tabular-nums">
                {assignMaxAttempts === 1
                  ? "1 lần duy nhất (Khóa sau khi nộp)"
                  : assignMaxAttempts === 0
                    ? "Không giới hạn số lần"
                    : `Tối đa ${assignMaxAttempts} lượt thi`}
              </span>
            </div>
            <select
              value={assignMaxAttempts}
              onChange={(e) => setAssignMaxAttempts(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-xl bg-surface border border-line-strong text-sm text-ink focus:border-accent focus:outline-none cursor-pointer transition-colors"
            >
              <option value={1}>
                1 lần duy nhất (Thi chính thức — Khóa làm lại)
              </option>
              <option value={2}>
                2 lần (Được làm lại 1 lần để cải thiện điểm)
              </option>
              <option value={3}>3 lần (Tối đa 3 lượt làm bài)</option>
              <option value={0}>
                Không giới hạn (Luyện tập / Ôn tập tự do)
              </option>
            </select>
            <div className="pt-1 space-y-1">
              <label className="text-xs font-medium text-ink-secondary block">
                Quy tắc tính điểm vào sổ điểm:
              </label>
              <select
                value={assignGradingMethod}
                onChange={(e) =>
                  setAssignGradingMethod(e.target.value as GradingMethod)
                }
                className="w-full px-3 py-2 rounded-xl bg-surface border border-line-strong text-sm text-ink focus:border-accent focus:outline-none cursor-pointer transition-colors"
              >
                <option value="HIGHEST">Lấy điểm cao nhất</option>
                <option value="LATEST">Lấy điểm lần nộp gần nhất</option>
              </select>
            </div>
          </div>

          <div className="space-y-2.5 text-sm text-ink-secondary pt-1">
            <label className="flex items-start gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={allowLate}
                onChange={(e) => setAllowLate(e.target.checked)}
                className="mt-0.5 rounded border-line-strong text-accent focus:ring-accent"
              />
              <span>
                Cho phép nộp bài sau hạn chót (hệ thống sẽ đánh dấu nộp muộn)
              </span>
            </label>
            <label className="flex items-start gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={showAnswers}
                onChange={(e) => setShowAnswers(e.target.checked)}
                className="mt-0.5 rounded border-line-strong text-accent focus:ring-accent"
              />
              <span>
                Cho phép học sinh xem lời giải chi tiết &amp; bẫy sai ngay sau
                khi nộp
              </span>
            </label>
          </div>

          <div className="flex justify-end gap-2.5 pt-3 border-t border-line">
            <button
              type="button"
              onClick={onClose}
              className="btn-secondary text-sm"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={assigning}
              className="btn-primary text-sm"
            >
              {assigning ? "Đang giao..." : "Xác nhận giao đề"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
