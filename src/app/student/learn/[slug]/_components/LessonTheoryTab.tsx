"use client";

import React from "react";
import { BookOpen, Lightbulb, Zap } from "lucide-react";
import { ChemFormula } from "@/components/chem/ChemFormula";
import { LessonTheoryViewer } from "@/components/chem/LessonTheoryViewer";
import { formatChemicalProse, type IupacGlossaryItem } from "../_data/types";

interface LessonTheoryTabProps {
  contentMarkdown: string;
  topicTitle: string;
  durationMinutes: number;
  keyEquations: string[];
  iupacGlossary: IupacGlossaryItem[];
  conservationTips: string[];
  onNavigateToSimulation: () => void;
  onNavigateToQuiz: () => void;
}

export function LessonTheoryTab({
  contentMarkdown,
  topicTitle,
  durationMinutes,
  keyEquations,
  iupacGlossary,
  conservationTips,
  onNavigateToSimulation,
  onNavigateToQuiz,
}: LessonTheoryTabProps) {
  return (
    <div className="space-y-6">
      <LessonTheoryViewer
        contentMarkdown={contentMarkdown}
        topicTitle={topicTitle}
        durationMinutes={durationMinutes}
        onNavigateToSimulation={onNavigateToSimulation}
        onNavigateToQuiz={onNavigateToQuiz}
      />

      {keyEquations.length > 0 && (
        <div className="rounded-3xl lab-glass-card border border-sky-500/30 p-6 space-y-4 bg-sky-950/10">
          <h3 className="text-sm font-bold text-sky-300 flex items-center gap-2">
            <Zap className="w-4 h-4 text-sky-400 shrink-0" />
            Phương Trình Hóa Học Trọng Tâm Cần Nhớ ({keyEquations.length})
          </h3>
          <div className="grid grid-cols-1 gap-2.5">
            {keyEquations.map((eq, i) => (
              <div
                key={i}
                className="p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800 flex items-center justify-between gap-3 text-xs font-mono"
              >
                <div className="min-w-0 overflow-x-auto">
                  <ChemFormula content={`$${eq}$`} />
                </div>
                <span className="text-[10px] text-slate-500 font-bold px-2 py-0.5 rounded bg-slate-900 border border-slate-800 shrink-0 whitespace-nowrap">
                  PTPỨ #{i + 1}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {iupacGlossary.length > 0 && (
        <div className="rounded-3xl lab-glass-card border border-purple-500/30 p-6 space-y-4 bg-purple-950/10">
          <h3 className="text-sm font-bold text-purple-300 flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-purple-400 shrink-0" />
            Bảng Danh Pháp IUPAC Chuẩn GDPT 2018 Trong Bài
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {iupacGlossary.map((term, i) => (
              <div
                key={i}
                className="p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#00F5D4] min-w-0">{term.iupac}</span>
                  {term.pronunciation && (
                    <span className="text-[10px] font-mono text-purple-300 bg-purple-500/15 px-1.5 py-0.5 rounded border border-purple-500/30 shrink-0 whitespace-nowrap">
                      {term.pronunciation}
                    </span>
                  )}
                </div>
                <div className="text-[11px] text-slate-400">
                  Tên SGK cũ: <span className="line-through text-slate-500">{term.old}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {conservationTips.length > 0 && (
        <div className="rounded-3xl lab-glass-card border border-amber-500/30 p-6 space-y-3 bg-amber-950/10">
          <h3 className="text-sm font-bold text-amber-300 flex items-center gap-2">
            <Lightbulb className="w-4 h-4 text-amber-400" />
            Mẹo Giải Nhanh &amp; 4 Định Luật Bảo Toàn
          </h3>
          <div className="space-y-2">
            {conservationTips.map((tip, i) => (
              <div
                key={i}
                className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 text-xs text-slate-300 flex items-start gap-2.5"
              >
                <span className="w-5 h-5 rounded-full bg-amber-500/15 text-amber-400 font-mono text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                  {i + 1}
                </span>
                <ChemFormula content={formatChemicalProse(tip)} />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
