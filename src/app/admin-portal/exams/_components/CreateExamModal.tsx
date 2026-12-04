"use client";

import React from "react";
import { X } from "lucide-react";
import type { CreateExamFormState } from "./types";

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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in">
      <div className="max-w-md w-full max-h-[90dvh] overflow-y-auto bg-[#0D1322] border border-slate-700 rounded-3xl p-6 shadow-2xl space-y-4">
        <div className="flex items-center justify-between gap-3 border-b border-slate-800 pb-3">
          <h3 className="text-base font-black text-white">Khởi Tạo Đề Thi Mới</h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl hover:bg-slate-800 text-slate-400 hover:text-white shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={onSubmit} className="space-y-3.5 text-xs">
          <div>
            <label className="block text-slate-300 font-semibold mb-1">Mã đề thi:</label>
            <input
              type="text"
              placeholder="VD: THPT2025-HOA-003"
              value={createForm.code}
              onChange={(e) => setCreateForm({ ...createForm, code: e.target.value })}
              className="h-10 w-full px-3 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono focus:outline-none focus:border-[#00F5D4]"
            />
          </div>

          <div>
            <label className="block text-slate-300 font-semibold mb-1">Tiêu đề đề thi:</label>
            <input
              type="text"
              required
              placeholder="VD: Đề thi Khảo sát Hóa học THPT Quốc gia 2025"
              value={createForm.title}
              onChange={(e) => setCreateForm({ ...createForm, title: e.target.value })}
              className="h-10 w-full px-3 rounded-xl bg-slate-950 border border-slate-700 text-white focus:outline-none focus:border-[#00F5D4]"
            />
          </div>

          <div>
            <label className="block text-slate-300 font-semibold mb-1">Mô tả cấu trúc:</label>
            <textarea
              rows={2}
              placeholder="Mô tả ma trận đề thi..."
              value={createForm.description}
              onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white focus:outline-none focus:border-[#00F5D4]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Khối lớp:</label>
              <select
                value={createForm.grade}
                onChange={(e) => setCreateForm({ ...createForm, grade: Number(e.target.value) })}
                className="h-10 w-full px-3 rounded-xl bg-slate-950 border border-slate-700 text-white focus:outline-none focus:border-[#00F5D4]"
              >
                <option value={10}>Lớp 10</option>
                <option value={11}>Lớp 11</option>
                <option value={12}>Lớp 12</option>
              </select>
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">Thời gian (phút):</label>
              <input
                type="number"
                value={createForm.durationMinutes}
                onChange={(e) =>
                  setCreateForm({ ...createForm, durationMinutes: Number(e.target.value) })
                }
                className="h-10 w-full px-3 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono focus:outline-none focus:border-[#00F5D4]"
              />
            </div>
          </div>

          <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-[11px] text-amber-200 leading-relaxed">
            Đề thi mới sẽ được tạo ở trạng thái <strong>Bản nháp (Chờ duyệt)</strong>. Sau khi tạo, bấm <strong>&quot;Soạn Câu Hỏi Ngay&quot;</strong> để thêm câu hỏi trước khi công khai cho học sinh.
          </div>

          <div className="pt-2 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-[#00F5D4] hover:brightness-110 text-slate-950 font-black shadow-lg shadow-[#00F5D4]/20 cursor-pointer"
            >
              Tạo Đề Thi
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
