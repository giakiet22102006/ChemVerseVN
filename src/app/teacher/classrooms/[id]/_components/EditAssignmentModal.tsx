"use client";

import React, { useState } from "react";
import { Calendar, Clock } from "lucide-react";
import type { ClassroomAssignment, GradingMethod, ToastState } from "../_types";
import {
  getErrorMessage,
  getLocalDateTimeString,
  getOffsetEndOfDayString,
  openNativeDatePicker,
} from "../_utils";

interface EditAssignmentModalProps {
  classroomId: string;
  assignment: ClassroomAssignment;
  onClose: () => void;
  onUpdated: () => Promise<void>;
  showToast: (message: string, tone?: ToastState["tone"]) => void;
}

const EDIT_DUE_PRESETS = [
  { days: 3, label: "+3 Ngày" },
  { days: 7, label: "+7 Ngày (1 tuần)" },
  { days: 14, label: "+14 Ngày (2 tuần)" },
];

export function EditAssignmentModal({
  classroomId,
  assignment,
  onClose,
  onUpdated,
  showToast,
}: EditAssignmentModalProps) {
  const [newDueDate, setNewDueDate] = useState(() =>
    getLocalDateTimeString(new Date(assignment.dueDate))
  );
  const [editMaxAttempts, setEditMaxAttempts] = useState<number>(
    assignment.maxAttempts ?? 1
  );
  const [editGradingMethod, setEditGradingMethod] = useState<GradingMethod>(
    assignment.gradingMethod === "LATEST" ? "LATEST" : "HIGHEST"
  );
  const [savingDueDate, setSavingDueDate] = useState(false);

  const handleUpdateDueDate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDueDate) return;
    setSavingDueDate(true);
    try {
      const res = await fetch(`/api/classrooms/${classroomId}/assignments`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          assignmentId: assignment.id,
          dueDate: new Date(newDueDate).toISOString(),
          maxAttempts: Number(editMaxAttempts),
          gradingMethod: editGradingMethod,
        }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (json.ok) {
        showToast("Đã cập nhật hạn nộp bài kiểm tra thành công!");
        onClose();
        await onUpdated();
      } else {
        showToast(json.error || "Không thể cập nhật hạn nộp.", "error");
      }
    } catch (err: unknown) {
      showToast(
        getErrorMessage(err, "Lỗi kết nối khi cập nhật hạn nộp."),
        "error"
      );
    } finally {
      setSavingDueDate(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="max-w-md w-full p-6 rounded-3xl bg-slate-900 border border-[#00F5D4]/40 shadow-2xl space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2 text-[#00F5D4]">
            <Clock className="w-5 h-5" />
            <h3 className="text-base font-bold text-white">
              Gia Hạn / Sửa Hạn Nộp Bài
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-white cursor-pointer text-sm"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleUpdateDueDate} className="space-y-4">
          <div>
            <span className="text-xs text-slate-400 block mb-0.5">
              Bài kiểm tra:
            </span>
            <div className="text-xs font-bold text-white">{assignment.title}</div>
          </div>

          <div className="space-y-2 p-3 rounded-2xl bg-slate-950 border border-slate-800">
            <div className="flex flex-wrap items-center justify-between gap-1">
              <label className="text-xs font-bold text-slate-200 flex flex-wrap items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-[#00F5D4] shrink-0" />
                <span>Hạn nộp mới *</span>
              </label>
              <span className="text-[11px] font-mono text-[#00F5D4] font-bold">
                {newDueDate
                  ? new Date(newDueDate).toLocaleString("vi-VN", {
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
                value={newDueDate}
                onChange={(e) => setNewDueDate(e.target.value)}
                onClick={(e) => openNativeDatePicker(e.currentTarget)}
                style={{ colorScheme: "dark" }}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white focus:border-[#00F5D4] focus:outline-none cursor-pointer pr-10 font-mono hover:border-slate-500 transition"
              />
              <button
                type="button"
                onClick={(e) => {
                  const input = e.currentTarget
                    .previousElementSibling as HTMLInputElement | null;
                  openNativeDatePicker(input);
                }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-[#00F5D4] cursor-pointer"
                title="Mở lịch chọn ngày giờ"
              >
                <Calendar className="w-4 h-4" />
              </button>
            </div>

            {/* Quick Presets */}
            <div className="flex flex-wrap items-center gap-1.5 pt-1 text-[11px]">
              <span className="text-slate-400 text-[10px] mr-0.5">
                Gợi ý nhanh:
              </span>
              {EDIT_DUE_PRESETS.map((preset) => (
                <button
                  key={preset.days}
                  type="button"
                  onClick={() =>
                    setNewDueDate(getOffsetEndOfDayString(preset.days))
                  }
                  className="px-2 py-0.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-[#00F5D4] text-[10px] font-bold cursor-pointer transition"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          {/* Cấu hình số lần làm bài */}
          <div className="space-y-1.5 p-3 rounded-2xl bg-slate-950 border border-slate-800">
            <label className="text-xs font-bold text-slate-200 block">
              Số lần làm bài cho phép:
            </label>
            <select
              value={editMaxAttempts}
              onChange={(e) => setEditMaxAttempts(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white focus:border-[#00F5D4] focus:outline-none cursor-pointer"
            >
              <option value={1}>
                1 lần duy nhất (Thi chính thức — Khóa làm lại)
              </option>
              <option value={2}>
                2 lần (Được làm lại 1 lần để cải thiện điểm)
              </option>
              <option value={3}>3 lần (Tối đa 3 lượt làm bài)</option>
              <option value={0}>Không giới hạn (Luyện tập tự do)</option>
            </select>
            <div className="pt-1 space-y-1">
              <label className="text-[11px] font-semibold text-slate-300 block">
                Cách tính điểm vào Sổ điểm:
              </label>
              <select
                value={editGradingMethod}
                onChange={(e) =>
                  setEditGradingMethod(e.target.value as GradingMethod)
                }
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white focus:border-[#00F5D4] focus:outline-none cursor-pointer"
              >
                <option value="HIGHEST">Lấy điểm cao nhất (HIGHEST)</option>
                <option value="LATEST">Lấy điểm lần nộp cuối (LATEST)</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-semibold hover:bg-slate-700 cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={savingDueDate}
              className="px-5 py-2 rounded-xl bg-[#00F5D4] text-slate-950 font-bold text-xs hover:brightness-110 transition cursor-pointer disabled:opacity-50"
            >
              {savingDueDate ? "Đang lưu..." : "Lưu Thiết Lập"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
