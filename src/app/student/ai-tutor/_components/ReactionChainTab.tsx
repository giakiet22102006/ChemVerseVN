"use client";

import React from "react";
import { CheckCircle2, RefreshCw, GitFork } from "lucide-react";
import { ChemFormula } from "@/components/chem/ChemFormula";
import { CHAIN_PRESETS } from "../_data/tutor-config";

interface ReactionChainTabProps {
  startCompound: string;
  targetCompound: string;
  onStartCompoundChange: (val: string) => void;
  onTargetCompoundChange: (val: string) => void;
  isDesigningChain: boolean;
  chainResult: string | null;
  onDesignChain: () => void;
}

export function ReactionChainTab({
  startCompound,
  targetCompound,
  onStartCompoundChange,
  onTargetCompoundChange,
  isDesigningChain,
  chainResult,
  onDesignChain,
}: ReactionChainTabProps) {
  return (
    <section className="lab-glass-card rounded-3xl p-6 sm:p-8 border border-sky-500/30 space-y-6">
      <div className="space-y-1">
        <span className="text-xs font-mono font-bold text-sky-400 flex items-center gap-1.5">
          <GitFork className="w-4 h-4" /> REACTION ROUTE SYNTHESIZER
        </span>
        <h2 className="text-xl sm:text-2xl font-black text-white">
          Thiết Kế Chuỗi Chuyển Hóa Hóa Học Tự Động
        </h2>
        <p className="text-xs sm:text-sm text-slate-300">
          Nhập chất ban đầu và chất sản phẩm mục tiêu. Trí tuệ nhân tạo ChemVerse AI sẽ vạch ra
          lộ trình điều chế từng bước kèm phương trình KaTeX cân bằng, điều kiện xúc tác và bẫy đề thi.
        </p>
      </div>

      {/* Input Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <label className="text-xs font-bold text-slate-300">
            Chất xuất phát (Starting Compound):
          </label>
          <input
            type="text"
            value={startCompound}
            onChange={(e) => onStartCompoundChange(e.target.value)}
            placeholder="Ví dụ: CH4, C2H4, Tinh bột, FeS2..."
            className="w-full px-4 py-3 rounded-2xl bg-slate-950 border border-slate-800 text-white text-xs sm:text-sm focus:border-sky-500 outline-none"
          />
        </div>

        <div className="space-y-2">
          <label className="text-xs font-bold text-slate-300">
            Sản phẩm đích cần điều chế (Target Compound):
          </label>
          <input
            type="text"
            value={targetCompound}
            onChange={(e) => onTargetCompoundChange(e.target.value)}
            placeholder="Ví dụ: Ethyl acetate, Cao su Buna, Picric acid..."
            className="w-full px-4 py-3 rounded-2xl bg-slate-950 border border-slate-800 text-white text-xs sm:text-sm focus:border-sky-500 outline-none"
          />
        </div>
      </div>

      {/* Quick Preset Buttons */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs text-slate-400 font-bold">Chuỗi điển hình:</span>
        {CHAIN_PRESETS.map((preset, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => {
              onStartCompoundChange(preset.start);
              onTargetCompoundChange(preset.end);
            }}
            className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-[11px] text-slate-300 hover:text-white transition cursor-pointer"
          >
            {preset.label}
          </button>
        ))}
      </div>

      <button
        onClick={onDesignChain}
        disabled={isDesigningChain || !startCompound || !targetCompound}
        className="w-full sm:w-auto px-6 py-3 rounded-2xl bg-gradient-to-r from-sky-500 to-blue-600 text-slate-950 font-black text-xs sm:text-sm flex items-center justify-center gap-2 hover:brightness-110 transition cursor-pointer shadow-lg shadow-sky-500/20 disabled:opacity-50"
      >
        {isDesigningChain ? (
          <>
            <RefreshCw className="w-4 h-4 animate-spin" />
            <span>Đang tính toán các giai đoạn chuyển hóa...</span>
          </>
        ) : (
          <>
            <GitFork className="w-4 h-4" />
            <span>Thiết Kế Chuỗi Phản Ứng Bằng AI</span>
          </>
        )}
      </button>

      {/* Result Card */}
      {chainResult && (
        <div className="rounded-3xl p-6 bg-slate-950/90 border border-sky-500/40 shadow-xl space-y-4">
          <div className="flex items-center gap-2 text-sky-400 font-bold text-xs uppercase tracking-wider">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            Lộ Trình Chuyển Hóa Chi Tiết (GDPT 2018)
          </div>
          <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 text-xs sm:text-sm text-slate-200 leading-relaxed overflow-x-auto">
            <ChemFormula content={chainResult} />
          </div>
        </div>
      )}
    </section>
  );
}
