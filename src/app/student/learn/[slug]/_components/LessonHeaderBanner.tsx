"use client";

import React from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, ChevronRight, Clock } from "lucide-react";
import { ChemFormula } from "@/components/chem/ChemFormula";
import { formatChemicalProse, type LessonData, type LessonTab } from "../_data/types";

const LESSON_TABS: ReadonlyArray<{ id: LessonTab; label: string; color: string }> = [
  { id: "THEORY", label: "📖 Lý Thuyết Trọng Tâm", color: "#00F5D4" },
  { id: "SIMULATION", label: "🔬 Mô Phỏng Nhúng", color: "#EC4899" },
  { id: "QUIZ", label: "✍️ Luyện Tập Nhanh", color: "#F59E0B" },
  { id: "AI_TUTOR", label: "🤖 Hỏi Gia Sư AI", color: "#8B5CF6" },
  { id: "FLASHCARDS", label: "🃏 Thẻ Ghi Nhớ (Flashcards)", color: "#38BDF8" },
];

interface LessonHeaderBannerProps {
  lesson: LessonData;
  isCompleted: boolean;
  activeTab: LessonTab;
  onToggleComplete: () => void;
  onSelectTab: (tab: LessonTab) => void;
}

export function LessonHeaderBanner({
  lesson,
  isCompleted,
  activeTab,
  onToggleComplete,
  onSelectTab,
}: LessonHeaderBannerProps) {
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-400">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <Link
            href="/student/learn"
            className="hover:text-white flex items-center gap-1 transition font-medium whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
            Lộ trình học tập
          </Link>
          <ChevronRight className="w-3.5 h-3.5 opacity-50 shrink-0" />
          <span className="text-slate-300 whitespace-nowrap shrink-0">Lớp {lesson.topic.grade}</span>
          <ChevronRight className="w-3.5 h-3.5 opacity-50 shrink-0" />
          <span className="text-[#00F5D4] truncate max-w-[200px] sm:max-w-none">
            {lesson.topic.title}
          </span>
        </div>

        <button
          type="button"
          onClick={onToggleComplete}
          className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer border whitespace-nowrap shrink-0 ${
            isCompleted
              ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/40 hover:bg-emerald-500/30"
              : "bg-slate-900 text-slate-300 border-slate-700 hover:border-slate-500"
          }`}
        >
          <CheckCircle2
            className={`w-4 h-4 shrink-0 ${isCompleted ? "text-emerald-400" : "text-slate-500"}`}
          />
          <span>{isCompleted ? "Đã Hoàn Thành Bài Học" : "Đánh Dấu Hoàn Thành"}</span>
        </button>
      </div>

      <section className="rounded-3xl lab-glass-card border border-slate-800 p-6 sm:p-7 space-y-3 relative overflow-hidden bg-gradient-to-br from-slate-900/90 via-[#0A0F1D] to-slate-950">
        <div className="flex flex-wrap items-center gap-2">
          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-[#00F5D4]/15 text-[#00F5D4] border border-[#00F5D4]/40 whitespace-nowrap shrink-0">
            {lesson.topic.code}
          </span>
          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-purple-500/15 text-purple-300 border border-purple-500/30 whitespace-nowrap shrink-0">
            Sách {lesson.topic.textbookSeries}
          </span>
          <span className="flex items-center gap-1 text-[11px] text-slate-400 font-mono whitespace-nowrap shrink-0">
            <Clock className="w-3 h-3 text-slate-400 shrink-0" />
            {lesson.durationMinutes} phút
          </span>
        </div>

        <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight">{lesson.title}</h1>
        <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-3xl">
          <ChemFormula content={formatChemicalProse(lesson.summary)} />
        </p>

        <div className="pt-4 border-t border-slate-800/80 flex items-center gap-2 overflow-x-auto max-w-full scrollbar-none">
          {LESSON_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectTab(tab.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap shrink-0 cursor-pointer border ${
                activeTab === tab.id
                  ? "bg-slate-900 border font-black shadow-sm"
                  : "bg-slate-950/60 text-slate-400 hover:text-white border-transparent hover:bg-slate-900/40"
              }`}
              style={
                activeTab === tab.id ? { borderColor: `${tab.color}70`, color: tab.color } : {}
              }
            >
              {tab.label}
            </button>
          ))}
        </div>
      </section>
    </>
  );
}
