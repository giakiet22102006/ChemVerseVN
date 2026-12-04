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
          className="h-9 px-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 inline-flex items-center gap-2 text-xs font-bold text-slate-300 hover:text-[#00F5D4] transition whitespace-nowrap"
        >
          <ArrowLeft className="w-4 h-4 shrink-0" />
          <span>Quay lại Bảng Điều Khiển Giáo Viên</span>
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/teacher/questions"
            className="h-9 px-3.5 rounded-xl bg-[#8B5CF6]/15 hover:bg-[#8B5CF6]/25 border border-[#8B5CF6]/40 text-purple-300 text-xs font-bold inline-flex items-center gap-1.5 transition whitespace-nowrap"
          >
            <Pencil className="w-3.5 h-3.5 shrink-0" />
            <span>Trình Biên Tập Câu Hỏi</span>
          </Link>
          <Link
            href="/teacher/lessons"
            className="h-9 px-3.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-300 text-xs font-bold inline-flex items-center gap-1.5 transition whitespace-nowrap"
          >
            <BookOpen className="w-3.5 h-3.5 shrink-0" />
            <span>Học Liệu GDPT 2018</span>
          </Link>
        </div>
      </div>

      {/* Hero Header */}
      <section className="lab-glass-card rounded-3xl p-6 sm:p-8 border border-[#00F5D4]/35 space-y-5">
        <div className="space-y-2">
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold bg-[#00F5D4]/15 text-[#00F5D4] border border-[#00F5D4]/40">
            <Layers className="w-3.5 h-3.5" />
            STUDIO SOẠN THẢO ĐỀ THI CHUẨN THPT 2025
          </span>
          <h1 className="text-2xl sm:text-3xl font-black text-white">
            Khởi Tạo &amp; Thiết Kế Đề Thi Hóa Học
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 max-w-3xl leading-relaxed">
            Lựa chọn 1 trong 3 phương thức: Soạn thảo thủ công từng câu hỏi với KaTeX Live Preview, Sinh đề tự động bằng Gemini AI theo ma trận 3 phần, hoặc Nhập nhanh từ file Word (.docx) / PDF / JSON.
          </p>
        </div>

        {/* 3 Mode Switcher */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
          <button
            type="button"
            onClick={() => setMode("MANUAL")}
            className={`p-4 rounded-2xl border text-left transition cursor-pointer space-y-1 ${
              mode === "MANUAL"
                ? "bg-[#00F5D4]/15 border-[#00F5D4] text-white shadow-lg shadow-[#00F5D4]/10"
                : "bg-slate-900/80 border-slate-800 text-slate-300 hover:border-slate-700"
            }`}
          >
            <div className="flex items-center gap-2 font-bold text-sm">
              <Plus className="w-4 h-4 text-[#00F5D4]" />
              <span>1. Tạo Đề Thủ Công</span>
            </div>
            <p className="text-[11px] text-slate-400">
              Khởi tạo đề nháp và mở trình biên tập từng câu hỏi Phần I, II, III.
            </p>
          </button>

          <button
            type="button"
            onClick={() => setMode("AI")}
            className={`p-4 rounded-2xl border text-left transition cursor-pointer space-y-1 ${
              mode === "AI"
                ? "bg-[#8B5CF6]/20 border-[#8B5CF6] text-white shadow-lg shadow-[#8B5CF6]/10"
                : "bg-slate-900/80 border-slate-800 text-slate-300 hover:border-slate-700"
            }`}
          >
            <div className="flex items-center gap-2 font-bold text-sm">
              <Sparkles className="w-4 h-4 text-purple-400" />
              <span>2. AI Sinh Đề Ma Trận 2025</span>
            </div>
            <p className="text-[11px] text-slate-400">
              Tự động sinh 28 câu chuẩn IUPAC GDPT 2018 kèm bẫy Đúng/Sai và Bảo toàn.
            </p>
          </button>

          <button
            type="button"
            onClick={() => setMode("UPLOAD")}
            className={`p-4 rounded-2xl border text-left transition cursor-pointer space-y-1 ${
              mode === "UPLOAD"
                ? "bg-emerald-500/15 border-emerald-400 text-white shadow-lg shadow-emerald-500/10"
                : "bg-slate-900/80 border-slate-800 text-slate-300 hover:border-slate-700"
            }`}
          >
            <div className="flex items-center gap-2 font-bold text-sm">
              <UploadCloud className="w-4 h-4 text-emerald-400" />
              <span>3. Nhập Từ File (.docx/.pdf)</span>
            </div>
            <p className="text-[11px] text-slate-400">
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
        <div className="p-12 text-center text-slate-400">
          Đang tải Studio Tạo Đề...
        </div>
      }
    >
      <TeacherCreateExamContent />
    </Suspense>
  );
}
