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

      <form
        onSubmit={handleGenerateAiExam}
        className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end text-xs"
      >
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
            onChange={(e) => setAiSeries(e.target.value as TextbookSeries)}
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
  );
}
