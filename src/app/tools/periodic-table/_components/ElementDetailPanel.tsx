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
      <div className="flex flex-col lg:flex-row items-start justify-between gap-8 relative z-10">
        {/* Cột 1: Thẻ nguyên tố phóng to & Phát âm chuẩn IUPAC */}
        <div className="flex flex-col sm:flex-row items-center gap-6 flex-1 min-w-0">
          <div
            className={`w-36 h-44 shrink-0 rounded-2xl p-4 flex flex-col justify-between border-2 relative ${categoryInfo.bg}`}
            style={{ borderColor: categoryInfo.color }}
          >
            <div className="flex justify-between text-xs font-semibold text-ink-secondary tabular-nums">
              <span>Z = {element.z}</span>
              <span>
                {typeof element.atomicMass === "number"
                  ? element.atomicMass.toFixed(2)
                  : element.atomicMass}
              </span>
            </div>
            <div className="text-center my-auto">
              <span
                className="font-display text-6xl font-bold tracking-tight leading-none"
                style={{ color: categoryInfo.color }}
              >
                {element.symbol}
              </span>
            </div>
            <div className="text-center">
              <div className="text-xs font-semibold text-ink truncate">{element.iupacName}</div>
              <div className="text-[11px] text-ink-muted truncate">
                {element.vietnameseOldName}
              </div>
            </div>
          </div>

          <div className="space-y-3 text-center sm:text-left min-w-0">
            <div className="flex flex-wrap items-center gap-2 justify-center sm:justify-start">
              <span
                className={`px-3 py-1 rounded-full text-xs font-semibold border ${categoryInfo.bg} ${categoryInfo.border}`}
                style={{ color: categoryInfo.color }}
              >
                {categoryInfo.name}
              </span>
              <span className="px-2.5 py-1 rounded-full bg-subtle border border-line text-xs font-medium text-ink-secondary tabular-nums">
                Chu kỳ {element.period} · Nhóm {element.group}
              </span>
              <span className="px-2.5 py-1 rounded-full bg-subtle border border-line text-xs font-medium text-ink-secondary">
                {stateLabels[element.state] || element.state}
              </span>
            </div>

            <div>
              <div className="font-display text-2xl sm:text-3xl font-bold text-ink flex flex-wrap items-center gap-3 justify-center sm:justify-start">
                <span>{element.iupacName}</span>
                <span className="font-sans text-base text-ink-muted font-normal">
                  ({element.vietnameseOldName})
                </span>
                <button
                  type="button"
                  onClick={() => onSpeak(element.iupacName)}
                  title="Nghe phát âm tiếng Anh chuẩn IUPAC (Web Speech API)"
                  className={
                    isSpeaking
                      ? "btn-primary text-xs py-1.5 px-3 min-h-9"
                      : "btn-secondary text-xs py-1.5 px-3 min-h-9"
                  }
                >
                  <Volume2 className="w-4 h-4 shrink-0" />
                  <span>{isSpeaking ? "Đang đọc" : "Phát âm"}</span>
                </button>
              </div>
              <p className="text-sm text-ink-secondary mt-2 max-w-xl leading-relaxed">
                {element.description}
              </p>
            </div>
          </div>
        </div>

        {/* Cột 2: Bảng thông số Hóa Lý chuẩn */}
        <div className="w-full lg:w-auto shrink-0 grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
          <div className="p-3 rounded-xl bg-subtle border border-line">
            <div className="text-ink-muted whitespace-nowrap">Cấu hình electron</div>
            <div className="text-sm font-semibold text-accent-ink mt-1">{element.electronConfig}</div>
          </div>

          <div className="p-3 rounded-xl bg-subtle border border-line">
            <div className="text-ink-muted whitespace-nowrap">Độ âm điện (Pauling)</div>
            <div className="text-sm font-semibold text-warning-ink mt-1 tabular-nums">
              {element.electronegativity ?? "Không xác định"}
            </div>
          </div>

          <div className="p-3 rounded-xl bg-subtle border border-line">
            <div className="text-ink-muted whitespace-nowrap">Số oxi hóa phổ biến</div>
            <div className="text-sm font-semibold text-copper-ink mt-1 tabular-nums">
              {element.oxidationStates || "0"}
            </div>
          </div>

          <div className="p-3 rounded-xl bg-subtle border border-line">
            <div className="text-ink-muted whitespace-nowrap">Số proton / electron</div>
            <div className="text-sm font-semibold text-ink mt-1 tabular-nums">
              {element.z} e⁻ / {element.z} p⁺
            </div>
          </div>

          <div className="p-3 rounded-xl bg-subtle border border-line">
            <div className="text-ink-muted whitespace-nowrap">
              Khối lượng mol nguyên tử
            </div>
            <div className="text-sm font-semibold text-ink mt-1 tabular-nums">
              {element.atomicMass} g/mol
            </div>
          </div>

          <div className="p-3 rounded-xl bg-subtle border border-line">
            <div className="text-ink-muted whitespace-nowrap">Phân loại chương trình</div>
            <div className="text-sm font-semibold text-ink mt-1 truncate">GDPT 2018</div>
          </div>
        </div>
      </div>

      {/* Cột 3: Các phản ứng Hóa học đặc trưng trong chương trình THPT */}
      {element.typicalReactions && element.typicalReactions.length > 0 && (
        <div className="mt-8 pt-6 border-t border-line">
          <div className="flex items-center gap-2 mb-4">
            <FlaskConical className="w-5 h-5 text-copper shrink-0" />
            <h3 className="font-display text-base sm:text-lg font-bold text-ink">
              Phản ứng đặc trưng trong chương trình THPT (GDPT 2018)
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {element.typicalReactions.map((rx, idx) => (
              <div
                key={`${element.z}-rx-${idx}`}
                className="p-4 rounded-2xl bg-subtle/60 border border-line hover:border-line-strong transition-colors space-y-2.5"
              >
                <div className="text-xs font-semibold text-accent-ink flex items-center gap-1.5">
                  <Zap className="w-3.5 h-3.5 shrink-0" />
                  <span>{rx.title}</span>
                </div>
                <div className="text-sm py-2 px-3 rounded-xl bg-surface border border-line overflow-x-auto text-ink">
                  <ChemFormula content={rx.equation} />
                </div>
                <div className="text-xs sm:text-sm text-ink-secondary">
                  <strong className="text-warning-ink font-semibold">Hiện tượng: </strong>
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
