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
  Sparkles,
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
  return (
    <section className="lab-glass-card rounded-3xl p-6 sm:p-8 border border-sky-500/35 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-mono font-bold bg-sky-500/15 text-sky-400 border border-sky-500/40">
              <GitFork className="w-3.5 h-3.5 shrink-0" />
              DYNAMIC REACTION GRAPHS • GDPT 2018 (TRỌN BỘ {totalChainsCount} CHUỖI)
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-500/15 text-amber-300 border border-amber-500/40 whitespace-nowrap shrink-0">
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              DẠNG BÀI ẨN SỐ [X, Y, Z] ĐỀ THI 2025
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-white">
            Sơ Đồ Chuỗi Phản Ứng Động
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 max-w-3xl">
            Hệ thống hóa toàn bộ chuỗi phản ứng Vô cơ &amp; Hữu cơ THPT: Bấm từng mũi tên để tra cứu phương trình
            cân bằng, điều kiện nhiệt độ/chất xúc tác, hiện tượng thực tế và luyện giải bẫy câu hỏi trắc nghiệm.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onToggleAiBox}
            className="px-3.5 py-2 rounded-xl bg-purple-500/20 hover:bg-purple-500/30 text-purple-200 border border-purple-500/40 font-bold text-xs flex items-center gap-2 transition cursor-pointer shadow-md shadow-purple-500/15 whitespace-nowrap shrink-0"
          >
            <Bot className="w-4 h-4 text-purple-400 shrink-0" />
            <span>{isAiBoxOpen ? "Đóng AI Tra Cứu" : "AI Tra Cứu Chuỗi"}</span>
          </button>

          <button
            type="button"
            onClick={onToggleMysteryMode}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition cursor-pointer border whitespace-nowrap shrink-0 ${
              isMysteryMode
                ? "bg-amber-500 text-slate-950 border-amber-400 shadow-md shadow-amber-500/25 font-black"
                : "bg-slate-900 text-amber-300 border-amber-500/40 hover:bg-slate-800"
            }`}
          >
            {isMysteryMode ? (
              <EyeOff className="w-4 h-4 shrink-0" />
            ) : (
              <Eye className="w-4 h-4 shrink-0" />
            )}
            <span>{isMysteryMode ? "Tắt Ẩn Số [X, Y]" : "Luyện Thi Ẩn Số [X, Y]"}</span>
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
      <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-800">
        <button
          type="button"
          onClick={() => onSelectCategory("ALL")}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
            activeCategory === "ALL"
              ? "bg-[#00F5D4] text-slate-950 shadow-md shadow-[#00F5D4]/20"
              : "bg-slate-900 text-slate-400 hover:text-white border border-slate-800"
          }`}
        >
          <Layers className="w-3.5 h-3.5" />
          <span>Tất cả ({totalChainsCount} Chuỗi)</span>
        </button>

        <button
          type="button"
          onClick={() => onSelectCategory("GRADE_12")}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
            activeCategory === "GRADE_12"
              ? "bg-[#00F5D4] text-slate-950 shadow-md shadow-[#00F5D4]/20"
              : "bg-slate-900 text-slate-400 hover:text-white border border-slate-800"
          }`}
        >
          <GraduationCap className="w-3.5 h-3.5" />
          <span>Lớp 12 (Ôn thi THPT)</span>
        </button>

        <button
          type="button"
          onClick={() => onSelectCategory("GRADE_11")}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
            activeCategory === "GRADE_11"
              ? "bg-[#00F5D4] text-slate-950 shadow-md shadow-[#00F5D4]/20"
              : "bg-slate-900 text-slate-400 hover:text-white border border-slate-800"
          }`}
        >
          <BookOpen className="w-3.5 h-3.5" />
          <span>Lớp 11</span>
        </button>

        <button
          type="button"
          onClick={() => onSelectCategory("GRADE_10")}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
            activeCategory === "GRADE_10"
              ? "bg-[#00F5D4] text-slate-950 shadow-md shadow-[#00F5D4]/20"
              : "bg-slate-900 text-slate-400 hover:text-white border border-slate-800"
          }`}
        >
          <FlaskConical className="w-3.5 h-3.5" />
          <span>Lớp 10</span>
        </button>

        <button
          type="button"
          onClick={() => onSelectCategory("ORGANIC")}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
            activeCategory === "ORGANIC"
              ? "bg-purple-500 text-white shadow-md shadow-purple-500/20"
              : "bg-slate-900 text-slate-400 hover:text-white border border-slate-800"
          }`}
        >
          <span>Hóa Hữu Cơ ({organicChainsCount})</span>
        </button>

        <button
          type="button"
          onClick={() => onSelectCategory("INORGANIC")}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
            activeCategory === "INORGANIC"
              ? "bg-sky-500 text-slate-950 shadow-md shadow-sky-500/20"
              : "bg-slate-900 text-slate-400 hover:text-white border border-slate-800"
          }`}
        >
          <span>Hóa Vô Cơ ({inorganicChainsCount})</span>
        </button>
      </div>

      {/* Chain Tab Switcher */}
      <div className="flex flex-wrap gap-2 pt-2">
        {filteredChains.map((chain) => (
          <button
            key={chain.id}
            type="button"
            onClick={() => onSelectChain(chain.id)}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
              selectedChainId === chain.id
                ? "bg-slate-900 border text-white shadow-lg"
                : "bg-slate-950/60 text-slate-400 hover:text-slate-200 border border-slate-800 hover:border-slate-700"
            }`}
            style={
              selectedChainId === chain.id
                ? {
                    borderColor: chain.colorAccent,
                    color: chain.colorAccent,
                    boxShadow: `0 0 16px ${chain.colorAccent}25`,
                  }
                : {}
            }
          >
            <span
              className="w-2 h-2 rounded-full shrink-0"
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
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-400 font-normal whitespace-nowrap shrink-0">
              {chain.category} - Lớp {chain.grade}
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}
