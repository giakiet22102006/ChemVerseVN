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

/** 4. MÔ HÌNH ỐNG NGHIỆM THỦY TINH & GIÁ ĐỠ CHUYÊN NGHIỆP (HYPER-REALISTIC TEST TUBE) */
export function TestTubeApparatus({
  reagentMol,
  reagentMaxMol,
  isDripping,
  state,
}: TestTubeApparatusProps) {
  const liquidHeightPercent = Math.min(82, 38 + (reagentMol / reagentMaxMol) * 44);
  const pptHeightPercent = Math.min(70, state.precipitateMol * 62);

  return (
    <div className="relative h-80 sm:h-96 flex flex-col items-center justify-between p-4 bg-gradient-to-b from-slate-950 via-[#0a0f1d] to-slate-950 rounded-2xl border border-slate-800 overflow-hidden shadow-2xl select-none">
      {/* Background Lab Glow */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-cyan-900/10 via-transparent to-transparent pointer-events-none" />

      {/* 1. PIPETTE THỦY TINH VỚI BÓNG HÚT CAO SU & HIỆU ỨNG NHỎ GIỌT */}
      <div className="relative z-20 flex flex-col items-center">
        {/* Bóng hút cao su */}
        <div className="w-6 h-6 rounded-t-full bg-gradient-to-b from-rose-500 to-rose-700 border border-rose-400 shadow-md" />
        {/* Khớp nối nhựa */}
        <div className="w-4 h-2 bg-slate-700 border-x border-slate-500" />
        {/* Thân ống Pipette thủy tinh */}
        <div className="w-2.5 h-12 bg-slate-200/40 border border-slate-300/80 rounded-b-sm flex flex-col justify-end overflow-hidden shadow-inner">
          {/* Dung dịch thuốc thử trong pipette */}
          <div className="w-full h-8 bg-cyan-400/40" />
        </div>
        {/* Đầu mao dẫn vuốt nhọn */}
        <div className="w-1 h-3 bg-slate-300/90 rounded-b-full border-x border-slate-400" />

        {/* Giọt nhỏ rơi tự do có gia tốc */}
        {isDripping && (
          <div className="relative w-2.5 h-8 flex flex-col items-center animate-bounce">
            <div className="w-2.5 h-3.5 bg-gradient-to-b from-cyan-200 to-cyan-400 rounded-full shadow-lg shadow-cyan-400/80" />
          </div>
        )}
      </div>

      {/* 2. ỐNG NGHIỆM THỦY TINH TRONG SUỐT TRÊN GIÁ ĐỠ */}
      <div className="relative z-10 flex flex-col items-center my-auto">
        {/* Vành miệng ống nghiệm (Glass Lip) uốn cong nổi 3D */}
        <div className="w-24 sm:w-28 h-3 rounded-full bg-slate-200/50 border-2 border-slate-200/90 shadow-lg z-20 mb-[-3px]" />

        {/* Thân ống nghiệm thủy tinh */}
        <div className="relative w-20 sm:w-24 h-48 sm:h-54 rounded-b-[40px] border-x-4 border-b-4 border-slate-300/55 bg-slate-900/25 backdrop-blur-md shadow-2xl overflow-hidden flex flex-col justify-end">
          {/* Vạch chia thể tích thủy tinh 5ml, 10ml, 15ml, 20ml */}
          <div className="absolute top-6 right-1 flex flex-col justify-between h-28 text-[7px] font-mono text-slate-300/80 pointer-events-none z-20 border-r border-white/30 pr-1">
            <span>- 20ml</span>
            <span>- 15ml</span>
            <span>- 10ml</span>
            <span>- 5ml</span>
          </div>

          {/* Vệt phản chiếu ánh sáng thủy tinh (Specular Highlights) */}
          <div className="absolute top-0 left-1.5 w-1.5 h-full bg-white/30 rounded-full z-20 pointer-events-none" />
          <div className="absolute top-0 right-1.5 w-0.5 h-full bg-white/15 rounded-full z-20 pointer-events-none" />

          {/* Hiệu ứng Tráng Bạc Sáng Bóng (Silver Mirror Reaction) */}
          {state.silverMirror && (
            <div
              className="absolute inset-0 bg-gradient-to-tr from-slate-300 via-slate-100 to-slate-200 z-15 transition-opacity duration-700 flex flex-col items-center justify-center shadow-inner"
              style={{ opacity: Math.min(1.0, state.precipitateMol + 0.3) }}
            >
              <div className="text-[10px] font-mono font-black text-slate-950 uppercase tracking-widest text-center px-1">
                ✨ LỚP GƯƠNG BẠC (Ag) ✨
              </div>
              <span className="text-[8px] font-mono text-slate-700 font-bold mt-1">
                Bám sáng bóng thành ống
              </span>
            </div>
          )}

          {/* Lớp Dung dịch (Solution Liquid Body) */}
          <div
            className="w-full transition-all duration-700 flex flex-col justify-end relative z-10"
            style={{
              height: `${liquidHeightPercent}%`,
              backgroundColor: state.solutionColor,
              boxShadow: `inset 0 0 16px ${state.solutionColor}`,
            }}
          >
            {/* Mặt khum cong tự nhiên (Concave Meniscus) */}
            <div className="w-full h-3 rounded-full bg-white/35 absolute -top-1.5 left-0 shadow-sm" />

            {/* Sóng tròn lan tỏa trên bề mặt khi có giọt nhỏ xuống */}
            {isDripping && (
              <div className="w-8 h-2 rounded-full bg-white/70 absolute -top-1 left-1/2 -translate-x-1/2 animate-ping" />
            )}

            {/* Bọt khí sủi tăm liên tục (Gas Bubbles Effervescence) */}
            {state.gasBubbles && (
              <div className="absolute inset-0 flex justify-around pointer-events-none overflow-hidden">
                <div className="w-2 h-2 rounded-full bg-white/90 animate-bounce delay-100 self-end mb-4" />
                <div className="w-1.5 h-1.5 rounded-full bg-cyan-100/90 animate-ping delay-300 self-end mb-10" />
                <div className="w-2 h-2 rounded-full bg-white/80 animate-bounce delay-200 self-end mb-2" />
                <div className="w-1.5 h-1.5 rounded-full bg-white/90 animate-ping delay-500 self-end mb-14" />
                <div className="w-2.5 h-2.5 rounded-full bg-white/75 animate-bounce delay-150 self-end mb-6" />
              </div>
            )}

            {/* Các hạt kết tủa keo lơ lửng trong dung dịch (Colloidal Particles) */}
            {state.precipitateMol > 0 && !state.silverMirror && (
              <div className="absolute inset-x-0 top-3 bottom-8 flex flex-wrap justify-around items-center opacity-65 pointer-events-none">
                <div className="w-2 h-2 rounded-full bg-white animate-pulse" style={{ backgroundColor: state.precipitateColor }} />
                <div className="w-2.5 h-2.5 rounded-full bg-white animate-ping delay-200" style={{ backgroundColor: state.precipitateColor }} />
                <div className="w-1.5 h-1.5 rounded-full bg-white animate-pulse delay-500" style={{ backgroundColor: state.precipitateColor }} />
              </div>
            )}

            {/* Lớp kết tủa lắng đọng ở đáy cong ống nghiệm (Sediment Layer) */}
            {state.precipitateMol > 0 && !state.silverMirror && (
              <div
                className="w-full transition-all duration-500 rounded-b-[36px] relative flex flex-col items-center justify-center shadow-2xl overflow-hidden"
                style={{
                  height: `${pptHeightPercent}%`,
                  backgroundColor: state.precipitateColor,
                  boxShadow: `0 0 20px ${state.precipitateColor}`,
                }}
              >
                {/* Viền phân lớp kết tủa */}
                <div className="w-full h-2 rounded-full bg-white/30 absolute top-0" />
                <span className="text-[9px] font-mono font-black text-slate-950 px-1 text-center truncate drop-shadow-sm z-10">
                  {state.precipitateName}
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 3. GIÁ ĐỂ ỐNG NGHIỆM PHÒNG THÍ NGHIỆM (LAB TEST TUBE RACK) */}
      <div className="relative z-0 w-44 sm:w-52 h-7 bg-gradient-to-r from-slate-800 via-slate-700 to-slate-800 rounded-xl border border-slate-600 shadow-2xl flex items-center justify-between px-3">
        <div className="flex items-center gap-1.5">
          <div className="w-2 h-2 rounded-full bg-cyan-400 shadow-sm shadow-cyan-400" />
          <span className="text-[8px] font-mono font-bold text-slate-300">ỐNG NGHIỆM CHUẨN LAB</span>
        </div>
        <span className="text-[8px] font-mono text-cyan-300 font-bold">25 mL BOROSILICATE</span>
      </div>
    </div>
  );
}
