"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, BookOpen, CheckCircle2, Clock } from "lucide-react";
import { ChemFormula } from "@/components/chem/ChemFormula";
import { resolveThemeAccent } from "@/lib/theme-accents";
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
  const accent = resolveThemeAccent(topic.colorAccent);

  return (
    <div
      id={topic.code}
      className="rounded-3xl bg-surface border border-line p-6 sm:p-8 space-y-6 scroll-mt-24"
    >
      {/* Tiêu đề Chuyên đề */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border-b border-line pb-5">
        <div className="flex items-center gap-4">
          <div
            className="w-14 h-14 rounded-2xl flex flex-col items-center justify-center p-1 shrink-0 border-2 tabular-nums"
            style={{
              backgroundColor: accent.soft,
              borderColor: accent.fill,
            }}
          >
            <span className="text-[11px] font-semibold" style={{ color: accent.ink }}>
              CĐ {String(topicIdx + 1).padStart(2, "0")}
            </span>
            <span
              className="font-display text-base font-bold leading-none mt-0.5"
              style={{ color: accent.ink }}
            >
              L{topic.grade || selectedGrade}
            </span>
          </div>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-lg bg-subtle border border-line text-ink-secondary whitespace-nowrap shrink-0 tabular-nums">
                Chuyên đề #{topicIdx + 1}
              </span>
              <span className="text-xs text-ink-muted">
                Bộ sách: <strong className="text-ink font-semibold">{topic.textbookSeries}</strong>
              </span>
            </div>
            <h2 className="font-display text-lg sm:text-xl font-bold text-ink mt-1">
              {topic.title}
            </h2>
          </div>
        </div>

        {/* Tiến độ chuyên đề */}
        <div className="flex items-center gap-3 w-full md:w-auto justify-between md:justify-end">
          <div className="text-left md:text-right">
            <div className="text-xs text-ink-muted font-medium">Tiến độ hoàn thành</div>
            <div className="text-sm font-semibold tabular-nums" style={{ color: accent.ink }}>
              {topicCompletedCount} / {topicLessons.length} bài ({topicPercent}%)
            </div>
          </div>
          <div
            className="w-12 h-12 rounded-full border-2 flex items-center justify-center text-xs font-bold tabular-nums shrink-0"
            style={{
              borderColor: topicPercent === 100 ? "#16A34A" : accent.fill,
              color: topicPercent === 100 ? "#15803D" : accent.ink,
              backgroundColor: topicPercent === 100 ? "#F0FDF4" : accent.soft,
            }}
          >
            {topicPercent}%
          </div>
        </div>
      </div>

      {/* Mô tả & Thuật ngữ IUPAC */}
      <p className="text-sm text-ink-secondary leading-relaxed">{topic.description}</p>

      {iupacTerms.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-ink-muted mr-1">Danh pháp trọng tâm:</span>
          {iupacTerms.slice(0, 4).map((term, i) => (
            <span
              key={i}
              className="text-xs px-2.5 py-1 rounded-lg bg-subtle border border-line text-ink inline-flex items-center gap-1.5"
            >
              <span>{renderIupacSymbol(term.symbol)}</span>
              <span className="text-ink-muted">→</span>
              <strong className="text-accent-ink font-semibold">{term.iupacName}</strong>
            </span>
          ))}
        </div>
      )}

      {/* Danh sách các bài học thuộc Chuyên đề */}
      <div className="space-y-3 pt-1">
        <div className="text-sm font-semibold text-ink flex items-center gap-2">
          <BookOpen className="w-4 h-4 text-accent shrink-0" />
          Các bài học trong chuyên đề
        </div>

        <div className="grid grid-cols-1 gap-3">
          {topicLessons.map((lesson, lessonIdx) => {
            const isCompleted = completedSlugs.includes(lesson.slug);

            return (
              <div
                key={lesson.id}
                className={`p-4 sm:p-5 rounded-2xl border transition-colors flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 ${
                  isCompleted
                    ? "bg-success-soft/50 border-success/30"
                    : "bg-subtle border-line hover:border-line-strong"
                }`}
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                      isCompleted
                        ? "bg-success-soft text-success-ink border border-success/30"
                        : "bg-surface text-ink-secondary border border-line-strong"
                    }`}
                  >
                    {isCompleted ? (
                      <CheckCircle2 className="w-5 h-5 text-success shrink-0" />
                    ) : (
                      <span className="text-xs font-semibold tabular-nums">{lessonIdx + 1}</span>
                    )}
                  </div>

                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-semibold text-ink hover:text-accent-ink transition-colors">
                        <Link href={`/student/learn/${lesson.slug}`}>{lesson.title}</Link>
                      </h3>
                      {isCompleted && (
                        <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-success-soft text-success-ink border border-success/25 whitespace-nowrap shrink-0">
                          Đã hoàn thành
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-ink-secondary line-clamp-2">
                      {formatChemicalProse(lesson.summary)}
                    </p>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-muted pt-1 tabular-nums">
                      <span className="flex items-center gap-1 whitespace-nowrap">
                        <Clock className="w-3.5 h-3.5 shrink-0" />
                        {lesson.durationMinutes} phút học
                      </span>
                      <span>•</span>
                      <span>Tích hợp mô phỏng &amp; trắc nghiệm</span>
                    </div>
                  </div>
                </div>

                <Link
                  href={`/student/learn/${lesson.slug}`}
                  className={`w-full sm:w-auto shrink-0 whitespace-nowrap text-sm ${
                    isCompleted ? "btn-secondary" : "btn-primary"
                  }`}
                >
                  <span>{isCompleted ? "Ôn lại bài học" : "Bắt đầu học"}</span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </Link>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
