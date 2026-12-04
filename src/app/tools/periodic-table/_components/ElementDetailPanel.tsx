"use client";

import React from "react";
import { FlaskConical, Volume2, Zap } from "lucide-react";
import { CATEGORY_LABELS, ChemicalElement } from "@/lib/chem-data/elements";
import { ChemFormula } from "@/components/chem/ChemFormula";

interface ElementDetailPanelProps {
  element: ChemicalElement;
  stateLabels: Record<string, string>;
  isSpeaking: boolean;
  onSpeak: (text: string) => void;
}

export function ElementDetailPanel({
  element,
  stateLabels,
  isSpeaking,
  onSpeak,
}: ElementDetailPanelProps) {
  const categoryInfo = CATEGORY_LABELS[element.category];

  return (
    <>
      <div
        className="absolute right-0 top-0 w-64 h-64 rounded-full blur-3xl pointer-events-none opacity-20"
        style={{ backgroundColor: categoryInfo.color }}
      />

      <div className="flex flex-col lg:flex-row items-start justify-between gap-8 relative z-10">
        {/* Cột 1: Thẻ nguyên tố phóng to & Phát âm chuẩn IUPAC */}
        <div className="flex flex-col sm:flex-row items-center gap-6 flex-1 min-w-0">
          <div
            className="w-36 h-44 shrink-0 rounded-2xl p-4 flex flex-col justify-between border-2 shadow-2xl relative"
            style={{
              backgroundColor: "rgba(10, 15, 29, 0.95)",
              borderColor: categoryInfo.color,
              boxShadow: `0 0 30px ${categoryInfo.color}30`,
            }}
          >
            <div className="flex justify-between text-xs font-mono font-bold text-slate-300">
              <span>Z = {element.z}</span>
              <span>
                {typeof element.atomicMass === "number"
                  ? element.atomicMass.toFixed(2)
                  : element.atomicMass}
              </span>
            </div>
            <div className="text-center my-auto">
              <span
                className="text-6xl font-black tracking-tight"
                style={{
                  color: categoryInfo.color,
                  textShadow: `0 0 25px ${categoryInfo.color}80`,
                }}
              >
                {element.symbol}
              </span>
            </div>
            <div className="text-center">
              <div className="text-xs font-bold text-white truncate">{element.iupacName}</div>
              <div className="text-[10px] text-slate-400 font-mono truncate">
                {element.vietnameseOldName}
              </div>
            </div>
          </div>

          <div className="space-y-3 text-center sm:text-left min-w-0">
            <div className="flex flex-wrap items-center gap-2 justify-center sm:justify-start">
              <span
                className="px-3 py-1 rounded-full text-xs font-mono font-bold border"
                style={{
                  backgroundColor: `${categoryInfo.color}20`,
                  color: categoryInfo.color,
                  borderColor: `${categoryInfo.color}40`,
                }}
              >
                {categoryInfo.name}
              </span>
              <span className="px-2.5 py-1 rounded-full bg-slate-900 border border-slate-700 text-xs font-mono text-slate-300">
                Chu kỳ {element.period} • Nhóm {element.group}
              </span>
              <span className="px-2.5 py-1 rounded-full bg-slate-900 border border-slate-700 text-xs font-mono text-slate-300">
                {stateLabels[element.state] || element.state}
              </span>
            </div>

            <div>
              <div className="text-2xl sm:text-3xl font-black text-white flex flex-wrap items-center gap-3 justify-center sm:justify-start">
                <span>{element.iupacName}</span>
                <span className="text-base text-slate-400 font-normal">
                  ({element.vietnameseOldName})
                </span>
                <button
                  type="button"
                  onClick={() => onSpeak(element.iupacName)}
                  title="Nghe phát âm tiếng Anh bản ngữ chuẩn IUPAC (Web Speech API)"
                  className={`p-2 rounded-xl transition cursor-pointer flex items-center gap-1 text-xs font-mono font-bold ${
                    isSpeaking
                      ? "bg-[#00F5D4] text-slate-950 animate-pulse"
                      : "bg-slate-900 hover:bg-slate-800 text-[#00F5D4] border border-[#00F5D4]/40"
                  }`}
                >
                  <Volume2 className="w-4 h-4 shrink-0" />
                  <span>Phát âm</span>
                </button>
              </div>
              <p className="text-xs sm:text-sm text-slate-300 mt-2 max-w-xl leading-relaxed">
                {element.description}
              </p>
            </div>
          </div>
        </div>

        {/* Cột 2: Bảng thông số Hóa Lý chuẩn */}
        <div className="w-full lg:w-auto shrink-0 grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs font-mono">
          <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800">
            <div className="text-slate-400 text-[10px] whitespace-nowrap">Cấu hình electron</div>
            <div className="text-sm font-bold text-[#00F5D4] mt-1">{element.electronConfig}</div>
          </div>

          <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800">
            <div className="text-slate-400 text-[10px] whitespace-nowrap">Độ âm điện (Pauling)</div>
            <div className="text-sm font-bold text-amber-400 mt-1">
              {element.electronegativity ?? "Không xác định"}
            </div>
          </div>

          <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800">
            <div className="text-slate-400 text-[10px] whitespace-nowrap">Số oxi hóa phổ biến</div>
            <div className="text-sm font-bold text-purple-300 mt-1">
              {element.oxidationStates || "0"}
            </div>
          </div>

          <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800">
            <div className="text-slate-400 text-[10px] whitespace-nowrap">Số proton / electron</div>
            <div className="text-sm font-bold text-white mt-1">
              {element.z} e⁻ / {element.z} p⁺
            </div>
          </div>

          <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800">
            <div className="text-slate-400 text-[10px] whitespace-nowrap">
              Khối lượng mol nguyên tử
            </div>
            <div className="text-sm font-bold text-white mt-1">{element.atomicMass} g/mol</div>
          </div>

          <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800">
            <div className="text-slate-400 text-[10px] whitespace-nowrap">Phân loại chương trình</div>
            <div className="text-sm font-bold text-white mt-1 truncate">GDPT 2018</div>
          </div>
        </div>
      </div>

      {/* Cột 3: Các phản ứng Hóa học đặc trưng trong chương trình THPT */}
      {element.typicalReactions && element.typicalReactions.length > 0 && (
        <div className="mt-8 pt-6 border-t border-slate-800/80">
          <div className="flex items-center gap-2 mb-4">
            <FlaskConical className="w-5 h-5 text-[#00F5D4] shrink-0" />
            <h3 className="text-base font-bold text-white">
              Các Phản Ứng Đặc Trưng Trong Chương Trình THPT (GDPT 2018)
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {element.typicalReactions.map((rx, idx) => (
              <div
                key={`${element.z}-rx-${idx}`}
                className="p-4 rounded-2xl bg-slate-950/70 border border-slate-800 hover:border-[#00F5D4]/40 transition space-y-2"
              >
                <div className="text-xs font-mono font-bold text-[#00F5D4] flex items-center gap-1.5">
                  <Zap className="w-3.5 h-3.5 shrink-0" />
                  <span>{rx.title}</span>
                </div>
                <div className="text-sm py-1.5 px-3 rounded-xl bg-slate-900/90 border border-slate-800/80 overflow-x-auto text-white">
                  <ChemFormula content={rx.equation} />
                </div>
                <div className="text-xs text-slate-300">
                  <strong className="text-amber-400 font-mono">Hiện tượng: </strong>
                  {rx.phenomenon}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
