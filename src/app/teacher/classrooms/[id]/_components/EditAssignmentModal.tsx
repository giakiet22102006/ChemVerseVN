"use client";

import React, { useState } from "react";
import { Calendar, Clock, X } from "lucide-react";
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
  { days: 3, label: "+3 ngày" },
  { days: 7, label: "+7 ngày (1 tuần)" },
  { days: 14, label: "+14 ngày (2 tuần)" },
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
        showToast("Đã cập nhật hạn nộp bài kiểm tra thành công.");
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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/40 backdrop-blur-sm animate-panel-in">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="edit-assignment-modal-title"
        className="max-w-md w-full p-6 rounded-2xl bg-surface border border-line shadow-lg space-y-4"
      >
        <div className="flex items-center justify-between pb-3.5 border-b border-line">
          <div className="flex items-center gap-2 text-accent">
            <Clock className="w-5 h-5 shrink-0" />
            <h3
              id="edit-assignment-modal-title"
              className="font-display text-lg font-bold text-ink"
            >
              Gia hạn / sửa thiết lập bài giao
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="p-1.5 rounded-lg text-ink-muted hover:text-ink hover:bg-subtle transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleUpdateDueDate} className="space-y-4">
          <div>
            <span className="text-xs text-ink-muted block mb-0.5">
              Bài kiểm tra
            </span>
            <div className="text-sm font-semibold text-ink">
              {assignment.title}
            </div>
          </div>

          <div className="space-y-2.5 p-4 rounded-xl bg-subtle border border-line">
            <div className="flex flex-wrap items-center justify-between gap-1">
              <label className="text-sm font-medium text-ink flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-accent shrink-0" />
                <span>Hạn nộp mới *</span>
              </label>
              <span className="text-xs font-semibold text-accent-ink tabular-nums">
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
                title="Mở lịch chọn ngày giờ"
              >
                <Calendar className="w-4 h-4" />
              </button>
            </div>

            {/* Quick Presets */}
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <span className="text-ink-muted text-xs mr-0.5">Gợi ý nhanh:</span>
              {EDIT_DUE_PRESETS.map((preset) => (
                <button
                  key={preset.days}
                  type="button"
                  onClick={() =>
                    setNewDueDate(getOffsetEndOfDayString(preset.days))
                  }
                  className="px-2.5 py-1 rounded-lg bg-surface hover:bg-accent-soft border border-line-strong hover:border-accent/30 text-ink-secondary hover:text-accent-ink text-xs font-medium cursor-pointer transition-colors"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          {/* Cấu hình số lần làm bài */}
          <div className="space-y-2 p-4 rounded-xl bg-subtle border border-line">
            <label className="text-sm font-medium text-ink block">
              Số lần làm bài cho phép
            </label>
            <select
              value={editMaxAttempts}
              onChange={(e) => setEditMaxAttempts(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-xl bg-surface border border-line-strong text-sm text-ink focus:border-accent focus:outline-none cursor-pointer transition-colors"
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
              <label className="text-xs font-medium text-ink-secondary block">
                Cách tính điểm vào sổ điểm:
              </label>
              <select
                value={editGradingMethod}
                onChange={(e) =>
                  setEditGradingMethod(e.target.value as GradingMethod)
                }
                className="w-full px-3 py-2 rounded-xl bg-surface border border-line-strong text-sm text-ink focus:border-accent focus:outline-none cursor-pointer transition-colors"
              >
                <option value="HIGHEST">Lấy điểm cao nhất</option>
                <option value="LATEST">Lấy điểm lần nộp cuối</option>
              </select>
            </div>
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
              disabled={savingDueDate}
              className="btn-primary text-sm"
            >
              {savingDueDate ? "Đang lưu..." : "Lưu thiết lập"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
