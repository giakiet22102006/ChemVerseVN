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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 animate-fadeIn">
          <div className="w-full max-w-md p-6 rounded-3xl bg-slate-900 border border-[#00F5D4]/40 shadow-2xl space-y-5">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="font-bold text-white text-base flex items-center gap-2">
                <Pencil className="w-4 h-4 text-[#00F5D4]" />
                Đổi Tên &amp; Ghi Chú Đề Thi
              </h3>
              <button
                type="button"
                onClick={() => onChangeEditingExam(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div>
                <label className="text-slate-300 font-bold block mb-1.5">
                  Tiêu đề đề thi mới *
                </label>
                <input
                  type="text"
                  value={editingExam.title}
                  onChange={(e) =>
                    onChangeEditingExam({ ...editingExam, title: e.target.value })
                  }
                  placeholder="VD: Đề kiểm tra 15 phút Ester - Lớp 12A1"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white focus:outline-none focus:border-[#00F5D4]"
                  autoFocus
                />
              </div>

              <div>
                <label className="text-slate-300 font-bold block mb-1.5">
                  Mô tả / Ghi chú (Tùy chọn)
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
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white focus:outline-none focus:border-[#00F5D4] resize-none"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => onChangeEditingExam(null)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                disabled={renameLoading || !editingExam.title.trim()}
                onClick={onSaveRename}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-[#00F5D4] hover:bg-[#00F5D4]/90 text-slate-950 transition flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
              >
                {renameLoading && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                <span>Lưu thay đổi</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {renameToast && (
        <div className="fixed bottom-20 right-6 z-50 px-4 py-2.5 rounded-2xl bg-emerald-500 text-slate-950 font-bold text-xs shadow-xl flex items-center gap-2 animate-fadeIn">
          <CheckCircle2 className="w-4 h-4 text-slate-950 shrink-0" />
          <span>{renameToast}</span>
        </div>
      )}
    </>
  );
}
