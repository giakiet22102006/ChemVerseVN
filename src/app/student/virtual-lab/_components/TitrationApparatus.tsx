"use client";

import React from "react";

interface TitrationApparatusProps {
  reagentMol: number;
  reagentMaxMol: number;
  isDripping: boolean;
  solutionColor: string;
}

/** 3. MÔ HÌNH HỆ CHUẨN ĐỘ BURET & BÌNH TAM GIÁC ERLENMEYER (LAB CHUẨN ĐỘ TỰ ĐỘNG) */
export function TitrationApparatus({
  reagentMol,
  reagentMaxMol,
  isDripping,
  solutionColor,
}: TitrationApparatusProps) {
  const buretteFill = Math.max(8, 88 - (reagentMol / reagentMaxMol) * 75);
  const isEndpoint = reagentMol >= 100;

  return (
    <div className="relative w-full h-80 sm:h-96 flex flex-col items-center justify-between p-4 bg-gradient-to-b from-slate-950 via-[#0a0f1d] to-slate-950 rounded-2xl border border-slate-800 overflow-hidden select-none shadow-2xl">
      {/* Background Lab Grid & Lighting */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-cyan-900/15 via-transparent to-transparent pointer-events-none" />

      {/* 1. GIÁ SẮT PHÒNG THÍ NGHIỆM (RETORT STAND & CLAMP) */}
      <div className="absolute left-8 sm:left-14 top-4 bottom-4 w-2 bg-gradient-to-r from-slate-600 via-slate-400 to-slate-700 rounded-full shadow-lg z-0 pointer-events-none">
        {/* Khớp nối kẹp giữ Buret */}
        <div className="absolute top-16 -left-2 w-14 h-4 bg-gradient-to-r from-slate-700 to-slate-600 rounded-md border border-slate-500 shadow-md flex items-center justify-end pr-1">
          <div className="w-2.5 h-2.5 rounded-full bg-amber-400/90 border border-amber-300 shadow-inner" />
        </div>
        {/* Khớp nối kẹp giữ Cổ bình */}
        <div className="absolute bottom-28 -left-2 w-12 h-3.5 bg-gradient-to-r from-slate-700 to-slate-600 rounded-md border border-slate-500 shadow-md" />
        {/* Chân đế sắt nặng */}
        <div className="absolute -bottom-1 -left-6 w-28 h-3.5 bg-gradient-to-b from-slate-700 to-slate-900 rounded-t-lg border border-slate-600 shadow-2xl" />
      </div>

      {/* 2. CỘT BURET CHUẨN ĐỘ CHIA VẠCH CHÍNH XÁC (50 ML) */}
      <div className="relative z-10 flex flex-col items-center ml-12 sm:ml-16">
        {/* Miệng loe Buret */}
        <div className="w-10 h-2 rounded-full bg-slate-300/40 border-2 border-slate-300/80 shadow-md mb-[-2px]" />

        {/* Ống Buret thủy tinh trong suốt */}
        <div className="relative w-7 sm:w-8 h-40 sm:h-44 rounded-t-sm border-2 border-slate-300/60 bg-slate-900/30 backdrop-blur-md shadow-2xl flex flex-col justify-end overflow-hidden">
          {/* Ánh sáng phản chiếu thủy tinh */}
          <div className="absolute top-0 left-1 w-1 h-full bg-white/25 rounded-full z-20 pointer-events-none" />
          <div className="absolute top-0 right-1 w-0.5 h-full bg-white/10 rounded-full z-20 pointer-events-none" />

          {/* Dung dịch NaOH trong buret */}
          <div
            className="w-full bg-gradient-to-b from-cyan-400/30 via-cyan-300/40 to-cyan-400/50 transition-all duration-300 relative"
            style={{ height: `${buretteFill}%` }}
          >
            {/* Mặt khum Meniscus chất lỏng Buret */}
            <div className="w-full h-2 rounded-full bg-cyan-200/60 absolute -top-1 shadow-sm" />
          </div>

          {/* Vạch chia thể tích Buret 0 - 50 mL */}
          <div className="absolute inset-0 flex flex-col justify-between py-2 px-1 text-[7px] font-mono font-bold text-slate-300 pointer-events-none select-none">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="flex items-center justify-between">
                <span className="w-2.5 h-[1.5px] bg-white/70" />
                <span className="text-[7px] text-cyan-200/90">{i * 10}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Khóa van Buret thủy tinh / Teflon (Stopcock) */}
        <div className="relative w-8 h-4 bg-gradient-to-r from-slate-700 via-slate-600 to-slate-800 border border-slate-500 rounded-sm flex items-center justify-center -mt-0.5 z-20 shadow-md">
          {/* Cần vặn khóa Teflon */}
          <div
            className={`w-5 h-2 bg-gradient-to-r from-amber-400 to-yellow-500 rounded-full border border-amber-300 shadow transition-transform duration-300 ${
              isDripping ? "rotate-90" : "rotate-0"
            }`}
          />
        </div>

        {/* Đầu kim mao dẫn nhỏ giọt */}
        <div className="w-1.5 h-3 bg-slate-300/80 rounded-b-full border-x border-slate-400" />

        {/* Giọt chất chuẩn rơi tự do với hiệu ứng gia tốc */}
        {isDripping && (
          <div className="relative w-2 h-8 flex flex-col items-center">
            <div className="w-2 h-3 bg-cyan-300 rounded-full animate-bounce shadow-lg shadow-cyan-400/80" />
          </div>
        )}
      </div>

      {/* 3. BÌNH TAM GIÁC ERLENMEYER & MÁY KHUẤY TỪ PHÒNG LAB */}
      <div className="relative z-10 flex flex-col items-center ml-12 sm:ml-16">
        {/* Bình tam giác Erlenmeyer chứa dung dịch */}
        <div className="relative w-36 sm:w-44 h-28 sm:h-32 flex flex-col items-center justify-end">
          <svg viewBox="0 0 160 120" className="w-full h-full overflow-visible drop-shadow-2xl">
            {/* Cổ bình thủy tinh */}
            <rect
              x="66"
              y="0"
              width="28"
              height="25"
              fill="rgba(15, 23, 42, 0.35)"
              stroke="rgba(203, 213, 225, 0.7)"
              strokeWidth="3.5"
            />
            {/* Vành loe miệng bình */}
            <path d="M 62 2 L 98 2" stroke="rgba(255, 255, 255, 0.85)" strokeWidth="3" strokeLinecap="round" />

            {/* Thân bình nón thủy tinh Erlenmeyer */}
            <polygon
              points="66,25 16,114 144,114 94,25"
              fill="rgba(15, 23, 42, 0.3)"
              stroke="rgba(203, 213, 225, 0.65)"
              strokeWidth="3.5"
              strokeLinejoin="round"
            />

            {/* Tia phản chiếu ánh sáng thủy tinh thành bình */}
            <line x1="28" y1="106" x2="72" y2="30" stroke="rgba(255, 255, 255, 0.25)" strokeWidth="3" strokeLinecap="round" />

            {/* Vạch chia độ 50, 100, 150ml trên bình */}
            <line x1="42" y1="92" x2="56" y2="92" stroke="rgba(255, 255, 255, 0.45)" strokeWidth="1.5" />
            <line x1="52" y1="72" x2="64" y2="72" stroke="rgba(255, 255, 255, 0.45)" strokeWidth="1.5" />
            <line x1="62" y1="52" x2="72" y2="52" stroke="rgba(255, 255, 255, 0.45)" strokeWidth="1.5" />

            {/* Dung dịch bên trong bình tam giác đổi màu */}
            <polygon
              points="56,52 20,111 140,111 104,52"
              fill={solutionColor}
              className="transition-colors duration-700 ease-out"
              style={{
                filter: isEndpoint ? "drop-shadow(0 0 14px rgba(255, 42, 133, 0.65))" : "none",
              }}
            />

            {/* Sóng xoáy nước ở bề mặt khi khuấy từ */}
            <ellipse cx="80" cy="53" rx="24" ry="4" fill="rgba(255, 255, 255, 0.35)" />

            {/* Con cá từ (Magnetic Stir Bar) xoay ở đáy bình */}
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

          {/* Nhãn hóa chất ở đáy bình */}
          <div className="absolute bottom-1 px-2.5 py-0.5 rounded-full bg-slate-950/90 border border-slate-700 text-[9px] font-mono font-bold text-slate-200 flex items-center gap-1.5 shadow-md">
            <span>HCl + Chỉ thị Phenolphthalein</span>
            {isEndpoint && (
              <span className="w-2 h-2 rounded-full bg-[#FF2A85] animate-ping" />
            )}
          </div>
        </div>

        {/* Máy khuấy từ (Magnetic Stirrer Plate) ở dưới đáy bình */}
        <div className="w-44 sm:w-52 h-4 bg-gradient-to-r from-slate-800 via-slate-700 to-slate-800 rounded-b-lg border-t-2 border-slate-400 border-x border-b border-slate-700 shadow-xl flex items-center justify-between px-3">
          <div className="flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-[7px] font-mono text-slate-300">STIRRER: 600 RPM</span>
          </div>
          <span className="text-[7px] font-mono text-cyan-300 font-bold">DIGITAL LAB</span>
        </div>
      </div>
    </div>
  );
}
