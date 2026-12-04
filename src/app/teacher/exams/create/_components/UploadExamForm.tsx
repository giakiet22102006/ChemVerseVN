"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ExternalLink,
  FileUp,
  Pencil,
  UploadCloud,
} from "lucide-react";
import { ChemFormula } from "@/components/chem/ChemFormula";
import {
  getErrorMessage,
  type ParsedQuestionPreview,
  type PublishedExamSummary,
  type TextbookSeries,
} from "./types";

interface UploadExamFormProps {
  onExamCreated: () => void;
}

export function UploadExamForm({ onExamCreated }: UploadExamFormProps) {
  const [uploadRawText, setUploadRawText] = useState("");
  const [uploadFileName, setUploadFileName] = useState("");
  const [uploadTitle, setUploadTitle] = useState("Đề Khảo Sát Hóa Học THPT 2025");
  const [uploadGrade, setUploadGrade] = useState<number>(12);
  const [uploadSeries, setUploadSeries] = useState<TextbookSeries>("KNTT");
  const [uploadDuration, setUploadDuration] = useState<number>(50);
  const [extracting, setExtracting] = useState(false);
  const [parsing, setParsing] = useState(false);
  const [publishingUpload, setPublishingUpload] = useState(false);
  const [parsedQuestions, setParsedQuestions] = useState<ParsedQuestionPreview[]>([]);
  const [parseWarnings, setParseWarnings] = useState<string[]>([]);
  const [uploadBanner, setUploadBanner] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [publishedExam, setPublishedExam] = useState<PublishedExamSummary | null>(null);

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
        const json = (await res.json()) as {
          ok?: boolean;
          error?: string;
          rawText?: string;
          suggestedTitle?: string;
          suggestedGrade?: number;
          suggestedSeries?: TextbookSeries;
          durationMinutes?: number;
        };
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
      } catch (err: unknown) {
        setUploadError("Lỗi trích xuất file: " + getErrorMessage(err));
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
    reader.onerror = () => {
      setUploadError(`Không thể đọc file văn bản ${file.name}.`);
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
      const json = (await res.json()) as {
        ok?: boolean;
        error?: string;
        questions?: ParsedQuestionPreview[];
        suggestedTitle?: string;
        title?: string;
        suggestedGrade?: number;
        grade?: number;
        suggestedSeries?: TextbookSeries;
        textbookSeries?: TextbookSeries;
        durationMinutes?: number;
        warnings?: string[];
        parsedVia?: string;
      };
      if (!res.ok || !json.ok) {
        setUploadError(json.error || "Không thể phân tích đề thi.");
        return;
      }
      setParsedQuestions(json.questions || []);
      if (json.suggestedTitle || json.title) setUploadTitle(json.suggestedTitle || json.title || "");
      if (json.suggestedGrade || json.grade) setUploadGrade(json.suggestedGrade || json.grade || 12);
      if (json.suggestedSeries || json.textbookSeries) {
        setUploadSeries(json.suggestedSeries || json.textbookSeries || "KNTT");
      }
      if (json.durationMinutes) setUploadDuration(json.durationMinutes);
      setParseWarnings(Array.isArray(json.warnings) ? json.warnings : []);
      setUploadBanner(
        `Đã bóc tách ${json.questions?.length || 0} câu hỏi (${json.parsedVia || "SMART_PARSER"}).`
      );
    } catch (err: unknown) {
      setUploadError("Lỗi phân tích đề thi: " + getErrorMessage(err));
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
      const json = (await res.json()) as {
        ok?: boolean;
        error?: string;
        exam?: PublishedExamSummary;
      };
      if (!res.ok || !json.ok || !json.exam) {
        setUploadError(json.error || "Không thể xuất bản đề thi.");
        return;
      }
      setPublishedExam(json.exam);
      onExamCreated();
    } catch (err: unknown) {
      setUploadError("Lỗi lưu đề thi: " + getErrorMessage(err));
    } finally {
      setPublishingUpload(false);
    }
  };

  return (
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
              onChange={(e) => setUploadSeries(e.target.value as TextbookSeries)}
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
  );
}
