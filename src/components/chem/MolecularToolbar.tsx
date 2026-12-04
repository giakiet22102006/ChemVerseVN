"use client";

import React from "react";
import {
  RotateCcw,
  Maximize2,
  Minimize2,
  ZoomIn,
  ZoomOut,
  Play,
  Pause,
  BookOpen,
  Hammer,
} from "lucide-react";
import { ChemFormula } from "@/components/chem/ChemFormula";
import {
  CATEGORY_LABELS,
  MOLECULES_LIBRARY,
  formatMoleculeFormulaTex,
  type DisplayMode,
  type MoleculeDefinition,
} from "./molecular-presets";

interface MolecularTopBarProps {
  activeTab: "library" | "builder";
  onTabChange: (tab: "library" | "builder") => void;
  displayMode: DisplayMode;
  onDisplayModeChange: (mode: DisplayMode) => void;
}

export function MolecularTopBar({
  activeTab,
  onTabChange,
  displayMode,
  onDisplayModeChange,
}: MolecularTopBarProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2.5 p-2 bg-slate-900/90 rounded-2xl border border-slate-800">
      <div className="flex items-center gap-1.5 flex-wrap">
        <button
          type="button"
          onClick={() => onTabChange("library")}
          className={`px-3 sm:px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
            activeTab === "library"
              ? "bg-[#00F5D4] text-slate-950 font-black shadow-lg shadow-[#00F5D4]/20"
              : "text-slate-400 hover:text-white hover:bg-slate-800/60"
          }`}
        >
          <BookOpen className="w-4 h-4 shrink-0" />
          <span>Thư Viện ({MOLECULES_LIBRARY.length})</span>
        </button>

        <button
          type="button"
          onClick={() => onTabChange("builder")}
          className={`px-3 sm:px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
            activeTab === "builder"
              ? "bg-gradient-to-r from-amber-500 to-rose-500 text-slate-950 font-black shadow-lg shadow-amber-500/20"
              : "text-slate-400 hover:text-white hover:bg-slate-800/60"
          }`}
        >
          <Hammer className="w-4 h-4 shrink-0" />
          <span>Xưởng Lắp Ghép 3D</span>
        </button>
      </div>

      {/* Chế độ hiển thị 3D */}
      <div className="flex flex-wrap items-center gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800 text-[11px] sm:text-xs">
        <button
          type="button"
          onClick={() => onDisplayModeChange("ball-stick")}
          className={`px-2.5 sm:px-3 py-1.5 rounded-lg font-semibold transition cursor-pointer ${
            displayMode === "ball-stick"
              ? "bg-slate-800 text-[#00F5D4] shadow-sm font-bold"
              : "text-slate-400 hover:text-white"
          }`}
        >
          Quả Cầu &amp; Que
        </button>
        <button
          type="button"
          onClick={() => onDisplayModeChange("space-fill")}
          className={`px-2.5 sm:px-3 py-1.5 rounded-lg font-semibold transition cursor-pointer ${
            displayMode === "space-fill"
              ? "bg-slate-800 text-[#00F5D4] shadow-sm font-bold"
              : "text-slate-400 hover:text-white"
          }`}
        >
          Mô Hình Đặc
        </button>
        <button
          type="button"
          onClick={() => onDisplayModeChange("wireframe")}
          className={`px-2.5 sm:px-3 py-1.5 rounded-lg font-semibold transition cursor-pointer ${
            displayMode === "wireframe"
              ? "bg-slate-800 text-[#00F5D4] shadow-sm font-bold"
              : "text-slate-400 hover:text-white"
          }`}
        >
          Khung Lưới
        </button>
      </div>
    </div>
  );
}

interface MolecularCanvasHudProps {
  activeTab: "library" | "builder";
  currentMolecule: MoleculeDefinition;
  autoRotate: boolean;
  onToggleAutoRotate: () => void;
  onResetView: () => void;
  onZoom: (delta: number) => void;
  zoomLevel: number;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
}

export function MolecularCanvasHud({
  activeTab,
  currentMolecule,
  autoRotate,
  onToggleAutoRotate,
  onResetView,
  onZoom,
  zoomLevel,
  isFullscreen,
  onToggleFullscreen,
}: MolecularCanvasHudProps) {
  return (
    <>
      {/* Header Info Overlay góc trên trái */}
      <div className="absolute top-3 left-3 sm:top-4 sm:left-4 z-10 space-y-0.5 sm:space-y-1 bg-slate-950/80 backdrop-blur-md p-2.5 sm:p-3.5 rounded-2xl border border-slate-800/80 shadow-xl pointer-events-none max-w-[calc(100%-1.5rem)] sm:max-w-sm">
        <div className="text-[10px] font-mono uppercase tracking-wider text-[#00F5D4] font-bold truncate">
          {activeTab === "builder"
            ? "🛠️ XƯỞNG LẮP GHÉP TỰ DO"
            : `LỚP ${currentMolecule.grade} • ${
                CATEGORY_LABELS[currentMolecule.category] || currentMolecule.category.toUpperCase()
              }`}
        </div>
        <h2 className="text-lg sm:text-2xl font-black text-white flex items-center gap-2 min-w-0">
          <span className="truncate">{currentMolecule.name}</span>
        </h2>
        <div className="text-[11px] sm:text-xs font-mono text-slate-300 font-semibold truncate flex items-center gap-1.5">
          {currentMolecule.formula === "Trống" ? (
            <span>Trống</span>
          ) : (
            <ChemFormula content={formatMoleculeFormulaTex(currentMolecule.formula)} />
          )}
          <span>•</span>
          <span className="truncate">{currentMolecule.iupacName}</span>
        </div>
      </div>

      {/* Thanh công cụ nhanh góc dưới trái */}
      <div className="absolute bottom-3 left-3 sm:bottom-4 sm:left-4 flex items-center gap-1 sm:gap-1.5 bg-slate-900/90 backdrop-blur-md p-1 sm:p-1.5 rounded-2xl border border-slate-800 shadow-xl">
        <button
          type="button"
          onClick={onToggleAutoRotate}
          className={`p-2 rounded-xl transition cursor-pointer ${
            autoRotate
              ? "bg-[#00F5D4]/20 text-[#00F5D4] border border-[#00F5D4]/40"
              : "text-slate-400 hover:text-white"
          }`}
          title={autoRotate ? "Tạm dừng tự xoay" : "Bật tự xoay 360°"}
        >
          {autoRotate ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
        </button>
        <button
          type="button"
          onClick={onResetView}
          className="p-2 rounded-xl text-slate-400 hover:text-white transition cursor-pointer"
          title="Đặt lại góc nhìn ban đầu"
        >
          <RotateCcw className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => onZoom(-1)}
          className="p-2 rounded-xl text-slate-400 hover:text-white transition cursor-pointer"
          title="Phóng to"
        >
          <ZoomIn className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => onZoom(1)}
          className="p-2 rounded-xl text-slate-400 hover:text-white transition cursor-pointer"
          title="Thu nhỏ"
        >
          <ZoomOut className="w-4 h-4" />
        </button>
        <span className="px-2 text-[10px] font-mono text-slate-400 hidden sm:inline">
          {zoomLevel}x
        </span>
        <div className="w-px h-4 bg-slate-800 mx-0.5" />
        <button
          type="button"
          onClick={onToggleFullscreen}
          className={`p-2 rounded-xl transition cursor-pointer ${
            isFullscreen
              ? "bg-[#00F5D4]/20 text-[#00F5D4] border border-[#00F5D4]/40"
              : "text-slate-400 hover:text-white"
          }`}
          title={isFullscreen ? "Thu nhỏ (ESC)" : "Toàn màn hình (Trình chiếu lớp học)"}
        >
          {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
        </button>
      </div>

      {/* Chú giải góc dưới phải */}
      <div className="hidden sm:block absolute bottom-4 right-4 pointer-events-none text-[10px] font-mono text-slate-400 bg-slate-950/80 px-2.5 py-1 rounded-xl border border-slate-800/80">
        🖱️ Kéo chuột xoay 360° • Click chọn nguyên tử
      </div>
    </>
  );
}
