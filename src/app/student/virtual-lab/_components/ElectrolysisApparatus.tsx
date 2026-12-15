"use client";

import React from "react";

interface ElectrolysisApparatusProps {
  q: number;
  solutionColor: string;
}

/** 1. MÔ HÌNH BÌNH ĐIỆN PHÂN DUNG DỊCH CUSO4 & NGUỒN ĐIỆN 1 CHIỀU (BUỒNG QUAN SÁT TỐI .surface-optical) */
export function ElectrolysisApparatus({ q, solutionColor }: ElectrolysisApparatusProps) {
  const isOperating = q > 0.05;
  const cuDepositionRatio = Math.min(1.0, q / 2.0);
  const isDepleted = q >= 2.0;
  const voltage = isOperating ? "6.00 V" : "0.00 V";
  const current = isOperating ? (isDepleted ? "1.20 A" : "2.85 A") : "0.00 A";

  return (
    <div className="surface-optical relative w-full h-80 sm:h-96 flex flex-col items-center justify-between p-4 rounded-2xl border border-line-strong overflow-hidden select-none">
      {/* 1. TRẠM NGUỒN ĐIỆN 1 CHIỀU */}
      <div className="relative z-20 w-72 sm:w-80 bg-slate-800/90 border border-slate-600 rounded-xl p-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div
            className={`w-3 h-3 rounded-full shrink-0 ${
              isOperating ? "bg-emerald-400" : "bg-rose-500/80"
            }`}
          />
          <div>
            <span className="text-[11px] font-bold text-white block leading-tight">
              Nguồn điện 1 chiều DC
            </span>
            <span className="text-[9px] text-slate-300">
              {isOperating ? "Mạch kín · Đang điện phân" : "Mạch hở · Chưa bật nguồn"}
            </span>
          </div>
        </div>

        <div className="bg-black/80 px-2.5 py-1 rounded-lg border border-emerald-500/40 flex items-center gap-2.5 tabular-nums">
          <div className="text-center">
            <span className="text-[8px] text-slate-300 block font-medium">Volt</span>
            <span className="text-xs font-bold text-emerald-400">{voltage}</span>
          </div>
          <div className="w-[1px] h-5 bg-slate-700" />
          <div className="text-center">
            <span className="text-[8px] text-slate-300 block font-medium">Ampere</span>
            <span className="text-xs font-bold text-sky-400">{current}</span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex flex-col items-center gap-0.5" title="Cực dương Anode (+)">
            <span className="text-[9px] font-bold text-rose-400">+</span>
            <div className="w-3.5 h-3.5 rounded-full bg-rose-600 border border-rose-300 flex items-center justify-center">
              <div className="w-1.5 h-1.5 rounded-full bg-black/80" />
            </div>
          </div>
          <div className="flex flex-col items-center gap-0.5" title="Cực âm Cathode (-)">
            <span className="text-[9px] font-bold text-slate-300">-</span>
            <div className="w-3.5 h-3.5 rounded-full bg-slate-700 border border-slate-500 flex items-center justify-center">
              <div className="w-1.5 h-1.5 rounded-full bg-black/80" />
            </div>
          </div>
        </div>
      </div>

      {/* 2. DÂY DẪN ĐIỆN */}
      <div className="relative w-60 sm:w-68 h-10 pointer-events-none z-10 flex justify-between px-6 -mt-1">
        <svg className="w-1/2 h-full overflow-visible">
          <path
            d="M 16 0 C 16 18, 30 20, 32 40"
            fill="none"
            stroke="#ef4444"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          {isOperating && <circle cx="24" cy="20" r="3" fill="#fca5a5" />}
        </svg>

        <svg className="w-1/2 h-full overflow-visible">
          <path
            d="M 68 0 C 68 18, 54 20, 52 40"
            fill="none"
            stroke="#64748b"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          {isOperating && <circle cx="60" cy="20" r="3" fill="#38bdf8" />}
        </svg>
      </div>

      {/* 3. CỐC THỦY TINH BEAKER */}
      <div className="relative w-64 sm:w-72 h-48 sm:h-54 rounded-b-3xl border-4 border-slate-300/55 bg-white/5 flex flex-col justify-end overflow-hidden">
        <div className="absolute top-0 inset-x-0 h-2.5 bg-slate-200/40 border-b border-white/20 z-20 pointer-events-none" />

        <div className="absolute top-8 right-2 flex flex-col justify-between h-32 text-[7px] text-slate-300/80 pointer-events-none z-20 border-r border-white/30 pr-1 select-none tabular-nums">
          <span>- 200 mL</span>
          <span>- 150 mL</span>
          <span>- 100 mL</span>
          <span>- 50 mL</span>
        </div>

        <div className="absolute top-0 left-2 w-2 h-full bg-white/25 rounded-full z-20 pointer-events-none" />
        <div className="absolute top-0 right-3 w-1 h-full bg-white/10 rounded-full z-20 pointer-events-none" />

        {/* 2 ĐIỆN CỰC GRAPHITE */}
        <div className="absolute inset-0 z-15 flex justify-between px-10 pt-2 pointer-events-none">
          {/* ANODE (+) */}
          <div className="relative flex flex-col items-center w-10">
            <span className="text-[9px] font-bold text-rose-300 bg-optical/95 px-2 py-0.5 rounded-full border border-rose-400/50 -mt-2 whitespace-nowrap">
              Anode (+)
            </span>
            <div className="w-5 h-3.5 bg-rose-600 rounded-t border border-rose-400 mt-0.5" />
            <div className="w-5 h-40 bg-gradient-to-r from-slate-800 via-slate-700 to-slate-900 rounded-b border border-slate-600 relative overflow-hidden flex flex-col justify-around items-center">
              {isOperating && (
                <div className="absolute inset-0 flex flex-col justify-around items-center overflow-hidden">
                  <div className="w-2 h-2 rounded-full bg-white/90 animate-chem-bubble" />
                  <div
                    className="w-2 h-2 rounded-full bg-sky-100/90 animate-chem-bubble"
                    style={{ animationDelay: "0.8s" }}
                  />
                  <div
                    className="w-1.5 h-1.5 rounded-full bg-white/85 animate-chem-bubble"
                    style={{ animationDelay: "1.6s" }}
                  />
                </div>
              )}
            </div>
            {isOperating && (
              <span className="absolute bottom-3 -left-4 text-[9px] font-semibold text-sky-200 bg-optical/90 px-2 py-0.5 rounded-full border border-sky-400/50 whitespace-nowrap">
                O₂ ↑ sủi bọt
              </span>
            )}
          </div>

          {/* CATHODE (-) */}
          <div className="relative flex flex-col items-center w-10">
            <span className="text-[9px] font-bold text-sky-300 bg-optical/95 px-2 py-0.5 rounded-full border border-sky-400/50 -mt-2 whitespace-nowrap">
              Cathode (-)
            </span>
            <div className="w-5 h-3.5 bg-slate-700 rounded-t border border-slate-500 mt-0.5" />
            <div className="w-5 h-40 bg-gradient-to-r from-slate-800 via-slate-700 to-slate-900 rounded-b border border-slate-600 relative overflow-hidden flex flex-col justify-end">
              <div
                className="w-full bg-gradient-to-r from-amber-700 via-red-600 to-orange-600 transition-[height,opacity] duration-500 relative"
                style={{
                  height: `${cuDepositionRatio * 86}%`,
                  opacity: cuDepositionRatio > 0 ? 0.98 : 0,
                }}
              >
                <div className="absolute inset-0 bg-[radial-gradient(#f97316_1px,transparent_1px)] [background-size:4px_4px] opacity-40" />
              </div>
            </div>
            {cuDepositionRatio > 0 && (
              <span className="absolute bottom-3 -right-6 text-[9px] font-semibold text-amber-200 bg-optical/90 px-2 py-0.5 rounded-full border border-amber-400/50 whitespace-nowrap tabular-nums">
                Cu bám đỏ ({(cuDepositionRatio * 64).toFixed(1)} g)
              </span>
            )}
          </div>
        </div>

        {/* LỚP DUNG DỊCH */}
        <div
          className="w-full transition-colors duration-700 flex flex-col justify-end relative z-10"
          style={{
            height: "75%",
            backgroundColor: solutionColor,
          }}
        >
          <div className="w-full h-3 bg-white/30 rounded-full absolute -top-1.5 left-0" />

          <div className="w-full text-center text-[10px] font-semibold text-optical-ink bg-optical/75 py-1.5 border-t border-white/10">
            {isDepleted ? (
              <span className="text-emerald-300">
                Dung dịch H₂SO₄ không màu (Cu²⁺ đã điện phân hết)
              </span>
            ) : (
              <span className="text-sky-200">
                Dung dịch CuSO₄ màu xanh lam · [Cu²⁺] giảm dần
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
