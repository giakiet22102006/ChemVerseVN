"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BookOpen,
  Layers,
  Pencil,
  Plus,
  Sparkles,
  UploadCloud,
} from "lucide-react";
import { ManualExamForm } from "./_components/ManualExamForm";
import { AiExamGeneratorForm } from "./_components/AiExamGeneratorForm";
import { UploadExamForm } from "./_components/UploadExamForm";
import { ExistingExamsList } from "./_components/ExistingExamsList";
import {
  getErrorMessage,
  type CreateMode,
  type TeacherExamSummary,
} from "./_components/types";

function TeacherCreateExamContent() {
  const [mode, setMode] = useState<CreateMode>("MANUAL");
  const [myExams, setMyExams] = useState<TeacherExamSummary[]>([]);
  const [loadingExams, setLoadingExams] = useState(true);
  const [examsError, setExamsError] = useState<string | null>(null);

  const loadMyExams = useCallback(async () => {
    setLoadingExams(true);
    setExamsError(null);
    try {
      const res = await fetch("/api/teacher/my-exams", { cache: "no-store" });
      const json = (await res.json()) as {
        ok?: boolean;
        error?: string;
        exams?: TeacherExamSummary[];
      };
      if (!res.ok || !json.ok) {
        setExamsError(json.error || "Không thể tải danh sách đề thi.");
        return;
      }
      setMyExams(json.exams || []);
    } catch (err: unknown) {
      setExamsError("Lỗi kết nối khi tải danh sách đề thi: " + getErrorMessage(err));
    } finally {
      setLoadingExams(false);
    }
  }, []);

  useEffect(() => {
    loadMyExams();
  }, [loadMyExams]);

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 pb-24 space-y-8 overflow-x-hidden">
      {/* Breadcrumb & Quick Links */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/teacher/dashboard"
          className="h-10 px-3.5 rounded-xl bg-surface hover:bg-subtle border border-line-strong inline-flex items-center gap-2 text-sm font-medium text-ink-secondary hover:text-ink transition-colors whitespace-nowrap"
        >
          <ArrowLeft className="w-4 h-4 shrink-0 text-ink-muted" />
          <span>Quay lại bảng điều khiển giáo viên</span>
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/teacher/questions"
            className="h-10 px-3.5 rounded-xl bg-surface hover:bg-accent-soft border border-line-strong hover:border-accent/40 text-ink hover:text-accent-ink text-sm font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <Pencil className="w-4 h-4 shrink-0 text-accent" />
            <span>Trình biên tập câu hỏi</span>
          </Link>
          <Link
            href="/teacher/lessons"
            className="h-10 px-3.5 rounded-xl bg-surface hover:bg-subtle border border-line-strong text-ink-secondary hover:text-ink text-sm font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <BookOpen className="w-4 h-4 shrink-0 text-ink-muted" />
            <span>Học liệu GDPT 2018</span>
          </Link>
        </div>
      </div>

      {/* Hero Header & Segmented Mode Switcher */}
      <section className="surface-card p-6 sm:p-8 space-y-6">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-accent-soft text-accent-ink">
            <Layers className="w-3.5 h-3.5 shrink-0" />
            <span>Studio soạn thảo đề thi chuẩn THPT 2025</span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-ink">
            Khởi tạo và thiết kế đề thi Hóa học
          </h1>
          <p className="text-sm text-ink-secondary max-w-3xl leading-relaxed">
            Chọn một trong ba phương thức: soạn thảo thủ công từng câu hỏi với xem trước KaTeX trực tiếp, sinh đề tự động bằng Gemini AI theo ma trận 3 phần, hoặc nhập nhanh từ tệp Word (.docx), PDF hoặc JSON.
          </p>
        </div>

        {/* Calm Segmented Mode Tabs with single Cobalt active indicator */}
        <div
          role="tablist"
          aria-label="Chọn phương thức tạo đề thi"
          className="grid grid-cols-1 sm:grid-cols-3 gap-2 p-1.5 rounded-2xl bg-subtle border border-line"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === "MANUAL"}
            onClick={() => setMode("MANUAL")}
            className={`p-4 rounded-xl border text-left transition-colors cursor-pointer space-y-1 ${
              mode === "MANUAL"
                ? "bg-surface border-accent text-ink shadow-sm"
                : "bg-transparent border-transparent text-ink-secondary hover:text-ink hover:bg-surface/60"
            }`}
          >
            <div className="flex items-center gap-2 font-semibold text-sm">
              <Plus
                className={`w-4 h-4 shrink-0 ${
                  mode === "MANUAL" ? "text-accent" : "text-ink-muted"
                }`}
              />
              <span className={mode === "MANUAL" ? "text-accent-ink" : ""}>
                1. Tạo đề thủ công
              </span>
            </div>
            <p className="text-xs text-ink-secondary leading-relaxed">
              Khởi tạo đề nháp và mở trình biên tập từng câu hỏi Phần I, II, III.
            </p>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={mode === "AI"}
            onClick={() => setMode("AI")}
            className={`p-4 rounded-xl border text-left transition-colors cursor-pointer space-y-1 ${
              mode === "AI"
                ? "bg-surface border-accent text-ink shadow-sm"
                : "bg-transparent border-transparent text-ink-secondary hover:text-ink hover:bg-surface/60"
            }`}
          >
            <div className="flex items-center gap-2 font-semibold text-sm">
              <Sparkles
                className={`w-4 h-4 shrink-0 ${
                  mode === "AI" ? "text-accent" : "text-ink-muted"
                }`}
              />
              <span className={mode === "AI" ? "text-accent-ink" : ""}>
                2. AI sinh đề ma trận 2025
              </span>
            </div>
            <p className="text-xs text-ink-secondary leading-relaxed">
              Tự động sinh 28 câu chuẩn IUPAC GDPT 2018 kèm bẫy Đúng/Sai và Bảo toàn.
            </p>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={mode === "UPLOAD"}
            onClick={() => setMode("UPLOAD")}
            className={`p-4 rounded-xl border text-left transition-colors cursor-pointer space-y-1 ${
              mode === "UPLOAD"
                ? "bg-surface border-accent text-ink shadow-sm"
                : "bg-transparent border-transparent text-ink-secondary hover:text-ink hover:bg-surface/60"
            }`}
          >
            <div className="flex items-center gap-2 font-semibold text-sm">
              <UploadCloud
                className={`w-4 h-4 shrink-0 ${
                  mode === "UPLOAD" ? "text-accent" : "text-ink-muted"
                }`}
              />
              <span className={mode === "UPLOAD" ? "text-accent-ink" : ""}>
                3. Nhập từ tệp (.docx / .pdf)
              </span>
            </div>
            <p className="text-xs text-ink-secondary leading-relaxed">
              Bóc tách tự động đề thi sẵn có và kiểm tra cảnh báo đáp án thiếu.
            </p>
          </button>
        </div>
      </section>

      {mode === "MANUAL" && <ManualExamForm />}
      {mode === "AI" && <AiExamGeneratorForm onExamCreated={loadMyExams} />}
      {mode === "UPLOAD" && <UploadExamForm onExamCreated={loadMyExams} />}

      <ExistingExamsList
        exams={myExams}
        loading={loadingExams}
        error={examsError}
        onRefresh={loadMyExams}
      />
    </main>
  );
}

export default function TeacherCreateExamPage() {
  return (
    <Suspense
      fallback={
        <div className="p-12 text-center text-sm text-ink-muted">
          Đang tải studio tạo đề...
        </div>
      }
    >
      <TeacherCreateExamContent />
    </Suspense>
  );
}
