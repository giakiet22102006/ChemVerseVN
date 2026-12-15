"use client";

import React from "react";
import { Scale, Zap, RefreshCw, ShieldAlert, CheckCircle2 } from "lucide-react";
import { ChemFormula } from "@/components/chem/ChemFormula";
import type { RedoxStepSolution } from "@/lib/chem-redox";
import { REDOX_PRESETS } from "../_data/tutor-config";

interface RedoxBalancerTabProps {
  equationInput: string;
  onEquationInputChange: (val: string) => void;
  isBalancing: boolean;
  redoxError: string | null;
  redoxSolution: RedoxStepSolution | null;
  onBalanceRedox: (customEq?: string) => void;
}

export function RedoxBalancerTab({
  equationInput,
  onEquationInputChange,
  isBalancing,
  redoxError,
  redoxSolution,
  onBalanceRedox,
}: RedoxBalancerTabProps) {
  return (
    <section className="surface-card rounded-3xl p-6 sm:p-8 space-y-6 animate-panel-in">
      <div className="space-y-1.5">
        <div className="flex items-center gap-2 text-copper-ink text-xs font-semibold">
          <Scale className="w-4 h-4 shrink-0" />
          <span>Công cụ cân bằng đại số &amp; thăng bằng electron</span>
        </div>
        <h2 className="font-display text-xl sm:text-2xl font-bold text-ink">
          Cân bằng phản ứng oxi hóa - khử (4 bước thăng bằng electron)
        </h2>
        <p className="text-sm text-ink-secondary">
          Xác định số oxi hóa biến đổi, thiết lập bán phản ứng oxi hóa / khử và tính hệ số cân bằng tối giản.
        </p>
      </div>

      {/* Input & Presets */}
      <div className="space-y-3">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onBalanceRedox();
          }}
          className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5"
        >
          <input
            type="text"
            value={equationInput}
            onChange={(e) => onEquationInputChange(e.target.value)}
            aria-label="Nhập phương trình hóa học cần cân bằng"
            placeholder="Nhập phản ứng dạng: Cu + HNO3(đặc) -> Cu(NO3)2 + NO2 + H2O hoặc Fe + H2SO4 đặc nóng..."
            className="flex-1 h-12 min-w-0 px-4 rounded-xl bg-surface border border-line-strong text-ink placeholder:text-ink-muted font-code text-sm focus:border-accent outline-none transition-colors"
          />
          <button
            type="submit"
            disabled={isBalancing || !equationInput.trim()}
            className="btn-primary h-12 px-6 text-sm shrink-0"
          >
            {isBalancing ? (
              <RefreshCw className="w-4 h-4 animate-spin shrink-0" />
            ) : (
              <Zap className="w-4 h-4 shrink-0" />
            )}
            <span>Cân bằng ngay</span>
          </button>
        </form>

        {redoxError && (
          <div className="p-3.5 rounded-2xl bg-phenol-soft border border-phenol/30 text-phenol-ink text-sm flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 shrink-0" />
            <span>{redoxError}</span>
          </div>
        )}

        {/* Preset Buttons */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs text-ink-muted font-semibold">Phương trình mẫu:</span>
          {REDOX_PRESETS.map((p, pIdx) => (
            <button
              key={pIdx}
              type="button"
              onClick={() => {
                onEquationInputChange(p.value);
                onBalanceRedox(p.value);
              }}
              className="px-2.5 py-1.5 rounded-lg bg-subtle hover:bg-line/70 border border-line text-xs text-ink-secondary hover:text-ink transition-colors cursor-pointer"
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* Redox Solution Cards */}
      {redoxSolution && (
        <div
          className={`rounded-2xl p-5 sm:p-6 bg-subtle/60 border space-y-5 ${
            redoxSolution.isBalanced ? "border-success/40" : "border-warning/40"
          }`}
        >
          {redoxSolution.isBalanced ? (
            <div className="flex items-center gap-2 text-success-ink font-semibold text-sm">
              <CheckCircle2 className="w-4 h-4 text-success shrink-0" />
              <span>Kết quả cân bằng hoàn chỉnh</span>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-warning-ink font-semibold text-sm">
                <ShieldAlert className="w-4 h-4 text-warning shrink-0" />
                <span>Chưa thể cân bằng hoàn chỉnh</span>
              </div>
              {redoxSolution.warning && (
                <p className="text-sm text-warning-ink bg-warning-soft border border-warning/30 rounded-xl p-3">
                  {redoxSolution.warning}
                </p>
              )}
            </div>
          )}

          {/* Balanced Equation Big Display */}
          <div
            className={`p-4 rounded-2xl bg-surface border text-center text-sm sm:text-base overflow-x-auto ${
              redoxSolution.isBalanced
                ? "border-success/30 text-ink"
                : "border-warning/30 text-warning-ink"
            }`}
          >
            <ChemFormula content={redoxSolution.balancedEquation} block />
          </div>

          {/* Step by step */}
          {redoxSolution.isBalanced && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 rounded-2xl bg-surface border border-line space-y-2">
                <span className="text-xs font-semibold text-warning-ink block">
                  1. Các nguyên tố đổi số oxi hóa
                </span>
                <div className="text-sm text-ink-secondary space-y-1.5 tabular-nums">
                  {redoxSolution.oxidationStates?.map((el, idx) => (
                    <div key={idx} className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-ink">{el.element}:</span>
                      <span>
                        {el.from} → {el.to} ({el.type})
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-surface border border-line space-y-2">
                <span className="text-xs font-semibold text-accent-ink block">
                  2. Quá trình oxi hóa &amp; khử
                </span>
                <div className="text-sm text-ink-secondary space-y-1.5">
                  <div>
                    Oxi hóa: <ChemFormula content={redoxSolution.halfReactions.oxidation} />
                  </div>
                  <div>
                    Khử: <ChemFormula content={redoxSolution.halfReactions.reduction} />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Conservation checks & notes */}
          {redoxSolution.conservationNotes && redoxSolution.conservationNotes.length > 0 && (
            <div className="p-4 rounded-2xl bg-surface border border-line space-y-1.5 text-sm text-ink-secondary">
              <div className="font-semibold text-copper-ink text-xs">
                Kiểm chứng bảo toàn nguyên tố &amp; electron
              </div>
              <ul className="list-disc pl-5 space-y-1">
                {redoxSolution.conservationNotes.map((note, nIdx) => (
                  <li key={nIdx}>{note}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Ion equation if available */}
          {redoxSolution.isBalanced && redoxSolution.netIonicEquation && (
            <div className="p-3.5 rounded-2xl bg-surface border border-line text-sm text-ink flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold text-ink-secondary text-xs">
                Phương trình ion rút gọn:
              </span>
              <ChemFormula content={redoxSolution.netIonicEquation} />
            </div>
          )}
        </div>
      )}
    </section>
  );
}
