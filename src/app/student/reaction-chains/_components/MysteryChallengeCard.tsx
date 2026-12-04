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
    <section className="lab-glass-card rounded-3xl p-6 sm:p-8 border border-amber-500/50 bg-amber-950/15 space-y-5 animate-in fade-in duration-200">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-amber-500/20 pb-4">
        <div className="flex items-center gap-3">
          <span className="w-9 h-9 rounded-xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-300 font-mono font-black text-sm">
            [X]
          </span>
          <div>
            <h3 className="text-base sm:text-lg font-bold text-white">
              Thử Thách Giải Mã Ẩn Số [X]
            </h3>
            <p className="text-xs text-amber-200/80">
              Xác định chất tại vị trí ({nodeIndex}) dựa vào gợi ý điều kiện phản ứng trong chuỗi
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs text-slate-300 cursor-pointer"
        >
          Đóng
        </button>
      </div>

      {/* Context Clue */}
      <div className="p-4 rounded-2xl bg-slate-950/90 border border-amber-500/30 flex flex-wrap items-center justify-center gap-2 sm:gap-3 text-xs sm:text-sm">
        {activeMysteryData.prevNode && (
          <>
            <span className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-white font-bold">
              <ChemFormula content={activeMysteryData.prevNode.formula} />
            </span>
            <span className="text-amber-300 font-mono text-xs flex items-center gap-1">
              ➔ ({activeMysteryData.incomingStep?.conditionLabel || "phản ứng"}) ➔
            </span>
          </>
        )}
        <span className="px-3.5 py-1.5 rounded-xl bg-amber-500/20 border border-amber-400 text-amber-300 font-black font-mono">
          [X]
        </span>
        {activeMysteryData.nextNode && (
          <>
            <span className="text-amber-300 font-mono text-xs flex items-center gap-1">
              ➔ ({activeMysteryData.outgoingStep?.conditionLabel || "phản ứng"}) ➔
            </span>
            <span className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-white font-bold">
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
              className={`p-3.5 rounded-2xl border text-left transition flex items-center gap-3 cursor-pointer ${
                isSelected
                  ? "bg-amber-500/20 border-amber-400 text-white shadow-md shadow-amber-500/15"
                  : "bg-slate-900/90 border-slate-800 text-slate-300 hover:border-slate-600 hover:text-white"
              }`}
            >
              <span className="w-6 h-6 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center font-mono font-bold text-xs shrink-0">
                {String.fromCharCode(65 + idx)}
              </span>
              <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm">
                <span className="font-bold text-white">
                  <ChemFormula content={opt.formula} />
                </span>
                <span className="text-slate-400">— {opt.name}</span>
              </div>
            </button>
          );
        })}
      </div>

      {feedback === "wrong" && (
        <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-200 text-xs font-semibold flex items-center gap-2">
          <XCircle className="w-4 h-4 text-rose-400 shrink-0" />
          <span>Chưa chính xác, thử lại nhé!</span>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
        <button
          type="button"
          onClick={() => {
            onReveal(chainId, nodeIndex);
            onClose();
          }}
          className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 text-xs font-semibold transition cursor-pointer"
        >
          Hé lộ đáp án
        </button>
        <button
          type="button"
          disabled={!selectedFormula}
          onClick={onCheckAnswer}
          className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-950 font-black text-xs flex items-center gap-1.5 transition cursor-pointer"
        >
          <CheckCircle2 className="w-4 h-4" />
          <span>Kiểm Tra Đáp Án</span>
        </button>
      </div>
    </section>
  );
}
