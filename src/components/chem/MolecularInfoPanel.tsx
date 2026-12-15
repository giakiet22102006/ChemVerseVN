"use client";

import React from "react";
import Link from "next/link";
import { Info, Bot, Lightbulb } from "lucide-react";
import { ChemFormula } from "@/components/chem/ChemFormula";
import type { AtomData, MoleculeDefinition } from "./molecular-presets";

interface MolecularInfoPanelProps {
  activeTab: "library" | "builder";
  currentMolecule: MoleculeDefinition;
  selectedAtom: AtomData | null;
  builderAtomsCount: number;
  isAnalyzing: boolean;
  aiAnalysis: string | null;
  onAskAiAnalyze: () => void;
  getElementHexColor: (el: string) => string;
}

export function MolecularInfoPanel({
  activeTab,
  currentMolecule,
  selectedAtom,
  builderAtomsCount,
  isAnalyzing,
  aiAnalysis,
  onAskAiAnalyze,
  getElementHexColor,
}: MolecularInfoPanelProps) {
  const selectedHex = selectedAtom ? getElementHexColor(selectedAtom.element) : "#64748B";

  return (
    <>
      {/* Card thông số phân tử */}
      <div className="surface-card p-4 sm:p-5 space-y-3.5">
        <h3 className="font-display text-sm sm:text-base font-bold text-ink flex flex-wrap items-center justify-between gap-2">
          <span className="flex items-center gap-2">
            <Info className="w-4 h-4 text-accent shrink-0" />
            Đặc điểm cấu trúc
          </span>
          {activeTab === "builder" && (
            <button
              type="button"
              onClick={onAskAiAnalyze}
              disabled={isAnalyzing || builderAtomsCount === 0}
              className="btn-primary text-xs py-1.5 px-3 min-h-8 font-sans"
            >
              <Bot className="w-3.5 h-3.5 shrink-0" />
              <span>{isAnalyzing ? "Đang hỏi AI..." : "Hỏi AI định danh"}</span>
            </button>
          )}
        </h3>

        <div className="space-y-2 text-xs sm:text-sm">
          <div className="flex items-start justify-between gap-3 p-2.5 rounded-xl bg-subtle border border-line">
            <span className="text-ink-muted shrink-0">Hình học VSEPR</span>
            <strong className="text-accent-ink font-semibold text-right break-words whitespace-normal leading-relaxed">
              {currentMolecule.geometry}
            </strong>
          </div>

          <div className="flex items-start justify-between gap-3 p-2.5 rounded-xl bg-subtle border border-line">
            <span className="text-ink-muted shrink-0">Góc liên kết</span>
            <strong className="text-warning-ink font-semibold text-right break-words whitespace-normal leading-relaxed tabular-nums">
              {currentMolecule.bondAngle}
            </strong>
          </div>

          <div className="flex items-start justify-between gap-3 p-2.5 rounded-xl bg-subtle border border-line">
            <span className="text-ink-muted shrink-0">Độ phân cực</span>
            <strong className="text-copper-ink font-semibold text-right break-words whitespace-normal leading-relaxed">
              {currentMolecule.polarity}
            </strong>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-subtle border border-line tabular-nums">
            <span className="text-ink-muted">Số nguyên tử / Liên kết</span>
            <strong className="text-ink font-semibold">
              {currentMolecule.atoms.length} nguyên tử · {currentMolecule.bonds.length} liên kết
            </strong>
          </div>
        </div>

        <p className="text-sm text-ink-secondary leading-relaxed">
          {currentMolecule.description}
        </p>

        {/* AI Analysis response in Builder mode */}
        {aiAnalysis === "__AUTH_REQUIRED__" ? (
          <div className="p-3.5 rounded-2xl bg-warning-soft border border-warning/30 text-xs text-warning-ink space-y-2 animate-panel-in">
            <div className="font-semibold flex items-center gap-1.5">
              <Bot className="w-4 h-4 shrink-0" />
              <span>Tính năng dành cho thành viên</span>
            </div>
            <p className="text-xs leading-relaxed text-ink-secondary">
              Khách vãng lai có thể lắp ghép 3D tự do. Để dùng Gia sư AI định danh phân tử, bạn hãy đăng nhập miễn phí.
            </p>
            <Link
              href="/auth/login?callbackUrl=/student/molecular-3d"
              className="btn-primary text-xs py-1.5 px-3 min-h-8"
            >
              Đăng nhập ngay
            </Link>
          </div>
        ) : (
          aiAnalysis && (
            <div className="p-3.5 rounded-2xl bg-accent-soft border border-accent/25 text-xs sm:text-sm text-ink space-y-1.5 animate-panel-in">
              <div className="font-semibold text-accent-ink flex items-center gap-1.5">
                <Bot className="w-4 h-4 shrink-0" />
                <span>Nhận định từ Gia sư AI</span>
              </div>
              <div className="text-xs sm:text-sm leading-relaxed text-ink-secondary">
                <ChemFormula content={aiAnalysis} />
              </div>
            </div>
          )
        )}

        <div className="p-3.5 rounded-2xl bg-copper-soft border border-copper/25 text-xs sm:text-sm text-ink-secondary leading-relaxed flex items-start gap-2.5">
          <Lightbulb className="w-4 h-4 text-copper-ink shrink-0 mt-0.5" />
          <div>
            <strong className="text-copper-ink font-semibold">Ứng dụng &amp; thi THPT: </strong>
            {currentMolecule.applications}
          </div>
        </div>
      </div>

      {/* Card soi nguyên tử được click chọn (Atom Inspector) */}
      <div className="surface-card p-4 sm:p-5 space-y-3">
        <h4 className="font-display text-sm font-bold text-ink flex items-center justify-between">
          <span>Kính soi nguyên tử</span>
          {selectedAtom && (
            <span className="font-sans text-xs text-accent-ink font-semibold tabular-nums">
              Z = {selectedAtom.atomicNumber}
            </span>
          )}
        </h4>

        {selectedAtom ? (
          <div className="space-y-2.5 animate-panel-in">
            <div className="flex items-center gap-3 p-3 rounded-2xl bg-subtle border border-line">
              <div className="w-10 h-10 rounded-xl bg-surface border border-line-strong flex items-center justify-center relative shrink-0">
                <span
                  className="w-2.5 h-2.5 rounded-full border border-line-strong absolute top-1 right-1"
                  style={{ backgroundColor: selectedHex }}
                />
                <span className="font-display font-bold text-lg text-ink">
                  {selectedAtom.element}
                </span>
              </div>
              <div className="min-w-0">
                <h5 className="text-sm font-semibold text-ink truncate">{selectedAtom.name}</h5>
                <span className="text-xs text-ink-muted block truncate tabular-nums">
                  Hóa trị {selectedAtom.valence} · ({selectedAtom.x}, {selectedAtom.y}, {selectedAtom.z})
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs tabular-nums">
              <div className="p-2.5 rounded-xl bg-subtle border border-line text-center">
                <span className="text-ink-muted block">Độ âm điện Pauling</span>
                <strong className="text-accent-ink text-sm font-bold mt-0.5 block">
                  {selectedAtom.electronegativity}
                </strong>
              </div>
              <div className="p-2.5 rounded-xl bg-subtle border border-line text-center">
                <span className="text-ink-muted block">Điện tích hình thức</span>
                <strong className="text-warning-ink text-sm font-bold mt-0.5 block">
                  {selectedAtom.charge}
                </strong>
              </div>
            </div>
          </div>
        ) : (
          <div className="p-5 rounded-2xl bg-subtle/60 border border-dashed border-line-strong text-center text-xs sm:text-sm text-ink-muted">
            <p>Nhấn trực tiếp vào bất kỳ quả cầu nguyên tử nào trong khung 3D để xem độ âm điện và tọa độ liên kết.</p>
          </div>
        )}
      </div>
    </>
  );
}
