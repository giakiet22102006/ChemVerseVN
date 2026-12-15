"use client";

import React from "react";
import { Zap } from "lucide-react";

interface GalvanicCellApparatusProps {
  t: number;
}

/** 2. MÔ HÌNH PIN ĐIỆN HÓA GALVANI (ZN - CU & CẦU MUỐI KCL) — BUỒNG QUAN SÁT TỐI .surface-optical */
export function GalvanicCellApparatus({ t }: GalvanicCellApparatusProps) {
  const isOperating = t > 0.05;
  const voltage = isOperating ? "1.10 V" : "0.00 V";

  return (
    <div className="surface-optical relative w-full h-80 sm:h-96 flex flex-col items-center justify-between p-4 rounded-2xl border border-line-strong overflow-hidden select-none">
      {/* 1. VÔN KẾ KỸ THUẬT SỐ */}
      <div className="relative z-20 w-64 sm:w-72 bg-slate-800/90 border border-amber-400/50 rounded-xl p-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-amber-500/20 border border-amber-400/40 flex items-center justify-center text-amber-300">
            <Zap className="w-4 h-4 shrink-0" />
          </div>
          <div>
            <span className="text-[11px] font-bold text-amber-300 block leading-tight">
              Vôn kế kỹ thuật số
            </span>
            <span className="text-[9px] text-slate-300">
              {isOperating ? "Mạch kín · Đang đo sức điện động" : "Mạch hở · Chưa nối cầu muối"}
            </span>
          </div>
        </div>

        <div className="bg-black/80 px-3 py-1 rounded-lg border border-amber-400/40 flex flex-col items-center">
          <span className="text-[8px] text-slate-300 font-medium">Sức điện động</span>
          <span className="text-sm font-bold text-amber-300 tabular-nums">
            {voltage}
          </span>
        </div>
      </div>

      {/* 2. DÂY NỐI & DÒNG ELECTRON */}
      <div className="relative w-full max-w-md h-9 flex justify-between px-12 pointer-events-none z-10 -mt-1">
        <svg className="w-1/3 h-full overflow-visible">
          <path d="M 45 0 C 45 15, 25 20, 25 36" fill="none" stroke="#94a3b8" strokeWidth="3" />
        </svg>

        {isOperating ? (
          <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-optical/95 border border-sky-400/50 self-center">
            <span className="text-[10px] font-bold text-sky-300">Dòng e⁻</span>
            <span className="text-sky-300 font-bold text-xs">→ → →</span>
          </div>
        ) : (
          <div className="px-2.5 py-0.5 rounded-full bg-slate-800 border border-slate-600 self-center text-[10px] text-slate-300">
            Chưa có dòng e⁻
          </div>
        )}

        <svg className="w-1/3 h-full overflow-visible">
          <path d="M 55 0 C 55 15, 75 20, 75 36" fill="none" stroke="#ea580c" strokeWidth="3" />
        </svg>
      </div>

      {/* 3. HAI BÌNH NỬA PIN & CẦU MUỐI KCL */}
      <div className="relative w-full max-w-md flex items-end justify-center gap-6 sm:gap-8 pb-1">
        {/* ANODE (Zn / ZnSO4 1M) */}
        <div className="relative w-32 sm:w-36 h-40 sm:h-44 rounded-b-2xl border-4 border-slate-400/55 bg-white/5 flex flex-col justify-end overflow-hidden">
          <div className="absolute top-2 left-4 w-6 h-32 bg-gradient-to-r from-slate-400 via-slate-200 to-slate-500 rounded-b border border-slate-300 z-15 flex flex-col items-center justify-between py-1">
            <span className="text-[9px] font-bold text-slate-900 bg-white/85 px-1 rounded">Zn</span>
            {isOperating && (
              <span className="text-[7px] text-slate-900 font-semibold leading-none text-center">
                Zn → Zn²⁺
              </span>
            )}
          </div>

          <div className="absolute top-4 right-1 flex flex-col gap-2 text-[7px] text-slate-300/80 border-r border-white/20 pr-1 tabular-nums">
            <span>- 100 mL</span>
            <span>- 50 mL</span>
          </div>

          <div className="w-full h-[68%] bg-slate-400/20 border-t border-white/25 relative flex flex-col justify-end">
            <div className="w-full text-center text-[9px] font-semibold text-slate-200 bg-optical/75 py-1">
              ZnSO₄ 1M (Anode -)
            </div>
          </div>
        </div>

        {/* CẦU MUỐI KCL */}
        <div className="absolute top-2 z-30 pointer-events-none flex flex-col items-center">
          <svg width="120" height="85" viewBox="0 0 120 85" className="overflow-visible">
            <path
              d="M 20 80 L 20 20 Q 20 6, 35 6 L 85 6 Q 100 6, 100 20 L 100 80"
              fill="none"
              stroke="rgba(255, 255, 255, 0.75)"
              strokeWidth="14"
              strokeLinecap="round"
            />
            <path
              d="M 20 80 L 20 20 Q 20 6, 35 6 L 85 6 Q 100 6, 100 20 L 100 80"
              fill="none"
              stroke="#60a5fa"
              strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray={isOperating ? "6,6" : "none"}
            />
          </svg>
          <div className="px-2.5 py-0.5 rounded-full bg-optical/95 border border-sky-400/50 text-[9px] font-semibold text-sky-200 -mt-2 flex items-center gap-1">
            <span>Cầu muối KCl</span>
          </div>
        </div>

        {/* CATHODE (Cu / CuSO4 1M) */}
        <div className="relative w-32 sm:w-36 h-40 sm:h-44 rounded-b-2xl border-4 border-slate-400/55 bg-white/5 flex flex-col justify-end overflow-hidden">
          <div className="absolute top-2 right-4 w-6 h-32 bg-gradient-to-r from-orange-600 via-amber-500 to-red-700 rounded-b border border-amber-400 z-15 flex flex-col items-center justify-between py-1">
            <span className="text-[9px] font-bold text-white bg-black/60 px-1 rounded">Cu</span>
            {isOperating && (
              <span className="text-[7px] text-white font-semibold leading-none text-center">
                Cu²⁺ → Cu
              </span>
            )}
          </div>

          <div className="absolute top-4 left-1 flex flex-col gap-2 text-[7px] text-slate-300/80 border-l border-white/20 pl-1 tabular-nums">
            <span>- 100 mL</span>
            <span>- 50 mL</span>
          </div>

          <div className="w-full h-[68%] bg-sky-500/45 border-t border-white/25 relative flex flex-col justify-end">
            <div className="w-full text-center text-[9px] font-semibold text-sky-100 bg-optical/75 py-1">
              CuSO₄ 1M (Cathode +)
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
