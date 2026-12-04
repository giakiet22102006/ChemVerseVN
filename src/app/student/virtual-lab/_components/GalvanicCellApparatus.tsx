"use client";

import React from "react";
import { Zap } from "lucide-react";

interface GalvanicCellApparatusProps {
  t: number;
}

/** 2. MÔ HÌNH PIN ĐIỆN HÓA GALVANI (ZN - CU & CẦU MUỐI KCL) CHÂN THỰC 3D */
export function GalvanicCellApparatus({ t }: GalvanicCellApparatusProps) {
  const isOperating = t > 0.05;
  const voltage = isOperating ? "1.10 V" : "0.00 V";

  return (
    <div className="relative w-full h-80 sm:h-96 flex flex-col items-center justify-between p-4 bg-gradient-to-b from-slate-950 via-[#0a0f1d] to-slate-950 rounded-2xl border border-slate-800 overflow-hidden select-none shadow-2xl">
      {/* Background Ambient Studio Lighting */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-amber-900/15 via-transparent to-transparent pointer-events-none" />

      {/* 1. ĐIỆN THẾ KẾ / VÔN KẾ KỸ THUẬT SỐ ĐỈNH CAO (HIGH-PRECISION VOLTMETER) */}
      <div className="relative z-20 w-64 sm:w-72 bg-gradient-to-b from-slate-800 via-slate-900 to-slate-950 border-2 border-amber-500/50 rounded-xl p-3 shadow-2xl flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400 shadow-md">
            <Zap className="w-4 h-4 animate-bounce" />
          </div>
          <div>
            <span className="text-[10px] font-mono font-black text-amber-300 block leading-tight">
              DIGITAL VOLTMETER
            </span>
            <span className="text-[8px] font-mono text-slate-400">
              {isOperating ? "MẠCH KÍN • ĐO SỨC ĐIỆN ĐỘNG" : "MẠCH HỞ • CHƯA NỐI CẦU MUỐI"}
            </span>
          </div>
        </div>

        {/* LED Màn hình đo điện thế pin */}
        <div className="bg-black/95 px-3 py-1 rounded-lg border border-amber-500/40 shadow-inner flex flex-col items-center">
          <span className="text-[8px] font-mono text-slate-400 font-bold">SỨC ĐIỆN ĐỘNG (E°)</span>
          <span className="text-sm font-mono font-black text-amber-400 tracking-wider">
            {voltage}
          </span>
        </div>
      </div>

      {/* 2. DÂY NỐI TỪ VÔN KẾ XUỐNG 2 THANH KIM LOẠI KÈM DÒNG ELECTRON DI CHUYỂN */}
      <div className="relative w-full max-w-md h-9 flex justify-between px-12 pointer-events-none z-10 -mt-1">
        {/* Dây Trái nối cực Kẽm (Zn) */}
        <svg className="w-1/3 h-full overflow-visible">
          <path d="M 45 0 C 45 15, 25 20, 25 36" fill="none" stroke="#94a3b8" strokeWidth="3" />
        </svg>

        {/* Mũi tên và hoạt ảnh dòng hạt electron (e-) di chuyển từ Trái (Zn) sang Phải (Cu) */}
        {isOperating ? (
          <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-950/90 border border-cyan-500/50 self-center shadow-lg animate-pulse">
            <span className="text-[9px] font-mono font-black text-cyan-300">DÒNG e⁻</span>
            <div className="flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-yellow-400 animate-ping" />
              <span className="text-cyan-400 font-bold text-xs">➔ ➔ ➔</span>
            </div>
          </div>
        ) : (
          <div className="px-2.5 py-0.5 rounded-full bg-slate-900 border border-slate-700 self-center text-[9px] font-mono text-slate-400">
            Chưa có dòng e⁻
          </div>
        )}

        {/* Dây Phải nối cực Đồng (Cu) */}
        <svg className="w-1/3 h-full overflow-visible">
          <path d="M 55 0 C 55 15, 75 20, 75 36" fill="none" stroke="#ea580c" strokeWidth="3" />
        </svg>
      </div>

      {/* 3. HAI BÌNH NỬA PIN (HALF-CELLS) & CẦU MUỐI CHỮ U THỦY TINH */}
      <div className="relative w-full max-w-md flex items-end justify-center gap-6 sm:gap-8 pb-1">
        {/* NỬA PIN TRÁI: CỰC ÂM ANODE (Zn / ZnSO4 1M) */}
        <div className="relative w-32 sm:w-36 h-40 sm:h-44 rounded-b-2xl border-4 border-slate-400/50 bg-slate-900/30 backdrop-blur-md shadow-2xl flex flex-col justify-end overflow-hidden">
          {/* Thanh kim loại Kẽm Zn (Bị ăn mòn, tan dần giải phóng Zn2+) */}
          <div className="absolute top-2 left-4 w-6 h-32 bg-gradient-to-r from-slate-400 via-slate-200 to-slate-500 rounded-b border border-slate-300 z-15 shadow-xl flex flex-col items-center justify-between py-1">
            <span className="text-[9px] font-black text-slate-900 bg-white/80 px-1 rounded">Zn</span>
            {isOperating && (
              <span className="text-[7px] font-mono text-slate-800 font-bold leading-none text-center">
                Zn → Zn²⁺
              </span>
            )}
          </div>

          {/* Vạch chia độ thủy tinh */}
          <div className="absolute top-4 right-1 flex flex-col gap-2 text-[7px] font-mono text-slate-400/70 border-r border-white/20 pr-1">
            <span>- 100mL</span>
            <span>- 50mL</span>
          </div>

          {/* Dung dịch ZnSO4 không màu */}
          <div className="w-full h-[68%] bg-slate-400/15 border-t border-white/25 relative flex flex-col justify-end">
            <div className="w-full text-center pb-1 text-[8px] font-mono font-bold text-slate-300 bg-slate-950/60 py-0.5">
              ZnSO₄ 1M (Cực âm Anode)
            </div>
          </div>
        </div>

        {/* CẦU MUỐI THỦY TINH CHỮ U NGƯỢC (SALT BRIDGE CHỨA GEL KCL) */}
        <div className="absolute top-2 z-30 pointer-events-none flex flex-col items-center">
          <svg width="120" height="85" viewBox="0 0 120 85" className="overflow-visible drop-shadow-xl">
            {/* Vỏ thủy tinh cầu muối */}
            <path
              d="M 20 80 L 20 20 Q 20 6, 35 6 L 85 6 Q 100 6, 100 20 L 100 80"
              fill="none"
              stroke="rgba(255, 255, 255, 0.75)"
              strokeWidth="14"
              strokeLinecap="round"
            />
            {/* Lớp thạch Agar chứa muối KCl màu tím phát sáng */}
            <path
              d="M 20 80 L 20 20 Q 20 6, 35 6 L 85 6 Q 100 6, 100 20 L 100 80"
              fill="none"
              stroke="#a855f7"
              strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray={isOperating ? "6,6" : "none"}
              className={isOperating ? "animate-pulse" : ""}
            />
          </svg>
          <div className="px-2 py-0.5 rounded-full bg-slate-950/95 border border-purple-500/60 text-[8px] font-mono font-black text-purple-300 -mt-2 shadow-xl flex items-center gap-1">
            <span>Cầu muối KCl</span>
            {isOperating && (
              <span className="w-1.5 h-1.5 rounded-full bg-purple-400 animate-ping" />
            )}
          </div>
        </div>

        {/* NỬA PIN PHẢI: CỰC DƯƠNG CATHODE (Cu / CuSO4 1M) */}
        <div className="relative w-32 sm:w-36 h-40 sm:h-44 rounded-b-2xl border-4 border-slate-400/50 bg-slate-900/30 backdrop-blur-md shadow-2xl flex flex-col justify-end overflow-hidden">
          {/* Thanh kim loại Đồng Cu (Đồng đỏ bám dày thêm) */}
          <div className="absolute top-2 right-4 w-6 h-32 bg-gradient-to-r from-orange-600 via-amber-500 to-red-700 rounded-b border border-amber-400 z-15 shadow-xl flex flex-col items-center justify-between py-1">
            <span className="text-[9px] font-black text-white bg-black/60 px-1 rounded">Cu</span>
            {isOperating && (
              <span className="text-[7px] font-mono text-white font-bold leading-none text-center">
                Cu²⁺ → Cu
              </span>
            )}
          </div>

          {/* Vạch chia độ thủy tinh */}
          <div className="absolute top-4 left-1 flex flex-col gap-2 text-[7px] font-mono text-slate-400/70 border-l border-white/20 pl-1">
            <span>- 100mL</span>
            <span>- 50mL</span>
          </div>

          {/* Dung dịch CuSO4 màu xanh lam đậm đà */}
          <div className="w-full h-[68%] bg-sky-500/40 border-t border-white/25 relative flex flex-col justify-end shadow-inner">
            <div className="w-full text-center pb-1 text-[8px] font-mono font-bold text-cyan-200 bg-slate-950/60 py-0.5">
              CuSO₄ 1M (Cực dương Cathode)
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
