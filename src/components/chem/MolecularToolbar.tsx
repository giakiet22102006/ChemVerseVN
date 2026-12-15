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
  MousePointerClick,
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
    <div className="surface-card p-2 flex flex-wrap items-center justify-between gap-2.5">
      <div
        role="tablist"
        aria-label="Chế độ xem phân tử 3D"
        className="flex items-center gap-1 flex-wrap bg-subtle p-1 rounded-xl border border-line"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "library"}
          onClick={() => onTabChange("library")}
          className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors flex items-center gap-1.5 cursor-pointer tabular-nums ${
            activeTab === "library"
              ? "bg-accent text-white"
              : "text-ink-secondary hover:text-ink"
          }`}
        >
          <BookOpen className="w-4 h-4 shrink-0" />
          <span>Thư viện ({MOLECULES_LIBRARY.length})</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "builder"}
          onClick={() => onTabChange("builder")}
          className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors flex items-center gap-1.5 cursor-pointer ${
            activeTab === "builder"
              ? "bg-accent text-white"
              : "text-ink-secondary hover:text-ink"
          }`}
        >
          <Hammer className="w-4 h-4 shrink-0" />
          <span>Xưởng lắp ghép 3D</span>
        </button>
      </div>

      {/* Chế độ hiển thị 3D */}
      <div
        role="tablist"
        aria-label="Kiểu dựng mô hình 3D"
        className="flex flex-wrap items-center gap-1 bg-subtle p-1 rounded-xl border border-line text-xs"
      >
        {(
          [
            { key: "ball-stick", label: "Quả cầu & que" },
            { key: "space-fill", label: "Mô hình đặc" },
            { key: "wireframe", label: "Khung lưới" },
          ] as const
        ).map((mode) => {
          const active = displayMode === mode.key;
          return (
            <button
              key={mode.key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onDisplayModeChange(mode.key)}
              className={`px-3 py-1.5 rounded-lg font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                active
                  ? "bg-surface text-accent-ink border border-line shadow-sm"
                  : "border border-transparent text-ink-secondary hover:text-ink"
              }`}
            >
              {mode.label}
            </button>
          );
        })}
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
      {/* Header Info Overlay góc trên trái (bên trong buồng tối .surface-optical) */}
      <div className="absolute top-3 left-3 sm:top-4 sm:left-4 z-10 space-y-0.5 sm:space-y-1 bg-optical/90 px-3.5 py-2.5 rounded-2xl border border-white/15 pointer-events-none max-w-[calc(100%-1.5rem)] sm:max-w-sm">
        <div className="text-xs text-sky-300 font-semibold truncate tabular-nums">
          {activeTab === "builder"
            ? "Xưởng lắp ghép tự do"
            : `Lớp ${currentMolecule.grade} · ${
                CATEGORY_LABELS[currentMolecule.category] || currentMolecule.category
              }`}
        </div>
        <h2 className="font-display text-lg sm:text-2xl font-bold text-white flex items-center gap-2 min-w-0">
          <span className="truncate">{currentMolecule.name}</span>
        </h2>
        <div className="text-xs text-optical-ink/85 font-medium truncate flex items-center gap-1.5">
          {currentMolecule.formula === "Trống" ? (
            <span>Trống</span>
          ) : (
            <ChemFormula content={formatMoleculeFormulaTex(currentMolecule.formula)} />
          )}
          <span>·</span>
          <span className="truncate">{currentMolecule.iupacName}</span>
        </div>
      </div>

      {/* Thanh công cụ nhanh góc dưới trái */}
      <div className="absolute bottom-3 left-3 sm:bottom-4 sm:left-4 flex items-center gap-1 bg-optical/90 p-1.5 rounded-2xl border border-white/15">
        <button
          type="button"
          onClick={onToggleAutoRotate}
          className={`p-2 rounded-xl transition-colors cursor-pointer ${
            autoRotate
              ? "bg-accent/30 text-sky-200 border border-sky-400/40"
              : "border border-transparent text-optical-ink/75 hover:text-white"
          }`}
          title={autoRotate ? "Tạm dừng tự xoay" : "Bật tự xoay 360°"}
        >
          {autoRotate ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
        </button>
        <button
          type="button"
          onClick={onResetView}
          className="p-2 rounded-xl text-optical-ink/75 hover:text-white transition-colors cursor-pointer"
          title="Đặt lại góc nhìn ban đầu"
        >
          <RotateCcw className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => onZoom(-1)}
          className="p-2 rounded-xl text-optical-ink/75 hover:text-white transition-colors cursor-pointer"
          title="Phóng to"
        >
          <ZoomIn className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => onZoom(1)}
          className="p-2 rounded-xl text-optical-ink/75 hover:text-white transition-colors cursor-pointer"
          title="Thu nhỏ"
        >
          <ZoomOut className="w-4 h-4" />
        </button>
        <span className="px-2 text-xs text-optical-ink/75 hidden sm:inline tabular-nums">
          {zoomLevel}x
        </span>
        <div className="w-px h-4 bg-white/15 mx-0.5" />
        <button
          type="button"
          onClick={onToggleFullscreen}
          className={`p-2 rounded-xl transition-colors cursor-pointer ${
            isFullscreen
              ? "bg-accent/30 text-sky-200 border border-sky-400/40"
              : "border border-transparent text-optical-ink/75 hover:text-white"
          }`}
          title={isFullscreen ? "Thu nhỏ (ESC)" : "Toàn màn hình (Trình chiếu lớp học)"}
        >
          {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
        </button>
      </div>

      {/* Chú giải góc dưới phải */}
      <div className="hidden sm:flex items-center gap-1.5 absolute bottom-4 right-4 pointer-events-none text-xs text-optical-ink/80 bg-optical/90 px-3 py-1.5 rounded-xl border border-white/15">
        <MousePointerClick className="w-3.5 h-3.5 shrink-0" />
        <span>Kéo chuột xoay 360° · Nhấn chọn nguyên tử</span>
      </div>
    </>
  );
}
