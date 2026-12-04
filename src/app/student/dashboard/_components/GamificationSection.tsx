"use client";

import React from "react";
import Link from "next/link";
import { Atom, CheckCircle2, Flame, Swords, Trophy } from "lucide-react";
import type { DailyQuest, getElementProgress } from "@/lib/gamification";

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
  elementProgress: ReturnType<typeof getElementProgress>;
  dailyQuests: DailyQuest[];
}

export function GamificationSection({
  studentXp,
  elementProgress,
  dailyQuests,
}: GamificationSectionProps) {
  return (
    <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div className="lg:col-span-2 rounded-3xl p-6 sm:p-7 bg-gradient-to-br from-slate-900 via-slate-900 to-teal-950/40 border border-teal-500/30 relative overflow-hidden shadow-2xl">
        <div className="absolute top-0 right-0 w-80 h-80 bg-[#00F5D4]/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#00F5D4]/15 border border-[#00F5D4]/30 text-[#00F5D4] text-xs font-bold uppercase tracking-wider">
              <Atom className="w-3.5 h-3.5 animate-spin-slow" />
              Hệ Thống Tiến Hóa 118 Nguyên Tố
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-white mt-1">
              Nguyên Tố Bản Mệnh:{" "}
              <span style={{ color: elementProgress.currentElement.color }}>
                {elementProgress.currentElement.name} ({elementProgress.currentElement.symbol})
              </span>
            </h2>
          </div>

          <div className="flex items-center gap-2 px-4 py-2 rounded-2xl bg-slate-950/80 border border-slate-800 text-xs">
            <span className="text-xl">{elementProgress.currentRank.icon}</span>
            <div>
              <div className="font-extrabold text-white">{elementProgress.currentRank.name}</div>
              <div className="text-[10px] text-slate-400">{elementProgress.currentRank.titleEn}</div>
            </div>
          </div>
        </div>

        <div className="relative z-10 grid grid-cols-1 sm:grid-cols-4 gap-6 items-center pt-5">
          <div className="sm:col-span-1 flex flex-col items-center justify-center">
            <div
              className="w-24 h-28 rounded-2xl p-2.5 flex flex-col justify-between border-2 transition-transform hover:scale-105 shadow-2xl"
              style={{
                backgroundColor: `${elementProgress.currentElement.color}15`,
                borderColor: elementProgress.currentElement.color,
                boxShadow: `0 10px 30px ${elementProgress.currentElement.glowColor}`,
              }}
            >
              <div className="flex justify-between items-start gap-1 text-[10px] font-mono font-bold text-slate-300">
                <span className="shrink-0">Z={elementProgress.currentElement.z}</span>
                <span className="text-[9px] font-semibold opacity-85 truncate text-right">
                  {ELEMENT_CATEGORY_BADGES[elementProgress.currentElement.category] ||
                    elementProgress.currentElement.category}
                </span>
              </div>
              <div
                className="text-3xl font-black text-center"
                style={{ color: elementProgress.currentElement.color }}
              >
                {elementProgress.currentElement.symbol}
              </div>
              <div className="text-center">
                <div className="text-[11px] font-bold text-white truncate">
                  {elementProgress.currentElement.name}
                </div>
                {elementProgress.currentElement.englishName &&
                  elementProgress.currentElement.englishName !==
                    elementProgress.currentElement.name && (
                    <div className="text-[9px] text-slate-400 truncate">
                      {elementProgress.currentElement.englishName}
                    </div>
                  )}
              </div>
            </div>
          </div>

          <div className="sm:col-span-3 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
              <span className="text-slate-300 flex items-center gap-1.5">
                <Flame className="w-4 h-4 text-amber-400 shrink-0" />
                Kinh nghiệm: <strong className="text-teal-300 font-mono text-sm">{studentXp} XP</strong>
              </span>
              {elementProgress.nextElement ? (
                <span className="text-slate-400 text-[11px]">
                  Tiếp theo:{" "}
                  <strong className="text-white">
                    {elementProgress.nextElement.name} ({elementProgress.nextElement.symbol})
                  </strong>{" "}
                  • Cần {elementProgress.nextElement.minXp} XP
                </span>
              ) : (
                <span className="text-[#00F5D4] text-[11px]">
                  Đã đạt cảnh giới tối cao Oganesson (Og)!
                </span>
              )}
            </div>

            <div className="h-3.5 bg-slate-950 rounded-full overflow-hidden p-0.5 border border-slate-800">
              <div
                className="h-full rounded-full transition-all duration-500 bg-gradient-to-r from-teal-500 via-cyan-400 to-amber-400"
                style={{ width: `${elementProgress.progressPercent}%` }}
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
              <span>
                Tiến trình cấp bậc: <strong>{elementProgress.progressPercent}%</strong>
              </span>
              {elementProgress.nextElement && (
                <span>Còn thiếu {elementProgress.nextElement.minXp - studentXp} XP để thăng hoa</span>
              )}
            </div>

            <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800/80 text-[11px] text-slate-300 leading-relaxed">
              💡 <strong className="text-white">Bí ẩn nguyên tố:</strong>{" "}
              {elementProgress.currentElement.funFact}
            </div>
          </div>
        </div>
      </div>

      <div className="rounded-3xl p-6 bg-slate-900/90 border border-slate-800 space-y-4 shadow-xl flex flex-col justify-between">
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2 min-w-0">
            <Trophy className="w-5 h-5 text-amber-400 shrink-0" />
            <h3 className="font-bold text-white text-base truncate">Nhiệm Vụ Hằng Ngày</h3>
          </div>
          <span className="text-[11px] font-mono text-teal-400 font-bold whitespace-nowrap shrink-0">
            +XP Thăng Cấp
          </span>
        </div>

        <div className="space-y-2.5 flex-1">
          {dailyQuests.map((q) => (
            <Link
              key={q.id}
              href={q.link}
              className="group flex items-center justify-between gap-3 p-2.5 rounded-xl bg-slate-950/70 border border-slate-800/80 hover:border-teal-500/40 hover:bg-slate-850 transition"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div
                  className={`w-5 h-5 rounded-full flex items-center justify-center text-xs shrink-0 ${
                    q.completed
                      ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/40"
                      : "bg-slate-800 text-slate-500 border border-slate-700"
                  }`}
                >
                  {q.completed ? <CheckCircle2 className="w-3.5 h-3.5 shrink-0" /> : "○"}
                </div>
                <div className="min-w-0">
                  <div
                    className={`text-xs font-bold transition group-hover:text-white ${
                      q.completed ? "text-slate-400 line-through" : "text-slate-200"
                    }`}
                  >
                    {q.title}
                  </div>
                  <div className="text-[10px] text-slate-400 line-clamp-2 leading-snug">
                    {q.description}
                  </div>
                </div>
              </div>
              <span className="text-[11px] font-bold text-amber-400 shrink-0 whitespace-nowrap font-mono">
                +{q.xpReward} XP
              </span>
            </Link>
          ))}
        </div>

        <div className="pt-2">
          <Link
            href="/student/chembattle"
            className="w-full py-2.5 rounded-xl bg-gradient-to-r from-rose-500 to-amber-500 hover:from-rose-600 hover:to-amber-600 text-white font-bold text-xs shadow-md shadow-rose-500/20 transition flex items-center justify-center gap-2"
          >
            <Swords className="w-4 h-4 shrink-0" />
            <span>Đấu ChemBattle Nhận Thưởng</span>
          </Link>
        </div>
      </div>
    </section>
  );
}
