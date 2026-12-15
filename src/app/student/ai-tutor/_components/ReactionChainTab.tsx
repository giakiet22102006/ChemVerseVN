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
    <section className="surface-card rounded-3xl p-6 sm:p-8 space-y-6 animate-panel-in">
      <div className="space-y-1.5">
        <div className="flex items-center gap-2 text-accent-ink text-xs font-semibold">
          <GitFork className="w-4 h-4 shrink-0" />
          <span>Trình tổng hợp lộ trình điều chế</span>
        </div>
        <h2 className="font-display text-xl sm:text-2xl font-bold text-ink">
          Thiết kế chuỗi chuyển hóa hóa học tự động
        </h2>
        <p className="text-sm text-ink-secondary">
          Nhập chất ban đầu và sản phẩm mục tiêu. ChemVerse AI sẽ đề xuất lộ trình điều chế từng bước kèm phương trình KaTeX cân bằng, điều kiện xúc tác và lưu ý đề thi.
        </p>
      </div>

      {/* Input Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <label className="block text-sm font-medium text-ink-secondary">
            Chất xuất phát (Starting compound)
          </label>
          <input
            type="text"
            value={startCompound}
            onChange={(e) => onStartCompoundChange(e.target.value)}
            placeholder="Ví dụ: CH4, C2H4, Tinh bột, FeS2..."
            className="w-full px-4 py-3 rounded-xl bg-surface border border-line-strong text-ink placeholder:text-ink-muted text-sm focus:border-accent outline-none transition-colors"
          />
        </div>

        <div className="space-y-2">
          <label className="block text-sm font-medium text-ink-secondary">
            Sản phẩm đích cần điều chế (Target compound)
          </label>
          <input
            type="text"
            value={targetCompound}
            onChange={(e) => onTargetCompoundChange(e.target.value)}
            placeholder="Ví dụ: Ethyl acetate, Cao su Buna, Picric acid..."
            className="w-full px-4 py-3 rounded-xl bg-surface border border-line-strong text-ink placeholder:text-ink-muted text-sm focus:border-accent outline-none transition-colors"
          />
        </div>
      </div>

      {/* Quick Preset Buttons */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs text-ink-muted font-semibold">Chuỗi điển hình:</span>
        {CHAIN_PRESETS.map((preset, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => {
              onStartCompoundChange(preset.start);
              onTargetCompoundChange(preset.end);
            }}
            className="px-3 py-1.5 rounded-lg bg-subtle hover:bg-line/70 border border-line text-xs text-ink-secondary hover:text-ink transition-colors cursor-pointer"
          >
            {preset.label}
          </button>
        ))}
      </div>

      <button
        type="button"
        onClick={onDesignChain}
        disabled={isDesigningChain || !startCompound || !targetCompound}
        className="btn-primary w-full sm:w-auto text-sm"
      >
        {isDesigningChain ? (
          <>
            <RefreshCw className="w-4 h-4 animate-spin shrink-0" />
            <span>Đang tính toán các giai đoạn chuyển hóa...</span>
          </>
        ) : (
          <>
            <GitFork className="w-4 h-4 shrink-0" />
            <span>Thiết kế chuỗi phản ứng bằng AI</span>
          </>
        )}
      </button>

      {/* Result Card */}
      {chainResult && (
        <div className="rounded-2xl p-5 sm:p-6 bg-subtle/60 border border-accent/25 space-y-4">
          <div className="flex items-center gap-2 text-accent-ink font-semibold text-sm">
            <CheckCircle2 className="w-4 h-4 text-success shrink-0" />
            <span>Lộ trình chuyển hóa chi tiết (GDPT 2018)</span>
          </div>
          <div className="p-4 rounded-xl bg-surface border border-line text-sm text-ink leading-relaxed overflow-x-auto">
            <ChemFormula content={chainResult} />
          </div>
        </div>
      )}
    </section>
  );
}
