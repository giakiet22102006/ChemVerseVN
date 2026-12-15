"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Pencil, RefreshCw, Sparkles } from "lucide-react";
import {
  getErrorMessage,
  PRESET_TOPICS_BY_GRADE,
  type AiGeneratedExamResult,
  type TextbookSeries,
} from "./types";

interface AiExamGeneratorFormProps {
  onExamCreated: () => void;
}

export function AiExamGeneratorForm({ onExamCreated }: AiExamGeneratorFormProps) {
  const [aiGrade, setAiGrade] = useState<number>(12);
  const [aiTopic, setAiTopic] = useState<string>(PRESET_TOPICS_BY_GRADE[12][0]);
  const [aiSeries, setAiSeries] = useState<TextbookSeries>("KNTT");
  const [aiTitle, setAiTitle] = useState("");
  const [aiP1, setAiP1] = useState<number>(18);
  const [aiP2, setAiP2] = useState<number>(4);
  const [aiP3, setAiP3] = useState<number>(6);
  const [generatingAi, setGeneratingAi] = useState(false);
  const [aiResult, setAiResult] = useState<AiGeneratedExamResult | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);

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
      const json = (await res.json()) as AiGeneratedExamResult & {
        ok?: boolean;
        error?: string;
      };
      if (!res.ok || !json.ok) {
        setAiError(json.error || "Lỗi sinh đề thi AI.");
        return;
      }
      setAiResult(json);
      onExamCreated();
    } catch (err: unknown) {
      setAiError("Lỗi kết nối: " + getErrorMessage(err));
    } finally {
      setGeneratingAi(false);
    }
  };

  return (
    <section className="surface-card p-6 sm:p-8 space-y-6 animate-panel-in">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <h2 className="font-display text-xl font-bold text-ink flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-accent shrink-0" />
            <span>Sinh đề tự động bằng AI theo ma trận 2025</span>
          </h2>
          <p className="text-sm text-ink-secondary">
            Đề sinh ra được lưu trực tiếp vào ngân hàng để thầy/cô tùy chỉnh thêm trong trình biên tập câu hỏi.
          </p>
        </div>
      </div>

      {aiError && (
        <div className="p-3.5 rounded-xl bg-phenol-soft border border-phenol/30 text-sm text-phenol-ink font-medium">
          {aiError}
        </div>
      )}

      <form
        onSubmit={handleGenerateAiExam}
        className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end text-sm"
      >
        <div className="space-y-1.5">
          <label className="font-medium text-ink block">Khối lớp</label>
          <select
            value={aiGrade}
            onChange={(e) => {
              const g = Number(e.target.value);
              setAiGrade(g);
              setAiTopic(PRESET_TOPICS_BY_GRADE[g]?.[0] || "");
            }}
            className="w-full h-10 px-3.5 rounded-xl bg-surface border border-line-strong text-sm text-ink focus:border-accent focus:outline-none transition-colors"
          >
            <option value={12}>Lớp 12</option>
            <option value={11}>Lớp 11</option>
            <option value={10}>Lớp 10</option>
          </select>
        </div>

        <div className="space-y-1.5">
          <label className="font-medium text-ink block">Chuyên đề trọng tâm</label>
          <select
            value={aiTopic}
            onChange={(e) => setAiTopic(e.target.value)}
            className="w-full h-10 px-3.5 rounded-xl bg-surface border border-line-strong text-sm text-ink focus:border-accent focus:outline-none transition-colors"
          >
            {(PRESET_TOPICS_BY_GRADE[aiGrade] || []).map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <label className="font-medium text-ink block">Bộ sách</label>
          <select
            value={aiSeries}
            onChange={(e) => setAiSeries(e.target.value as TextbookSeries)}
            className="w-full h-10 px-3.5 rounded-xl bg-surface border border-line-strong text-sm text-ink focus:border-accent focus:outline-none transition-colors"
          >
            <option value="KNTT">Kết nối tri thức</option>
            <option value="CTST">Chân trời sáng tạo</option>
            <option value="CD">Cánh diều</option>
          </select>
        </div>

        <div className="md:col-span-2 space-y-1.5">
          <label className="font-medium text-ink block">Tiêu đề đề thi (tùy chọn)</label>
          <input
            type="text"
            value={aiTitle}
            onChange={(e) => setAiTitle(e.target.value)}
            placeholder="VD: Đề luyện tập Ester lớp 12A1"
            className="w-full h-10 px-3.5 rounded-xl bg-surface border border-line-strong text-sm text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none transition-colors"
          />
        </div>

        <div className="grid grid-cols-3 gap-2 items-end">
          <div className="space-y-1.5">
            <label className="font-medium text-ink block">Phần I</label>
            <input
              type="number"
              min={1}
              max={24}
              value={aiP1}
              onChange={(e) => setAiP1(Number(e.target.value))}
              className="w-full h-10 px-2.5 rounded-xl bg-surface border border-line-strong text-sm text-ink tabular-nums focus:border-accent focus:outline-none transition-colors"
            />
          </div>
          <div className="space-y-1.5">
            <label className="font-medium text-ink block">Phần II</label>
            <input
              type="number"
              min={1}
              max={8}
              value={aiP2}
              onChange={(e) => setAiP2(Number(e.target.value))}
              className="w-full h-10 px-2.5 rounded-xl bg-surface border border-line-strong text-sm text-ink tabular-nums focus:border-accent focus:outline-none transition-colors"
            />
          </div>
          <div className="space-y-1.5">
            <label className="font-medium text-ink block">Phần III</label>
            <input
              type="number"
              min={1}
              max={10}
              value={aiP3}
              onChange={(e) => setAiP3(Number(e.target.value))}
              className="w-full h-10 px-2.5 rounded-xl bg-surface border border-line-strong text-sm text-ink tabular-nums focus:border-accent focus:outline-none transition-colors"
            />
          </div>
        </div>

        <div className="md:col-span-3 pt-2">
          <button
            type="submit"
            disabled={generatingAi}
            className="btn-primary"
          >
            {generatingAi ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>Đang sinh đề thi bằng AI...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>Sinh đề thi và lưu vào kho đề</span>
              </>
            )}
          </button>
        </div>
      </form>

      {aiResult && (
        <div className="p-5 rounded-2xl bg-success-soft border border-success/30 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-sm font-semibold text-success-ink flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>Đã sinh thành công: {aiResult.title}</span>
              </div>
              <div className="text-xs text-ink-secondary mt-1 tabular-nums">
                {aiResult.questions?.length || 0} câu hỏi · Mã đề:{" "}
                <strong className="font-code text-accent-ink">
                  {aiResult.savedExam?.code || "N/A"}
                </strong>
              </div>
            </div>

            {aiResult.savedExam?.id && (
              <Link
                href={`/teacher/questions?examId=${aiResult.savedExam.id}`}
                className="btn-primary !min-h-10 !py-2 text-sm"
              >
                <Pencil className="w-4 h-4" />
                <span>Mở trình biên tập câu hỏi</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
