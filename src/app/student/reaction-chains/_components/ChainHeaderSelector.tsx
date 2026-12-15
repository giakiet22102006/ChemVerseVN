"use client";

import React from "react";
import {
  BookOpen,
  Bot,
  Eye,
  EyeOff,
  FlaskConical,
  GitFork,
  GraduationCap,
  Layers,
} from "lucide-react";
import { maskChainText, type ChainCategory, type ReactionChain } from "../_data/chains";
import { AiChainDrawer } from "./AiChainDrawer";

interface ChainHeaderSelectorProps {
  totalChainsCount: number;
  organicChainsCount: number;
  inorganicChainsCount: number;
  activeCategory: ChainCategory;
  filteredChains: ReactionChain[];
  selectedChainId: string;
  isMysteryMode: boolean;
  revealedNodes: Record<string, boolean>;
  isAiBoxOpen: boolean;
  aiStartCompound: string;
  aiTargetCompound: string;
  aiLoading: boolean;
  aiResult: string | null;
  onToggleAiBox: () => void;
  onToggleMysteryMode: () => void;
  onSelectCategory: (cat: ChainCategory) => void;
  onSelectChain: (id: string) => void;
  onAiStartChange: (val: string) => void;
  onAiTargetChange: (val: string) => void;
  onAiSubmit: (e?: React.FormEvent) => void;
}

export function ChainHeaderSelector({
  totalChainsCount,
  organicChainsCount,
  inorganicChainsCount,
  activeCategory,
  filteredChains,
  selectedChainId,
  isMysteryMode,
  revealedNodes,
  isAiBoxOpen,
  aiStartCompound,
  aiTargetCompound,
  aiLoading,
  aiResult,
  onToggleAiBox,
  onToggleMysteryMode,
  onSelectCategory,
  onSelectChain,
  onAiStartChange,
  onAiTargetChange,
  onAiSubmit,
}: ChainHeaderSelectorProps) {
  const categoryTabs: Array<{
    key: ChainCategory;
    label: string;
    icon?: React.ReactNode;
  }> = [
    { key: "ALL", label: `Tất cả (${totalChainsCount} chuỗi)`, icon: <Layers className="w-3.5 h-3.5 shrink-0" /> },
    { key: "GRADE_12", label: "Lớp 12 (Ôn thi THPT)", icon: <GraduationCap className="w-3.5 h-3.5 shrink-0" /> },
    { key: "GRADE_11", label: "Lớp 11", icon: <BookOpen className="w-3.5 h-3.5 shrink-0" /> },
    { key: "GRADE_10", label: "Lớp 10", icon: <FlaskConical className="w-3.5 h-3.5 shrink-0" /> },
    { key: "ORGANIC", label: `Hóa hữu cơ (${organicChainsCount})` },
    { key: "INORGANIC", label: `Hóa vô cơ (${inorganicChainsCount})` },
  ];

  return (
    <section className="surface-card rounded-3xl p-6 sm:p-8 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-ink">
              Sơ đồ chuỗi phản ứng động
            </h1>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-accent-soft text-accent-ink border border-accent/20 tabular-nums">
              <GitFork className="w-3.5 h-3.5 shrink-0" />
              <span>GDPT 2018 · {totalChainsCount} chuỗi</span>
            </span>
            <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-warning-soft text-warning-ink border border-warning/25 whitespace-nowrap shrink-0">
              Dạng bài ẩn số [X, Y, Z]
            </span>
          </div>
          <p className="text-sm text-ink-secondary max-w-3xl leading-relaxed">
            Hệ thống hóa chuỗi phản ứng Vô cơ và Hữu cơ THPT: nhấn từng mũi tên để xem phương trình cân bằng, điều kiện xúc tác, hiện tượng thực tế và luyện câu hỏi trắc nghiệm.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleAiBox}
            className="btn-secondary text-xs py-2 px-3.5 min-h-10"
          >
            <Bot className="w-4 h-4 text-accent shrink-0" />
            <span>{isAiBoxOpen ? "Đóng AI tra cứu" : "AI tra cứu chuỗi"}</span>
          </button>

          <button
            type="button"
            onClick={onToggleMysteryMode}
            className={
              isMysteryMode
                ? "btn-primary text-xs py-2 px-3.5 min-h-10"
                : "btn-secondary text-xs py-2 px-3.5 min-h-10"
            }
          >
            {isMysteryMode ? (
              <EyeOff className="w-4 h-4 shrink-0" />
            ) : (
              <Eye className="w-4 h-4 text-warning shrink-0" />
            )}
            <span>{isMysteryMode ? "Tắt ẩn số [X, Y]" : "Luyện thi ẩn số [X, Y]"}</span>
          </button>
        </div>
      </div>

      {isAiBoxOpen && (
        <AiChainDrawer
          startCompound={aiStartCompound}
          targetCompound={aiTargetCompound}
          onStartCompoundChange={onAiStartChange}
          onTargetCompoundChange={onAiTargetChange}
          loading={aiLoading}
          result={aiResult}
          onSubmit={onAiSubmit}
        />
      )}

      {/* Category Filters */}
      <div
        role="tablist"
        aria-label="Lọc danh mục chuỗi phản ứng"
        className="flex flex-wrap gap-2 pt-3 border-t border-line"
      >
        {categoryTabs.map((tab) => {
          const active = activeCategory === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onSelectCategory(tab.key)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer border tabular-nums ${
                active
                  ? "bg-accent text-white border-accent"
                  : "bg-subtle text-ink-secondary hover:text-ink border-line"
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Chain Tab Switcher */}
      <div className="flex flex-wrap gap-2">
        {filteredChains.map((chain) => {
          const active = selectedChainId === chain.id;
          return (
            <button
              key={chain.id}
              type="button"
              onClick={() => onSelectChain(chain.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors flex items-center gap-2 cursor-pointer border ${
                active
                  ? "bg-accent-soft border-accent text-accent-ink"
                  : "bg-surface text-ink-secondary hover:text-ink border-line hover:border-line-strong"
              }`}
            >
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: chain.colorAccent }}
              />
              <span>
                {isMysteryMode &&
                chain.mysteryMaskIndex &&
                !revealedNodes[`${chain.id}-${chain.mysteryMaskIndex}`]
                  ? maskChainText(
                      chain.shortTitle,
                      chain.nodes[chain.mysteryMaskIndex - 1] ?? null
                    )
                  : chain.shortTitle}
              </span>
              <span className="text-[11px] px-1.5 py-0.5 rounded-md bg-subtle border border-line text-ink-muted font-medium whitespace-nowrap shrink-0 tabular-nums">
                {chain.category} · Lớp {chain.grade}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
