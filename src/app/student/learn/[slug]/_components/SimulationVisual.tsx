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
              simStep === 2 ? "bg-phenol" : "bg-slate-600"
            }`}
          />
          <span className="text-xs font-semibold text-optical-ink tabular-nums">
            Nhiệt độ nồi cách thủy: {simStep === 2 ? "68°C (Đang đun)" : "25°C (Nguội)"}
          </span>
        </div>

        <div className="flex items-end justify-center gap-8 sm:gap-16 w-full my-auto">
          <div className="flex flex-col items-center">
            <span className="text-[11px] font-medium text-slate-300 mb-1 max-w-[140px] text-center leading-tight">
              Ống 1: CH₃COOH + C₂H₅OH + H₂SO₄
            </span>
            <div className="relative w-16 h-36 rounded-b-2xl border-2 border-slate-400/60 bg-slate-800/40 flex flex-col justify-end overflow-hidden">
              <div
                className="w-full bg-sky-400/35 transition-[height] duration-300"
                style={{ height: simStep === 2 ? "50%" : "60%" }}
              >
                {simStep === 2 && (
                  <div className="absolute inset-0 flex justify-around items-end pb-2">
                    <div className="w-1.5 h-1.5 rounded-full bg-white/80 animate-chem-bubble" />
                    <div className="w-1 h-1 rounded-full bg-white/90 animate-chem-bubble" />
                  </div>
                )}
              </div>
            </div>
            {simStep === 2 && (
              <div className="flex flex-col items-center mt-1">
                <div className="w-3 h-4 bg-sodium rounded-t-full" />
                <span className="text-[10px] font-semibold text-amber-300">Đèn cồn</span>
              </div>
            )}
          </div>

          <div className="absolute top-20 w-28 sm:w-36 h-10 pointer-events-none">
            <svg viewBox="0 0 120 40" className="w-full h-full overflow-visible">
              <path
                d="M 10 35 L 10 5 Q 10 0, 20 0 L 100 0 Q 110 0, 110 5 L 110 35"
                fill="none"
                stroke="rgba(226,232,240,0.75)"
                strokeWidth="3"
                strokeLinecap="round"
              />
              {simStep === 2 && <circle cx="60" cy="0" r="3" fill="#38BDF8" />}
            </svg>
          </div>

          <div className="flex flex-col items-center">
            <span className="text-[11px] font-medium text-slate-300 mb-1 max-w-[140px] text-center leading-tight">
              Ống 2: Nước lạnh + NaCl bão hòa
            </span>
            <div className="relative w-16 h-36 rounded-b-2xl border-2 border-slate-400/60 bg-slate-800/40 flex flex-col justify-end overflow-hidden">
              <div className="w-full h-16 bg-slate-400/20 relative" />
              {simStep >= 2 && (
                <div className="w-full h-8 bg-copper/50 border-b border-copper transition-opacity duration-300 flex items-center justify-center">
                  <span className="text-[9px] font-semibold text-white bg-copper px-1 rounded truncate">
                    Ester nổi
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
        <div className="text-xs font-semibold text-optical-ink text-center">
          Bát sứ: Đun sôi mỡ lợn/dầu ăn + dung dịch NaOH 40%
        </div>
        <div className="relative w-44 sm:w-52 h-28 rounded-b-full border-4 border-slate-300/60 bg-slate-800/50 flex flex-col justify-end overflow-hidden p-2">
          <div
            className="w-full transition-colors duration-300 rounded-b-full flex flex-col justify-end relative"
            style={{
              height: "75%",
              backgroundColor:
                simStep === 1
                  ? "rgba(234, 179, 8, 0.45)"
                  : simStep === 2
                  ? "rgba(249, 115, 22, 0.65)"
                  : "rgba(241, 245, 249, 0.85)",
            }}
          >
            {simStep === 3 && (
              <div className="w-full py-1.5 bg-white text-ink font-semibold text-[10px] text-center rounded">
                Bánh xà phòng trắng xốp nổi lên trên
              </div>
            )}
          </div>
        </div>
        {simStep === 2 && (
          <div className="text-xs text-amber-300 font-medium">
            Đang đun sôi nhẹ và khuấy đều bằng đũa thủy tinh...
          </div>
        )}
      </div>
    );
  }

  if (simType === "glucose-tollens") {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center space-y-2 relative">
        <div className="text-xs font-semibold text-optical-ink">
          Ống nghiệm ngâm trong cốc nước nóng (65 - 70°C)
        </div>
        <div className="relative w-44 h-48 rounded-b-2xl border-2 border-slate-500/50 bg-slate-800/35 flex items-center justify-center p-3">
          <span className="absolute bottom-2 text-[10px] text-slate-300">Cốc nước nóng 70°C</span>
          <div className="relative w-20 h-40 rounded-b-full border-2 border-slate-300/80 bg-slate-800/60 overflow-hidden flex flex-col justify-end">
            {simStep >= 2 ? (
              <div className="absolute inset-0 bg-slate-200 transition-opacity duration-300 flex flex-col items-center justify-center p-1.5">
                <span className="text-[10px] font-bold text-ink text-center leading-tight">
                  Lớp gương bạc sáng bóng (Ag)
                </span>
              </div>
            ) : (
              <div className="w-full h-24 bg-sky-400/25" />
            )}
          </div>
        </div>
      </div>
    );
  }

  if (simType === "starch-iodine") {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center space-y-3">
        <div className="text-xs font-semibold text-optical-ink">
          Phản ứng màu giữa hồ tinh bột &amp; dung dịch Iodine (I₂)
        </div>
        <div className="relative w-24 h-48 rounded-b-full border-4 border-slate-400/60 bg-slate-800/40 overflow-hidden flex flex-col justify-end">
          <div
            className="w-full transition-colors duration-300 flex items-center justify-center"
            style={{
              height: "75%",
              backgroundColor:
                simStep === 1
                  ? "rgba(148, 163, 184, 0.25)"
                  : simStep === 2
                  ? "#1e1b4b"
                  : simStep === 3
                  ? "rgba(148, 163, 184, 0.25)"
                  : "#1e1b4b",
            }}
          >
            <span className="text-[10px] font-semibold text-white text-center px-1.5 leading-snug">
              {simStep === 1
                ? "Hồ tinh bột"
                : simStep === 2
                ? "Xanh tím đậm"
                : simStep === 3
                ? "Mất màu (đun nóng)"
                : "Xanh tím lại (để nguội)"}
            </span>
          </div>
        </div>
      </div>
    );
  }

  if (simType === "biuret-protein") {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center space-y-3">
        <div className="text-xs font-semibold text-optical-ink text-center">
          Lòng trắng trứng + dung dịch NaOH 30% + nhỏ giọt CuSO₄ 2%
        </div>
        <div className="relative w-24 h-48 rounded-b-full border-4 border-slate-400/60 bg-slate-800/40 overflow-hidden flex flex-col justify-end">
          <div
            className="w-full transition-colors duration-300 flex items-center justify-center p-1.5"
            style={{
              height: "75%",
              backgroundColor:
                simStep === 1 ? "rgba(241, 245, 249, 0.3)" : "rgba(124, 58, 237, 0.85)",
            }}
          >
            <span className="text-[10px] font-semibold text-white text-center leading-snug">
              {simStep === 1 ? "Dung dịch ban đầu" : "Màu tím Biuret"}
            </span>
          </div>
        </div>
      </div>
    );
  }

  if (simType === "electrolysis") {
    return (
      <div className="w-full h-full flex flex-col items-center justify-between py-1">
        <div className="w-56 bg-slate-800 border border-slate-700 rounded-xl p-2 flex items-center justify-between text-xs font-code tabular-nums">
          <span className="text-emerald-300 font-semibold">
            {simStep >= 2 ? "DC: 6.0V | 2.5A" : "DC: OFF"}
          </span>
          <span className="text-slate-300 text-[11px]">Cực trơ Graphite</span>
        </div>

        <div className="relative w-48 h-40 rounded-b-2xl border-2 border-slate-400/60 bg-slate-800/40 flex flex-col justify-end overflow-hidden">
          <div className="absolute inset-0 flex justify-between px-8 pt-1 z-10 pointer-events-none">
            <div className="flex flex-col items-center">
              <span className="text-[10px] font-semibold text-rose-300">Anode (+)</span>
              <div className="w-3 h-28 bg-slate-600 rounded relative">
                {simStep >= 2 && (
                  <div className="absolute inset-0 flex flex-col justify-around items-center">
                    <div className="w-1.5 h-1.5 rounded-full bg-white animate-chem-bubble" />
                    <div className="w-1 h-1 rounded-full bg-white animate-chem-bubble" />
                  </div>
                )}
              </div>
              {simStep >= 2 && <span className="text-[9px] text-sky-300 font-semibold">O₂ ↑</span>}
            </div>

            <div className="flex flex-col items-center">
              <span className="text-[10px] font-semibold text-sky-300">Cathode (-)</span>
              <div className="w-3 h-28 bg-slate-600 rounded relative overflow-hidden flex flex-col justify-end">
                {simStep >= 2 && <div className="w-full h-20 bg-orange-600" />}
              </div>
              {simStep >= 2 && <span className="text-[9px] text-amber-300 font-semibold">Cu đỏ</span>}
            </div>
          </div>

          <div
            className="w-full transition-colors duration-300"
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
        <div className="w-44 bg-slate-800 border border-amber-400/50 rounded-xl p-2 flex items-center justify-between text-xs font-code font-semibold text-amber-300 tabular-nums">
          <span>Vôn kế</span>
          <span>{simStep >= 2 ? "1.10 V" : "0.00 V"}</span>
        </div>

        <div className="flex items-end justify-center gap-4 relative">
          <div className="w-20 h-32 rounded-b-xl border-2 border-slate-400/60 bg-slate-800/40 flex flex-col justify-end overflow-hidden p-1">
            <div className="w-3 h-20 bg-slate-400 rounded mx-auto" />
            <div className="w-full h-14 bg-slate-400/20 text-[10px] text-center text-slate-200 pt-1">
              ZnSO₄
            </div>
          </div>

          <div className="absolute top-0 z-20 pointer-events-none">
            <svg width="60" height="40" viewBox="0 0 60 40">
              <path
                d="M 10 35 L 10 10 Q 10 0, 20 0 L 40 0 Q 50 0, 50 10 L 50 35"
                fill="none"
                stroke="#94A3B8"
                strokeWidth="6"
              />
            </svg>
          </div>

          <div className="w-20 h-32 rounded-b-xl border-2 border-slate-400/60 bg-slate-800/40 flex flex-col justify-end overflow-hidden p-1">
            <div className="w-3 h-20 bg-orange-600 rounded mx-auto" />
            <div className="w-full h-14 bg-sky-500/40 text-[10px] text-center text-sky-100 pt-1">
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
        <div className="text-xs font-semibold text-optical-ink text-center">
          Cân bằng: 2NO₂ (Khí nâu đỏ) ⇌ N₂O₄ (Khí không màu), ΔᵣH° &lt; 0
        </div>
        <div className="relative w-24 h-48 rounded-b-full border-4 border-slate-400/60 bg-slate-800/40 overflow-hidden flex flex-col justify-end">
          <div
            className="w-full h-full transition-colors duration-300 flex items-center justify-center p-2"
            style={{
              backgroundColor:
                simStep === 1
                  ? "rgba(180, 83, 9, 0.45)"
                  : simStep === 2
                  ? "rgba(180, 83, 9, 0.1)"
                  : "rgba(180, 83, 9, 0.85)",
            }}
          >
            <span className="text-[10px] font-semibold text-white text-center leading-snug">
              {simStep === 1
                ? "Nhiệt độ phòng (25°C)"
                : simStep === 2
                ? "Nước đá (0°C): Mất màu"
                : "Nước nóng (80°C): Nâu đỏ đậm"}
            </span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full h-full flex flex-col items-center justify-center space-y-3">
      <div className="text-xs font-semibold text-optical-ink">
        Ống nghiệm kính &amp; nhỏ giọt dung dịch
      </div>
      <div className="relative w-24 h-48 rounded-b-full border-4 border-slate-400/60 bg-slate-800/40 overflow-hidden flex flex-col justify-end">
        <div
          className="w-full transition-colors duration-300 flex items-center justify-center"
          style={{
            height: "65%",
            backgroundColor:
              simStep === 1
                ? "rgba(37, 99, 235, 0.55)"
                : simStep === 2
                ? "rgba(225, 29, 72, 0.65)"
                : "rgba(13, 148, 136, 0.65)",
          }}
        >
          <span className="text-[10px] font-semibold text-white text-center">
            Giai đoạn #{simStep}
          </span>
        </div>
      </div>
    </div>
  );
}
