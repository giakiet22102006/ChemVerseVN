"use client";

import React from "react";
import { Search } from "lucide-react";
import { CATEGORY_LABELS, ChemicalElement } from "@/lib/chem-data/elements";
import type { DisplayProperty } from "./PeriodicFilterHeader";

interface PeriodicTableGridProps {
  matchingCount: number;
  mainGrid: Array<Array<ChemicalElement | null>>;
  lanthanides: ChemicalElement[];
  actinides: ChemicalElement[];
  filteredElementsMap: Map<number, boolean>;
  selectedElement: ChemicalElement | null;
  displayProperty: DisplayProperty;
  onSelectElement: (cell: ChemicalElement) => void;
  onResetFilters: () => void;
}

function SeriesRow({
  label,
  labelClassName,
  prefix,
  elements,
  filteredElementsMap,
  selectedElement,
  onSelectElement,
}: {
  label: string;
  labelClassName: string;
  prefix: string;
  elements: ChemicalElement[];
  filteredElementsMap: Map<number, boolean>;
  selectedElement: ChemicalElement | null;
  onSelectElement: (cell: ChemicalElement) => void;
}) {
  return (
    <div className="grid grid-cols-18 gap-1.5">
      <div
        className={`col-span-3 flex items-center justify-end pr-2 text-[11px] font-mono font-bold whitespace-nowrap ${labelClassName}`}
      >
        {label}
      </div>
      {elements.map((cell) => {
        const isVisible = filteredElementsMap.get(cell.z);
        const isSelected = selectedElement?.z === cell.z;
        const catInfo = CATEGORY_LABELS[cell.category];
        return (
          <button
            key={`${prefix}-${cell.z}`}
            type="button"
            onClick={() => onSelectElement(cell)}
            className={`h-14 rounded-xl p-1 flex flex-col justify-between text-left transition relative cursor-pointer ${
              isSelected ? "ring-2 ring-white scale-105 z-20" : "hover:scale-105 hover:z-10"
            } ${!isVisible ? "opacity-20 grayscale" : "opacity-100"}`}
            style={{
              backgroundColor: isSelected ? `${catInfo.color}35` : "rgba(15, 23, 42, 0.75)",
              borderColor: `${catInfo.color}40`,
              borderWidth: "1px",
            }}
          >
            <div className="flex justify-between text-[9px] font-mono leading-none">
              <span className="text-slate-400">{cell.z}</span>
              <span className="text-slate-300">{cell.atomicMass.toFixed(0)}</span>
            </div>
            <div className="text-center font-black text-sm" style={{ color: catInfo.color }}>
              {cell.symbol}
            </div>
            <div className="text-[8px] text-slate-300 truncate text-center leading-none">
              {cell.iupacName}
            </div>
          </button>
        );
      })}
    </div>
  );
}

export function PeriodicTableGrid({
  matchingCount,
  mainGrid,
  lanthanides,
  actinides,
  filteredElementsMap,
  selectedElement,
  displayProperty,
  onSelectElement,
  onResetFilters,
}: PeriodicTableGridProps) {
  if (matchingCount === 0) {
    return (
      <div className="lab-glass-card rounded-3xl p-10 text-center border border-slate-800 space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-center mx-auto text-slate-400">
          <Search className="w-6 h-6" />
        </div>
        <div className="space-y-1">
          <h2 className="text-base sm:text-lg font-bold text-white">
            Không tìm thấy nguyên tố nào khớp với bộ lọc hiện tại
          </h2>
          <p className="text-xs sm:text-sm text-slate-400">
            Thử xóa bộ lọc tìm kiếm, trạng thái thể hoặc nhóm nguyên tố để hiển thị lại toàn bộ 118 nguyên tố.
          </p>
        </div>
        <button
          type="button"
          onClick={onResetFilters}
          className="px-5 py-2.5 rounded-xl bg-[#00F5D4] hover:bg-[#00F5D4]/90 text-slate-950 font-bold text-xs transition cursor-pointer shadow-md shadow-[#00F5D4]/20"
        >
          Xóa bộ lọc
        </button>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto pb-4">
      <div className="min-w-[1080px] space-y-2">
        <div className="grid grid-cols-18 gap-1.5 text-center font-mono text-[10px] text-slate-400 pb-1">
          {Array.from({ length: 18 }, (_, idx) => (
            <div key={`group-hdr-${idx}`} className="py-1">
              Nhóm {idx + 1}
            </div>
          ))}
        </div>

        {mainGrid.map((row, rowIdx) => (
          <div key={`period-${rowIdx}`} className="grid grid-cols-18 gap-1.5 relative">
            {row.map((cell, colIdx) => {
              if (!cell) {
                if (rowIdx === 5 && colIdx === 2) {
                  return (
                    <div
                      key={`lan-slot-${rowIdx}-${colIdx}`}
                      className="h-16 rounded-xl border border-dashed border-indigo-500/40 bg-indigo-500/10 flex flex-col items-center justify-center p-1 text-[10px] font-mono text-indigo-300"
                    >
                      <span>57-71</span>
                      <span className="font-bold text-[9px]">Lantan</span>
                    </div>
                  );
                }
                if (rowIdx === 6 && colIdx === 2) {
                  return (
                    <div
                      key={`act-slot-${rowIdx}-${colIdx}`}
                      className="h-16 rounded-xl border border-dashed border-fuchsia-500/40 bg-fuchsia-500/10 flex flex-col items-center justify-center p-1 text-[10px] font-mono text-fuchsia-300"
                    >
                      <span>89-103</span>
                      <span className="font-bold text-[9px]">Actini</span>
                    </div>
                  );
                }
                return <div key={`empty-${rowIdx}-${colIdx}`} className="h-16" />;
              }

              const isVisible = filteredElementsMap.get(cell.z);
              const isSelected = selectedElement?.z === cell.z;
              const catInfo = CATEGORY_LABELS[cell.category];

              return (
                <button
                  key={`el-${cell.z}`}
                  type="button"
                  onClick={() => onSelectElement(cell)}
                  className={`h-16 rounded-xl p-1.5 flex flex-col justify-between text-left transition-all duration-200 relative group cursor-pointer ${
                    isSelected
                      ? "ring-2 ring-white scale-105 z-20 shadow-lg shadow-[#00F5D4]/30"
                      : "hover:scale-105 hover:z-10"
                  } ${!isVisible ? "opacity-20 grayscale pointer-events-none" : "opacity-100"}`}
                  style={{
                    backgroundColor: isSelected ? `${catInfo.color}35` : "rgba(15, 23, 42, 0.75)",
                    borderColor: isSelected ? "#FFFFFF" : `${catInfo.color}40`,
                    borderWidth: "1px",
                  }}
                >
                  <div className="flex items-center justify-between text-[10px] font-mono leading-none">
                    <span className="text-slate-400 group-hover:text-white font-bold">{cell.z}</span>
                    <span className="text-[9px] text-slate-300 truncate max-w-[34px]">
                      {displayProperty === "mass"
                        ? typeof cell.atomicMass === "number"
                          ? cell.atomicMass.toFixed(1)
                          : cell.atomicMass
                        : displayProperty === "electronegativity"
                        ? cell.electronegativity ?? "-"
                        : cell.electronConfig.split(" ").pop()}
                    </span>
                  </div>

                  <div className="my-auto text-center">
                    <span
                      className="text-base sm:text-lg font-black tracking-tight"
                      style={{
                        color: catInfo.color,
                        textShadow: `0 0 10px ${catInfo.color}50`,
                      }}
                    >
                      {cell.symbol}
                    </span>
                  </div>

                  <div className="text-[9px] font-semibold text-slate-300 truncate text-center leading-none">
                    {cell.iupacName}
                  </div>
                </button>
              );
            })}
          </div>
        ))}

        <div className="pt-6 space-y-1.5">
          <SeriesRow
            label="Họ Lantan:"
            labelClassName="text-indigo-400"
            prefix="lan"
            elements={lanthanides}
            filteredElementsMap={filteredElementsMap}
            selectedElement={selectedElement}
            onSelectElement={onSelectElement}
          />
          <SeriesRow
            label="Họ Actini:"
            labelClassName="text-fuchsia-400"
            prefix="act"
            elements={actinides}
            filteredElementsMap={filteredElementsMap}
            selectedElement={selectedElement}
            onSelectElement={onSelectElement}
          />
        </div>
      </div>
    </div>
  );
}
