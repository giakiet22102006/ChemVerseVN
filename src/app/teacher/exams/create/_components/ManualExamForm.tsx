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
    <section className="surface-card p-6 sm:p-8 space-y-5 animate-panel-in">
      <div className="space-y-1">
        <h2 className="font-display text-xl font-bold text-ink flex items-center gap-2">
          <Pencil className="w-5 h-5 text-accent shrink-0" />
          <span>Khởi tạo khung đề thi thủ công</span>
        </h2>
        <p className="text-sm text-ink-secondary">
          Đề thi mới được lưu ở trạng thái nháp (chưa công khai) và tự động mở trình biên tập câu hỏi để thầy/cô thêm từng câu.
        </p>
      </div>

      {manualError && (
        <div className="p-3.5 rounded-xl bg-phenol-soft border border-phenol/30 text-sm text-phenol-ink font-medium">
          {manualError}
        </div>
      )}

      <form onSubmit={handleCreateManualExam} className="space-y-4 text-sm">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
          <div className="sm:col-span-2 space-y-1.5">
            <label className="font-medium text-ink block">
              Tiêu đề đề thi <span className="text-phenol">*</span>
            </label>
            <input
              type="text"
              required
              value={manualTitle}
              onChange={(e) => setManualTitle(e.target.value)}
              placeholder="VD: Đề kiểm tra giữa kỳ I — Ester và Carbohydrate"
              className="w-full h-10 px-3.5 rounded-xl bg-surface border border-line-strong text-sm text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none transition-colors"
            />
          </div>
          <div className="space-y-1.5">
            <label className="font-medium text-ink block">Mã đề (tùy chọn)</label>
            <input
              type="text"
              value={manualCode}
              onChange={(e) => setManualCode(e.target.value.toUpperCase())}
              placeholder="Tự sinh nếu để trống"
              className="w-full h-10 px-3.5 rounded-xl bg-surface border border-line-strong text-sm text-ink placeholder:text-ink-muted font-code focus:border-accent focus:outline-none transition-colors"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
          <div className="space-y-1.5">
            <label className="font-medium text-ink block">Khối lớp</label>
            <select
              value={manualGrade}
              onChange={(e) => setManualGrade(Number(e.target.value))}
              className="w-full h-10 px-3.5 rounded-xl bg-surface border border-line-strong text-sm text-ink focus:border-accent focus:outline-none transition-colors"
            >
              <option value={12}>Lớp 12 (THPT 2025)</option>
              <option value={11}>Lớp 11 (GDPT 2018)</option>
              <option value={10}>Lớp 10 (GDPT 2018)</option>
            </select>
          </div>
          <div className="space-y-1.5">
            <label className="font-medium text-ink block">Bộ sách giáo khoa</label>
            <select
              value={manualSeries}
              onChange={(e) => setManualSeries(e.target.value as TextbookSeries)}
              className="w-full h-10 px-3.5 rounded-xl bg-surface border border-line-strong text-sm text-ink focus:border-accent focus:outline-none transition-colors"
            >
              <option value="KNTT">Kết nối tri thức (KNTT)</option>
              <option value="CTST">Chân trời sáng tạo (CTST)</option>
              <option value="CD">Cánh diều (CD)</option>
            </select>
          </div>
          <div className="space-y-1.5">
            <label className="font-medium text-ink block">Thời lượng (phút)</label>
            <input
              type="number"
              min={5}
              max={300}
              value={manualDuration}
              onChange={(e) => setManualDuration(Number(e.target.value))}
              className="w-full h-10 px-3.5 rounded-xl bg-surface border border-line-strong text-sm text-ink tabular-nums focus:border-accent focus:outline-none transition-colors"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="font-medium text-ink block">Mô tả hoặc hướng dẫn làm bài</label>
          <textarea
            rows={3}
            value={manualDesc}
            onChange={(e) => setManualDesc(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-line-strong text-sm text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none transition-colors"
          />
        </div>

        <div className="pt-1">
          <button
            type="submit"
            disabled={creatingManual}
            className="btn-primary"
          >
            {creatingManual ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>Đang khởi tạo đề nháp...</span>
              </>
            ) : (
              <>
                <span>Tạo đề nháp và mở trình soạn câu hỏi</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </div>
      </form>
    </section>
  );
}
