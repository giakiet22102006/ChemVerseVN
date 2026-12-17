"use client";

import React from "react";
import { Pencil, Trash2 } from "lucide-react";
import { resolveThemeAccent } from "@/lib/theme-accents";
import type { TopicWithLessons } from "./types";

interface TopicListSidebarProps {
  topics: TopicWithLessons[];
  selectedTopicId: string | null;
  onSelect: (topicId: string) => void;
  onEdit: (topic: TopicWithLessons) => void;
  onDelete: (topic: TopicWithLessons) => void;
}

export function TopicListSidebar({
  topics,
  selectedTopicId,
  onSelect,
  onEdit,
  onDelete,
}: TopicListSidebarProps) {
  if (topics.length === 0) {
    return (
      <div className="surface-card p-8 text-center text-sm text-ink-secondary">
        Không có chuyên đề nào khớp bộ lọc hiện tại.
      </div>
    );
  }

  return (
    <div className="space-y-2.5">
      {topics.map((topic) => {
        const accent = resolveThemeAccent(topic.colorAccent);
        const isSelected = selectedTopicId === topic.id;
        return (
          <div
            key={topic.id}
            onClick={() => onSelect(topic.id)}
            className={`surface-card p-4 cursor-pointer transition-colors space-y-2.5 ${
              isSelected ? "border-accent bg-accent-soft/30" : "hover:border-line-strong"
            }`}
          >
            <div className="flex items-start justify-between gap-2.5">
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className="w-11 h-11 rounded-xl flex flex-col items-center justify-center font-display font-bold shrink-0 border"
                  style={{
                    backgroundColor: accent.soft,
                    borderColor: `${accent.fill}40`,
                    color: accent.ink,
                  }}
                >
                  <span className="text-[10px] leading-none tabular-nums">
                    {topic.atomicNumber}
                  </span>
                  <span className="text-base leading-tight">{topic.elementSymbol}</span>
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-code text-ink-muted truncate">
                    {topic.code} · Khối {topic.grade} · {topic.textbookSeries}
                  </div>
                  <h2 className="text-sm font-semibold text-ink line-clamp-2">{topic.title}</h2>
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onEdit(topic);
                  }}
                  aria-label="Sửa chuyên đề"
                  className="p-1.5 rounded-lg hover:bg-subtle text-ink-muted hover:text-accent cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDelete(topic);
                  }}
                  aria-label="Xóa chuyên đề"
                  className="p-1.5 rounded-lg hover:bg-phenol-soft text-ink-muted hover:text-phenol-ink cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
            <div className="flex items-center justify-between text-xs text-ink-muted tabular-nums pt-2 border-t border-line">
              <span>{topic.lessons.length} bài giảng</span>
              <span>{topic._count.questions} câu hỏi ngân hàng</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
