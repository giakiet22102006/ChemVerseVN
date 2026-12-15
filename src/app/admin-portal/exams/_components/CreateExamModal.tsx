"use client";

import React from "react";
import { X } from "lucide-react";
import type { CreateExamFormState } from "./types";

const FIELD_CLASS =
  "h-10 w-full px-3 rounded-xl bg-surface border border-line-strong text-sm text-ink placeholder:text-ink-muted focus:outline-none focus:border-accent transition-colors";

interface CreateExamModalProps {
  createForm: CreateExamFormState;
  setCreateForm: React.Dispatch<React.SetStateAction<CreateExamFormState>>;
  onSubmit: (e: React.FormEvent) => void;
  onClose: () => void;
}

export function CreateExamModal({
  createForm,
  setCreateForm,
  onSubmit,
  onClose,
}: CreateExamModalProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/40">
      <div
        role="dialog"
        aria-modal="true"
        className="max-w-md w-full max-h-[90dvh] overflow-y-auto bg-surface border border-line rounded-3xl p-6 shadow-sm space-y-5"
      >
        <div className="flex items-center justify-between gap-3 border-b border-line pb-4">
          <h3 className="font-display text-base font-bold text-ink">Khởi tạo đề thi mới</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng cửa sổ"
            className="p-2 rounded-xl hover:bg-subtle text-ink-muted hover:text-ink shrink-0 cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={onSubmit} className="space-y-4 text-sm">
          <div className="space-y-1.5">
            <label htmlFor="create-exam-code" className="block text-xs font-medium text-ink">
              Mã đề thi
            </label>
            <input
              id="create-exam-code"
              type="text"
              placeholder="VD: THPT2025-HOA-003"
              value={createForm.code}
              onChange={(e) => setCreateForm({ ...createForm, code: e.target.value })}
              className={`${FIELD_CLASS} font-code`}
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="create-exam-title" className="block text-xs font-medium text-ink">
              Tiêu đề đề thi
            </label>
            <input
              id="create-exam-title"
              type="text"
              required
              placeholder="VD: Đề thi Khảo sát Hóa học THPT Quốc gia 2025"
              value={createForm.title}
              onChange={(e) => setCreateForm({ ...createForm, title: e.target.value })}
              className={FIELD_CLASS}
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="create-exam-desc" className="block text-xs font-medium text-ink">
              Mô tả cấu trúc
            </label>
            <textarea
              id="create-exam-desc"
              rows={2}
              placeholder="Mô tả ma trận đề thi..."
              value={createForm.description}
              onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-surface border border-line-strong text-sm text-ink placeholder:text-ink-muted focus:outline-none focus:border-accent transition-colors"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label htmlFor="create-exam-grade" className="block text-xs font-medium text-ink">
                Khối lớp
              </label>
              <select
                id="create-exam-grade"
                value={createForm.grade}
                onChange={(e) => setCreateForm({ ...createForm, grade: Number(e.target.value) })}
                className={FIELD_CLASS}
              >
                <option value={10}>Lớp 10</option>
                <option value={11}>Lớp 11</option>
                <option value={12}>Lớp 12</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="create-exam-duration" className="block text-xs font-medium text-ink">
                Thời gian (phút)
              </label>
              <input
                id="create-exam-duration"
                type="number"
                value={createForm.durationMinutes}
                onChange={(e) =>
                  setCreateForm({ ...createForm, durationMinutes: Number(e.target.value) })
                }
                className={`${FIELD_CLASS} tabular-nums`}
              />
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-warning-soft border border-warning/25 text-xs text-warning-ink leading-relaxed">
            Đề thi mới sẽ được tạo ở trạng thái <strong>Bản nháp (Chờ duyệt)</strong>. Sau khi tạo,
            bấm <strong>&quot;Soạn câu hỏi ngay&quot;</strong> để thêm câu hỏi trước khi công khai
            cho học sinh.
          </div>

          <div className="pt-2 border-t border-line flex items-center justify-end gap-2.5">
            <button type="button" onClick={onClose} className="btn-secondary text-sm">
              Hủy
            </button>
            <button type="submit" className="btn-primary text-sm">
              Tạo đề thi
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
