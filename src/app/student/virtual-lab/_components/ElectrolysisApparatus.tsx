"use client";

import React from "react";

interface ElectrolysisApparatusProps {
  q: number;
  solutionColor: string;
}

/** 1. MÔ HÌNH BÌNH ĐIỆN PHÂN DUNG DỊCH CUSO4 & NGUỒN ĐIỆN 1 CHIỀU (HYPER-REALISTIC) */
export function ElectrolysisApparatus({ q, solutionColor }: ElectrolysisApparatusProps) {
  const isOperating = q > 0.05;
  const cuDepositionRatio = Math.min(1.0, q / 2.0); // 0 đến 1.0 (1 mol Cu)
  const isDepleted = q >= 2.0;
  const voltage = isOperating ? "6.00 V" : "0.00 V";
  const current = isOperating ? (isDepleted ? "1.20 A" : "2.85 A") : "0.00 A";

  return (
    <div className="relative w-full h-80 sm:h-96 flex flex-col items-center justify-between p-4 bg-gradient-to-b from-slate-950 via-[#0a0f1d] to-slate-950 rounded-2xl border border-slate-800 overflow-hidden select-none shadow-2xl">
      {/* Background Studio Lighting & Grid */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-blue-900/15 via-transparent to-transparent pointer-events-none" />

      {/* 1. TRẠM NGUỒN ĐIỆN 1 CHIỀU CHUYÊN NGHIỆP (DC POWER SUPPLY BENCH) */}
      <div className="relative z-20 w-72 sm:w-80 bg-gradient-to-b from-slate-800 via-slate-900 to-slate-950 border-2 border-slate-600 rounded-xl p-3 shadow-2xl flex items-center justify-between">
        {/* Nút nguồn & Đèn LED chỉ thị */}
        <div className="flex items-center gap-2">
          <div className="relative flex items-center justify-center">
            <div
              className={`w-3.5 h-3.5 rounded-full ${
                isOperating
                  ? "bg-emerald-400 shadow-lg shadow-emerald-400/90 animate-pulse"
                  : "bg-rose-500/80 shadow-inner"
              }`}
            />
            {isOperating && (
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
            )}
          </div>
          <div>
            <span className="text-[10px] font-mono font-black text-white block leading-tight">
              DC POWER STATION
            </span>
            <span className="text-[8px] font-mono text-slate-400">
              {isOperating ? "MẠCH KÍN • ĐANG ĐIỆN PHÂN" : "MẠCH HỞ • CHƯA BẬT NGUỒN"}
            </span>
          </div>
        </div>

        {/* Màn hình hiển thị số LED Digital Dual Display */}
        <div className="bg-black/95 px-3 py-1 rounded-lg border border-emerald-500/40 shadow-inner flex items-center gap-3">
          <div className="text-center font-mono">
            <span className="text-[8px] text-slate-400 block font-bold">VOLT</span>
            <span className="text-xs font-black text-emerald-400 tracking-wider">
              {voltage}
            </span>
          </div>
          <div className="w-[1px] h-5 bg-slate-800" />
          <div className="text-center font-mono">
            <span className="text-[8px] text-slate-400 block font-bold">AMPERE</span>
            <span className="text-xs font-black text-cyan-400 tracking-wider">
              {current}
            </span>
          </div>
        </div>

        {/* 2 Cọc cắm giắc bắp chuối: Cực Dương Đỏ (+) & Cực Âm Đen (-) */}
        <div className="flex items-center gap-2.5">
          <div className="flex flex-col items-center gap-0.5" title="Cực Dương Anode (+)">
            <span className="text-[9px] font-black text-rose-400">+</span>
            <div className="w-4 h-4 rounded-full bg-gradient-to-br from-rose-500 to-rose-700 border border-rose-300 shadow-md flex items-center justify-center">
              <div className="w-1.5 h-1.5 rounded-full bg-black/80" />
            </div>
          </div>
          <div className="flex flex-col items-center gap-0.5" title="Cực Âm Cathode (-)">
            <span className="text-[9px] font-black text-slate-300">-</span>
            <div className="w-4 h-4 rounded-full bg-gradient-to-br from-slate-700 to-slate-950 border border-slate-500 shadow-md flex items-center justify-center">
              <div className="w-1.5 h-1.5 rounded-full bg-black/80" />
            </div>
          </div>
        </div>
      </div>

      {/* 2. DÂY DẪN ĐIỆN MỀM CÓ DÒNG ELECTRON CHẠY XUỐNG ĐIỆN CỰC */}
      <div className="relative w-60 sm:w-68 h-10 pointer-events-none z-10 flex justify-between px-6 -mt-1">
        {/* Dây Dương Đỏ (+) nối Anode */}
        <svg className="w-1/2 h-full overflow-visible">
          <path
            d="M 16 0 C 16 18, 30 20, 32 40"
            fill="none"
            stroke="#ef4444"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          {isOperating && (
            <circle cx="24" cy="20" r="3" fill="#fca5a5" className="animate-ping" />
          )}
        </svg>

        {/* Dây Âm Đen (-) nối Cathode kèm electron e- */}
        <svg className="w-1/2 h-full overflow-visible">
          <path
            d="M 68 0 C 68 18, 54 20, 52 40"
            fill="none"
            stroke="#64748b"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          {isOperating && (
            <circle cx="60" cy="20" r="3" fill="#38bdf8" className="animate-ping" />
          )}
        </svg>
      </div>

      {/* 3. CỐC THỦY TINH BEAKER CHUYÊN NGHIỆP CHỨA DUNG DỊCH & ĐIỆN CỰC */}
      <div className="relative w-64 sm:w-72 h-48 sm:h-54 rounded-b-3xl border-4 border-slate-300/50 bg-slate-900/25 backdrop-blur-md shadow-2xl flex flex-col justify-end overflow-hidden">
        {/* Vành miệng cốc Beaker mạ thủy tinh bóng */}
        <div className="absolute top-0 inset-x-0 h-2.5 bg-slate-200/40 border-b border-white/20 z-20 pointer-events-none" />

        {/* Vạch chia độ thể tích thủy tinh 50, 100, 150, 200 mL */}
        <div className="absolute top-8 right-2 flex flex-col justify-between h-32 text-[7px] font-mono text-slate-300/80 pointer-events-none z-20 border-r border-white/30 pr-1 select-none">
          <span>- 200 mL</span>
          <span>- 150 mL</span>
          <span>- 100 mL</span>
          <span>- 50 mL</span>
        </div>

        {/* Vệt phản quang thủy tinh Specular Glare */}
        <div className="absolute top-0 left-2 w-2 h-full bg-white/25 rounded-full z-20 pointer-events-none" />
        <div className="absolute top-0 right-3 w-1 h-full bg-white/10 rounded-full z-20 pointer-events-none" />

        {/* KHUNG CẮM 2 ĐIỆN CỰC GRAPHITE (THAN CHÌ) */}
        <div className="absolute inset-0 z-15 flex justify-between px-10 pt-2 pointer-events-none">
          {/* ANODE (+) TRÁI: Than chì trơ thoát khí O2 */}
          <div className="relative flex flex-col items-center w-10">
            <span className="text-[9px] font-mono font-black text-rose-300 bg-slate-950/95 px-2 py-0.5 rounded-full border border-rose-500/50 -mt-2 shadow-md">
              ANODE (+)
            </span>
            {/* Đầu kẹp kim loại cực dương */}
            <div className="w-5 h-3.5 bg-gradient-to-r from-rose-600 to-rose-700 rounded-t border border-rose-400 shadow mt-0.5" />
            {/* Thân điện cực than chì Graphite đen mờ */}
            <div className="w-5 h-40 bg-gradient-to-r from-slate-800 via-slate-700 to-slate-900 rounded-b shadow-2xl border border-slate-600 relative overflow-hidden flex flex-col justify-around items-center">
              {/* Luồng bọt khí Oxygen sủi tăm liên tục khi có dòng điện */}
              {isOperating && (
                <div className="absolute inset-0 flex flex-col justify-around items-center overflow-hidden">
                  <div className="w-2 h-2 rounded-full bg-white animate-bounce delay-75 shadow-sm" />
                  <div className="w-2.5 h-2.5 rounded-full bg-cyan-100/90 animate-ping delay-150 shadow-sm" />
                  <div className="w-2 h-2 rounded-full bg-white animate-bounce delay-300 shadow-sm" />
                  <div className="w-1.5 h-1.5 rounded-full bg-white animate-ping delay-200 shadow-sm" />
                  <div className="w-2.5 h-2.5 rounded-full bg-white animate-bounce delay-500 shadow-sm" />
                </div>
              )}
            </div>
            {/* Nhãn khí O2 sủi bọt */}
            {isOperating && (
              <span className="absolute bottom-3 -left-4 text-[9px] font-mono font-bold text-cyan-300 bg-slate-950/90 px-2 py-0.5 rounded-full border border-cyan-500/50 shadow-lg whitespace-nowrap animate-pulse">
                O₂ ↑ sủi bọt
              </span>
            )}
          </div>

          {/* CATHODE (-) PHẢI: Than chì bám kim loại Đồng đỏ sáng bóng */}
          <div className="relative flex flex-col items-center w-10">
            <span className="text-[9px] font-mono font-black text-cyan-300 bg-slate-950/95 px-2 py-0.5 rounded-full border border-cyan-500/50 -mt-2 shadow-md">
              CATHODE (-)
            </span>
            {/* Đầu kẹp kim loại cực âm */}
            <div className="w-5 h-3.5 bg-gradient-to-r from-slate-700 to-slate-800 rounded-t border border-slate-500 shadow mt-0.5" />
            {/* Thân điện cực than chì bám đồng đỏ */}
            <div className="w-5 h-40 bg-gradient-to-r from-slate-800 via-slate-700 to-slate-900 rounded-b shadow-2xl border border-slate-600 relative overflow-hidden flex flex-col justify-end">
              {/* Lớp kim loại Đồng (Cu) kết tinh bám màu đỏ cam kim loại */}
              <div
                className="w-full bg-gradient-to-r from-amber-700 via-red-600 to-orange-600 transition-all duration-700 shadow-2xl relative"
                style={{
                  height: `${cuDepositionRatio * 86}%`,
                  opacity: cuDepositionRatio > 0 ? 0.98 : 0,
                  boxShadow: cuDepositionRatio > 0 ? "0 0 16px rgba(220, 38, 38, 0.85)" : "none",
                }}
              >
                {/* Vân kết tinh kim loại đồng */}
                <div className="absolute inset-0 bg-[radial-gradient(#f97316_1px,transparent_1px)] [background-size:4px_4px] opacity-40" />
              </div>
            </div>
            {/* Nhãn lượng Đồng bám */}
            {cuDepositionRatio > 0 && (
              <span className="absolute bottom-3 -right-6 text-[9px] font-mono font-bold text-amber-300 bg-slate-950/90 px-2 py-0.5 rounded-full border border-amber-500/50 shadow-lg whitespace-nowrap">
                Cu bám đỏ ({(cuDepositionRatio * 64).toFixed(1)}g)
              </span>
            )}
          </div>
        </div>

        {/* LỚP DUNG DỊCH ĐIỆN PHÂN (MÀU XANH LAM NHẠT DẦN KHI ĐIỆN PHÂN HẾT CU2+) */}
        <div
          className="w-full transition-all duration-1000 flex flex-col justify-end relative z-10"
          style={{
            height: "75%",
            backgroundColor: solutionColor,
            boxShadow: `inset 0 0 24px ${solutionColor}`,
          }}
        >
          {/* Bề mặt Meniscus chất lỏng */}
          <div className="w-full h-3 bg-white/30 rounded-full absolute -top-1.5 left-0 shadow-sm" />

          {/* Dải thông tin dung dịch đáy cốc */}
          <div className="w-full text-center pb-2 text-[10px] font-mono font-bold text-slate-200 bg-slate-950/60 backdrop-blur-sm py-1 border-t border-white/10">
            {isDepleted ? (
              <span className="text-emerald-300 font-black">
                Dung dịch H₂SO₄ không màu (Cu²⁺ đã điện phân hết hoàn toàn)
              </span>
            ) : (
              <span className="text-cyan-200">
                Dung dịch CuSO₄ màu xanh lam • [Cu²⁺] giảm dần
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
