"use client";

import React, { useEffect, useState } from "react";
import { Calendar, FileCheck2 } from "lucide-react";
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
  { days: 3, label: "+3 Ngày" },
  { days: 7, label: "+7 Ngày (1 tuần)" },
  { days: 14, label: "+14 Ngày (2 tuần)" },
  { days: 30, label: "+1 Tháng" },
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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="max-w-lg w-full p-6 sm:p-7 rounded-3xl bg-slate-900 border border-[#00F5D4]/40 shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <h3 className="text-base font-black text-white flex items-center gap-2">
            <FileCheck2 className="w-5 h-5 text-[#00F5D4]" />
            Giao Đề Kiểm Tra Cho Lớp {classroomName}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-white text-sm cursor-pointer"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleAssignExam} className="space-y-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-300">
              Chọn đề kiểm tra từ Ngân hàng đề thi *
            </label>
            <select
              value={selectedExamId}
              onChange={(e) => {
                const exId = e.target.value;
                setSelectedExamId(exId);
                const found = availableExams.find((x) => x.id === exId);
                if (found) setAssignTitle(found.title);
              }}
              className="w-full h-10 px-3 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:border-[#00F5D4] focus:outline-none"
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
                    {tag} [{ex.code}] {ex.title} {dateStr ? `• ${dateStr}` : ""} (
                    {ex.questionCount || 28} câu - {ex.durationMinutes}p)
                  </option>
                );
              })}
            </select>

            {selectedExam && (
              <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 text-[11px] text-slate-300 space-y-1">
                <div className="flex items-center justify-between text-[#00F5D4] font-bold">
                  <span>Mã đề: {selectedExam.code}</span>
                  <span>
                    {selectedExam.isAiGenerated
                      ? "🤖 Tạo bằng AI"
                      : "📄 Đề tự tải lên / Hệ thống"}
                  </span>
                </div>
                <div className="text-white font-semibold line-clamp-1">
                  {selectedExam.title}
                </div>
                <div className="text-slate-400 flex items-center justify-between text-[10px]">
                  <span>
                    Khối {selectedExam.grade} • {selectedExam.questionCount || 28} câu (
                    {selectedExam.durationMinutes} phút)
                  </span>
                  {selectedExam.createdAt && (
                    <span>
                      Khởi tạo:{" "}
                      {new Date(selectedExam.createdAt).toLocaleString("vi-VN", {
                        hour: "2-digit",
                        minute: "2-digit",
                        day: "2-digit",
                        month: "2-digit",
                        year: "numeric",
                      })}
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-300">
              Tiêu đề bài kiểm tra giao cho lớp *
            </label>
            <input
              type="text"
              required
              value={assignTitle}
              onChange={(e) => setAssignTitle(e.target.value)}
              placeholder="VD: Bài kiểm tra định kỳ lần 1 - Khối 12"
              className="w-full h-10 px-3.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:border-[#00F5D4] focus:outline-none"
            />
          </div>

          <div className="space-y-2 p-3 rounded-2xl bg-slate-900/80 border border-slate-800">
            <div className="flex flex-wrap items-center justify-between gap-1">
              <label className="text-xs font-bold text-slate-200 flex flex-wrap items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-[#00F5D4] shrink-0" />
                <span>Hạn chót nộp bài (Due Date) *</span>
              </label>
              <span className="text-[11px] font-mono text-[#00F5D4] font-bold">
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
                style={{ colorScheme: "dark" }}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white focus:border-[#00F5D4] focus:outline-none cursor-pointer pr-10 font-mono hover:border-slate-500 transition"
              />
              <button
                type="button"
                onClick={(e) => {
                  const input = e.currentTarget
                    .previousElementSibling as HTMLInputElement | null;
                  openNativeDatePicker(input);
                }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-[#00F5D4] cursor-pointer"
                title="Nhấp để mở lịch chọn ngày giờ"
              >
                <Calendar className="w-4 h-4" />
              </button>
            </div>

            {/* Quick Presets */}
            <div className="flex flex-wrap items-center gap-1.5 pt-1 text-[11px]">
              <span className="text-slate-400 text-[10px] mr-0.5">Chọn nhanh:</span>
              {DUE_DATE_PRESETS.map((preset) => (
                <button
                  key={preset.days}
                  type="button"
                  onClick={() =>
                    setAssignDueDate(getOffsetEndOfDayString(preset.days))
                  }
                  className="px-2 py-0.5 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-[#00F5D4] text-[10px] font-bold cursor-pointer transition"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-300">
              Dặn dò học sinh khi làm bài
            </label>
            <textarea
              rows={3}
              value={assignInstructions}
              onChange={(e) => setAssignInstructions(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:border-[#00F5D4] focus:outline-none"
            />
          </div>

          {/* Số lần làm bài cho phép & Quy tắc tính điểm */}
          <div className="space-y-2 p-3.5 rounded-2xl bg-slate-950 border border-slate-800">
            <div className="flex flex-wrap items-center justify-between gap-1">
              <label className="text-xs font-bold text-slate-200 flex flex-wrap items-center gap-1.5">
                <span>Số lần làm bài cho phép *</span>
              </label>
              <span className="text-[11px] font-mono text-[#00F5D4] font-bold">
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
              className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white focus:border-[#00F5D4] focus:outline-none cursor-pointer"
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
              <label className="text-[11px] font-semibold text-slate-300 block">
                Quy tắc tính điểm vào Sổ điểm:
              </label>
              <select
                value={assignGradingMethod}
                onChange={(e) =>
                  setAssignGradingMethod(e.target.value as GradingMethod)
                }
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white focus:border-[#00F5D4] focus:outline-none cursor-pointer"
              >
                <option value="HIGHEST">Lấy điểm cao nhất (HIGHEST)</option>
                <option value="LATEST">
                  Lấy điểm lần nộp gần nhất (LATEST)
                </option>
              </select>
            </div>
          </div>

          <div className="space-y-2 text-xs text-slate-300 pt-1">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={allowLate}
                onChange={(e) => setAllowLate(e.target.checked)}
                className="rounded border-slate-700"
              />
              <span>
                Cho phép nộp bài sau hạn chót (hệ thống sẽ đánh dấu nộp muộn)
              </span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={showAnswers}
                onChange={(e) => setShowAnswers(e.target.checked)}
                className="rounded border-slate-700"
              />
              <span>
                Cho phép học sinh xem lời giải chi tiết &amp; bẫy sai ngay sau khi
                nộp
              </span>
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-semibold hover:bg-slate-700 cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={assigning}
              className="px-5 py-2 rounded-xl bg-[#00F5D4] text-slate-950 font-bold text-xs hover:brightness-110 transition cursor-pointer disabled:opacity-50"
            >
              {assigning ? "Đang giao..." : "Xác Nhận Giao Đề"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
