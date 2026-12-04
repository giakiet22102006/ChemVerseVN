"use client";

import React from "react";
import Link from "next/link";
import { Info, Bot } from "lucide-react";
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
  const selectedHex = selectedAtom ? getElementHexColor(selectedAtom.element) : "#ffffff";

  return (
    <>
      {/* Card Thông Số Phân Tử */}
      <div className="p-4 sm:p-5 rounded-3xl bg-slate-900/80 border border-slate-800 space-y-3">
        <h3 className="text-sm font-bold text-white flex flex-wrap items-center justify-between gap-2">
          <span className="flex items-center gap-2">
            <Info className="w-4 h-4 text-[#00F5D4] shrink-0" />
            Đặc Điểm Cấu Trúc
          </span>
          {activeTab === "builder" && (
            <button
              type="button"
              onClick={onAskAiAnalyze}
              disabled={isAnalyzing || builderAtomsCount === 0}
              className="px-2.5 py-1 rounded-xl bg-purple-500/20 hover:bg-purple-500/30 border border-purple-500/40 text-purple-300 text-[11px] font-bold flex items-center gap-1 transition cursor-pointer disabled:opacity-60 whitespace-nowrap"
            >
              <Bot className="w-3.5 h-3.5 shrink-0" />
              <span>{isAnalyzing ? "Đang hỏi AI..." : "Hỏi AI Định Danh"}</span>
            </button>
          )}
        </h3>

        <div className="space-y-2 text-xs font-mono">
          <div className="flex items-start justify-between gap-3 p-2.5 rounded-xl bg-slate-950/70 border border-slate-800/70">
            <span className="text-slate-400 shrink-0">Hình học VSEPR:</span>
            <strong className="text-[#00F5D4] text-right break-words whitespace-normal leading-relaxed">
              {currentMolecule.geometry}
            </strong>
          </div>

          <div className="flex items-start justify-between gap-3 p-2.5 rounded-xl bg-slate-950/70 border border-slate-800/70">
            <span className="text-slate-400 shrink-0">Góc liên kết:</span>
            <strong className="text-amber-300 text-right break-words whitespace-normal leading-relaxed">
              {currentMolecule.bondAngle}
            </strong>
          </div>

          <div className="flex items-start justify-between gap-3 p-2.5 rounded-xl bg-slate-950/70 border border-slate-800/70">
            <span className="text-slate-400 shrink-0">Độ phân cực:</span>
            <strong className="text-cyan-300 text-right break-words whitespace-normal leading-relaxed">
              {currentMolecule.polarity}
            </strong>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-950/70 border border-slate-800/70">
            <span className="text-slate-400">Số nguyên tử / Liên kết:</span>
            <strong className="text-slate-200">
              {currentMolecule.atoms.length} nguyên tử • {currentMolecule.bonds.length} liên kết
            </strong>
          </div>
        </div>

        <p className="text-xs text-slate-300 leading-relaxed pt-1">
          {currentMolecule.description}
        </p>

        {/* AI Analysis response in Builder mode */}
        {aiAnalysis === "__AUTH_REQUIRED__" ? (
          <div className="p-3.5 rounded-2xl bg-amber-950/40 border border-amber-500/40 text-xs text-amber-200 space-y-2 animate-in fade-in">
            <div className="font-bold text-amber-300 flex items-center gap-1.5">
              <Bot className="w-4 h-4" />
              <span>Tính năng dành cho thành viên</span>
            </div>
            <p className="text-[11px] leading-relaxed">
              Khách vãng lai có thể lắp ghép 3D tự do. Để dùng Gia sư AI định danh phân tử, bạn hãy đăng nhập miễn phí nhé!
            </p>
            <Link
              href="/auth/login?callbackUrl=/student/molecular-3d"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#00F5D4] text-slate-950 font-bold text-[11px] transition hover:bg-[#1efadb]"
            >
              Đăng nhập ngay
            </Link>
          </div>
        ) : (
          aiAnalysis && (
            <div className="p-3.5 rounded-2xl bg-purple-950/40 border border-purple-500/40 text-xs text-purple-200 space-y-1.5 animate-in fade-in">
              <div className="font-bold text-purple-300 flex items-center gap-1.5">
                <Bot className="w-4 h-4" />
                <span>Nhận định từ Gia Sư AI:</span>
              </div>
              <div className="text-[11px] leading-relaxed">
                <ChemFormula content={aiAnalysis} />
              </div>
            </div>
          )
        )}

        <div className="p-3 rounded-2xl bg-cyan-950/30 border border-cyan-500/30 text-[11px] text-cyan-200 leading-relaxed">
          💡 <strong>Ứng dụng &amp; Thi THPT: </strong>
          {currentMolecule.applications}
        </div>
      </div>

      {/* Card Soi Nguyên Tử Được Click Chọn (Atom Inspector) */}
      <div className="p-4 sm:p-5 rounded-3xl bg-slate-900/80 border border-slate-800 space-y-3">
        <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center justify-between">
          <span>Kính Soi Nguyên Tử (Atom Inspector)</span>
          {selectedAtom && (
            <span className="text-[10px] text-[#00F5D4] font-mono">
              Z = {selectedAtom.atomicNumber}
            </span>
          )}
        </h4>

        {selectedAtom ? (
          <div className="space-y-2.5 animate-in fade-in duration-200">
            <div className="flex items-center gap-3 p-3 rounded-2xl bg-slate-950 border border-[#00F5D4]/40">
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center font-black text-lg shadow-lg shrink-0"
                style={{
                  backgroundColor: `${selectedHex}25`,
                  color: selectedHex,
                  border: `1.5px solid ${selectedHex}`,
                }}
              >
                {selectedAtom.element}
              </div>
              <div className="min-w-0">
                <h5 className="text-sm font-bold text-white truncate">{selectedAtom.name}</h5>
                <span className="text-[10px] text-slate-400 font-mono block truncate">
                  Hóa trị {selectedAtom.valence} • ({selectedAtom.x}, {selectedAtom.y}, {selectedAtom.z})
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs font-mono">
              <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-center">
                <span className="text-[10px] text-slate-400 block">Độ âm điện Pauling</span>
                <strong className="text-[#00F5D4] text-sm font-black">
                  {selectedAtom.electronegativity}
                </strong>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-center">
                <span className="text-[10px] text-slate-400 block">Điện tích hình thức</span>
                <strong className="text-amber-300 text-sm font-black">
                  {selectedAtom.charge}
                </strong>
              </div>
            </div>
          </div>
        ) : (
          <div className="p-5 rounded-2xl bg-slate-950/60 border border-dashed border-slate-800 text-center text-xs text-slate-500">
            <p>Bấm trực tiếp vào bất kỳ quả cầu nguyên tử nào trên màn hình 3D để soi độ âm điện và tọa độ liên kết.</p>
          </div>
        )}
      </div>
    </>
  );
}
