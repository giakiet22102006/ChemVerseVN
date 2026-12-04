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
    <div className="p-3.5 rounded-2xl bg-slate-900/90 border border-amber-500/30 space-y-3 shadow-xl">
      <div className="space-y-2 pb-2.5 border-b border-slate-800">
        <span className="text-xs text-amber-300 font-bold flex items-center gap-1.5">
          <Plus className="w-3.5 h-3.5 shrink-0" /> Thêm nguyên tử:
        </span>
        <div className="flex flex-wrap items-center gap-1.5">
          {(["C", "H", "O", "N", "Cl", "S"] as const).map((el) => {
            const colorHex = getElementHexColor(el);
            const isCarbon = el === "C";
            return (
              <button
                key={el}
                type="button"
                onClick={() => onAddAtom(el)}
                className={`px-2.5 py-1.5 rounded-xl border text-xs font-black transition flex items-center gap-1 cursor-pointer hover:scale-105 shadow-sm ${
                  isCarbon
                    ? "bg-slate-800 border-slate-600 text-slate-100 hover:border-cyan-400"
                    : ""
                }`}
                style={
                  isCarbon
                    ? undefined
                    : {
                        backgroundColor: `${colorHex}20`,
                        borderColor: colorHex,
                        color: el === "H" ? "#e2e8f0" : colorHex,
                      }
                }
              >
                <span>+{el}</span>
                <span className="text-[10px] opacity-80">({ELEMENT_PROPERTIES[el].name})</span>
              </button>
            );
          })}
        </div>
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          <button
            type="button"
            onClick={onAutoHydrogens}
            className="px-2.5 py-1.5 rounded-xl bg-teal-500/20 hover:bg-teal-500/30 border border-teal-500/50 text-teal-300 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-sm"
            title="Tự động gắn thêm Hydrogen vào các vị trí hóa trị chưa bão hòa"
          >
            <Wand2 className="w-3.5 h-3.5 shrink-0" />
            <span>Bão Hòa Hydrogen</span>
          </button>
          <button
            type="button"
            onClick={onDeleteSelectedAtom}
            disabled={selectedAtomIndex === null}
            className={`px-2.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
              selectedAtomIndex !== null
                ? "bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500 text-rose-300 cursor-pointer"
                : "bg-slate-800/40 text-slate-600 border border-slate-800 cursor-not-allowed"
            }`}
          >
            <Trash2 className="w-3.5 h-3.5 shrink-0" />
            <span>Xóa Nguyên Tử</span>
          </button>
        </div>
      </div>

      {/* Thanh tạo liên kết & Mẫu nhanh */}
      <div className="space-y-2 text-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-slate-400 font-bold flex items-center gap-1 w-full">
            <LinkIcon className="w-3.5 h-3.5 text-indigo-400 shrink-0" /> Nối liên kết:
          </span>
          <select
            value={bondFromIndex !== null ? bondFromIndex : ""}
            onChange={(e) => onBondFromChange(Number(e.target.value))}
            className="h-8 bg-slate-950 border border-slate-700 rounded-lg px-2 text-white text-xs outline-none min-w-0 flex-1"
          >
            {builderAtoms.map((a, i) => (
              <option key={i} value={i}>
                {a.name} ({a.element})
              </option>
            ))}
          </select>
          <span className="text-slate-500 shrink-0">với</span>
          <select
            value={bondToIndex !== null ? bondToIndex : ""}
            onChange={(e) => onBondToChange(Number(e.target.value))}
            className="h-8 bg-slate-950 border border-slate-700 rounded-lg px-2 text-white text-xs outline-none min-w-0 flex-1"
          >
            {builderAtoms.map((a, i) => (
              <option key={i} value={i}>
                {a.name} ({a.element})
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <select
            value={bondOrderToAdd}
            onChange={(e) => onBondOrderChange(Number(e.target.value) as 1 | 2 | 3)}
            className="h-8 bg-slate-950 border border-slate-700 rounded-lg px-2 text-white text-xs outline-none min-w-0 flex-1"
          >
            <option value={1}>Liên kết đơn (-)</option>
            <option value={2}>Liên kết đôi (=)</option>
            <option value={3}>Liên kết ba (≡)</option>
          </select>
          <button
            type="button"
            onClick={onCreateBond}
            className="h-8 px-3 rounded-lg bg-indigo-600 hover:bg-indigo-700 border border-indigo-500 text-white font-bold transition cursor-pointer inline-flex items-center justify-center shrink-0 whitespace-nowrap"
          >
            Nối
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          <span className="text-slate-500">Mẫu:</span>
          <button
            type="button"
            onClick={() => onLoadPreset("methane")}
            className="px-2.5 py-1 rounded-lg bg-slate-800 border border-slate-600 text-slate-100 hover:border-cyan-400 text-[11px] transition cursor-pointer"
          >
            <ChemFormula content="\ce{CH4}" />
          </button>
          <button
            type="button"
            onClick={() => onLoadPreset("ethanol")}
            className="px-2.5 py-1 rounded-lg bg-slate-800 border border-slate-600 text-slate-100 hover:border-cyan-400 text-[11px] transition cursor-pointer"
          >
            <ChemFormula content="\ce{C2H5OH}" />
          </button>
          <button
            type="button"
            onClick={() => onLoadPreset("water")}
            className="px-2.5 py-1 rounded-lg bg-slate-800 border border-slate-600 text-slate-100 hover:border-cyan-400 text-[11px] transition cursor-pointer"
          >
            <ChemFormula content="\ce{H2O}" />
          </button>
          <button
            type="button"
            onClick={() => onLoadPreset("clear")}
            className="px-2.5 py-1 rounded-lg bg-slate-800 border border-slate-700 hover:border-rose-500/50 hover:bg-rose-950/40 text-rose-400 text-[11px] transition cursor-pointer"
          >
            Xóa Hết
          </button>
        </div>
      </div>
    </div>
  );
}
