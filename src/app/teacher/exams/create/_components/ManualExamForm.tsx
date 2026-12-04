"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Pencil, RefreshCw } from "lucide-react";
import { getErrorMessage, type TextbookSeries } from "./types";

export function ManualExamForm() {
  const router = useRouter();
  const [manualTitle, setManualTitle] = useState("");
  const [manualCode, setManualCode] = useState("");
  const [manualGrade, setManualGrade] = useState<number>(12);
  const [manualSeries, setManualSeries] = useState<TextbookSeries>("KNTT");
  const [manualDuration, setManualDuration] = useState<number>(50);
  const [manualDesc, setManualDesc] = useState(
    "Đề kiểm tra Hóa học chuẩn cấu trúc THPT 2025 (GDPT 2018)."
  );
  const [creatingManual, setCreatingManual] = useState(false);
  const [manualError, setManualError] = useState<string | null>(null);

  const handleCreateManualExam = async (e: React.FormEvent) => {
    e.preventDefault();
    setManualError(null);
    if (!manualTitle.trim()) {
      setManualError("Vui lòng nhập tiêu đề đề thi.");
      return;
    }

    setCreatingManual(true);
    try {
      const res = await fetch("/api/teacher/my-exams", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: manualTitle.trim(),
          code: manualCode.trim() || undefined,
          grade: manualGrade,
          textbookSeries: manualSeries,
          durationMinutes: manualDuration,
          description: manualDesc.trim(),
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        error?: string;
        exam?: { id: string };
      };
      if (!res.ok || !json.ok || !json.exam?.id) {
        setManualError(json.error || "Không thể khởi tạo đề thi nháp.");
        return;
      }
      router.push(`/teacher/questions?examId=${json.exam.id}`);
    } catch (err: unknown) {
      setManualError("Lỗi kết nối máy chủ: " + getErrorMessage(err));
    } finally {
      setCreatingManual(false);
    }
  };

  return (
    <section className="lab-glass-card rounded-3xl p-6 sm:p-8 border border-[#00F5D4]/30 max-w-3xl space-y-5">
      <div className="space-y-1">
        <h2 className="text-lg font-black text-white flex items-center gap-2">
          <Pencil className="w-5 h-5 text-[#00F5D4]" />
          <span>Khởi Tạo Khung Đề Thi Thủ Công</span>
        </h2>
        <p className="text-xs text-slate-400">
          Đề thi mới được lưu ở trạng thái Nháp (chưa công khai) và tự động mở Trình Biên Tập Câu Hỏi để thầy/cô thêm từng câu.
        </p>
      </div>

      {manualError && (
        <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/40 text-xs text-rose-200">
          {manualError}
        </div>
      )}

      <form onSubmit={handleCreateManualExam} className="space-y-4 text-xs">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
          <div className="sm:col-span-2 space-y-1.5">
            <label className="font-bold text-slate-300 block">Tiêu đề đề thi *</label>
            <input
              type="text"
              required
              value={manualTitle}
              onChange={(e) => setManualTitle(e.target.value)}
              placeholder="VD: Đề Kiểm Tra Giữa Kỳ I — Ester & Carbohydrate"
              className="w-full h-10 px-3.5 rounded-xl bg-slate-950 border border-slate-800 text-white focus:border-[#00F5D4] focus:outline-none"
            />
          </div>
          <div className="space-y-1.5">
            <label className="font-bold text-slate-300 block">Mã đề (Tùy chọn)</label>
            <input
              type="text"
              value={manualCode}
              onChange={(e) => setManualCode(e.target.value.toUpperCase())}
              placeholder="Tự sinh nếu để trống"
              className="w-full h-10 px-3.5 rounded-xl bg-slate-950 border border-slate-800 text-white font-mono focus:border-[#00F5D4] focus:outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
          <div className="space-y-1.5">
            <label className="font-bold text-slate-300 block">Khối lớp</label>
            <select
              value={manualGrade}
              onChange={(e) => setManualGrade(Number(e.target.value))}
              className="w-full h-10 px-3.5 rounded-xl bg-slate-950 border border-slate-800 text-white focus:border-[#00F5D4] focus:outline-none"
            >
              <option value={12}>Lớp 12 (THPT 2025)</option>
              <option value={11}>Lớp 11 (GDPT 2018)</option>
              <option value={10}>Lớp 10 (GDPT 2018)</option>
            </select>
          </div>
          <div className="space-y-1.5">
            <label className="font-bold text-slate-300 block">Bộ sách giáo khoa</label>
            <select
              value={manualSeries}
              onChange={(e) => setManualSeries(e.target.value as TextbookSeries)}
              className="w-full h-10 px-3.5 rounded-xl bg-slate-950 border border-slate-800 text-white focus:border-[#00F5D4] focus:outline-none"
            >
              <option value="KNTT">Kết nối tri thức (KNTT)</option>
              <option value="CTST">Chân trời sáng tạo (CTST)</option>
              <option value="CD">Cánh diều (CD)</option>
            </select>
          </div>
          <div className="space-y-1.5">
            <label className="font-bold text-slate-300 block">Thời lượng (phút)</label>
            <input
              type="number"
              min={5}
              max={300}
              value={manualDuration}
              onChange={(e) => setManualDuration(Number(e.target.value))}
              className="w-full h-10 px-3.5 rounded-xl bg-slate-950 border border-slate-800 text-white font-mono focus:border-[#00F5D4] focus:outline-none"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="font-bold text-slate-300 block">Mô tả / Hướng dẫn làm bài</label>
          <textarea
            rows={3}
            value={manualDesc}
            onChange={(e) => setManualDesc(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white focus:border-[#00F5D4] focus:outline-none"
          />
        </div>

        <button
          type="submit"
          disabled={creatingManual}
          className="px-6 py-3 rounded-2xl bg-[#00F5D4] hover:brightness-110 text-slate-950 font-black text-xs inline-flex items-center gap-2 transition cursor-pointer disabled:opacity-50"
        >
          {creatingManual ? (
            <>
              <RefreshCw className="w-4 h-4 animate-spin" />
              <span>Đang khởi tạo đề nháp...</span>
            </>
          ) : (
            <>
              <span>Tạo Đề Nháp &amp; Mở Trình Soạn Câu Hỏi</span>
              <ArrowRight className="w-4 h-4" />
            </>
          )}
        </button>
      </form>
    </section>
  );
}
