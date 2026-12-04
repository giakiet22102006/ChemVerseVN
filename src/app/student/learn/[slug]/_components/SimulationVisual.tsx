"use client";

import React from "react";
import { type SimType } from "../_data/types";

interface SimulationVisualProps {
  simType: SimType;
  simStep: number;
}

export function SimulationVisual({ simType, simStep }: SimulationVisualProps) {
  if (simType === "ester-prep") {
    return (
      <div className="w-full h-full flex flex-col items-center justify-between pt-10 pb-2 relative">
        <div className="absolute top-2 left-3 flex items-center gap-2 z-20">
          <span
            className={`w-2.5 h-2.5 rounded-full shrink-0 ${
              simStep === 2 ? "bg-rose-500 animate-ping" : "bg-slate-600"
            }`}
          />
          <span className="text-[11px] font-mono font-bold text-slate-300">
            Nhiệt độ nồi cách thủy: {simStep === 2 ? "68°C (Đang đun)" : "25°C (Nguội)"}
          </span>
        </div>

        <div className="flex items-end justify-center gap-8 sm:gap-16 w-full my-auto">
          <div className="flex flex-col items-center">
            <span className="text-[9px] font-mono font-bold text-slate-400 mb-1 max-w-[130px] text-center leading-tight">
              Ống 1: CH₃COOH + C₂H₅OH + H₂SO₄
            </span>
            <div className="relative w-16 h-36 rounded-b-2xl border-2 border-slate-400/50 bg-slate-900/30 backdrop-blur-sm flex flex-col justify-end overflow-hidden">
              <div
                className="w-full bg-cyan-500/30 transition-all duration-500"
                style={{ height: simStep === 2 ? "50%" : "60%" }}
              >
                {simStep === 2 && (
                  <div className="absolute inset-0 flex justify-around">
                    <div className="w-1.5 h-1.5 rounded-full bg-white/70 animate-ping" />
                    <div className="w-1 h-1 rounded-full bg-white/90 animate-bounce delay-100" />
                  </div>
                )}
              </div>
            </div>
            {simStep === 2 && (
              <div className="flex flex-col items-center mt-1 animate-pulse">
                <div className="w-3 h-4 bg-gradient-to-t from-orange-500 via-amber-400 to-yellow-200 rounded-t-full shadow-lg shadow-orange-500/50" />
                <span className="text-[8px] font-bold text-amber-400">Đèn cồn</span>
              </div>
            )}
          </div>

          <div className="absolute top-20 w-28 sm:w-36 h-10 pointer-events-none">
            <svg viewBox="0 0 120 40" className="w-full h-full overflow-visible">
              <path
                d="M 10 35 L 10 5 Q 10 0, 20 0 L 100 0 Q 110 0, 110 5 L 110 35"
                fill="none"
                stroke="rgba(255,255,255,0.7)"
                strokeWidth="3"
                strokeLinecap="round"
              />
              {simStep === 2 && (
                <circle cx="60" cy="0" r="2.5" fill="#00F5D4" className="animate-ping" />
              )}
            </svg>
          </div>

          <div className="flex flex-col items-center">
            <span className="text-[9px] font-mono font-bold text-slate-400 mb-1 max-w-[130px] text-center leading-tight">
              Ống 2: Nước lạnh + NaCl bão hòa
            </span>
            <div className="relative w-16 h-36 rounded-b-2xl border-2 border-slate-400/50 bg-slate-900/30 backdrop-blur-sm flex flex-col justify-end overflow-hidden">
              <div className="w-full h-16 bg-slate-400/20 relative" />
              {simStep >= 2 && (
                <div className="w-full h-8 bg-[#00F5D4]/40 border-b border-[#00F5D4] transition-all duration-700 flex items-center justify-center">
                  <span className="text-[8px] font-bold text-slate-900 bg-[#00F5D4] px-1 rounded truncate">
                    Ester nổi lên
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (simType === "saponification") {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center space-y-4">
        <div className="text-xs font-mono font-bold text-slate-300 text-center">
          Bát sứ: Đun sôi mỡ lợn/dầu ăn + dung dịch NaOH 40%
        </div>
        <div className="relative w-44 sm:w-52 h-28 rounded-b-full border-4 border-slate-300/60 bg-slate-900/50 backdrop-blur-md shadow-2xl flex flex-col justify-end overflow-hidden p-2">
          <div
            className="w-full transition-all duration-500 rounded-b-full flex flex-col justify-end relative"
            style={{
              height: "75%",
              backgroundColor:
                simStep === 1
                  ? "rgba(234, 179, 8, 0.4)"
                  : simStep === 2
                  ? "rgba(249, 115, 22, 0.6)"
                  : "rgba(241, 245, 249, 0.8)",
            }}
          >
            {simStep === 3 && (
              <div className="w-full py-1.5 bg-white text-slate-950 font-black text-[9px] text-center shadow-lg rounded">
                ✨ Bánh xà phòng trắng xốp đóng mảng nổi lên trên ✨
              </div>
            )}
          </div>
        </div>
        {simStep === 2 && (
          <div className="flex items-center gap-1 text-[11px] text-amber-400 font-bold animate-pulse">
            <span>Đang đun sôi nhẹ và khuấy đều bằng đũa thủy tinh...</span>
          </div>
        )}
      </div>
    );
  }

  if (simType === "glucose-tollens") {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center space-y-2 relative">
        <div className="text-xs font-mono font-bold text-slate-300">
          Ống nghiệm ngâm trong cốc nước nóng (65 - 70°C)
        </div>
        <div className="relative w-44 h-48 rounded-b-2xl border-2 border-slate-500/40 bg-slate-900/30 flex items-center justify-center p-3">
          <span className="absolute bottom-2 text-[9px] text-slate-500 font-mono">
            Cốc nước nóng 70°C
          </span>
          <div className="relative w-20 h-40 rounded-b-full border-2 border-slate-300/80 bg-slate-950/60 shadow-2xl overflow-hidden flex flex-col justify-end">
            {simStep >= 2 ? (
              <div className="absolute inset-0 bg-gradient-to-b from-slate-100 via-slate-200 to-slate-100 transition-opacity duration-700 flex flex-col items-center justify-center p-1 shadow-inner">
                <span className="text-[9px] font-mono font-black text-slate-900 text-center uppercase tracking-wider">
                  ✨ LỚP GƯƠNG BẠC SÁNG BÓNG (Ag) ✨
                </span>
              </div>
            ) : (
              <div className="w-full h-24 bg-sky-400/20" />
            )}
          </div>
        </div>
      </div>
    );
  }

  if (simType === "starch-iodine") {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center space-y-3">
        <div className="text-xs font-mono font-bold text-slate-300">
          Phản ứng màu giữa Hồ Tinh Bột &amp; Dung dịch Iodine (I₂)
        </div>
        <div className="relative w-24 h-48 rounded-b-full border-4 border-slate-400/60 bg-slate-900/40 backdrop-blur-md shadow-2xl overflow-hidden flex flex-col justify-end">
          <div
            className="w-full transition-all duration-700 flex items-center justify-center"
            style={{
              height: "75%",
              backgroundColor:
                simStep === 1
                  ? "rgba(148, 163, 184, 0.2)"
                  : simStep === 2
                  ? "#1e1b4b"
                  : simStep === 3
                  ? "rgba(148, 163, 184, 0.2)"
                  : "#1e1b4b",
            }}
          >
            <span className="text-[9px] font-mono font-bold text-white text-center px-1">
              {simStep === 1
                ? "Hồ tinh bột"
                : simStep === 2
                ? "XANH TÍM ĐẬM"
                : simStep === 3
                ? "MẤT MÀU (Khi đun nóng)"
                : "XANH TÍM LẠI (Khi nguội)"}
            </span>
          </div>
        </div>
      </div>
    );
  }

  if (simType === "biuret-protein") {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center space-y-3">
        <div className="text-xs font-mono font-bold text-slate-300">
          Lòng trắng trứng + dung dịch NaOH 30% + nhỏ giọt CuSO₄ 2%
        </div>
        <div className="relative w-24 h-48 rounded-b-full border-4 border-slate-400/60 bg-slate-900/40 backdrop-blur-md shadow-2xl overflow-hidden flex flex-col justify-end">
          <div
            className="w-full transition-all duration-700 flex items-center justify-center p-1"
            style={{
              height: "75%",
              backgroundColor:
                simStep === 1 ? "rgba(241, 245, 249, 0.3)" : "rgba(168, 85, 247, 0.85)",
            }}
          >
            <span className="text-[9px] font-mono font-bold text-white text-center">
              {simStep === 1 ? "Dung dịch ban đầu" : "✨ MÀU TÍM BIURET ✨"}
            </span>
          </div>
        </div>
      </div>
    );
  }

  if (simType === "electrolysis") {
    return (
      <div className="w-full h-full flex flex-col items-center justify-between py-1">
        <div className="w-56 bg-slate-900 border border-slate-700 rounded-xl p-2 flex items-center justify-between text-xs font-mono">
          <span className="text-emerald-400 font-bold">
            {simStep >= 2 ? "● DC: 6.0V | 2.5A" : "○ DC: OFF"}
          </span>
          <span className="text-slate-400 text-[10px]">Cực trơ Graphite</span>
        </div>

        <div className="relative w-48 h-40 rounded-b-2xl border-2 border-slate-400/50 bg-slate-900/30 flex flex-col justify-end overflow-hidden">
          <div className="absolute inset-0 flex justify-between px-8 pt-1 z-10 pointer-events-none">
            <div className="flex flex-col items-center">
              <span className="text-[8px] font-bold text-rose-400">Anode (+)</span>
              <div className="w-3 h-28 bg-slate-700 rounded relative">
                {simStep >= 2 && (
                  <div className="absolute inset-0 flex flex-col justify-around items-center">
                    <div className="w-1 h-1 rounded-full bg-white animate-ping" />
                    <div className="w-1.5 h-1.5 rounded-full bg-white animate-bounce" />
                  </div>
                )}
              </div>
              {simStep >= 2 && <span className="text-[7px] text-cyan-300 font-bold">O₂ ↑</span>}
            </div>

            <div className="flex flex-col items-center">
              <span className="text-[8px] font-bold text-cyan-300">Cathode (-)</span>
              <div className="w-3 h-28 bg-slate-700 rounded relative overflow-hidden flex flex-col justify-end">
                {simStep >= 2 && (
                  <div className="w-full h-20 bg-gradient-to-r from-red-600 to-amber-600 shadow-md" />
                )}
              </div>
              {simStep >= 2 && <span className="text-[7px] text-amber-300 font-bold">Cu đỏ</span>}
            </div>
          </div>

          <div
            className="w-full transition-all duration-700"
            style={{
              height: "70%",
              backgroundColor:
                simStep === 1
                  ? "rgba(14, 165, 233, 0.65)"
                  : simStep === 2
                  ? "rgba(14, 165, 233, 0.3)"
                  : "rgba(148, 163, 184, 0.15)",
            }}
          />
        </div>
      </div>
    );
  }

  if (simType === "galvanic") {
    return (
      <div className="w-full h-full flex flex-col items-center justify-between py-1">
        <div className="w-44 bg-slate-900 border border-amber-500/50 rounded-xl p-1.5 flex items-center justify-between text-xs font-mono font-bold text-amber-400">
          <span>VÔN KẾ:</span>
          <span>{simStep >= 2 ? "1.10 V" : "0.00 V"}</span>
        </div>

        <div className="flex items-end justify-center gap-4 relative">
          <div className="w-20 h-32 rounded-b-xl border-2 border-slate-400/50 bg-slate-900/30 flex flex-col justify-end overflow-hidden p-1">
            <div className="w-3 h-20 bg-slate-400 rounded mx-auto" />
            <div className="w-full h-14 bg-slate-400/20 text-[8px] text-center text-slate-300 pt-1">
              ZnSO₄
            </div>
          </div>

          <div className="absolute top-0 z-20 pointer-events-none">
            <svg width="60" height="40" viewBox="0 0 60 40">
              <path
                d="M 10 35 L 10 10 Q 10 0, 20 0 L 40 0 Q 50 0, 50 10 L 50 35"
                fill="none"
                stroke="#a855f7"
                strokeWidth="6"
              />
            </svg>
          </div>

          <div className="w-20 h-32 rounded-b-xl border-2 border-slate-400/50 bg-slate-900/30 flex flex-col justify-end overflow-hidden p-1">
            <div className="w-3 h-20 bg-orange-600 rounded mx-auto" />
            <div className="w-full h-14 bg-sky-500/40 text-[8px] text-center text-cyan-200 pt-1">
              CuSO₄
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (simType === "equilibrium") {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center space-y-3">
        <div className="text-xs font-mono font-bold text-slate-300 text-center">
          Cân bằng: 2NO₂ (Khí nâu đỏ) ⇌ N₂O₄ (Khí không màu), ΔᵣH° &lt; 0
        </div>
        <div className="relative w-24 h-48 rounded-b-full border-4 border-slate-400/60 bg-slate-900/40 backdrop-blur-md shadow-2xl overflow-hidden flex flex-col justify-end">
          <div
            className="w-full h-full transition-all duration-700 flex items-center justify-center p-2"
            style={{
              backgroundColor:
                simStep === 1
                  ? "rgba(180, 83, 9, 0.45)"
                  : simStep === 2
                  ? "rgba(180, 83, 9, 0.1)"
                  : "rgba(180, 83, 9, 0.85)",
            }}
          >
            <span className="text-[9px] font-mono font-black text-white text-center">
              {simStep === 1
                ? "Nhiệt độ phòng (25°C)"
                : simStep === 2
                ? "NƯỚC ĐÁ (0°C): Mất màu"
                : "NƯỚC NÓNG (80°C): NÂU ĐỎ ĐẬM"}
            </span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full h-full flex flex-col items-center justify-center space-y-3">
      <div className="text-xs font-mono font-bold text-slate-300">
        Ống Nghiệm Kính Mờ &amp; Nhỏ Giọt Dung Dịch
      </div>
      <div className="relative w-24 h-48 rounded-b-full border-4 border-slate-400/60 bg-slate-900/40 backdrop-blur-md shadow-2xl overflow-hidden flex flex-col justify-end">
        <div
          className="w-full transition-all duration-700 flex items-center justify-center"
          style={{
            height: "65%",
            backgroundColor:
              simStep === 1
                ? "rgba(14, 165, 233, 0.4)"
                : simStep === 2
                ? "rgba(236, 72, 153, 0.6)"
                : "rgba(16, 185, 129, 0.6)",
          }}
        >
          <span className="text-[9px] font-bold text-white text-center">Giai đoạn #{simStep}</span>
        </div>
      </div>
    </div>
  );
}
