"use client";

import React, { useState } from "react";
import { Plus } from "lucide-react";
import { extractErrorMessage, TextbookSeries } from "./types";

interface CreateClassroomFormProps {
  onClose: () => void;
  onCreated: (classroomId: string, toastMessage: string) => Promise<void> | void;
  onError: (message: string) => void;
}

export function CreateClassroomForm({
  onClose,
  onCreated,
  onError,
}: CreateClassroomFormProps) {
  const [newClassName, setNewClassName] = useState("");
  const [newClassGrade, setNewClassGrade] = useState<number>(12);
  const [newClassSeries, setNewClassSeries] = useState<TextbookSeries>("KNTT");
  const [newClassDesc, setNewClassDesc] = useState("");
  const [creatingClass, setCreatingClass] = useState(false);

  const handleCreateClassroom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newClassName.trim()) return;
    setCreatingClass(true);
    try {
      const res = await fetch("/api/classrooms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newClassName.trim(),
          grade: newClassGrade,
          textbookSeries: newClassSeries,
          description: newClassDesc.trim(),
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        error?: string;
        message?: string;
        classroom?: { id: string; classCode: string };
      };
      if (json.ok && json.classroom) {
        const msg = json.message || `Đã tạo lớp học mã ${json.classroom.classCode}`;
        setNewClassName("");
        setNewClassDesc("");
        await onCreated(json.classroom.id, msg);
      } else {
        onError(json.error || "Không thể tạo lớp học.");
      }
    } catch (err: unknown) {
      onError(extractErrorMessage(err, "Lỗi kết nối máy chủ khi tạo lớp học."));
    } finally {
      setCreatingClass(false);
    }
  };

  return (
    <form
      onSubmit={handleCreateClassroom}
      className="p-6 rounded-2xl bg-slate-900/95 border border-[#00F5D4]/40 space-y-4 animate-in fade-in duration-150"
    >
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-bold text-white flex items-center gap-2">
          <Plus className="w-4 h-4 text-[#00F5D4] shrink-0" />
          Khởi Tạo Lớp Học Trực Tuyến Mới (Tự động sinh mã lớp 6 ký tự)
        </h3>
        <button
          type="button"
          onClick={onClose}
          className="text-xs text-slate-400 hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
        >
          Thu gọn
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
        <div className="md:col-span-1 space-y-1.5">
          <label className="block text-xs font-semibold text-slate-300">Tên lớp học *</label>
          <input
            type="text"
            required
            value={newClassName}
            onChange={(e) => setNewClassName(e.target.value)}
            placeholder="VD: Hóa 12A2 - Luyện đề THPT 2025"
            className="w-full h-10 px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:border-[#00F5D4] focus:outline-none"
          />
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-semibold text-slate-300">Khối lớp (GDPT 2018)</label>
          <select
            value={newClassGrade}
            onChange={(e) => setNewClassGrade(Number(e.target.value))}
            className="w-full h-10 px-3.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:border-[#00F5D4] focus:outline-none"
          >
            <option value={12}>Khối 12 — Luyện thi Tốt nghiệp THPT</option>
            <option value={11}>Khối 11 — Hóa học Hữu cơ &amp; Cân bằng</option>
            <option value={10}>Khối 10 — Cấu tạo Nguyên tử &amp; Enthalpy</option>
          </select>
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-semibold text-slate-300">Bộ sách giáo khoa</label>
          <select
            value={newClassSeries}
            onChange={(e) => setNewClassSeries(e.target.value as TextbookSeries)}
            className="w-full h-10 px-3.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:border-[#00F5D4] focus:outline-none"
          >
            <option value="KNTT">Kết nối tri thức với cuộc sống (KNTT)</option>
            <option value="CTST">Chân trời sáng tạo (CTST)</option>
            <option value="CD">Cánh diều (CD)</option>
          </select>
        </div>
      </div>

      <div className="space-y-1.5">
        <label className="block text-xs font-semibold text-slate-300">Mô tả &amp; Mục tiêu lớp học</label>
        <textarea
          rows={2}
          value={newClassDesc}
          onChange={(e) => setNewClassDesc(e.target.value)}
          placeholder="Mô tả trọng tâm ôn tập, lịch kiểm tra định kỳ và hướng dẫn cho học sinh..."
          className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:border-[#00F5D4] focus:outline-none"
        />
      </div>

      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-semibold hover:bg-slate-700 cursor-pointer"
        >
          Hủy
        </button>
        <button
          type="submit"
          disabled={creatingClass}
          className="px-5 py-2 rounded-xl bg-[#00F5D4] text-slate-950 text-xs font-bold hover:brightness-110 transition cursor-pointer disabled:opacity-50"
        >
          {creatingClass ? "Đang tạo lớp..." : "Xác Nhận Tạo Lớp Học"}
        </button>
      </div>
    </form>
  );
}
