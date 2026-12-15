"use client";

import React from "react";
import type { LabExperimentState } from "../_data/types";

interface TestTubeApparatusProps {
  reagentMol: number;
  reagentMaxMol: number;
  isDripping: boolean;
  state: Pick<
    LabExperimentState,
    | "precipitateMol"
    | "precipitateName"
    | "precipitateColor"
    | "solutionColor"
    | "gasBubbles"
    | "silverMirror"
  >;
}

/** 4. MÔ HÌNH ỐNG NGHIỆM THỦY TINH & GIÁ ĐỠ (BUỒNG QUAN SÁT TỐI .surface-optical) */
export function TestTubeApparatus({
  reagentMol,
  reagentMaxMol,
  isDripping,
  state,
}: TestTubeApparatusProps) {
  const liquidHeightPercent = Math.min(82, 38 + (reagentMol / reagentMaxMol) * 44);
  const pptHeightPercent = Math.min(70, state.precipitateMol * 62);

  return (
    <div className="surface-optical relative h-80 sm:h-96 flex flex-col items-center justify-between p-4 rounded-2xl border border-line-strong overflow-hidden select-none">
      {/* 1. PIPETTE THỦY TINH */}
      <div className="relative z-20 flex flex-col items-center">
        <div className="w-6 h-6 rounded-t-full bg-gradient-to-b from-rose-500 to-rose-700 border border-rose-400" />
        <div className="w-4 h-2 bg-slate-700 border-x border-slate-500" />
        <div className="w-2.5 h-12 bg-slate-200/40 border border-slate-300/80 rounded-b-sm flex flex-col justify-end overflow-hidden">
          <div className="w-full h-8 bg-sky-400/45" />
        </div>
        <div className="w-1 h-3 bg-slate-300/90 rounded-b-full border-x border-slate-400" />

        {isDripping && (
          <div className="relative w-2.5 h-8 flex flex-col items-center animate-bounce">
            <div className="w-2.5 h-3.5 bg-gradient-to-b from-sky-200 to-sky-400 rounded-full" />
          </div>
        )}
      </div>

      {/* 2. ỐNG NGHIỆM THỦY TINH */}
      <div className="relative z-10 flex flex-col items-center my-auto">
        <div className="w-24 sm:w-28 h-3 rounded-full bg-slate-200/50 border-2 border-slate-200/90 z-20 mb-[-3px]" />

        <div className="relative w-20 sm:w-24 h-48 sm:h-54 rounded-b-[40px] border-x-4 border-b-4 border-slate-300/55 bg-white/5 overflow-hidden flex flex-col justify-end">
          <div className="absolute top-6 right-1 flex flex-col justify-between h-28 text-[7px] text-slate-300/80 pointer-events-none z-20 border-r border-white/30 pr-1 tabular-nums">
            <span>- 20 mL</span>
            <span>- 15 mL</span>
            <span>- 10 mL</span>
            <span>- 5 mL</span>
          </div>

          <div className="absolute top-0 left-1.5 w-1.5 h-full bg-white/30 rounded-full z-20 pointer-events-none" />
          <div className="absolute top-0 right-1.5 w-0.5 h-full bg-white/15 rounded-full z-20 pointer-events-none" />

          {/* Hiệu ứng tráng bạc */}
          {state.silverMirror && (
            <div
              className="absolute inset-0 bg-gradient-to-tr from-slate-300 via-slate-100 to-slate-200 z-15 transition-opacity duration-500 flex flex-col items-center justify-center"
              style={{ opacity: Math.min(1.0, state.precipitateMol + 0.3) }}
            >
              <div className="text-[10px] font-bold text-ink text-center px-1">
                Lớp gương bạc (Ag)
              </div>
              <span className="text-[8px] text-ink-secondary font-medium mt-1">
                Bám sáng bóng thành ống
              </span>
            </div>
          )}

          {/* Lớp dung dịch */}
          <div
            className="w-full transition-[height,background-color] duration-500 flex flex-col justify-end relative z-10"
            style={{
              height: `${liquidHeightPercent}%`,
              backgroundColor: state.solutionColor,
            }}
          >
            <div className="w-full h-3 rounded-full bg-white/35 absolute -top-1.5 left-0" />

            {isDripping && (
              <div className="w-8 h-2 rounded-full bg-white/70 absolute -top-1 left-1/2 -translate-x-1/2" />
            )}

            {/* Bọt khí sủi tăm */}
            {state.gasBubbles && (
              <div className="absolute inset-0 flex justify-around pointer-events-none overflow-hidden">
                <div className="w-2 h-2 rounded-full bg-white/85 animate-chem-bubble self-end mb-4" />
                <div
                  className="w-1.5 h-1.5 rounded-full bg-sky-100/90 animate-chem-bubble self-end mb-8"
                  style={{ animationDelay: "0.7s" }}
                />
                <div
                  className="w-2 h-2 rounded-full bg-white/80 animate-chem-bubble self-end mb-2"
                  style={{ animationDelay: "1.4s" }}
                />
                <div
                  className="w-1.5 h-1.5 rounded-full bg-white/90 animate-chem-bubble self-end mb-12"
                  style={{ animationDelay: "2.0s" }}
                />
              </div>
            )}

            {/* Các hạt kết tủa keo lơ lửng */}
            {state.precipitateMol > 0 && !state.silverMirror && (
              <div className="absolute inset-x-0 top-3 bottom-8 flex flex-wrap justify-around items-center opacity-70 pointer-events-none">
                <div className="w-2 h-2 rounded-full" style={{ backgroundColor: state.precipitateColor }} />
                <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: state.precipitateColor }} />
                <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: state.precipitateColor }} />
              </div>
            )}

            {/* Lớp kết tủa lắng đọng ở đáy ống */}
            {state.precipitateMol > 0 && !state.silverMirror && (
              <div
                className="w-full transition-[height,background-color] duration-500 rounded-b-[36px] relative flex flex-col items-center justify-center overflow-hidden"
                style={{
                  height: `${pptHeightPercent}%`,
                  backgroundColor: state.precipitateColor,
                }}
              >
                <div className="w-full h-2 rounded-full bg-white/30 absolute top-0" />
                <span className="text-[9px] font-bold text-ink bg-white/75 px-1.5 py-0.5 rounded text-center truncate z-10 max-w-[90%]">
                  {state.precipitateName}
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 3. GIÁ ĐỂ ỐNG NGHIỆM */}
      <div className="relative z-0 w-44 sm:w-52 h-7 bg-gradient-to-r from-slate-800 via-slate-700 to-slate-800 rounded-xl border border-slate-600 flex items-center justify-between px-3">
        <div className="flex items-center gap-1.5">
          <div className="w-2 h-2 rounded-full bg-sky-400" />
          <span className="text-[9px] font-semibold text-slate-200">Ống nghiệm chuẩn lab</span>
        </div>
        <span className="text-[9px] text-sky-300 font-semibold tabular-nums">25 mL</span>
      </div>
    </div>
  );
}
