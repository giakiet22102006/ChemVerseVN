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

  const applyParsedExamResponse = (json: {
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
  }) => {
    setParsedQuestions(json.questions || []);
    const nextTitle = json.suggestedTitle || json.title;
    if (nextTitle) setUploadTitle(nextTitle);
    const nextGrade = json.suggestedGrade || json.grade;
    if (nextGrade) setUploadGrade(nextGrade);
    const nextSeries = json.suggestedSeries || json.textbookSeries;
    if (nextSeries) setUploadSeries(nextSeries);
    if (json.durationMinutes) setUploadDuration(json.durationMinutes);
    setParseWarnings(Array.isArray(json.warnings) ? json.warnings : []);
    setUploadBanner(
      `Đã bóc tách ${json.questions?.length || 0} câu hỏi (${json.parsedVia || "SMART_PARSER"}).`
    );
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
      applyParsedExamResponse(json);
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
    <section className="surface-card p-6 sm:p-8 space-y-5 animate-panel-in">
      <div className="space-y-1">
        <h2 className="font-display text-xl font-bold text-ink flex items-center gap-2">
          <UploadCloud className="w-5 h-5 text-copper shrink-0" />
          <span>Nhập đề thi từ tệp (.docx, .pdf, .txt, .json)</span>
        </h2>
        <p className="text-sm text-ink-secondary">
          Lưu ý: Tệp Word định dạng cũ (.doc) không được hỗ trợ; vui lòng lưu dưới dạng .docx hoặc .pdf.
        </p>
      </div>

      {uploadError && (
        <div className="p-3.5 rounded-xl bg-phenol-soft border border-phenol/30 text-sm text-phenol-ink font-medium">
          {uploadError}
        </div>
      )}
      {uploadBanner && (
        <div className="p-3.5 rounded-xl bg-success-soft border border-success/30 text-sm text-success-ink font-medium">
          {uploadBanner}
        </div>
      )}
      {parseWarnings.length > 0 && (
        <div className="p-3.5 rounded-xl bg-warning-soft border border-warning/30 text-sm text-warning-ink space-y-1.5">
          <div className="font-semibold flex items-center gap-1.5">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span className="tabular-nums">
              Cảnh báo thiếu đáp án ({parseWarnings.length}):
            </span>
          </div>
          <ul className="list-disc pl-5 text-xs space-y-0.5 max-h-28 overflow-y-auto">
            {parseWarnings.slice(0, 8).map((w, idx) => (
              <li key={idx}>{w}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="space-y-4">
          <div className="relative border-2 border-dashed border-line-strong hover:border-accent rounded-2xl p-6 text-center bg-subtle/60 transition-colors">
            <input
              type="file"
              accept=".txt,.json,.docx,.doc,.pdf"
              onChange={handleUploadFileChange}
              disabled={extracting}
              className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
            />
            <FileUp className="w-8 h-8 mx-auto text-accent mb-2" />
            <div className="text-sm font-semibold text-ink">
              {extracting
                ? "Đang trích xuất tệp..."
                : uploadFileName || "Chọn hoặc kéo thả tệp đề thi (.docx, .pdf, .txt, .json)"}
            </div>
            <p className="text-xs text-ink-muted mt-1">
              Hệ thống hỗ trợ nhận diện tự động Phần I, II và III.
            </p>
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-medium text-ink block">
              Nội dung thô của đề thi
            </label>
            <textarea
              rows={8}
              value={uploadRawText}
              onChange={(e) => setUploadRawText(e.target.value)}
              placeholder="Hoặc dán trực tiếp nội dung đề thi vào đây..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-line-strong text-sm text-ink placeholder:text-ink-muted font-code focus:border-accent focus:outline-none transition-colors"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={parsing || !uploadRawText.trim()}
              onClick={handleParseUploadedText}
              className="btn-secondary"
            >
              {parsing ? "Đang phân tích..." : "Phân tích đề thi"}
            </button>
          </div>
        </div>

        <div className="space-y-4 text-sm">
          <div className="space-y-1.5">
            <label className="font-medium text-ink block">Tiêu đề đề thi</label>
            <input
              type="text"
              value={uploadTitle}
              onChange={(e) => setUploadTitle(e.target.value)}
              className="w-full h-10 px-3.5 rounded-xl bg-surface border border-line-strong text-sm text-ink focus:border-accent focus:outline-none transition-colors"
            />
          </div>
          <div className="grid grid-cols-3 gap-3 items-end">
            <div className="space-y-1.5">
              <label className="font-medium text-ink block">Khối lớp</label>
              <select
                value={uploadGrade}
                onChange={(e) => setUploadGrade(Number(e.target.value))}
                className="w-full h-10 px-3 rounded-xl bg-surface border border-line-strong text-sm text-ink focus:border-accent focus:outline-none transition-colors"
              >
                <option value={12}>Lớp 12</option>
                <option value={11}>Lớp 11</option>
                <option value={10}>Lớp 10</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="font-medium text-ink block">Bộ sách</label>
              <select
                value={uploadSeries}
                onChange={(e) => setUploadSeries(e.target.value as TextbookSeries)}
                className="w-full h-10 px-3 rounded-xl bg-surface border border-line-strong text-sm text-ink focus:border-accent focus:outline-none transition-colors"
              >
                <option value="KNTT">KNTT</option>
                <option value="CTST">CTST</option>
                <option value="CD">CD</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="font-medium text-ink block">Phút</label>
              <input
                type="number"
                min={10}
                max={180}
                value={uploadDuration}
                onChange={(e) => setUploadDuration(Number(e.target.value))}
                className="w-full h-10 px-3 rounded-xl bg-surface border border-line-strong text-sm text-ink tabular-nums focus:border-accent focus:outline-none transition-colors"
              />
            </div>
          </div>

          <button
            type="button"
            disabled={publishingUpload || parsedQuestions.length === 0}
            onClick={handlePublishUploadedExam}
            className="btn-primary w-full tabular-nums"
          >
            {publishingUpload
              ? "Đang lưu đề thi..."
              : `Lưu và xuất bản đề thi (${parsedQuestions.length} câu)`}
          </button>

          {publishedExam && (
            <div className="p-4 rounded-2xl bg-success-soft border border-success/30 space-y-3">
              <div className="font-semibold text-success-ink">
                Đã tạo đề <span className="font-code">{publishedExam.code}</span> thành công.
              </div>
              <div className="flex flex-wrap gap-2">
                <Link
                  href={`/teacher/questions?examId=${publishedExam.id}`}
                  className="btn-secondary !min-h-9 !py-1.5 !px-3 text-xs"
                >
                  <Pencil className="w-3.5 h-3.5 text-accent" />
                  <span>Mở biên tập câu hỏi</span>
                </Link>
                <Link
                  href={`/student/exam/${publishedExam.id}`}
                  className="btn-primary !min-h-9 !py-1.5 !px-3 text-xs"
                >
                  <span>Xem đề thi</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          )}

          {parsedQuestions.length > 0 && (
            <div className="max-h-64 overflow-y-auto space-y-2.5 pr-1">
              {parsedQuestions.slice(0, 6).map((q, i) => (
                <div
                  key={i}
                  className="p-3.5 rounded-xl bg-canvas border border-line space-y-1.5 overflow-x-auto max-w-full break-words"
                >
                  <div className="flex items-center justify-between text-xs tabular-nums">
                    <span className="text-accent-ink font-semibold">
                      Câu {q.orderIndex} (Phần {q.partNumber})
                    </span>
                    {q.missingAnswerKey && (
                      <span className="px-2 py-0.5 rounded-full bg-warning-soft text-warning-ink border border-warning/30 font-medium">
                        Thiếu đáp án
                      </span>
                    )}
                  </div>
                  <div className="text-sm text-ink leading-relaxed">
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
