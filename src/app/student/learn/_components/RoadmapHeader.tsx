"use client";

import React from "react";
import { BookOpen, CheckCircle2, Layers, Trophy } from "lucide-react";

interface RoadmapHeaderProps {
  selectedGrade: number;
  onSelectGrade: (grade: number) => void;
  progressPercent: number;
  completedCount: number;
  totalLessonsCount: number;
  topicsCount: number;
}

export function RoadmapHeader({
  selectedGrade,
  onSelectGrade,
  progressPercent,
  completedCount,
  totalLessonsCount,
  topicsCount,
}: RoadmapHeaderProps) {
  return (
    <section className="rounded-3xl bg-surface border border-line p-6 sm:p-8">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="space-y-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-accent-soft text-accent-ink border border-accent/20">
            <BookOpen className="w-3.5 h-3.5 shrink-0" />
            Lộ trình bài học tương tác • GDPT 2018
          </span>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-ink tracking-tight">
            Lộ trình học hóa học — Lớp {selectedGrade}
          </h1>
          <p className="text-sm text-ink-secondary max-w-2xl leading-relaxed">
            Học lý thuyết cô đọng, quan sát mô phỏng thí nghiệm trực tiếp, luyện tập trắc nghiệm tức
            thì và hỏi đáp cùng gia sư AI theo từng bài học.
          </p>
        </div>

        {/* Khối lớp filter */}
        <div
          role="group"
          aria-label="Chọn khối lớp"
          className="flex items-center gap-1 p-1 rounded-2xl bg-subtle border border-line shrink-0"
        >
          {[10, 11, 12].map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => onSelectGrade(g)}
              className={`px-4 py-2 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
                selectedGrade === g
                  ? "bg-accent text-white"
                  : "text-ink-secondary hover:text-ink"
              }`}
            >
              Lớp {g}
            </button>
          ))}
        </div>
      </div>

      {/* Tiến độ tổng quan */}
      <div className="mt-6 pt-6 border-t border-line grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 rounded-2xl bg-subtle border border-line flex items-center justify-between">
          <div>
            <div className="text-xs text-ink-secondary font-medium">Tiến độ lộ trình</div>
            <div className="font-display text-xl font-bold text-accent-ink mt-0.5 tabular-nums">
              {progressPercent}% hoàn thành
            </div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-accent-soft text-accent flex items-center justify-center shrink-0">
            <Trophy className="w-5 h-5" />
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-subtle border border-line flex items-center justify-between">
          <div>
            <div className="text-xs text-ink-secondary font-medium">Số bài học đã xong</div>
            <div className="font-display text-xl font-bold text-ink mt-0.5 tabular-nums">
              {completedCount} / {totalLessonsCount} bài
            </div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-success-soft text-success-ink flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-subtle border border-line flex items-center justify-between">
          <div>
            <div className="text-xs text-ink-secondary font-medium">Chuyên đề trọng tâm</div>
            <div className="font-display text-xl font-bold text-ink mt-0.5 tabular-nums">
              {topicsCount} chuyên đề
            </div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-copper-soft text-copper-ink flex items-center justify-center shrink-0">
            <Layers className="w-5 h-5" />
          </div>
        </div>
      </div>
    </section>
  );
}
