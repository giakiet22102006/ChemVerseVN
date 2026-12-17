"use client";

import React from "react";
import Link from "next/link";
import { ChevronRight, Layers, X } from "lucide-react";
import { resolveThemeAccent } from "@/lib/theme-accents";
import type { TopicItem } from "./types";

interface TopicsGridSectionProps {
  filteredTopics: TopicItem[];
  topicGradeFilter: string;
  setTopicGradeFilter: (v: string) => void;
  selectedTopic: TopicItem | null;
  setSelectedTopic: (t: TopicItem | null) => void;
}

export function TopicsGridSection({
  filteredTopics,
  topicGradeFilter,
  setTopicGradeFilter,
  selectedTopic,
  setSelectedTopic,
}: TopicsGridSectionProps) {
  const selectedAccent = selectedTopic ? resolveThemeAccent(selectedTopic.colorAccent) : null;

  return (
    <>
      <div className="space-y-4">
        <div className="surface-card p-4 flex flex-wrap items-center justify-between gap-3 text-sm">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="text-xs font-medium text-ink-secondary whitespace-nowrap shrink-0">
              Lọc theo khối lớp:
            </span>
            <div
              role="tablist"
              aria-label="Lọc chuyên đề theo khối lớp"
              className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-subtle border border-line text-xs font-medium"
            >
              {["ALL", "10", "11", "12"].map((g) => (
                <button
                  key={g}
                  type="button"
                  role="tab"
                  aria-selected={topicGradeFilter === g}
                  onClick={() => setTopicGradeFilter(g)}
                  className={`px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    topicGradeFilter === g
                      ? "bg-surface text-accent-ink border border-line shadow-sm font-semibold"
                      : "text-ink-secondary hover:text-ink"
                  }`}
                >
                  {g === "ALL" ? "Tất cả" : `Khối ${g}`}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <span className="text-xs text-ink-muted tabular-nums whitespace-nowrap shrink-0">
              Hiển thị: <strong className="text-ink font-semibold">{filteredTopics.length}</strong>{" "}
              chuyên đề
            </span>
            <Link
              href="/admin-portal/curriculum"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-accent-soft hover:bg-accent/15 border border-accent/25 text-xs font-semibold text-accent-ink transition-colors whitespace-nowrap shrink-0"
            >
              <Layers className="w-3.5 h-3.5 shrink-0" />
              <span>Quản lý &amp; Biên tập trong CMS →</span>
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filteredTopics.map((topic) => {
            const accent = resolveThemeAccent(topic.colorAccent);
            return (
              <button
                key={topic.id}
                type="button"
                onClick={() => setSelectedTopic(topic)}
                className="surface-card p-5 text-left hover:border-accent transition-colors cursor-pointer space-y-4 flex flex-col justify-between"
              >
                <div className="space-y-3 w-full">
                  <div className="flex items-center justify-between text-xs tabular-nums">
                    <span className="font-semibold text-ink-muted">Z = {topic.atomicNumber}</span>
                    <span className="font-medium text-ink-secondary">{topic.atomicMass}</span>
                  </div>

                  <div
                    className="rounded-xl p-4 text-center"
                    style={{ backgroundColor: accent.soft }}
                  >
                    <div
                      className="font-display text-3xl font-bold tracking-tight"
                      style={{ color: accent.ink }}
                    >
                      {topic.elementSymbol}
                    </div>
                    <div className="text-xs text-ink-secondary mt-1 tabular-nums">
                      Khối {topic.grade} • {topic.textbookSeries}
                    </div>
                  </div>

                  <div>
                    <h3 className="text-sm font-semibold text-ink line-clamp-2 leading-snug">
                      {topic.title}
                    </h3>
                    <p className="text-xs text-ink-secondary line-clamp-2 mt-1 leading-relaxed">
                      {topic.description}
                    </p>
                  </div>
                </div>

                <div className="pt-3 border-t border-line w-full flex items-center justify-between text-xs tabular-nums">
                  <span className="text-ink-muted">{topic.lessons.length} bài giảng</span>
                  <span className="text-accent font-medium inline-flex items-center gap-0.5">
                    Xem bài học <ChevronRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {selectedTopic && selectedAccent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/40">
          <div
            role="dialog"
            aria-modal="true"
            className="max-w-lg w-full max-h-[90dvh] overflow-y-auto bg-surface border border-line rounded-3xl p-6 shadow-sm space-y-5"
          >
            <div className="flex items-center justify-between gap-3 border-b border-line pb-4">
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className="w-11 h-11 shrink-0 rounded-xl flex items-center justify-center font-display font-bold text-lg"
                  style={{
                    backgroundColor: selectedAccent.soft,
                    color: selectedAccent.ink,
                  }}
                >
                  {selectedTopic.elementSymbol}
                </div>
                <div className="min-w-0">
                  <h3 className="font-display text-base font-bold text-ink">
                    {selectedTopic.title}
                  </h3>
                  <p className="text-xs text-ink-muted tabular-nums">
                    Khối {selectedTopic.grade} • {selectedTopic.textbookSeries} •{" "}
                    {selectedTopic.atomicMass}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedTopic(null)}
                aria-label="Đóng cửa sổ"
                className="p-2 rounded-xl hover:bg-subtle text-ink-muted hover:text-ink shrink-0 cursor-pointer transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-sm text-ink-secondary leading-relaxed">
              {selectedTopic.description}
            </p>

            <div className="space-y-2.5">
              <div className="text-xs font-semibold text-ink tabular-nums">
                Danh sách bài giảng ({selectedTopic.lessons.length} bài)
              </div>
              <div className="space-y-2 max-h-60 overflow-y-auto">
                {selectedTopic.lessons.map((lesson, idx) => (
                  <div
                    key={lesson.id}
                    className="p-3.5 rounded-xl bg-subtle text-xs flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-ink">
                        Bài {idx + 1}: {lesson.title}
                      </div>
                      <div className="text-ink-secondary mt-0.5">{lesson.summary}</div>
                    </div>
                    <span className="text-ink-muted tabular-nums shrink-0 whitespace-nowrap">
                      {lesson.durationMinutes} phút
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-3 border-t border-line flex flex-wrap items-center justify-between gap-2">
              <Link
                href="/admin-portal/curriculum"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent-ink hover:underline"
              >
                <Layers className="w-3.5 h-3.5 shrink-0" />
                <span>Quản lý &amp; Biên tập trong CMS →</span>
              </Link>
              <button
                type="button"
                onClick={() => setSelectedTopic(null)}
                className="btn-secondary text-sm"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
