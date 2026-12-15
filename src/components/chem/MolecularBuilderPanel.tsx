"use client";

import React from "react";
import { Plus, Trash2, Link as LinkIcon, Wand2 } from "lucide-react";
import { ChemFormula } from "@/components/chem/ChemFormula";
import {
  ELEMENT_PROPERTIES,
  type AtomData,
  type BuilderElement,
} from "./molecular-presets";

interface MolecularBuilderPanelProps {
  builderAtoms: AtomData[];
  selectedAtomIndex: number | null;
  bondFromIndex: number | null;
  bondToIndex: number | null;
  bondOrderToAdd: 1 | 2 | 3;
  getElementHexColor: (el: string) => string;
  onAddAtom: (el: BuilderElement) => void;
  onAutoHydrogens: () => void;
  onDeleteSelectedAtom: () => void;
  onBondFromChange: (idx: number) => void;
  onBondToChange: (idx: number) => void;
  onBondOrderChange: (order: 1 | 2 | 3) => void;
  onCreateBond: () => void;
  onLoadPreset: (type: "methane" | "ethanol" | "water" | "clear") => void;
}

export function MolecularBuilderPanel({
  builderAtoms,
  selectedAtomIndex,
  bondFromIndex,
  bondToIndex,
  bondOrderToAdd,
  getElementHexColor,
  onAddAtom,
  onAutoHydrogens,
  onDeleteSelectedAtom,
  onBondFromChange,
  onBondToChange,
  onBondOrderChange,
  onCreateBond,
  onLoadPreset,
}: MolecularBuilderPanelProps) {
  return (
    <div className="surface-card p-4 space-y-3.5">
      <div className="space-y-2.5 pb-3 border-b border-line">
        <span className="text-xs text-ink font-semibold flex items-center gap-1.5">
          <Plus className="w-4 h-4 text-accent shrink-0" /> Thêm nguyên tử
        </span>
        <div className="flex flex-wrap items-center gap-1.5">
          {(["C", "H", "O", "N", "Cl", "S"] as const).map((el) => {
            const colorHex = getElementHexColor(el);
            return (
              <button
                key={el}
                type="button"
                onClick={() => onAddAtom(el)}
                className="px-2.5 py-1.5 rounded-xl bg-surface border border-line-strong hover:border-accent hover:bg-subtle text-xs font-semibold text-ink transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <span
                  className="w-2.5 h-2.5 rounded-full border border-line-strong shrink-0"
                  style={{ backgroundColor: colorHex }}
                />
                <span>+{el}</span>
                <span className="text-[11px] text-ink-muted font-normal">
                  ({ELEMENT_PROPERTIES[el].name})
                </span>
              </button>
            );
          })}
        </div>
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <button
            type="button"
            onClick={onAutoHydrogens}
            className="px-3 py-1.5 rounded-xl bg-copper-soft hover:bg-copper/15 border border-copper/30 text-copper-ink text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer"
            title="Tự động gắn thêm Hydrogen vào các vị trí hóa trị chưa bão hòa"
          >
            <Wand2 className="w-3.5 h-3.5 shrink-0" />
            <span>Bão hòa Hydrogen</span>
          </button>
          <button
            type="button"
            onClick={onDeleteSelectedAtom}
            disabled={selectedAtomIndex === null}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5 border ${
              selectedAtomIndex !== null
                ? "bg-phenol-soft hover:bg-phenol/15 border-phenol/30 text-phenol-ink cursor-pointer"
                : "bg-subtle text-ink-muted border-line cursor-not-allowed opacity-60"
            }`}
          >
            <Trash2 className="w-3.5 h-3.5 shrink-0" />
            <span>Xóa nguyên tử</span>
          </button>
        </div>
      </div>

      {/* Thanh tạo liên kết & Mẫu nhanh */}
      <div className="space-y-2.5 text-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-ink-secondary font-semibold flex items-center gap-1.5 w-full">
            <LinkIcon className="w-3.5 h-3.5 text-accent shrink-0" /> Nối liên kết
          </span>
          <select
            value={bondFromIndex !== null ? bondFromIndex : ""}
            onChange={(e) => onBondFromChange(Number(e.target.value))}
            aria-label="Nguyên tử đầu liên kết"
            className="h-9 bg-surface border border-line-strong rounded-lg px-2 text-ink text-xs outline-none focus:border-accent min-w-0 flex-1"
          >
            {builderAtoms.map((a, i) => (
              <option key={i} value={i}>
                {a.name} ({a.element})
              </option>
            ))}
          </select>
          <span className="text-ink-muted shrink-0">với</span>
          <select
            value={bondToIndex !== null ? bondToIndex : ""}
            onChange={(e) => onBondToChange(Number(e.target.value))}
            aria-label="Nguyên tử cuối liên kết"
            className="h-9 bg-surface border border-line-strong rounded-lg px-2 text-ink text-xs outline-none focus:border-accent min-w-0 flex-1"
          >
            {builderAtoms.map((a, i) => (
              <option key={i} value={i}>
                {a.name} ({a.element})
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={bondOrderToAdd}
            onChange={(e) => onBondOrderChange(Number(e.target.value) as 1 | 2 | 3)}
            aria-label="Bậc liên kết"
            className="h-9 bg-surface border border-line-strong rounded-lg px-2 text-ink text-xs outline-none focus:border-accent min-w-0 flex-1"
          >
            <option value={1}>Liên kết đơn (-)</option>
            <option value={2}>Liên kết đôi (=)</option>
            <option value={3}>Liên kết ba (≡)</option>
          </select>
          <button
            type="button"
            onClick={onCreateBond}
            className="btn-primary h-9 min-h-9 px-3.5 text-xs shrink-0"
          >
            Nối
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          <span className="text-ink-muted font-medium">Mẫu:</span>
          <button
            type="button"
            onClick={() => onLoadPreset("methane")}
            className="px-2.5 py-1 rounded-lg bg-subtle hover:bg-line/70 border border-line text-ink text-xs transition-colors cursor-pointer"
          >
            <ChemFormula content="\ce{CH4}" />
          </button>
          <button
            type="button"
            onClick={() => onLoadPreset("ethanol")}
            className="px-2.5 py-1 rounded-lg bg-subtle hover:bg-line/70 border border-line text-ink text-xs transition-colors cursor-pointer"
          >
            <ChemFormula content="\ce{C2H5OH}" />
          </button>
          <button
            type="button"
            onClick={() => onLoadPreset("water")}
            className="px-2.5 py-1 rounded-lg bg-subtle hover:bg-line/70 border border-line text-ink text-xs transition-colors cursor-pointer"
          >
            <ChemFormula content="\ce{H2O}" />
          </button>
          <button
            type="button"
            onClick={() => onLoadPreset("clear")}
            className="px-2.5 py-1 rounded-lg bg-phenol-soft hover:bg-phenol/15 border border-phenol/25 text-phenol-ink text-xs font-semibold transition-colors cursor-pointer"
          >
            Xóa hết
          </button>
        </div>
      </div>
    </div>
  );
}
