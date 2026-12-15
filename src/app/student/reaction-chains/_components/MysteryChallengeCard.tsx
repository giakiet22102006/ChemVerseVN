"use client";

import React from "react";
import { CheckCircle2, XCircle } from "lucide-react";
import { ChemFormula } from "@/components/chem/ChemFormula";
import type { ActiveMysteryData } from "../_data/types";

interface MysteryChallengeCardProps {
  chainId: string;
  nodeIndex: number;
  activeMysteryData: ActiveMysteryData;
  selectedFormula: string | null;
  feedback: "idle" | "wrong" | "correct";
  onSelectFormula: (formula: string) => void;
  onClose: () => void;
  onReveal: (chainId: string, nodeIndex: number) => void;
  onCheckAnswer: () => void;
}

export function MysteryChallengeCard({
  chainId,
  nodeIndex,
  activeMysteryData,
  selectedFormula,
  feedback,
  onSelectFormula,
  onClose,
  onReveal,
  onCheckAnswer,
}: MysteryChallengeCardProps) {
  return (
    <section className="surface-card rounded-3xl p-6 sm:p-8 border-warning/40 bg-warning-soft/30 space-y-5 animate-panel-in">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-warning/25 pb-4">
        <div className="flex items-center gap-3">
          <span className="w-10 h-10 rounded-xl bg-warning-soft border border-warning/35 flex items-center justify-center text-warning-ink font-display font-bold text-sm shrink-0">
            [X]
          </span>
          <div>
            <h3 className="font-display text-base sm:text-lg font-bold text-ink">
              Thử thách giải mã ẩn số [X]
            </h3>
            <p className="text-sm text-ink-secondary tabular-nums">
              Xác định chất tại vị trí ({nodeIndex}) dựa vào gợi ý điều kiện phản ứng trong chuỗi.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="btn-secondary text-xs py-1.5 px-3 min-h-9"
        >
          Đóng
        </button>
      </div>

      {/* Context Clue */}
      <div className="p-4 rounded-2xl bg-surface border border-warning/30 flex flex-wrap items-center justify-center gap-2 sm:gap-3 text-xs sm:text-sm">
        {activeMysteryData.prevNode && (
          <>
            <span className="px-3 py-1.5 rounded-xl bg-subtle border border-line text-ink font-semibold">
              <ChemFormula content={activeMysteryData.prevNode.formula} />
            </span>
            <span className="text-warning-ink font-medium text-xs flex items-center gap-1">
              → ({activeMysteryData.incomingStep?.conditionLabel || "phản ứng"}) →
            </span>
          </>
        )}
        <span className="px-3.5 py-1.5 rounded-xl bg-warning-soft border border-warning text-warning-ink font-display font-bold">
          [X]
        </span>
        {activeMysteryData.nextNode && (
          <>
            <span className="text-warning-ink font-medium text-xs flex items-center gap-1">
              → ({activeMysteryData.outgoingStep?.conditionLabel || "phản ứng"}) →
            </span>
            <span className="px-3 py-1.5 rounded-xl bg-subtle border border-line text-ink font-semibold">
              <ChemFormula content={activeMysteryData.nextNode.formula} />
            </span>
          </>
        )}
      </div>

      {/* 4 Candidate Options */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {activeMysteryData.options.map((opt, idx) => {
          const isSelected = selectedFormula === opt.formula;
          return (
            <button
              key={opt.formula}
              type="button"
              onClick={() => onSelectFormula(opt.formula)}
              className={`p-3.5 rounded-2xl border text-left transition-colors flex items-center gap-3 cursor-pointer ${
                isSelected
                  ? "bg-accent-soft border-accent text-ink"
                  : "bg-surface border-line-strong text-ink hover:bg-subtle"
              }`}
            >
              <span className="w-6 h-6 rounded-full bg-subtle border border-line flex items-center justify-center font-semibold text-xs text-accent-ink shrink-0">
                {String.fromCharCode(65 + idx)}
              </span>
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <span className="font-semibold text-ink">
                  <ChemFormula content={opt.formula} />
                </span>
                <span className="text-ink-secondary">— {opt.name}</span>
              </div>
            </button>
          );
        })}
      </div>

      {feedback === "wrong" && (
        <div className="p-3.5 rounded-xl bg-phenol-soft border border-phenol/30 text-phenol-ink text-sm font-medium flex items-center gap-2">
          <XCircle className="w-4 h-4 text-phenol shrink-0" />
          <span>Chưa chính xác, hãy xem kỹ điều kiện phản ứng và thử lại.</span>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
        <button
          type="button"
          onClick={() => {
            onReveal(chainId, nodeIndex);
            onClose();
          }}
          className="btn-secondary text-xs sm:text-sm py-2 px-4 min-h-10"
        >
          Hé lộ đáp án
        </button>
        <button
          type="button"
          disabled={!selectedFormula}
          onClick={onCheckAnswer}
          className="btn-primary text-xs sm:text-sm py-2 px-5 min-h-10"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>Kiểm tra đáp án</span>
        </button>
      </div>
    </section>
  );
}
