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
    <div className="p-3.5 rounded-2xl bg-slate-900/85 border border-slate-800 space-y-3 shadow-lg">
      {/* Smart Search Input */}
      <div className="relative w-full min-w-0">
        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => onSearchQueryChange(e.target.value)}
          placeholder="Tìm tên chất, công thức (VD: C6H12O6, alanin...)"
          className="w-full pl-9 pr-8 py-2 rounded-xl bg-slate-950 border border-slate-800 focus:border-[#00F5D4] text-xs text-white placeholder:text-slate-500 outline-none transition"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => onSearchQueryChange("")}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white p-0.5 rounded-md cursor-pointer"
            title="Xóa từ khóa"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Grade Filter Pills + Category */}
      <div className="flex flex-wrap items-center gap-1.5">
        <div className="flex flex-wrap items-center gap-1.5 bg-slate-950 p-1 rounded-xl border border-slate-800 text-[11px] min-h-[36px]">
          {(
            [
              { value: "all", label: "Tất cả" },
              { value: 10, label: "Lớp 10" },
              { value: 11, label: "Lớp 11" },
              { value: 12, label: "Lớp 12" },
            ] as const
          ).map((g) => (
            <button
              key={String(g.value)}
              type="button"
              onClick={() => onSelectGrade(g.value)}
              className={`px-2.5 py-1 rounded-lg font-bold transition cursor-pointer whitespace-nowrap shrink-0 ${
                selectedGrade === g.value
                  ? "bg-[#00F5D4]/20 text-[#00F5D4] border border-[#00F5D4]/40"
                  : "border border-transparent text-slate-400 hover:text-white"
              }`}
            >
              {g.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5 h-9 min-h-[36px] bg-slate-950 px-2.5 rounded-xl border border-slate-800 text-[11px] flex-1 min-w-[140px]">
          <Filter className="w-3.5 h-3.5 text-[#00F5D4] shrink-0" />
          <select
            value={selectedCategory}
            onChange={(e) => onSelectCategory(e.target.value)}
            className="h-full bg-slate-950 text-slate-200 font-semibold text-[11px] outline-none cursor-pointer w-full min-w-0"
          >
            {CATEGORY_FILTER_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
        <span>
          Hiển thị <strong className="text-[#00F5D4]">{filteredMolecules.length}</strong> /{" "}
          {MOLECULES_LIBRARY.length} hợp chất
        </span>
        {hasActiveFilter && (
          <button
            type="button"
            onClick={onResetFilters}
            className="px-2 py-0.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-300 text-[11px] font-bold transition cursor-pointer"
          >
            Xóa lọc
          </button>
        )}
      </div>

      {/* Molecule Selector List */}
      {filteredMolecules.length > 0 ? (
        <div className="flex flex-wrap items-center gap-1.5 max-h-48 overflow-y-auto overflow-x-hidden pr-1 pb-1 scrollbar-thin">
          {filteredMolecules.map((m) => {
            const active = selectedMoleculeId === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => onSelectMolecule(m.id)}
                className={`min-h-[38px] inline-flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer border max-w-full ${
                  active
                    ? "bg-[#00F5D4]/15 border-[#00F5D4] text-[#00F5D4] shadow-md shadow-[#00F5D4]/15"
                    : "bg-slate-950/90 border-slate-800 text-slate-300 hover:text-white hover:border-slate-700"
                }`}
              >
                <span className="truncate">{m.name}</span>
                <span className="font-mono text-[10px] px-1.5 py-0.5 rounded-md bg-slate-800 text-slate-300 shrink-0 inline-flex items-center">
                  <ChemFormula content={formatMoleculeFormulaTex(m.formula)} />
                </span>
              </button>
            );
          })}
        </div>
      ) : (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-2 p-3 rounded-xl bg-slate-950/80 border border-dashed border-slate-800 text-xs text-slate-400">
          <span>Không tìm thấy phân tử khớp bộ lọc.</span>
          <button
            type="button"
            onClick={onResetFilters}
            className="px-3 py-1.5 rounded-lg bg-[#00F5D4]/20 border border-[#00F5D4]/40 text-[#00F5D4] font-bold transition cursor-pointer whitespace-nowrap"
          >
            Xóa bộ lọc
          </button>
        </div>
      )}
    </div>
  );
}
