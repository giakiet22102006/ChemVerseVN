"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ExternalLink,
  FileText,
  FileUp,
  Layers,
  Pencil,
  Plus,
  RefreshCw,
  Sparkles,
  UploadCloud,
} from "lucide-react";
import { ChemFormula } from "@/components/chem/ChemFormula";

const PRESET_TOPICS_BY_GRADE: Record<number, string[]> = {
  12: [
    "Ester — Lipid. Xà phòng và Chất giặt rửa",
    "Carbohydrate (Glucose, Fructose, Sucrose, Tinh bột, Cellulose)",
    "Amine — Amino Acid — Peptide — Protein",
    "Polymer và Vật liệu Polymer",
    "Pin điện hóa & Điện phân (Galvanic & Electrolytic Cells)",
    "Đại cương Kim loại, Thế điện cực chuẩn & Hợp chất Iron - Copper",
  ],
  11: [
    "Cân bằng hóa học & Thuyết Acid - Base Bronsted - Lowry",
    "Nitrogen, Sulfur và Hiện tượng Mưa acid",
    "Hợp chất Carbonyl (Aldehyde - Ketone) & Carboxylic Acid",
  ],
  10: [
    "Cấu tạo nguyên tử & Bảng tuần hoàn các nguyên tố hóa học",
    "Năng lượng Hóa học & Biến thiên Enthalpy",
    "Tốc độ phản ứng hóa học & Phản ứng Oxi hóa - Khử",
  ],
};

function TeacherCreateExamContent() {
  const router = useRouter();
  const [mode, setMode] = useState<"MANUAL" | "AI" | "UPLOAD">("MANUAL");

  // Shared recent exams
  const [myExams, setMyExams] = useState<any[]>([]);
  const [loadingExams, setLoadingExams] = useState(true);

  // 1. Manual Exam Builder state
  const [manualTitle, setManualTitle] = useState("");
  const [manualCode, setManualCode] = useState("");
  const [manualGrade, setManualGrade] = useState<number>(12);
  const [manualSeries, setManualSeries] = useState<"KNTT" | "CTST" | "CD">("KNTT");
  const [manualDuration, setManualDuration] = useState<number>(50);
  const [manualDesc, setManualDesc] = useState(
    "Đề kiểm tra Hóa học chuẩn cấu trúc THPT 2025 (GDPT 2018)."
  );
  const [creatingManual, setCreatingManual] = useState(false);
  const [manualError, setManualError] = useState<string | null>(null);

  // 2. AI Generator state
  const [aiGrade, setAiGrade] = useState<number>(12);
  const [aiTopic, setAiTopic] = useState<string>(PRESET_TOPICS_BY_GRADE[12][0]);
  const [aiSeries, setAiSeries] = useState<"KNTT" | "CTST" | "CD">("KNTT");
  const [aiTitle, setAiTitle] = useState("");
  const [aiP1, setAiP1] = useState<number>(18);
  const [aiP2, setAiP2] = useState<number>(4);
  const [aiP3, setAiP3] = useState<number>(6);
  const [generatingAi, setGeneratingAi] = useState(false);
  const [aiResult, setAiResult] = useState<any | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);

  // 3. Upload Parser state
  const [uploadRawText, setUploadRawText] = useState("");
  const [uploadFileName, setUploadFileName] = useState("");
  const [uploadTitle, setUploadTitle] = useState("Đề Khảo Sát Hóa Học THPT 2025");
  const [uploadGrade, setUploadGrade] = useState<number>(12);
  const [uploadSeries, setUploadSeries] = useState<"KNTT" | "CTST" | "CD">("KNTT");
  const [uploadDuration, setUploadDuration] = useState<number>(50);
  const [extracting, setExtracting] = useState(false);
  const [parsing, setParsing] = useState(false);
  const [publishingUpload, setPublishingUpload] = useState(false);
  const [parsedQuestions, setParsedQuestions] = useState<any[]>([]);
  const [parseWarnings, setParseWarnings] = useState<string[]>([]);
  const [uploadBanner, setUploadBanner] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [publishedExam, setPublishedExam] = useState<any | null>(null);

  const loadMyExams = async () => {
    setLoadingExams(true);
    try {
      const res = await fetch("/api/teacher/my-exams", { cache: "no-store" });
      const json = await res.json();
      if (json.ok) {
        setMyExams(json.exams || []);
      }
    } catch {
      // ignore
    } finally {
      setLoadingExams(false);
    }
  };

  useEffect(() => {
    loadMyExams();
  }, []);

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
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setManualError(json.error || "Không thể khởi tạo đề thi nháp.");
        return;
      }
      router.push(`/teacher/questions?examId=${json.exam.id}`);
    } catch (err: any) {
      setManualError("Lỗi kết nối máy chủ: " + err.message);
    } finally {
      setCreatingManual(false);
    }
  };

  const handleGenerateAiExam = async (e: React.FormEvent) => {
    e.preventDefault();
    setAiError(null);
    setGeneratingAi(true);
    try {
      const res = await fetch("/api/ai/generate-exam", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          grade: aiGrade,
          topic: aiTopic,
          textbookSeries: aiSeries,
          part1Count: aiP1,
          part2Count: aiP2,
          part3Count: aiP3,
          title: aiTitle.trim() || undefined,
          saveToDatabase: true,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setAiError(json.error || "Lỗi sinh đề thi AI.");
        return;
      }
      setAiResult(json);
      loadMyExams();
    } catch (err: any) {
      setAiError("Lỗi kết nối: " + err.message);
    } finally {
      setGeneratingAi(false);
    }
  };

  const handleUploadFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadFileName(file.name);
    setUploadError(null);
    setUploadBanner(null);

    const lower = file.name.toLowerCase();
    if (lower.endsWith(".docx") || lower.endsWith(".doc") || lower.endsWith(".pdf")) {
      setExtracting(true);
      try {
        const fd = new FormData();
        fd.append("file", file);
        const res = await fetch("/api/teacher/upload-exam", {
          method: "POST",
          body: fd,
        });
        const json = await res.json();
        if (!res.ok || !json.ok) {
          setUploadError(json.error || "Không thể đọc nội dung file.");
          return;
        }
        setUploadRawText(json.rawText || "");
        if (json.suggestedTitle) setUploadTitle(json.suggestedTitle);
        if (json.suggestedGrade) setUploadGrade(json.suggestedGrade);
        if (json.suggestedSeries) setUploadSeries(json.suggestedSeries);
        if (json.durationMinutes) setUploadDuration(json.durationMinutes);
        setUploadBanner(
          `Đã trích xuất ${(json.rawText || "").length} ký tự từ ${file.name}. Nhấn "Phân Tích Đề Thi" để bóc tách câu hỏi.`
        );
      } catch (err: any) {
        setUploadError("Lỗi trích xuất file: " + err.message);
      } finally {
        setExtracting(false);
        e.target.value = "";
      }
      return;
    }

    const reader = new FileReader();
    reader.onload = (ev) => {
      const content = String(ev.target?.result || "");
      setUploadRawText(content);
      setUploadBanner(`Đã nạp file văn bản ${file.name} (${content.length} ký tự).`);
    };
    reader.readAsText(file, "UTF-8");
    e.target.value = "";
  };

  const handleParseUploadedText = async () => {
    if (!uploadRawText.trim()) {
      setUploadError("Vui lòng chọn file hoặc dán nội dung đề thi trước khi phân tích.");
      return;
    }
    setUploadError(null);
    setUploadBanner(null);
    setParseWarnings([]);
    setPublishedExam(null);
    setParsing(true);
    try {
      const res = await fetch("/api/teacher/upload-exam", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "parse", rawText: uploadRawText }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setUploadError(json.error || "Không thể phân tích đề thi.");
        return;
      }
      setParsedQuestions(json.questions || []);
      if (json.suggestedTitle || json.title) setUploadTitle(json.suggestedTitle || json.title);
      if (json.suggestedGrade || json.grade) setUploadGrade(json.suggestedGrade || json.grade);
      if (json.suggestedSeries || json.textbookSeries) {
        setUploadSeries(json.suggestedSeries || json.textbookSeries);
      }
      if (json.durationMinutes) setUploadDuration(json.durationMinutes);
      setParseWarnings(Array.isArray(json.warnings) ? json.warnings : []);
      setUploadBanner(
        `Đã bóc tách ${json.questions?.length || 0} câu hỏi (${json.parsedVia || "SMART_PARSER"}).`
      );
    } catch (err: any) {
      setUploadError("Lỗi phân tích đề thi: " + err.message);
    } finally {
      setParsing(false);
    }
  };

  const handlePublishUploadedExam = async () => {
    if (parsedQuestions.length === 0) return;
    setUploadError(null);
    setPublishingUpload(true);
    try {
      const res = await fetch("/api/teacher/upload-exam", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "publish",
          title: uploadTitle,
          grade: uploadGrade,
          textbookSeries: uploadSeries,
          durationMinutes: uploadDuration,
          questions: parsedQuestions,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setUploadError(json.error || "Không thể xuất bản đề thi.");
        return;
      }
      setPublishedExam(json.exam);
      loadMyExams();
    } catch (err: any) {
      setUploadError("Lỗi lưu đề thi: " + err.message);
    } finally {
      setPublishingUpload(false);
    }
  };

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

      {/* MODE 1: MANUAL BUILDER */}
      {mode === "MANUAL" && (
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
                  onChange={(e) => setManualSeries(e.target.value as any)}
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
      )}

      {/* MODE 2: AI GENERATOR */}
      {mode === "AI" && (
        <section className="lab-glass-card rounded-3xl p-6 sm:p-8 border border-[#8B5CF6]/40 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-black text-white flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-purple-400" />
                <span>Sinh Đề Tự Động Bằng AI (Chuẩn Ma Trận 2025)</span>
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Đề sinh ra được lưu trực tiếp vào ngân hàng để thầy/cô tùy chỉnh thêm trong Trình Biên Tập Câu Hỏi.
              </p>
            </div>
          </div>

          {aiError && (
            <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/40 text-xs text-rose-200">
              {aiError}
            </div>
          )}

          <form onSubmit={handleGenerateAiExam} className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end text-xs">
            <div className="space-y-1.5">
              <label className="font-bold text-slate-300 block">Khối lớp</label>
              <select
                value={aiGrade}
                onChange={(e) => {
                  const g = Number(e.target.value);
                  setAiGrade(g);
                  setAiTopic(PRESET_TOPICS_BY_GRADE[g]?.[0] || "");
                }}
                className="w-full h-10 px-3.5 rounded-xl bg-slate-950 border border-slate-800 text-white focus:border-[#8B5CF6] focus:outline-none"
              >
                <option value={12}>Lớp 12</option>
                <option value={11}>Lớp 11</option>
                <option value={10}>Lớp 10</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="font-bold text-slate-300 block">Chuyên đề trọng tâm</label>
              <select
                value={aiTopic}
                onChange={(e) => setAiTopic(e.target.value)}
                className="w-full h-10 px-3.5 rounded-xl bg-slate-950 border border-slate-800 text-white focus:border-[#8B5CF6] focus:outline-none"
              >
                {(PRESET_TOPICS_BY_GRADE[aiGrade] || []).map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="font-bold text-slate-300 block">Bộ sách</label>
              <select
                value={aiSeries}
                onChange={(e) => setAiSeries(e.target.value as any)}
                className="w-full h-10 px-3.5 rounded-xl bg-slate-950 border border-slate-800 text-white focus:border-[#8B5CF6] focus:outline-none"
              >
                <option value="KNTT">Kết nối tri thức</option>
                <option value="CTST">Chân trời sáng tạo</option>
                <option value="CD">Cánh diều</option>
              </select>
            </div>

            <div className="md:col-span-2 space-y-1.5">
              <label className="font-bold text-slate-300 block">Tiêu đề đề thi (Tùy chọn)</label>
              <input
                type="text"
                value={aiTitle}
                onChange={(e) => setAiTitle(e.target.value)}
                placeholder="VD: Đề Luyện Tập Ester Lớp 12A1"
                className="w-full h-10 px-3.5 rounded-xl bg-slate-950 border border-slate-800 text-white focus:border-[#8B5CF6] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-3 gap-2 items-end">
              <div className="space-y-1.5">
                <label className="font-bold text-slate-300 block">Phần I</label>
                <input
                  type="number"
                  min={1}
                  max={24}
                  value={aiP1}
                  onChange={(e) => setAiP1(Number(e.target.value))}
                  className="w-full h-10 px-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white font-mono focus:border-[#8B5CF6] focus:outline-none"
                />
              </div>
              <div className="space-y-1.5">
                <label className="font-bold text-slate-300 block">Phần II</label>
                <input
                  type="number"
                  min={1}
                  max={8}
                  value={aiP2}
                  onChange={(e) => setAiP2(Number(e.target.value))}
                  className="w-full h-10 px-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white font-mono focus:border-[#8B5CF6] focus:outline-none"
                />
              </div>
              <div className="space-y-1.5">
                <label className="font-bold text-slate-300 block">Phần III</label>
                <input
                  type="number"
                  min={1}
                  max={10}
                  value={aiP3}
                  onChange={(e) => setAiP3(Number(e.target.value))}
                  className="w-full h-10 px-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white font-mono focus:border-[#8B5CF6] focus:outline-none"
                />
              </div>
            </div>

            <div className="md:col-span-3 pt-2">
              <button
                type="submit"
                disabled={generatingAi}
                className="px-6 py-3 rounded-2xl bg-gradient-to-r from-[#8B5CF6] to-purple-500 hover:brightness-110 text-white font-black text-xs inline-flex items-center gap-2 transition cursor-pointer disabled:opacity-50"
              >
                {generatingAi ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Đang sinh đề thi bằng AI...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    <span>Sinh Đề Thi &amp; Lưu Vào Kho Đề</span>
                  </>
                )}
              </button>
            </div>
          </form>

          {aiResult && (
            <div className="p-5 rounded-2xl bg-emerald-500/10 border border-emerald-500/35 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-bold text-emerald-300 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Đã sinh thành công: {aiResult.title}</span>
                  </div>
                  <div className="text-[11px] text-slate-300 mt-1">
                    {aiResult.questions?.length || 0} câu hỏi • Mã đề:{" "}
                    <strong className="font-mono text-[#00F5D4]">
                      {aiResult.savedExam?.code || "N/A"}
                    </strong>
                  </div>
                </div>

                {aiResult.savedExam?.id && (
                  <Link
                    href={`/teacher/questions?examId=${aiResult.savedExam.id}`}
                    className="px-4 py-2 rounded-xl bg-[#00F5D4] text-slate-950 font-black text-xs inline-flex items-center gap-1.5 hover:brightness-110"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    <span>Mở Trình Biên Tập Câu Hỏi</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                )}
              </div>
            </div>
          )}
        </section>
      )}

      {/* MODE 3: UPLOAD PARSER */}
      {mode === "UPLOAD" && (
        <section className="lab-glass-card rounded-3xl p-6 sm:p-8 border border-emerald-500/35 space-y-5">
          <div className="space-y-1">
            <h2 className="text-lg font-black text-white flex items-center gap-2">
              <UploadCloud className="w-5 h-5 text-emerald-400" />
              <span>Nhập Đề Thi Từ File (.docx, .pdf, .txt, .json)</span>
            </h2>
            <p className="text-xs text-slate-400">
              Lưu ý: File Word định dạng cũ (.doc) không được hỗ trợ; vui lòng lưu dưới dạng .docx hoặc .pdf.
            </p>
          </div>

          {uploadError && (
            <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/40 text-xs text-rose-200">
              {uploadError}
            </div>
          )}
          {uploadBanner && (
            <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-xs text-emerald-200">
              {uploadBanner}
            </div>
          )}
          {parseWarnings.length > 0 && (
            <div className="p-3 rounded-xl bg-amber-500/15 border border-amber-500/40 text-xs text-amber-200 space-y-1">
              <div className="font-bold flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>Cảnh báo thiếu đáp án ({parseWarnings.length}):</span>
              </div>
              <ul className="list-disc pl-5 text-[11px] space-y-0.5 max-h-28 overflow-y-auto">
                {parseWarnings.slice(0, 8).map((w, idx) => (
                  <li key={idx}>{w}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div className="relative border-2 border-dashed border-slate-700 hover:border-emerald-400/70 rounded-2xl p-5 text-center bg-slate-950/60">
                <input
                  type="file"
                  accept=".txt,.json,.docx,.doc,.pdf"
                  onChange={handleUploadFileChange}
                  disabled={extracting}
                  className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                />
                <FileUp className="w-8 h-8 mx-auto text-emerald-400 mb-2" />
                <div className="text-xs font-bold text-white">
                  {extracting
                    ? "Đang trích xuất file..."
                    : uploadFileName || "Chọn hoặc kéo thả file đề thi (.docx, .pdf, .txt, .json)"}
                </div>
              </div>

              <textarea
                rows={8}
                value={uploadRawText}
                onChange={(e) => setUploadRawText(e.target.value)}
                placeholder="Hoặc dán nội dung đề thi vào đây..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white font-mono focus:border-emerald-400 focus:outline-none"
              />

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={parsing || !uploadRawText.trim()}
                  onClick={handleParseUploadedText}
                  className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:brightness-110 text-slate-950 font-black text-xs cursor-pointer disabled:opacity-50"
                >
                  {parsing ? "Đang phân tích..." : "Phân Tích Đề Thi"}
                </button>
              </div>
            </div>

            <div className="space-y-4 text-xs">
              <div className="space-y-1.5">
                <label className="font-bold text-slate-300 block">Tiêu đề đề thi</label>
                <input
                  type="text"
                  value={uploadTitle}
                  onChange={(e) => setUploadTitle(e.target.value)}
                  className="w-full h-10 px-3.5 rounded-xl bg-slate-950 border border-slate-800 text-white focus:border-emerald-400 focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-3 gap-2 items-center">
                <select
                  value={uploadGrade}
                  onChange={(e) => setUploadGrade(Number(e.target.value))}
                  className="w-full h-10 px-3 rounded-xl bg-slate-950 border border-slate-800 text-white focus:border-emerald-400 focus:outline-none"
                >
                  <option value={12}>Lớp 12</option>
                  <option value={11}>Lớp 11</option>
                  <option value={10}>Lớp 10</option>
                </select>
                <select
                  value={uploadSeries}
                  onChange={(e) => setUploadSeries(e.target.value as any)}
                  className="w-full h-10 px-3 rounded-xl bg-slate-950 border border-slate-800 text-white focus:border-emerald-400 focus:outline-none"
                >
                  <option value="KNTT">KNTT</option>
                  <option value="CTST">CTST</option>
                  <option value="CD">CD</option>
                </select>
                <input
                  type="number"
                  min={10}
                  max={180}
                  value={uploadDuration}
                  onChange={(e) => setUploadDuration(Number(e.target.value))}
                  className="w-full h-10 px-3 rounded-xl bg-slate-950 border border-slate-800 text-white font-mono focus:border-emerald-400 focus:outline-none"
                />
              </div>

              <button
                type="button"
                disabled={publishingUpload || parsedQuestions.length === 0}
                onClick={handlePublishUploadedExam}
                className="w-full py-3 rounded-xl bg-[#00F5D4] hover:brightness-110 text-slate-950 font-black text-xs cursor-pointer disabled:opacity-50"
              >
                {publishingUpload
                  ? "Đang lưu đề thi..."
                  : `Lưu & Xuất Bản Đề Thi (${parsedQuestions.length} câu)`}
              </button>

              {publishedExam && (
                <div className="p-4 rounded-2xl bg-emerald-500/15 border border-emerald-500/40 space-y-2">
                  <div className="font-bold text-emerald-300">
                    Đã tạo đề {publishedExam.code} thành công!
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Link
                      href={`/teacher/questions?examId=${publishedExam.id}`}
                      className="px-3 py-1.5 rounded-lg bg-[#8B5CF6]/20 border border-[#8B5CF6]/40 text-purple-200 font-bold inline-flex items-center gap-1"
                    >
                      <Pencil className="w-3 h-3" />
                      <span>Mở Biên Tập Câu Hỏi</span>
                    </Link>
                    <Link
                      href={`/student/exam/${publishedExam.id}`}
                      className="px-3 py-1.5 rounded-lg bg-[#00F5D4] text-slate-950 font-bold inline-flex items-center gap-1"
                    >
                      <span>Xem đề thi</span>
                      <ExternalLink className="w-3 h-3" />
                    </Link>
                  </div>
                </div>
              )}

              {parsedQuestions.length > 0 && (
                <div className="max-h-60 overflow-y-auto space-y-2 pr-1">
                  {parsedQuestions.slice(0, 6).map((q, i) => (
                    <div
                      key={i}
                      className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-1 overflow-x-auto max-w-full break-words"
                    >
                      <div className="flex items-center justify-between text-[11px] font-mono">
                        <span className="text-[#00F5D4] font-bold">
                          Câu {q.orderIndex} (Phần {q.partNumber})
                        </span>
                        {q.missingAnswerKey && (
                          <span className="text-amber-300 font-bold">Thiếu đáp án</span>
                        )}
                      </div>
                      <div className="text-slate-200">
                        <ChemFormula content={q.stem} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* EXISTING EXAMS SHORTCUT LIST */}
      <section className="lab-glass-card rounded-3xl p-6 border border-slate-800 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <FileText className="w-4 h-4 text-[#00F5D4] shrink-0" />
            <span>Đề Thi Hiện Có Trong Kho ({myExams.length})</span>
          </h2>
          <button
            type="button"
            onClick={loadMyExams}
            className="h-9 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs text-slate-300 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
          >
            <RefreshCw className={`w-3.5 h-3.5 shrink-0 ${loadingExams ? "animate-spin" : ""}`} />
            <span>Làm mới</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {myExams.slice(0, 9).map((ex) => (
            <div
              key={ex.id}
              className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 flex flex-col h-full justify-between gap-3"
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                  <span className="text-[#00F5D4] font-bold truncate">{ex.code}</span>
                  <span
                    className={`shrink-0 whitespace-nowrap px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      ex.isPublished
                        ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30"
                        : "bg-amber-500/15 text-amber-300 border border-amber-500/30"
                    }`}
                  >
                    {ex.isPublished ? "ĐÃ XUẤT BẢN" : "BẢN NHÁP"}
                  </span>
                </div>
                <h3 className="text-xs font-bold text-white min-h-[2.5rem] line-clamp-2">{ex.title}</h3>
                <div className="text-[11px] text-slate-400">
                  Khối {ex.grade} • {ex.questionCount} câu • {ex.durationMinutes} phút
                </div>
              </div>

              {ex.canEdit || ex.isMine ? (
                <Link
                  href={`/teacher/questions?examId=${ex.id}`}
                  className="w-full py-2 rounded-xl bg-[#8B5CF6]/15 hover:bg-[#8B5CF6]/25 border border-[#8B5CF6]/40 text-purple-200 text-xs font-bold flex items-center justify-center gap-1.5 transition mt-auto whitespace-nowrap"
                >
                  <Pencil className="w-3.5 h-3.5 shrink-0" />
                  <span>Biên Tập Câu Hỏi</span>
                </Link>
              ) : (
                <Link
                  href={`/student/exam/${ex.id}`}
                  className="w-full py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold flex items-center justify-center gap-1.5 transition mt-auto whitespace-nowrap"
                >
                  <span>Xem Đề Thi</span>
                  <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                </Link>
              )}
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}

export default function TeacherCreateExamPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-slate-400">Đang tải Studio Tạo Đề...</div>}>
      <TeacherCreateExamContent />
    </Suspense>
  );
}
