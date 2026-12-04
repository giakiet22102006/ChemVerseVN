"use client";

import React from "react";
import { ChevronRight, X } from "lucide-react";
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
  return (
    <>
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-slate-950/80 border border-slate-800 text-xs">
          <div className="flex flex-wrap items-center gap-2 font-mono">
            <span className="text-slate-400 whitespace-nowrap shrink-0">Lọc theo Khối Lớp:</span>
            <div className="flex flex-wrap items-center gap-1.5">
              {["ALL", "10", "11", "12"].map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setTopicGradeFilter(g)}
                  className={`px-3 py-1.5 rounded-lg font-bold transition whitespace-nowrap shrink-0 cursor-pointer ${
                    topicGradeFilter === g
                      ? "bg-[#8B5CF6] text-white"
                      : "bg-slate-900 text-slate-400 hover:text-white"
                  }`}
                >
                  {g === "ALL" ? "Tất Cả" : `Khối ${g}`}
                </button>
              ))}
            </div>
          </div>

          <span className="text-slate-400 font-mono text-[11px] whitespace-nowrap shrink-0">
            Hiển thị: <strong>{filteredTopics.length}</strong> chuyên đề
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filteredTopics.map((topic) => (
            <div
              key={topic.id}
              onClick={() => setSelectedTopic(topic)}
              className="p-5 rounded-3xl bg-[#0B1120]/90 border border-slate-800 hover:border-[#00F5D4]/50 transition-all cursor-pointer space-y-3 group shadow-xl relative overflow-hidden"
            >
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono text-slate-400 font-bold">
                  No. {topic.atomicNumber}
                </span>
                <span className="text-[10px] font-mono text-[#00F5D4] font-bold">
                  {topic.atomicMass}
                </span>
              </div>

              <div className="text-center py-2">
                <div
                  className="text-4xl font-black font-mono tracking-tight group-hover:scale-110 transition-transform"
                  style={{ color: topic.colorAccent || "#00F5D4" }}
                >
                  {topic.elementSymbol}
                </div>
                <div className="text-[10px] font-mono text-slate-400 mt-1 uppercase">
                  Khối {topic.grade} • {topic.textbookSeries}
                </div>
              </div>

              <div>
                <h3 className="text-xs font-bold text-white line-clamp-2 leading-tight">
                  {topic.title}
                </h3>
                <p className="text-[11px] text-slate-400 line-clamp-2 mt-1">
                  {topic.description}
                </p>
              </div>

              <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-[10px] font-mono text-slate-400">
                <span>{topic.lessons.length} bài giảng</span>
                <span className="text-[#00F5D4] group-hover:underline flex items-center gap-0.5">
                  Xem bài học <ChevronRight className="w-3 h-3" />
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {selectedTopic && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in">
          <div className="max-w-lg w-full max-h-[90dvh] overflow-y-auto bg-[#0D1322] border border-slate-700 rounded-3xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between gap-3 border-b border-slate-800 pb-3">
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className="w-10 h-10 shrink-0 rounded-2xl flex items-center justify-center font-mono font-black text-lg"
                  style={{
                    backgroundColor: `${selectedTopic.colorAccent}20`,
                    color: selectedTopic.colorAccent,
                    border: `1px solid ${selectedTopic.colorAccent}50`,
                  }}
                >
                  {selectedTopic.elementSymbol}
                </div>
                <div className="min-w-0">
                  <h3 className="text-base font-black text-white">{selectedTopic.title}</h3>
                  <p className="text-[11px] font-mono text-slate-400">
                    Khối {selectedTopic.grade} • {selectedTopic.textbookSeries} •{" "}
                    {selectedTopic.atomicMass}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedTopic(null)}
                className="p-1.5 rounded-xl hover:bg-slate-800 text-slate-400 hover:text-white shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">{selectedTopic.description}</p>

            <div className="space-y-2">
              <div className="text-xs font-mono font-bold text-slate-400 uppercase">
                Danh sách bài giảng ({selectedTopic.lessons.length} bài):
              </div>
              <div className="space-y-2 max-h-60 overflow-y-auto">
                {selectedTopic.lessons.map((lesson, idx) => (
                  <div
                    key={lesson.id}
                    className="p-3 rounded-2xl bg-slate-950 border border-slate-800 text-xs flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-white">
                        Bài {idx + 1}: {lesson.title}
                      </div>
                      <div className="text-[10px] text-slate-400 mt-0.5">{lesson.summary}</div>
                    </div>
                    <span className="text-[10px] font-mono text-slate-500 shrink-0 whitespace-nowrap">
                      {lesson.durationMinutes}p
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-2 border-t border-slate-800 text-right">
              <button
                type="button"
                onClick={() => setSelectedTopic(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-300"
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
