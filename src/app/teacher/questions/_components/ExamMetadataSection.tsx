"use client";

import React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  FlaskConical,
  Globe,
  Lock,
  Save,
} from "lucide-react";
import type {
  ExamDetail,
  ExamSummary,
  StatusMessage,
  TextbookSeries,
} from "./types";

interface ExamMetadataSectionProps {
  examsList: ExamSummary[];
  selectedExamId: string;
  onSelectExamChange: (newId: string) => void;
  statusMsg: StatusMessage | null;
  exam: ExamDetail | null;
  metaTitle: string;
  onMetaTitleChange: (value: string) => void;
  metaGrade: number;
  onMetaGradeChange: (value: number) => void;
  metaSeries: TextbookSeries;
  onMetaSeriesChange: (value: TextbookSeries) => void;
  metaDuration: number;
  onMetaDurationChange: (value: number) => void;
  savingMeta: boolean;
  onSaveExamMeta: (e: React.FormEvent) => void;
  onTogglePublish: () => void;
}

export function ExamMetadataSection({
  examsList,
  selectedExamId,
  onSelectExamChange,
  statusMsg,
  exam,
  metaTitle,
  onMetaTitleChange,
  metaGrade,
  onMetaGradeChange,
  metaSeries,
  onMetaSeriesChange,
  metaDuration,
  onMetaDurationChange,
  savingMeta,
  onSaveExamMeta,
  onTogglePublish,
}: ExamMetadataSectionProps) {
  return (
    <section className="lab-glass-card rounded-3xl p-6 border border-[#8B5CF6]/40 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#8B5CF6]/20 text-purple-300 border border-[#8B5CF6]/40">
            <FlaskConical className="w-3 h-3 text-[#00F5D4] shrink-0" />
            NGÂN HÀNG &amp; BIÊN TẬP CÂU HỎI KATEX
          </span>
          <h1 className="text-xl sm:text-2xl font-black text-white mt-1">
            Trình Soạn Thảo Từng Câu Hỏi Chuẩn THPT 2025
          </h1>
        </div>

        <div className="w-full sm:w-80">
          <label className="text-[11px] text-slate-400 font-semibold block mb-1">
            Chọn đề thi cần biên tập:
          </label>
          <select
            value={selectedExamId}
            onChange={(e) => onSelectExamChange(e.target.value)}
            className="w-full h-10 px-3 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white focus:border-[#00F5D4] focus:outline-none"
          >
            <option value="">-- Chọn đề thi --</option>
            {examsList.map((ex) => (
              <option key={ex.id} value={ex.id}>
                [{ex.code}] {ex.title} ({ex.questionCount} câu)
              </option>
            ))}
          </select>
        </div>
      </div>

      {statusMsg && (
        <div
          className={`p-3.5 rounded-2xl border text-xs font-semibold flex items-center gap-2 ${
            statusMsg.type === "success"
              ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-300"
              : "bg-rose-500/15 border-rose-500/40 text-rose-200"
          }`}
        >
          {statusMsg.type === "success" ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertTriangle className="w-4 h-4 shrink-0" />
          )}
          <span>{statusMsg.text}</span>
        </div>
      )}

      {exam && (
        <form
          onSubmit={onSaveExamMeta}
          className="pt-4 border-t border-slate-800/80 space-y-4 text-xs"
        >
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
            <div className="md:col-span-4 space-y-1">
              <label className="text-[11px] font-bold text-slate-400 block">
                Tiêu đề đề thi ({exam.code})
              </label>
              <input
                type="text"
                value={metaTitle}
                onChange={(e) => onMetaTitleChange(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-slate-950 border border-slate-800 text-white focus:border-[#00F5D4] focus:outline-none"
              />
            </div>
            <div className="md:col-span-2 space-y-1">
              <label className="text-[11px] font-bold text-slate-400 block">Khối lớp</label>
              <select
                value={metaGrade}
                onChange={(e) => onMetaGradeChange(Number(e.target.value))}
                className="w-full h-10 px-3 rounded-xl bg-slate-950 border border-slate-800 text-white focus:border-[#00F5D4] focus:outline-none"
              >
                <option value={12}>Lớp 12</option>
                <option value={11}>Lớp 11</option>
                <option value={10}>Lớp 10</option>
              </select>
            </div>
            <div className="md:col-span-2 space-y-1">
              <label className="text-[11px] font-bold text-slate-400 block">Bộ sách</label>
              <select
                value={metaSeries}
                onChange={(e) => onMetaSeriesChange(e.target.value as TextbookSeries)}
                className="w-full h-10 px-3 rounded-xl bg-slate-950 border border-slate-800 text-white focus:border-[#00F5D4] focus:outline-none"
              >
                <option value="KNTT">KNTT</option>
                <option value="CTST">CTST</option>
                <option value="CD">CD</option>
              </select>
            </div>
            <div className="md:col-span-2 space-y-1">
              <label className="text-[11px] font-bold text-slate-400 block">Phút</label>
              <input
                type="number"
                min={1}
                max={300}
                value={metaDuration}
                onChange={(e) => onMetaDurationChange(Number(e.target.value))}
                className="w-full h-10 px-3 rounded-xl bg-slate-950 border border-slate-800 text-white font-mono focus:border-[#00F5D4] focus:outline-none"
              />
            </div>
            <div className="md:col-span-2 flex items-center gap-2">
              <button
                type="submit"
                disabled={savingMeta}
                className="w-full h-10 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Save className="w-3.5 h-3.5 text-[#00F5D4] shrink-0" />
                <span>{savingMeta ? "Đang lưu" : "Lưu Đề"}</span>
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <div className="flex items-center gap-3">
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold border ${
                  exam.isPublished
                    ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/40"
                    : "bg-amber-500/15 text-amber-300 border-amber-500/40"
                }`}
              >
                {exam.isPublished ? (
                  <>
                    <Globe className="w-3.5 h-3.5" />
                    <span>ĐANG CÔNG KHAI</span>
                  </>
                ) : (
                  <>
                    <Lock className="w-3.5 h-3.5" />
                    <span>BẢN NHÁP (CHƯA CÔNG KHAI)</span>
                  </>
                )}
              </span>
              <span className="text-slate-400">
                Tổng số câu hiện tại:{" "}
                <strong className="text-white">{exam.questions.length}</strong> câu
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onTogglePublish}
                className={`px-4 py-2 rounded-xl font-black text-xs flex items-center gap-1.5 cursor-pointer transition ${
                  exam.isPublished
                    ? "bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-300"
                    : exam.questions.length === 0
                    ? "bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed"
                    : "bg-[#00F5D4] hover:brightness-110 text-slate-950 shadow-lg shadow-[#00F5D4]/20"
                }`}
              >
                {exam.isPublished ? (
                  <>
                    <Lock className="w-3.5 h-3.5" />
                    <span>Thu Hồi Về Nháp</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Xuất Bản Đề Thi</span>
                  </>
                )}
              </button>

              {exam.isPublished && (
                <Link
                  href={`/student/exam/${exam.id}`}
                  target="_blank"
                  className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[#00F5D4] font-bold text-xs inline-flex items-center gap-1.5"
                >
                  <span>Xem Thử Phòng Thi</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </Link>
              )}
            </div>
          </div>
        </form>
      )}
    </section>
  );
}
