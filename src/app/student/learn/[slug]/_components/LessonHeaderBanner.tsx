"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BookOpen,
  Bot,
  CheckCircle2,
  ChevronRight,
  Clock,
  FlaskConical,
  HelpCircle,
  Layers,
} from "lucide-react";
import { ChemFormula } from "@/components/chem/ChemFormula";
import { formatChemicalProse, type LessonData, type LessonTab } from "../_data/types";

const LESSON_TABS: ReadonlyArray<{
  id: LessonTab;
  label: string;
  Icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: "THEORY", label: "Lý thuyết trọng tâm", Icon: BookOpen },
  { id: "SIMULATION", label: "Mô phỏng nhúng", Icon: FlaskConical },
  { id: "QUIZ", label: "Luyện tập nhanh", Icon: HelpCircle },
  { id: "AI_TUTOR", label: "Hỏi gia sư AI", Icon: Bot },
  { id: "FLASHCARDS", label: "Thẻ ghi nhớ", Icon: Layers },
];

interface LessonHeaderBannerProps {
  lesson: LessonData;
  isCompleted: boolean;
  isSavingComplete?: boolean;
  activeTab: LessonTab;
  onToggleComplete: () => void;
  onSelectTab: (tab: LessonTab) => void;
}

export function LessonHeaderBanner({
  lesson,
  isCompleted,
  isSavingComplete = false,
  activeTab,
  onToggleComplete,
  onSelectTab,
}: LessonHeaderBannerProps) {
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-ink-secondary">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <Link
            href="/student/learn"
            className="text-accent hover:text-accent-hover hover:underline flex items-center gap-1 transition-colors font-semibold whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" />
            Lộ trình học tập
          </Link>
          <ChevronRight className="w-4 h-4 text-ink-muted shrink-0" />
          <span className="text-ink-secondary whitespace-nowrap shrink-0">
            Lớp {lesson.topic.grade}
          </span>
          <ChevronRight className="w-4 h-4 text-ink-muted shrink-0" />
          <span className="text-ink font-medium truncate max-w-[200px] sm:max-w-none">
            {lesson.topic.title}
          </span>
        </div>

        <button
          type="button"
          onClick={onToggleComplete}
          disabled={isSavingComplete}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer border whitespace-nowrap shrink-0 disabled:opacity-60 disabled:cursor-not-allowed ${
            isCompleted
              ? "bg-success-soft text-success-ink border-success/30 hover:bg-success/15"
              : "bg-surface text-ink-secondary border-line-strong hover:text-ink hover:bg-subtle"
          }`}
        >
          <CheckCircle2
            className={`w-4 h-4 shrink-0 ${isCompleted ? "text-success" : "text-ink-muted"}`}
          />
          <span>
            {isSavingComplete
              ? "Đang lưu tiến độ..."
              : isCompleted
                ? "Đã hoàn thành bài học"
                : "Đánh dấu hoàn thành"}
          </span>
        </button>
      </div>

      <section className="rounded-3xl bg-surface border border-line p-6 sm:p-7 space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="px-2.5 py-0.5 rounded-lg text-xs font-code font-semibold bg-accent-soft text-accent-ink border border-accent/20 whitespace-nowrap shrink-0">
            {lesson.topic.code}
          </span>
          <span className="px-2.5 py-0.5 rounded-lg text-xs font-semibold bg-subtle text-ink-secondary border border-line whitespace-nowrap shrink-0">
            Sách {lesson.topic.textbookSeries}
          </span>
          <span className="flex items-center gap-1 text-xs text-ink-muted whitespace-nowrap shrink-0 tabular-nums">
            <Clock className="w-3.5 h-3.5 text-ink-muted shrink-0" />
            {lesson.durationMinutes} phút
          </span>
        </div>

        <h1 className="font-display text-xl sm:text-2xl font-bold text-ink tracking-tight">
          {lesson.title}
        </h1>
        <p className="text-sm text-ink-secondary leading-relaxed max-w-3xl">
          <ChemFormula content={formatChemicalProse(lesson.summary)} />
        </p>

        <div
          role="tablist"
          aria-label="Chế độ học trong bài"
          className="pt-4 border-t border-line flex items-center gap-1.5 overflow-x-auto max-w-full scrollbar-none"
        >
          {LESSON_TABS.map(({ id, label, Icon }) => {
            const isActive = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => onSelectTab(id)}
                className={`relative px-3.5 py-2 rounded-xl text-sm whitespace-nowrap shrink-0 cursor-pointer border inline-flex items-center gap-1.5 transition-colors ${
                  isActive
                    ? "bg-accent-soft text-accent-ink border-accent/30 font-semibold"
                    : "bg-transparent text-ink-secondary hover:text-ink hover:bg-subtle border-transparent font-medium"
                }`}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 ${isActive ? "text-accent" : "text-ink-muted"}`}
                />
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </section>
    </>
  );
}
