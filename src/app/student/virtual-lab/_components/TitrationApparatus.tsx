"use client";

import React from "react";

interface TitrationApparatusProps {
  reagentMol: number;
  reagentMaxMol: number;
  isDripping: boolean;
  solutionColor: string;
}

/** 3. MÔ HÌNH HỆ CHUẨN ĐỘ BURET & BÌNH TAM GIÁC ERLENMEYER (BUỒNG QUAN SÁT TỐI .surface-optical) */
export function TitrationApparatus({
  reagentMol,
  reagentMaxMol,
  isDripping,
  solutionColor,
}: TitrationApparatusProps) {
  const buretteFill = Math.max(8, 88 - (reagentMol / reagentMaxMol) * 75);
  const isEndpoint = reagentMol >= 100;

  return (
    <div className="surface-optical relative w-full h-80 sm:h-96 flex flex-col items-center justify-between p-4 rounded-2xl border border-line-strong overflow-hidden select-none">
      {/* 1. GIÁ SẮT PHÒNG THÍ NGHIỆM (RETORT STAND & CLAMP) */}
      <div className="absolute left-8 sm:left-14 top-4 bottom-4 w-2 bg-gradient-to-r from-slate-600 via-slate-400 to-slate-700 rounded-full z-0 pointer-events-none">
        <div className="absolute top-16 -left-2 w-14 h-4 bg-gradient-to-r from-slate-700 to-slate-600 rounded-md border border-slate-500 flex items-center justify-end pr-1">
          <div className="w-2.5 h-2.5 rounded-full bg-amber-400/90 border border-amber-300" />
        </div>
        <div className="absolute bottom-28 -left-2 w-12 h-3.5 bg-gradient-to-r from-slate-700 to-slate-600 rounded-md border border-slate-500" />
        <div className="absolute -bottom-1 -left-6 w-28 h-3.5 bg-gradient-to-b from-slate-700 to-slate-800 rounded-t-lg border border-slate-600" />
      </div>

      {/* 2. CỘT BURET CHUẨN ĐỘ CHIA VẠCH (50 ML) */}
      <div className="relative z-10 flex flex-col items-center ml-12 sm:ml-16">
        <div className="w-10 h-2 rounded-full bg-slate-300/40 border-2 border-slate-300/80 mb-[-2px]" />

        <div className="relative w-7 sm:w-8 h-40 sm:h-44 rounded-t-sm border-2 border-slate-300/60 bg-white/5 flex flex-col justify-end overflow-hidden">
          <div className="absolute top-0 left-1 w-1 h-full bg-white/25 rounded-full z-20 pointer-events-none" />
          <div className="absolute top-0 right-1 w-0.5 h-full bg-white/10 rounded-full z-20 pointer-events-none" />

          <div
            className="w-full bg-gradient-to-b from-sky-400/35 via-sky-300/45 to-sky-400/55 transition-[height] duration-300 relative"
            style={{ height: `${buretteFill}%` }}
          >
            <div className="w-full h-2 rounded-full bg-sky-200/60 absolute -top-1" />
          </div>

          <div className="absolute inset-0 flex flex-col justify-between py-2 px-1 text-[8px] font-semibold text-slate-300 pointer-events-none select-none tabular-nums">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="flex items-center justify-between">
                <span className="w-2.5 h-[1.5px] bg-white/70" />
                <span className="text-[7px] text-sky-200/90">{i * 10}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Khóa van Buret Teflon */}
        <div className="relative w-8 h-4 bg-gradient-to-r from-slate-700 via-slate-600 to-slate-800 border border-slate-500 rounded-sm flex items-center justify-center -mt-0.5 z-20">
          <div
            className={`w-5 h-2 bg-gradient-to-r from-amber-400 to-yellow-500 rounded-full border border-amber-300 transition-transform duration-200 ${
              isDripping ? "rotate-90" : "rotate-0"
            }`}
          />
        </div>

        <div className="w-1.5 h-3 bg-slate-300/80 rounded-b-full border-x border-slate-400" />

        {isDripping && (
          <div className="relative w-2 h-8 flex flex-col items-center">
            <div className="w-2 h-3 bg-sky-300 rounded-full animate-bounce" />
          </div>
        )}
      </div>

      {/* 3. BÌNH TAM GIÁC ERLENMEYER & MÁY KHUẤY TỪ */}
      <div className="relative z-10 flex flex-col items-center ml-12 sm:ml-16">
        <div className="relative w-36 sm:w-44 h-28 sm:h-32 flex flex-col items-center justify-end">
          <svg viewBox="0 0 160 120" className="w-full h-full overflow-visible">
            <rect
              x="66"
              y="0"
              width="28"
              height="25"
              fill="rgba(15, 23, 42, 0.35)"
              stroke="rgba(203, 213, 225, 0.7)"
              strokeWidth="3.5"
            />
            <path d="M 62 2 L 98 2" stroke="rgba(255, 255, 255, 0.85)" strokeWidth="3" strokeLinecap="round" />

            <polygon
              points="66,25 16,114 144,114 94,25"
              fill="rgba(15, 23, 42, 0.3)"
              stroke="rgba(203, 213, 225, 0.65)"
              strokeWidth="3.5"
              strokeLinejoin="round"
            />

            <line x1="28" y1="106" x2="72" y2="30" stroke="rgba(255, 255, 255, 0.25)" strokeWidth="3" strokeLinecap="round" />

            <line x1="42" y1="92" x2="56" y2="92" stroke="rgba(255, 255, 255, 0.45)" strokeWidth="1.5" />
            <line x1="52" y1="72" x2="64" y2="72" stroke="rgba(255, 255, 255, 0.45)" strokeWidth="1.5" />
            <line x1="62" y1="52" x2="72" y2="52" stroke="rgba(255, 255, 255, 0.45)" strokeWidth="1.5" />

            <polygon
              points="56,52 20,111 140,111 104,52"
              fill={solutionColor}
              className="transition-colors duration-500 ease-out"
            />

            <ellipse cx="80" cy="53" rx="24" ry="4" fill="rgba(255, 255, 255, 0.35)" />

            <rect
              x="72"
              y="105"
              width="16"
              height="4"
              rx="2"
              fill="#ffffff"
              stroke="#94a3b8"
              strokeWidth="0.8"
              className="animate-spin origin-center"
              style={{ transformOrigin: "80px 107px", animationDuration: "1.2s" }}
            />
          </svg>

          <div className="absolute bottom-1 px-2.5 py-0.5 rounded-full bg-optical/90 border border-white/15 text-[10px] font-semibold text-optical-ink flex items-center gap-1.5">
            <span>HCl + Chỉ thị Phenolphthalein</span>
            {isEndpoint && (
              <span className="w-2 h-2 rounded-full bg-phenol shrink-0" />
            )}
          </div>
        </div>

        {/* Máy khuấy từ */}
        <div className="w-44 sm:w-52 h-5 bg-gradient-to-r from-slate-800 via-slate-700 to-slate-800 rounded-b-lg border-t-2 border-slate-400 border-x border-b border-slate-700 flex items-center justify-between px-3">
          <div className="flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
            <span className="text-[9px] text-slate-300 tabular-nums">Khuấy từ: 600 rpm</span>
          </div>
          <span className="text-[9px] text-sky-300 font-semibold">Buồng quang học</span>
        </div>
      </div>
    </div>
  );
}
