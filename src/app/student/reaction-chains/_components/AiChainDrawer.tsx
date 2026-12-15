"use client";

import React from "react";
import { ArrowRight, Bot, Loader2, Send } from "lucide-react";
import { ChemFormula } from "@/components/chem/ChemFormula";

const QUICK_PRESETS = [
  { s: "CH4", t: "Nhựa PVC", label: "CH₄ → Nhựa PVC" },
  { s: "CaC2", t: "Cao su Buna", label: "CaC₂ → Cao su Buna" },
  { s: "N2", t: "Phân đạm NH4NO3", label: "N₂ → Phân đạm NH₄NO₃" },
  { s: "FeS2", t: "H2SO4", label: "FeS₂ → H₂SO₄" },
  { s: "Benzene", t: "Aniline", label: "Benzene → Aniline" },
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
    <div className="p-5 rounded-2xl bg-accent-soft/50 border border-accent/25 space-y-4 animate-panel-in">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-semibold text-ink">
          <Bot className="w-4 h-4 text-accent shrink-0" />
          <span>Trợ lý AI lập lộ trình chuỗi chuyển hóa</span>
        </div>
        <span className="text-xs text-accent-ink font-medium whitespace-nowrap shrink-0">
          Chuẩn GDPT 2018
        </span>
      </div>

      <form onSubmit={onSubmit} className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
        <div className="md:col-span-4">
          <input
            type="text"
            value={startCompound}
            onChange={(e) => onStartCompoundChange(e.target.value)}
            aria-label="Chất xuất phát"
            placeholder="Chất xuất phát (VD: CH4, CaC2, N2, FeS2...)"
            className="h-10 w-full px-3.5 rounded-xl bg-surface border border-line-strong text-sm text-ink placeholder:text-ink-muted focus:outline-none focus:border-accent"
          />
        </div>
        <div className="md:col-span-1 flex justify-center text-accent">
          <ArrowRight className="w-4 h-4 rotate-90 md:rotate-0 shrink-0" />
        </div>
        <div className="md:col-span-4">
          <input
            type="text"
            value={targetCompound}
            onChange={(e) => onTargetCompoundChange(e.target.value)}
            aria-label="Chất đích cần điều chế"
            placeholder="Chất đích (VD: PVC, Cao su Buna, H2SO4...)"
            className="h-10 w-full px-3.5 rounded-xl bg-surface border border-line-strong text-sm text-ink placeholder:text-ink-muted focus:outline-none focus:border-accent"
          />
        </div>
        <div className="md:col-span-3">
          <button
            type="submit"
            disabled={loading || !startCompound || !targetCompound}
            className="btn-primary h-10 min-h-10 w-full px-4 text-xs"
          >
            {loading ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                <span>Đang giải...</span>
              </>
            ) : (
              <>
                <Send className="w-3.5 h-3.5 shrink-0" />
                <span>Vẽ chuỗi</span>
              </>
            )}
          </button>
        </div>
      </form>

      {/* Quick Presets */}
      <div className="flex flex-wrap items-center gap-1.5 text-xs">
        <span className="text-ink-muted font-medium">Gợi ý nhanh:</span>
        {QUICK_PRESETS.map((preset, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => {
              onStartCompoundChange(preset.s);
              onTargetCompoundChange(preset.t);
            }}
            className="px-2.5 py-1 rounded-lg bg-surface hover:bg-subtle border border-line text-xs text-ink-secondary hover:text-ink transition-colors cursor-pointer"
          >
            {preset.label}
          </button>
        ))}
      </div>

      {/* AI Result Card */}
      {result && (
        <div className="p-4 rounded-xl bg-surface border border-line space-y-2 text-sm text-ink leading-relaxed max-h-80 overflow-y-auto">
          <ChemFormula content={result} />
        </div>
      )}
    </div>
  );
}
