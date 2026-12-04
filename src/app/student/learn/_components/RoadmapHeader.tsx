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
    <section className="relative overflow-hidden rounded-3xl lab-glass-card border border-[#00F5D4]/30 p-6 sm:p-8 bg-gradient-to-br from-slate-900/90 via-[#0A0F1D] to-slate-950">
      <div className="absolute -right-20 -top-20 w-80 h-80 bg-[#00F5D4]/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -left-20 -bottom-20 w-80 h-80 bg-purple-600/10 rounded-full blur-3xl pointer-events-none" />

      <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="space-y-2">
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold bg-[#00F5D4]/15 text-[#00F5D4] border border-[#00F5D4]/40">
            <BookOpen className="w-3.5 h-3.5 shrink-0" />
            LỘ TRÌNH BÀI HỌC TƯƠNG TÁC 4-TRONG-1 • GDPT 2018
          </span>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
            Lộ Trình Học Hóa Học — Lớp {selectedGrade}
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 max-w-2xl">
            Học lý thuyết cô đọng, tương tác với phòng thí nghiệm ảo nhúng trực tiếp,
            luyện tập trắc nghiệm tức thì và giải đáp thắc mắc cùng Gia sư Socratic AI.
          </p>
        </div>

        {/* Khối lớp filter */}
        <div className="flex items-center gap-2 p-1.5 rounded-2xl bg-slate-950/80 border border-slate-800 shrink-0">
          {[10, 11, 12].map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => onSelectGrade(g)}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                selectedGrade === g
                  ? "bg-[#00F5D4] text-slate-950 shadow-md shadow-[#00F5D4]/20"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              Lớp {g}
            </button>
          ))}
        </div>
      </div>

      {/* Tiến độ tổng quan */}
      <div className="mt-6 pt-6 border-t border-slate-800/80 grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 rounded-2xl bg-slate-950/70 border border-slate-800/80 flex items-center justify-between">
          <div>
            <div className="text-xs text-slate-400 font-medium">Tiến độ lộ trình</div>
            <div className="text-xl font-black text-[#00F5D4] mt-0.5">
              {progressPercent}% Hoàn thành
            </div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-[#00F5D4]/15 border border-[#00F5D4]/30 flex items-center justify-center text-[#00F5D4]">
            <Trophy className="w-5 h-5" />
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-slate-950/70 border border-slate-800/80 flex items-center justify-between">
          <div>
            <div className="text-xs text-slate-400 font-medium">Số bài học đã xong</div>
            <div className="text-xl font-black text-white mt-0.5">
              {completedCount} / {totalLessonsCount} bài
            </div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-purple-500/15 border border-purple-500/30 flex items-center justify-center text-purple-400">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-slate-950/70 border border-slate-800/80 flex items-center justify-between">
          <div>
            <div className="text-xs text-slate-400 font-medium">Chuyên đề trọng tâm</div>
            <div className="text-xl font-black text-sky-400 mt-0.5">
              {topicsCount} Chuyên đề
            </div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-sky-500/15 border border-sky-500/30 flex items-center justify-center text-sky-400">
            <Layers className="w-5 h-5" />
          </div>
        </div>
      </div>
    </section>
  );
}
