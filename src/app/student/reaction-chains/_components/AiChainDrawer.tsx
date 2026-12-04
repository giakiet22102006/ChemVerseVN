"use client";

import React from "react";
import { Bot, Loader2, Send } from "lucide-react";
import { ChemFormula } from "@/components/chem/ChemFormula";

const QUICK_PRESETS = [
  { s: "CH4", t: "Nhựa PVC", label: "CH₄ ➔ Nhựa PVC" },
  { s: "CaC2", t: "Cao su Buna", label: "CaC₂ ➔ Cao su Buna" },
  { s: "N2", t: "Phân đạm NH4NO3", label: "N₂ ➔ Phân đạm NH₄NO₃" },
  { s: "FeS2", t: "H2SO4", label: "FeS₂ ➔ H₂SO₄" },
  { s: "Benzene", t: "Aniline", label: "Benzene ➔ Aniline" },
];

interface AiChainDrawerProps {
  startCompound: string;
  targetCompound: string;
  onStartCompoundChange: (val: string) => void;
  onTargetCompoundChange: (val: string) => void;
  loading: boolean;
  result: string | null;
  onSubmit: (e?: React.FormEvent) => void;
}

export function AiChainDrawer({
  startCompound,
  targetCompound,
  onStartCompoundChange,
  onTargetCompoundChange,
  loading,
  result,
  onSubmit,
}: AiChainDrawerProps) {
  return (
    <div className="p-5 rounded-2xl bg-purple-950/40 border border-purple-500/40 space-y-4 animate-in fade-in slide-in-from-top-2 duration-200">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-bold text-purple-200">
          <Bot className="w-4 h-4 text-purple-400 shrink-0" />
          <span>Trợ Lý AI Phân Tích &amp; Lập Lộ Trình Chuỗi Chuyển Hóa (Gemini Socratic)</span>
        </div>
        <span className="text-[11px] text-purple-300 font-mono whitespace-nowrap shrink-0">
          Chuẩn GDPT 2018
        </span>
      </div>

      <form onSubmit={onSubmit} className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
        <div className="md:col-span-4">
          <input
            type="text"
            value={startCompound}
            onChange={(e) => onStartCompoundChange(e.target.value)}
            placeholder="Chất xuất phát (VD: CH4, CaC2, N2, FeS2...)"
            className="h-10 w-full px-3.5 rounded-xl bg-slate-900 border border-purple-500/40 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-purple-400"
          />
        </div>
        <div className="md:col-span-1 flex justify-center text-purple-400 font-bold">
          <span className="inline-block rotate-90 md:rotate-0">➔</span>
        </div>
        <div className="md:col-span-4">
          <input
            type="text"
            value={targetCompound}
            onChange={(e) => onTargetCompoundChange(e.target.value)}
            placeholder="Chất đích (VD: PVC, Cao su Buna, H2SO4...)"
            className="h-10 w-full px-3.5 rounded-xl bg-slate-900 border border-purple-500/40 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-purple-400"
          />
        </div>
        <div className="md:col-span-3">
          <button
            type="submit"
            disabled={loading || !startCompound || !targetCompound}
            className="h-10 w-full px-4 rounded-xl bg-purple-500 hover:bg-purple-400 disabled:opacity-50 text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer whitespace-nowrap shrink-0"
          >
            {loading ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                <span>Đang giải...</span>
              </>
            ) : (
              <>
                <Send className="w-3.5 h-3.5 shrink-0" />
                <span>Vẽ Chuỗi</span>
              </>
            )}
          </button>
        </div>
      </form>

      {/* Quick Presets */}
      <div className="flex flex-wrap items-center gap-1.5 text-xs">
        <span className="text-[11px] text-slate-400">Gợi ý nhanh:</span>
        {QUICK_PRESETS.map((preset, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => {
              onStartCompoundChange(preset.s);
              onTargetCompoundChange(preset.t);
            }}
            className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-purple-500/30 text-[11px] font-mono text-purple-200 transition cursor-pointer"
          >
            {preset.label}
          </button>
        ))}
      </div>

      {/* AI Result Card */}
      {result && (
        <div className="p-4 rounded-xl bg-slate-950/90 border border-purple-500/50 space-y-2 text-xs text-slate-200 leading-relaxed max-h-80 overflow-y-auto">
          <ChemFormula content={result} />
        </div>
      )}
    </div>
  );
}
