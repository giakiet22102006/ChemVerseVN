"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, BookOpen, CheckCircle2, Clock } from "lucide-react";
import { ChemFormula } from "@/components/chem/ChemFormula";
import { formatChemicalProse, parseIupacTerms, type TopicItem } from "../_data/types";

function renderIupacSymbol(sym: string) {
  if (/\d/.test(sym) && !/\s/.test(sym)) {
    const normalized = sym.replace(/\)(n)$/, ")_$1");
    return <ChemFormula content={`\\ce{${normalized}}`} />;
  }
  return sym;
}

interface TopicCardProps {
  topic: TopicItem;
  topicIdx: number;
  selectedGrade: number;
  completedSlugs: string[];
}

export function TopicCard({ topic, topicIdx, selectedGrade, completedSlugs }: TopicCardProps) {
  const topicLessons = topic.lessons || [];
  const topicCompletedCount = topicLessons.filter((l) => completedSlugs.includes(l.slug)).length;
  const topicPercent =
    topicLessons.length > 0 ? Math.round((topicCompletedCount / topicLessons.length) * 100) : 0;

  const iupacTerms = parseIupacTerms(topic.iupacTermsJson);

  return (
    <div
      id={topic.code}
      className="rounded-3xl lab-glass-card border border-slate-800 p-6 sm:p-8 space-y-6 relative overflow-hidden scroll-mt-24 transition-all duration-300"
      style={{ borderColor: `${topic.colorAccent}40` }}
    >
      {/* Glow góc thẻ */}
      <div
        className="absolute -right-10 -bottom-10 w-48 h-48 rounded-full blur-3xl pointer-events-none opacity-20"
        style={{ backgroundColor: topic.colorAccent }}
      />

      {/* Tiêu đề Chuyên đề */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border-b border-slate-800/80 pb-5">
        <div className="flex items-center gap-4">
          <div
            className="w-14 h-14 rounded-2xl flex flex-col items-center justify-center p-1 font-mono shrink-0 shadow-lg"
            style={{
              backgroundColor: `${topic.colorAccent}15`,
              border: `1.5px solid ${topic.colorAccent}60`,
              boxShadow: `0 0 16px ${topic.colorAccent}25`,
            }}
          >
            <span
              className="text-[10px] font-bold uppercase tracking-wider"
              style={{ color: topic.colorAccent }}
            >
              CĐ {String(topicIdx + 1).padStart(2, "0")}
            </span>
            <span
              className="text-base font-black leading-none mt-0.5"
              style={{ color: topic.colorAccent }}
            >
              L{topic.grade || selectedGrade}
            </span>
          </div>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-slate-300 whitespace-nowrap shrink-0">
                CHUYÊN ĐỀ #{topicIdx + 1}
              </span>
              <span className="text-xs text-slate-400">
                Bộ sách: <strong>{topic.textbookSeries}</strong>
              </span>
            </div>
            <h2 className="text-lg sm:text-xl font-bold text-white mt-1">{topic.title}</h2>
          </div>
        </div>

        {/* Tiến độ chuyên đề */}
        <div className="flex items-center gap-4 w-full md:w-auto justify-between md:justify-end">
          <div className="text-left md:text-right">
            <div className="text-[11px] text-slate-400 font-medium">Tiến độ hoàn thành</div>
            <div className="text-sm font-bold font-mono" style={{ color: topic.colorAccent }}>
              {topicCompletedCount} / {topicLessons.length} bài ({topicPercent}%)
            </div>
          </div>
          <div className="w-11 h-11 rounded-full border-2 border-slate-800 flex items-center justify-center text-[11px] font-mono font-bold text-white shrink-0">
            {topicPercent}%
          </div>
        </div>
      </div>

      {/* Mô tả & Thuật ngữ IUPAC */}
      <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">{topic.description}</p>

      {iupacTerms.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <span className="text-[11px] font-mono text-slate-400 mr-1">Danh pháp trọng tâm:</span>
          {iupacTerms.slice(0, 4).map((term, i) => (
            <span
              key={i}
              className="text-[11px] px-2 py-0.5 rounded-lg bg-slate-900/90 border border-slate-800 text-slate-200 font-mono inline-flex items-center gap-1"
            >
              <span>{renderIupacSymbol(term.symbol)}</span>
              <span>➔</span>
              <strong className="text-[#00F5D4]">{term.iupacName}</strong>
            </span>
          ))}
        </div>
      )}

      {/* Danh sách các bài học thuộc Chuyên đề */}
      <div className="space-y-3 pt-2">
        <div className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
          <BookOpen className="w-3.5 h-3.5 text-[#00F5D4] shrink-0" />
          Các Bài Học Trong Chuyên Đề:
        </div>

        <div className="grid grid-cols-1 gap-3">
          {topicLessons.map((lesson, lessonIdx) => {
            const isCompleted = completedSlugs.includes(lesson.slug);

            return (
              <div
                key={lesson.id}
                className={`p-4 sm:p-5 rounded-2xl border transition-all duration-300 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 ${
                  isCompleted
                    ? "bg-emerald-500/5 border-emerald-500/30"
                    : "bg-slate-950/80 border-slate-800/80 hover:border-slate-700 hover:bg-slate-900/50"
                }`}
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                      isCompleted
                        ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/40"
                        : "bg-slate-900 text-slate-400 border border-slate-800"
                    }`}
                  >
                    {isCompleted ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                    ) : (
                      <span className="font-mono text-xs font-bold">{lessonIdx + 1}</span>
                    )}
                  </div>

                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-bold text-white hover:text-[#00F5D4] transition">
                        <Link href={`/student/learn/${lesson.slug}`}>{lesson.title}</Link>
                      </h3>
                      {isCompleted && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 whitespace-nowrap shrink-0">
                          ĐÃ HOÀN THÀNH
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-400 line-clamp-2">
                      {formatChemicalProse(lesson.summary)}
                    </p>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500 font-mono pt-1">
                      <span className="flex items-center gap-1 text-slate-400 whitespace-nowrap">
                        <Clock className="w-3 h-3 shrink-0" />
                        {lesson.durationMinutes} phút học
                      </span>
                      <span>•</span>
                      <span className="text-slate-400">Tích hợp Mô phỏng &amp; Trắc nghiệm</span>
                    </div>
                  </div>
                </div>

                <Link
                  href={`/student/learn/${lesson.slug}`}
                  className={`w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition shadow-md shrink-0 whitespace-nowrap cursor-pointer ${
                    isCompleted
                      ? "bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-700"
                      : "bg-gradient-to-r from-[#00F5D4] to-cyan-400 text-slate-950 hover:brightness-110 shadow-[#00F5D4]/20"
                  }`}
                >
                  <span>{isCompleted ? "Ôn lại bài học" : "Bắt đầu học ngay"}</span>
                  <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                </Link>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
