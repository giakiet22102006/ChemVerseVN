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
        className={`col-span-3 flex items-center justify-end pr-2 text-xs font-semibold whitespace-nowrap ${labelClassName}`}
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
            title={`${cell.iupacName} (${cell.vietnameseOldName}) — Z = ${cell.z}`}
            onClick={() => onSelectElement(cell)}
            className={`h-16 rounded-xl p-1.5 flex flex-col justify-between text-left border transition-[background-color,border-color,box-shadow,opacity] duration-150 relative cursor-pointer ${catInfo.bg} ${
              isSelected
                ? "ring-2 ring-accent border-accent bg-surface shadow-sm z-10"
                : `${catInfo.border} hover:border-ink-secondary`
            } ${!isVisible ? "opacity-25 grayscale pointer-events-none" : "opacity-100"}`}
          >
            <div className="flex justify-between text-[10px] leading-none tabular-nums">
              <span className="text-ink-muted font-semibold">{cell.z}</span>
              <span className="text-ink-secondary">{cell.atomicMass.toFixed(0)}</span>
            </div>
            <div
              className="text-center font-display font-bold text-sm leading-none"
              style={{ color: catInfo.color }}
            >
              {cell.symbol}
            </div>
            <div className="text-[10px] font-medium text-ink-secondary truncate text-center leading-tight">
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
      <div className="surface-card rounded-3xl p-10 text-center space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-subtle border border-line flex items-center justify-center mx-auto text-ink-muted">
          <Search className="w-6 h-6" />
        </div>
        <div className="space-y-1">
          <h2 className="font-display text-lg font-bold text-ink">
            Không tìm thấy nguyên tố khớp với bộ lọc hiện tại
          </h2>
          <p className="text-sm text-ink-secondary">
            Thử xóa bộ lọc tìm kiếm, trạng thái thể hoặc nhóm nguyên tố để hiển thị lại toàn bộ 118 nguyên tố.
          </p>
        </div>
        <button
          type="button"
          onClick={onResetFilters}
          className="btn-primary text-sm"
        >
          Xóa bộ lọc
        </button>
      </div>
    );
  }

  return (
    <div className="surface-card rounded-3xl p-3 sm:p-5 overflow-x-auto">
      <div className="min-w-[1220px] space-y-2">
        <div className="grid grid-cols-18 gap-1.5 text-center text-xs font-medium text-ink-muted pb-1 tabular-nums">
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
                      className="h-[72px] rounded-xl border border-dashed border-indigo-300 bg-indigo-50 flex flex-col items-center justify-center p-1 text-[11px] font-medium text-indigo-700 tabular-nums"
                    >
                      <span>57–71</span>
                      <span className="font-semibold text-[10px]">Lantan</span>
                    </div>
                  );
                }
                if (rowIdx === 6 && colIdx === 2) {
                  return (
                    <div
                      key={`act-slot-${rowIdx}-${colIdx}`}
                      className="h-[72px] rounded-xl border border-dashed border-fuchsia-300 bg-fuchsia-50 flex flex-col items-center justify-center p-1 text-[11px] font-medium text-fuchsia-700 tabular-nums"
                    >
                      <span>89–103</span>
                      <span className="font-semibold text-[10px]">Actini</span>
                    </div>
                  );
                }
                return <div key={`empty-${rowIdx}-${colIdx}`} className="h-[72px]" />;
              }

              const isVisible = filteredElementsMap.get(cell.z);
              const isSelected = selectedElement?.z === cell.z;
              const catInfo = CATEGORY_LABELS[cell.category];

              return (
                <button
                  key={`el-${cell.z}`}
                  type="button"
                  title={`${cell.iupacName} (${cell.vietnameseOldName}) — Z = ${cell.z}`}
                  onClick={() => onSelectElement(cell)}
                  className={`h-[72px] rounded-xl p-1.5 flex flex-col justify-between text-left border transition-[background-color,border-color,box-shadow,opacity] duration-150 relative group cursor-pointer ${catInfo.bg} ${
                    isSelected
                      ? "ring-2 ring-accent border-accent bg-surface shadow-sm z-10"
                      : `${catInfo.border} hover:border-ink-secondary`
                  } ${!isVisible ? "opacity-25 grayscale pointer-events-none" : "opacity-100"}`}
                >
                  <div className="flex items-center justify-between gap-0.5 text-[10px] leading-none tabular-nums">
                    <span className="text-ink-muted group-hover:text-ink font-semibold">
                      {cell.z}
                    </span>
                    <span className="text-[10px] text-ink-secondary truncate max-w-[38px]">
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
                      className="font-display text-base sm:text-lg font-bold tracking-tight leading-none"
                      style={{ color: catInfo.color }}
                    >
                      {cell.symbol}
                    </span>
                  </div>

                  <div className="text-[10px] font-medium text-ink-secondary truncate text-center leading-tight">
                    {cell.iupacName}
                  </div>
                </button>
              );
            })}
          </div>
        ))}

        <div className="pt-5 space-y-1.5">
          <SeriesRow
            label="Họ Lantan:"
            labelClassName="text-indigo-700"
            prefix="lan"
            elements={lanthanides}
            filteredElementsMap={filteredElementsMap}
            selectedElement={selectedElement}
            onSelectElement={onSelectElement}
          />
          <SeriesRow
            label="Họ Actini:"
            labelClassName="text-fuchsia-700"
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
