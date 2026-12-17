"use client";

import React from "react";
import Link from "next/link";
import { Atom, Award, CheckCircle2, Circle, Flame, Lightbulb, Swords, Trophy } from "lucide-react";
import type { DailyQuest, getElementProgress } from "@/lib/gamification";
import { resolveThemeAccent } from "@/lib/theme-accents";

const ELEMENT_CATEGORY_BADGES: Record<string, string> = {
  nonmetal: "Phi kim",
  noble: "Khí hiếm",
  alkali: "Kiềm",
  "alkaline-earth": "Kiềm thổ",
  transition: "Chuyển tiếp",
  "post-transition": "Hậu CT",
  metalloid: "Á kim",
  halogen: "Halogen",
  lanthanide: "Lantan",
  actinide: "Actini",
  superheavy: "Siêu nặng",
};

interface GamificationSectionProps {
  studentXp: number;
  currentStreak?: number;
  longestStreak?: number;
  elementProgress: ReturnType<typeof getElementProgress>;
  dailyQuests: DailyQuest[];
}

export function GamificationSection({
  studentXp,
  currentStreak = 0,
  longestStreak = 0,
  elementProgress,
  dailyQuests,
}: GamificationSectionProps) {
  const accent = resolveThemeAccent(elementProgress.currentElement.color);

  return (
    <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div className="lg:col-span-2 rounded-3xl p-6 sm:p-7 bg-surface border border-line space-y-5">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-line">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-accent-soft text-accent-ink text-xs font-semibold border border-accent/20">
              <Atom className="w-3.5 h-3.5 text-accent shrink-0" />
              Tiến trình 118 nguyên tố
            </div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-ink">
              Nguyên tố hiện tại:{" "}
              <span style={{ color: accent.ink }}>
                {elementProgress.currentElement.name} ({elementProgress.currentElement.symbol})
              </span>
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-sodium-soft border border-sodium/25 text-sm">
              <div className="w-8 h-8 rounded-xl bg-surface text-sodium flex items-center justify-center shrink-0 border border-sodium/20">
                <Flame className="w-4 h-4" />
              </div>
              <div className="tabular-nums">
                <div className="font-semibold text-sodium-ink leading-tight">
                  Chuỗi học: {currentStreak} ngày
                </div>
                <div className="text-xs text-ink-secondary">
                  Kỷ lục {longestStreak} ngày
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2.5 px-4 py-2 rounded-2xl bg-subtle border border-line text-sm">
              <div className="w-8 h-8 rounded-xl bg-sodium-soft text-sodium-ink flex items-center justify-center shrink-0">
                <Award className="w-4 h-4" />
              </div>
              <div>
                <div className="font-semibold text-ink">{elementProgress.currentRank.name}</div>
                <div className="text-xs text-ink-muted">{elementProgress.currentRank.titleEn}</div>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-6 items-center">
          <div className="sm:col-span-1 flex flex-col items-center justify-center">
            <div
              className="w-28 h-32 rounded-2xl p-3 flex flex-col justify-between border-2"
              style={{
                backgroundColor: accent.soft,
                borderColor: accent.fill,
              }}
            >
              <div className="flex justify-between items-start gap-1 text-xs font-semibold tabular-nums text-ink-secondary">
                <span className="shrink-0">Z={elementProgress.currentElement.z}</span>
                <span className="text-[11px] font-medium truncate text-right text-ink-muted">
                  {ELEMENT_CATEGORY_BADGES[elementProgress.currentElement.category] ||
                    elementProgress.currentElement.category}
                </span>
              </div>
              <div
                className="font-display text-3xl font-bold text-center"
                style={{ color: accent.ink }}
              >
                {elementProgress.currentElement.symbol}
              </div>
              <div className="text-center">
                <div className="text-xs font-semibold text-ink truncate">
                  {elementProgress.currentElement.name}
                </div>
                {elementProgress.currentElement.englishName &&
                  elementProgress.currentElement.englishName !==
                    elementProgress.currentElement.name && (
                    <div className="text-[11px] text-ink-muted truncate">
                      {elementProgress.currentElement.englishName}
                    </div>
                  )}
              </div>
            </div>
          </div>

          <div className="sm:col-span-3 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
              <span className="text-ink-secondary font-medium flex items-center gap-1.5">
                <Flame className="w-4 h-4 text-sodium shrink-0" />
                Kinh nghiệm:{" "}
                <strong className="text-sodium-ink font-semibold tabular-nums">
                  {studentXp} XP
                </strong>
              </span>
              {elementProgress.nextElement ? (
                <span className="text-ink-muted text-xs tabular-nums">
                  Tiếp theo:{" "}
                  <strong className="text-ink font-semibold">
                    {elementProgress.nextElement.name} ({elementProgress.nextElement.symbol})
                  </strong>{" "}
                  • Cần {elementProgress.nextElement.minXp} XP
                </span>
              ) : (
                <span className="text-success-ink text-xs font-semibold">
                  Đã hoàn thành mốc Oganesson (Og)
                </span>
              )}
            </div>

            <div className="h-3 bg-subtle rounded-full overflow-hidden border border-line">
              <div
                className="h-full rounded-full bg-sodium transition-[width] duration-300"
                style={{ width: `${elementProgress.progressPercent}%` }}
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted tabular-nums">
              <span>
                Tiến trình cấp bậc:{" "}
                <strong className="text-ink font-semibold">
                  {elementProgress.progressPercent}%
                </strong>
              </span>
              {elementProgress.nextElement && (
                <span>Còn thiếu {elementProgress.nextElement.minXp - studentXp} XP</span>
              )}
            </div>

            <div className="p-3 rounded-xl bg-subtle border border-line text-xs text-ink-secondary leading-relaxed flex items-start gap-2">
              <Lightbulb className="w-4 h-4 text-warning shrink-0 mt-0.5" />
              <span>
                <strong className="text-ink font-semibold">Ghi chú nguyên tố:</strong>{" "}
                {elementProgress.currentElement.funFact}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="rounded-3xl p-6 bg-surface border border-line space-y-4 flex flex-col justify-between">
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-line">
          <div className="flex items-center gap-2 min-w-0">
            <Trophy className="w-5 h-5 text-sodium shrink-0" />
            <h3 className="font-display font-bold text-ink text-base truncate">
              Nhiệm vụ hằng ngày
            </h3>
          </div>
          <span className="text-xs text-sodium-ink font-semibold whitespace-nowrap shrink-0">
            Thưởng XP
          </span>
        </div>

        <div className="space-y-2.5 flex-1">
          {dailyQuests.map((q) => (
            <Link
              key={q.id}
              href={q.link}
              className="group flex items-center justify-between gap-3 p-3 rounded-xl bg-subtle border border-line hover:border-accent/40 hover:bg-accent-soft/40 transition-colors"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div
                  className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${
                    q.completed
                      ? "bg-success-soft text-success-ink"
                      : "text-ink-muted"
                  }`}
                >
                  {q.completed ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                  ) : (
                    <Circle className="w-4 h-4 shrink-0" />
                  )}
                </div>
                <div className="min-w-0">
                  <div
                    className={`text-sm font-semibold transition-colors group-hover:text-accent-ink ${
                      q.completed ? "text-ink-muted line-through" : "text-ink"
                    }`}
                  >
                    {q.title}
                  </div>
                  <div className="text-xs text-ink-muted line-clamp-2 leading-snug">
                    {q.description}
                  </div>
                </div>
              </div>
              <span className="text-xs font-semibold text-sodium-ink bg-sodium-soft px-2 py-0.5 rounded-lg shrink-0 whitespace-nowrap tabular-nums">
                +{q.xpReward} XP
              </span>
            </Link>
          ))}
        </div>

        <div className="pt-2">
          <Link href="/student/chembattle" className="btn-secondary w-full text-sm">
            <Swords className="w-4 h-4 text-sodium shrink-0" />
            <span>Đấu ChemBattle nhận thưởng</span>
          </Link>
        </div>
      </div>
    </section>
  );
}
