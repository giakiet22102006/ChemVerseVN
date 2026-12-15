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
        <div className="rounded-3xl bg-surface border border-line p-6 space-y-4">
          <h3 className="font-display text-base font-bold text-ink flex items-center gap-2">
            <Zap className="w-4 h-4 text-accent shrink-0" />
            Phương trình hóa học trọng tâm{" "}
            <span className="tabular-nums">({keyEquations.length})</span>
          </h3>
          <div className="grid grid-cols-1 gap-2.5">
            {keyEquations.map((eq, i) => (
              <div
                key={i}
                className="p-4 rounded-2xl bg-subtle border border-line flex items-center justify-between gap-3 text-sm text-ink"
              >
                <div className="min-w-0 overflow-x-auto">
                  <ChemFormula content={`$${eq}$`} />
                </div>
                <span className="text-xs text-ink-secondary font-semibold px-2.5 py-0.5 rounded-lg bg-surface border border-line shrink-0 whitespace-nowrap tabular-nums">
                  PTPỨ #{i + 1}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {iupacGlossary.length > 0 && (
        <div className="rounded-3xl bg-surface border border-line p-6 space-y-4">
          <h3 className="font-display text-base font-bold text-ink flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-accent shrink-0" />
            Bảng danh pháp IUPAC chuẩn GDPT 2018
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {iupacGlossary.map((term, i) => (
              <div
                key={i}
                className="p-4 rounded-2xl bg-subtle border border-line space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-accent-ink min-w-0">
                    {term.iupac}
                  </span>
                  {term.pronunciation && (
                    <span className="text-xs font-code text-ink-secondary bg-surface px-2 py-0.5 rounded-md border border-line shrink-0 whitespace-nowrap">
                      {term.pronunciation}
                    </span>
                  )}
                </div>
                <div className="text-xs text-ink-muted">
                  Tên SGK cũ: <span className="line-through">{term.old}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {conservationTips.length > 0 && (
        <div className="rounded-3xl bg-surface border border-line p-6 space-y-4">
          <h3 className="font-display text-base font-bold text-ink flex items-center gap-2">
            <Lightbulb className="w-4 h-4 text-warning shrink-0" />
            Mẹo giải nhanh &amp; 4 định luật bảo toàn
          </h3>
          <div className="space-y-2.5">
            {conservationTips.map((tip, i) => (
              <div
                key={i}
                className="p-3.5 rounded-2xl bg-warning-soft/50 border border-warning/25 text-sm text-ink flex items-start gap-2.5"
              >
                <span className="w-6 h-6 rounded-full bg-surface text-warning-ink border border-warning/30 text-xs font-semibold flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                  {i + 1}
                </span>
                <div className="leading-relaxed">
                  <ChemFormula content={formatChemicalProse(tip)} />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
