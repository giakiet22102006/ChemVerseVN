"use client";

import React from "react";
import { Search, X, Filter } from "lucide-react";
import { ChemFormula } from "@/components/chem/ChemFormula";
import {
  CATEGORY_FILTER_OPTIONS,
  MOLECULES_LIBRARY,
  formatMoleculeFormulaTex,
  type MoleculeDefinition,
} from "./molecular-presets";

interface MolecularLibraryPanelProps {
  searchQuery: string;
  onSearchQueryChange: (val: string) => void;
  selectedGrade: "all" | 10 | 11 | 12;
  onSelectGrade: (grade: "all" | 10 | 11 | 12) => void;
  selectedCategory: string;
  onSelectCategory: (cat: string) => void;
  filteredMolecules: MoleculeDefinition[];
  selectedMoleculeId: string;
  onSelectMolecule: (id: string) => void;
  hasActiveFilter: boolean;
  onResetFilters: () => void;
}

export function MolecularLibraryPanel({
  searchQuery,
  onSearchQueryChange,
  selectedGrade,
  onSelectGrade,
  selectedCategory,
  onSelectCategory,
  filteredMolecules,
  selectedMoleculeId,
  onSelectMolecule,
  hasActiveFilter,
  onResetFilters,
}: MolecularLibraryPanelProps) {
  return (
    <div className="surface-card p-4 space-y-3">
      {/* Smart Search Input */}
      <div className="relative w-full min-w-0">
        <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => onSearchQueryChange(e.target.value)}
          placeholder="Tìm tên chất, công thức (VD: C6H12O6, alanin...)"
          aria-label="Tìm kiếm hợp chất trong thư viện 3D"
          className="w-full pl-9 pr-8 py-2 rounded-xl bg-surface border border-line-strong focus:border-accent text-sm text-ink placeholder:text-ink-muted outline-none transition-colors"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => onSearchQueryChange("")}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink p-0.5 rounded-md cursor-pointer transition-colors"
            title="Xóa từ khóa"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Grade Filter Pills + Category */}
      <div className="flex flex-wrap items-center gap-2">
        <div
          role="tablist"
          aria-label="Lọc theo lớp"
          className="flex flex-wrap items-center gap-1 bg-subtle p-1 rounded-xl border border-line text-xs min-h-[36px]"
        >
          {(
            [
              { value: "all", label: "Tất cả" },
              { value: 10, label: "Lớp 10" },
              { value: 11, label: "Lớp 11" },
              { value: 12, label: "Lớp 12" },
            ] as const
          ).map((g) => {
            const active = selectedGrade === g.value;
            return (
              <button
                key={String(g.value)}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onSelectGrade(g.value)}
                className={`px-2.5 py-1 rounded-lg font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  active
                    ? "bg-surface text-accent-ink border border-line shadow-sm"
                    : "border border-transparent text-ink-secondary hover:text-ink"
                }`}
              >
                {g.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1.5 h-9 min-h-[36px] bg-surface px-2.5 rounded-xl border border-line-strong text-xs flex-1 min-w-[140px]">
          <Filter className="w-3.5 h-3.5 text-ink-muted shrink-0" />
          <select
            value={selectedCategory}
            onChange={(e) => onSelectCategory(e.target.value)}
            aria-label="Lọc theo phân loại hợp chất"
            className="h-full bg-surface text-ink font-medium text-xs outline-none cursor-pointer w-full min-w-0"
          >
            {CATEGORY_FILTER_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="flex items-center justify-between text-xs text-ink-muted tabular-nums">
        <span>
          Hiển thị <strong className="text-accent-ink font-semibold">{filteredMolecules.length}</strong> /{" "}
          {MOLECULES_LIBRARY.length} hợp chất
        </span>
        {hasActiveFilter && (
          <button
            type="button"
            onClick={onResetFilters}
            className="px-2.5 py-1 rounded-lg bg-phenol-soft hover:bg-phenol/15 border border-phenol/25 text-phenol-ink text-xs font-semibold transition-colors cursor-pointer"
          >
            Xóa lọc
          </button>
        )}
      </div>

      {/* Molecule Selector List */}
      {filteredMolecules.length > 0 ? (
        <div className="flex flex-wrap items-center gap-1.5 max-h-48 overflow-y-auto overflow-x-hidden pr-1 pb-1">
          {filteredMolecules.map((m) => {
            const active = selectedMoleculeId === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => onSelectMolecule(m.id)}
                className={`min-h-[38px] inline-flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer border max-w-full ${
                  active
                    ? "bg-accent-soft border-accent text-accent-ink"
                    : "bg-subtle/60 border-line text-ink hover:bg-subtle hover:border-line-strong"
                }`}
              >
                <span className="truncate">{m.name}</span>
                <span className="text-[11px] px-1.5 py-0.5 rounded-md bg-surface border border-line text-ink-secondary shrink-0 inline-flex items-center">
                  <ChemFormula content={formatMoleculeFormulaTex(m.formula)} />
                </span>
              </button>
            );
          })}
        </div>
      ) : (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-2 p-3 rounded-xl bg-subtle border border-dashed border-line-strong text-xs text-ink-secondary">
          <span>Không tìm thấy phân tử khớp bộ lọc.</span>
          <button
            type="button"
            onClick={onResetFilters}
            className="btn-secondary text-xs py-1.5 px-3 min-h-8"
          >
            Xóa bộ lọc
          </button>
        </div>
      )}
    </div>
  );
}
