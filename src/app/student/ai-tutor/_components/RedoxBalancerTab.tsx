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
    <section className="lab-glass-card rounded-3xl p-6 sm:p-8 border border-emerald-500/30 space-y-6">
      <div className="space-y-1">
        <span className="text-xs font-mono font-bold text-[#00F5D4] flex items-center gap-1.5">
          <Scale className="w-4 h-4" /> AUTOMATIC ELECTRON BALANCER
        </span>
        <h2 className="text-xl sm:text-2xl font-black text-white">
          Cân Bằng Phản Ứng Oxi Hóa - Khử (4 Bước Thăng Bằng Electron)
        </h2>
        <p className="text-xs sm:text-sm text-slate-300">
          Tự động xác định số oxi hóa biến đổi, thiết lập quá trình oxi hóa / khử và tính toán
          hệ số cân bằng tối giản chính xác 100%.
        </p>
      </div>

      {/* Input & Presets */}
      <div className="space-y-3">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onBalanceRedox();
          }}
          className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2"
        >
          <input
            type="text"
            value={equationInput}
            onChange={(e) => onEquationInputChange(e.target.value)}
            placeholder="Nhập phản ứng dạng: Cu + HNO3(đặc) -> Cu(NO3)2 + NO2 + H2O hoặc Fe + H2SO4 đặc nóng..."
            className="flex-1 h-12 min-w-0 px-4 rounded-2xl bg-slate-950 border border-slate-800 text-white font-mono text-xs sm:text-sm focus:border-[#00F5D4] outline-none"
          />
          <button
            type="submit"
            disabled={isBalancing || !equationInput.trim()}
            className="h-12 px-6 rounded-2xl bg-[#00F5D4] text-slate-950 font-bold text-xs flex items-center justify-center gap-2 hover:bg-[#00F5D4]/80 transition cursor-pointer shadow-lg shadow-[#00F5D4]/20 disabled:opacity-50 shrink-0 whitespace-nowrap"
          >
            {isBalancing ? (
              <RefreshCw className="w-4 h-4 animate-spin shrink-0" />
            ) : (
              <Zap className="w-4 h-4 shrink-0" />
            )}
            <span>Cân Bằng Ngay</span>
          </button>
        </form>

        {redoxError && (
          <div className="p-3 rounded-2xl bg-rose-500/15 border border-rose-500/40 text-rose-300 text-xs flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 shrink-0" />
            <span>{redoxError}</span>
          </div>
        )}

        {/* Preset Buttons */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs text-slate-400 font-bold">Phương trình mẫu:</span>
          {REDOX_PRESETS.map((p, pIdx) => (
            <button
              key={pIdx}
              type="button"
              onClick={() => {
                onEquationInputChange(p.value);
                onBalanceRedox(p.value);
              }}
              className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-[11px] text-slate-300 hover:text-white transition cursor-pointer font-mono"
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* Redox Solution Cards */}
      {redoxSolution && (
        <div
          className={`rounded-3xl p-6 bg-slate-950/90 border space-y-5 ${
            redoxSolution.isBalanced ? "border-emerald-500/30" : "border-amber-500/40"
          }`}
        >
          {redoxSolution.isBalanced ? (
            <div className="flex items-center gap-2 text-emerald-400 font-bold text-xs uppercase tracking-wider">
              <CheckCircle2 className="w-4 h-4" /> ✓ KẾT QUẢ CÂN BẰNG HOÀN CHỈNH
            </div>
          ) : (
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-amber-400 font-bold text-xs uppercase tracking-wider">
                <ShieldAlert className="w-4 h-4" /> Chưa Thể Cân Bằng Hoàn Chỉnh
              </div>
              {redoxSolution.warning && (
                <p className="text-xs text-amber-200/90 bg-amber-500/10 border border-amber-500/30 rounded-xl p-3">
                  {redoxSolution.warning}
                </p>
              )}
            </div>
          )}

          {/* Balanced Equation Big Display */}
          <div
            className={`p-4 rounded-2xl bg-slate-900 border border-slate-800 text-center text-sm sm:text-base overflow-x-auto ${
              redoxSolution.isBalanced ? "text-[#00F5D4]" : "text-amber-300"
            }`}
          >
            <ChemFormula content={redoxSolution.balancedEquation} block />
          </div>

          {/* Step by step */}
          {redoxSolution.isBalanced && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-2">
                <span className="text-xs font-bold text-amber-400">1. Các nguyên tố đổi số oxi hóa:</span>
                <div className="text-xs text-slate-300 space-y-1">
                  {redoxSolution.oxidationStates?.map((el, idx) => (
                    <div key={idx} className="flex items-center justify-between">
                      <span className="font-mono text-white">{el.element}:</span>
                      <span>{el.from} → {el.to} ({el.type})</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-2">
                <span className="text-xs font-bold text-purple-400">2. Quá trình oxi hóa &amp; khử:</span>
                <div className="text-xs text-slate-300 space-y-1">
                  <div>Oxi hóa: <ChemFormula content={redoxSolution.halfReactions.oxidation} /></div>
                  <div>Khử: <ChemFormula content={redoxSolution.halfReactions.reduction} /></div>
                </div>
              </div>
            </div>
          )}

          {/* Conservation checks & notes */}
          {redoxSolution.conservationNotes && redoxSolution.conservationNotes.length > 0 && (
            <div className="p-4 rounded-2xl bg-slate-900/50 border border-slate-800 space-y-1.5 text-xs text-slate-300">
              <div className="font-bold text-cyan-300">Kiểm chứng bảo toàn nguyên tố &amp; electron:</div>
              <ul className="list-disc pl-5 space-y-1">
                {redoxSolution.conservationNotes.map((note, nIdx) => (
                  <li key={nIdx}>{note}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Ion equation if available */}
          {redoxSolution.isBalanced && redoxSolution.netIonicEquation && (
            <div className="p-3.5 rounded-2xl bg-slate-900/40 border border-slate-800 text-xs text-slate-300 flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold text-slate-400">Phương trình ion rút gọn:</span>
              <ChemFormula content={redoxSolution.netIonicEquation} />
            </div>
          )}
        </div>
      )}
    </section>
  );
}
