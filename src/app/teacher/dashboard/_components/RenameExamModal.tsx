"use client";

import React from "react";
import { CheckCircle2, Pencil, RefreshCw, X } from "lucide-react";
import { EditingExamState } from "../_types";

interface RenameExamModalProps {
  editingExam: EditingExamState | null;
  renameLoading: boolean;
  renameToast: string | null;
  onChangeEditingExam: (next: EditingExamState | null) => void;
  onSaveRename: () => void;
}

export function RenameExamModal({
  editingExam,
  renameLoading,
  renameToast,
  onChangeEditingExam,
  onSaveRename,
}: RenameExamModalProps) {
  return (
    <>
      {editingExam && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 backdrop-blur-sm p-4 animate-panel-in">
          <div className="w-full max-w-md p-6 rounded-2xl bg-surface border border-line shadow-sm space-y-5">
            <div className="flex items-center justify-between border-b border-line pb-3">
              <h3 className="font-display font-bold text-ink text-lg flex items-center gap-2">
                <Pencil className="w-4 h-4 text-accent" />
                <span>Đổi tên &amp; ghi chú đề thi</span>
              </h3>
              <button
                type="button"
                onClick={() => onChangeEditingExam(null)}
                className="p-1.5 rounded-lg text-ink-muted hover:text-ink hover:bg-subtle transition-colors cursor-pointer"
                aria-label="Đóng cửa sổ"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-4 text-sm">
              <div>
                <label className="text-ink font-medium block mb-1.5">
                  Tiêu đề đề thi mới *
                </label>
                <input
                  type="text"
                  value={editingExam.title}
                  onChange={(e) =>
                    onChangeEditingExam({ ...editingExam, title: e.target.value })
                  }
                  placeholder="VD: Đề kiểm tra 15 phút Ester - Lớp 12A1"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-line-strong text-ink placeholder:text-ink-muted focus:outline-none focus:border-accent"
                  autoFocus
                />
              </div>

              <div>
                <label className="text-ink font-medium block mb-1.5">
                  Mô tả / ghi chú (tùy chọn)
                </label>
                <textarea
                  rows={2}
                  value={editingExam.description}
                  onChange={(e) =>
                    onChangeEditingExam({
                      ...editingExam,
                      description: e.target.value,
                    })
                  }
                  placeholder="VD: Đề dành riêng cho lớp 12A1 làm trước thứ 6..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-line-strong text-ink placeholder:text-ink-muted focus:outline-none focus:border-accent resize-none"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-line">
              <button
                type="button"
                onClick={() => onChangeEditingExam(null)}
                className="btn-secondary !min-h-10 !py-2 !px-4 !text-sm"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                disabled={renameLoading || !editingExam.title.trim()}
                onClick={onSaveRename}
                className="btn-primary !min-h-10 !py-2 !px-4 !text-sm"
              >
                {renameLoading && <RefreshCw className="w-4 h-4 animate-spin" />}
                <span>Lưu thay đổi</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {renameToast && (
        <div className="fixed bottom-20 right-6 z-50 px-4 py-2.5 rounded-2xl bg-success text-white font-semibold text-sm shadow-sm flex items-center gap-2 animate-panel-in">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{renameToast}</span>
        </div>
      )}
    </>
  );
}
