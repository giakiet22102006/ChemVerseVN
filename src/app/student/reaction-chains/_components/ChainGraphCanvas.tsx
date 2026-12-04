"use client";

import React, { useRef } from "react";
import { ArrowRight, ChevronLeft, ChevronRight, MoveHorizontal } from "lucide-react";
import { ChemFormula } from "@/components/chem/ChemFormula";
import type { ReactionChain, ReactionStep } from "../_data/types";

interface ChainGraphCanvasProps {
  currentChain: ReactionChain;
  displayedHeaderTitle: string;
  displayedHeaderDescription: string;
  activeStep: ReactionStep | null;
  isMysteryMode: boolean;
  revealedNodes: Record<string, boolean>;
  getMaskedStepEndpoints: (step: ReactionStep) => { fromName: string; toName: string };
  onSelectStep: (step: ReactionStep) => void;
  onOpenMysteryChallenge: (chainId: string, nodeIndex: number) => void;
}

export function ChainGraphCanvas({
  currentChain,
  displayedHeaderTitle,
  displayedHeaderDescription,
  activeStep,
  isMysteryMode,
  revealedNodes,
  getMaskedStepEndpoints,
  onSelectStep,
  onOpenMysteryChallenge,
}: ChainGraphCanvasProps) {
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const scrollLeft = () => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollBy({ left: -320, behavior: "smooth" });
    }
  };

  const scrollRight = () => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollBy({ left: 320, behavior: "smooth" });
    }
  };

  return (
    <section className="lab-glass-card rounded-3xl p-6 sm:p-8 border border-slate-800 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
            <span
              className="w-3 h-3 rounded-full shrink-0"
              style={{ backgroundColor: currentChain.colorAccent }}
            />
            {displayedHeaderTitle}
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">{displayedHeaderDescription}</p>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs font-mono text-slate-400 hidden sm:inline">
            {currentChain.steps.length} Giai đoạn chuyển hóa
          </span>
          {/* Scroll Navigation Buttons */}
          <div className="flex items-center gap-1.5 bg-slate-900/90 p-1 rounded-xl border border-slate-800">
            <button
              type="button"
              onClick={scrollLeft}
              aria-label="Cuộn sang trái"
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
              title="Cuộn sang trái"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-[11px] font-mono font-bold text-slate-400 px-1 select-none">
              Cuộn chuỗi
            </span>
            <button
              type="button"
              onClick={scrollRight}
              aria-label="Cuộn sang phải"
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
              title="Cuộn sang phải"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Dynamic Nodes & Arrows Flow with custom scrollbar */}
      <div className="space-y-2">
        <div
          ref={scrollContainerRef}
          className="p-4 sm:p-6 rounded-2xl bg-slate-950/95 border border-slate-800/90 overflow-x-auto scroll-smooth focus:outline-none"
          style={{
            scrollbarWidth: "thin",
            scrollbarColor: "#334155 #0A0F1D",
          }}
        >
          <div className="flex items-center gap-2 sm:gap-3.5 min-w-max py-3 pr-8">
            {currentChain.nodes.map((node, idx) => {
              const matchingStep = currentChain.steps.find((s) => s.stepIndex === idx + 1);
              const isSourceActive = activeStep?.stepIndex === idx + 1;
              const isTargetActive = activeStep?.stepIndex === idx;

              const isMysteryMasked =
                isMysteryMode &&
                currentChain.mysteryMaskIndex === idx + 1 &&
                !revealedNodes[`${currentChain.id}-${idx + 1}`];

              return (
                <React.Fragment key={idx}>
                  {/* Molecule Node */}
                  <div
                    onClick={() => {
                      if (isMysteryMasked) {
                        onOpenMysteryChallenge(currentChain.id, idx + 1);
                      }
                    }}
                    className={`flex flex-col items-center justify-center p-3.5 sm:p-4 rounded-2xl border transition-all text-center min-w-[150px] sm:min-w-[170px] w-max max-w-[280px] overflow-visible shrink-0 cursor-pointer ${
                      isMysteryMasked
                        ? "bg-amber-950/30 border-amber-500/60 shadow-lg shadow-amber-500/15 animate-pulse"
                        : isSourceActive || isTargetActive
                          ? "bg-slate-900 border-[#00F5D4] shadow-lg shadow-[#00F5D4]/25 scale-105 ring-2 ring-[#00F5D4]/30"
                          : "bg-slate-900/70 border-slate-800/90 hover:border-slate-700"
                    }`}
                  >
                    <div className="text-[11px] font-mono text-slate-400 mb-1">({idx + 1})</div>
                    <div className="text-sm sm:text-base font-bold text-white font-mono my-1 px-1 overflow-visible">
                      {isMysteryMasked ? (
                        <span className="text-amber-400 font-black text-lg px-2 py-0.5 rounded bg-amber-500/20 border border-amber-500/40 whitespace-nowrap">
                          ? Ẩn số [X] ?
                        </span>
                      ) : (
                        <ChemFormula content={node.formula} />
                      )}
                    </div>
                    <div className="text-xs font-semibold text-slate-200 mt-0.5 leading-snug break-words">
                      {isMysteryMasked ? (
                        <span className="text-amber-300 text-[11px]">Bấm để giải mã chất</span>
                      ) : (
                        node.name
                      )}
                    </div>
                    <div className="text-[10px] text-slate-400 mt-1">{node.state}</div>
                  </div>

                  {/* Transition Arrow Button */}
                  {matchingStep &&
                    (() => {
                      const endpoints = getMaskedStepEndpoints(matchingStep);
                      return (
                        <button
                          type="button"
                          onClick={() => onSelectStep(matchingStep)}
                          className={`group flex flex-col items-center justify-center gap-1 px-3 py-1.5 rounded-2xl border transition-all cursor-pointer min-w-[156px] max-w-[200px] shrink-0 ${
                            activeStep?.stepIndex === matchingStep.stepIndex
                              ? "bg-[#00F5D4]/15 border-[#00F5D4] text-[#00F5D4] shadow-md shadow-[#00F5D4]/30 scale-105 ring-2 ring-[#00F5D4]/30"
                              : "bg-slate-900/90 hover:bg-slate-800 border-slate-800 text-slate-300 hover:text-white"
                          }`}
                          title={`Bấm để xem phản ứng Bước ${matchingStep.stepIndex}: ${endpoints.fromName} -> ${endpoints.toName}`}
                        >
                          <span className="text-[10px] font-mono font-bold uppercase tracking-tight text-center px-1 leading-tight break-words whitespace-normal">
                            {matchingStep.conditionLabel}
                          </span>
                          <div className="flex items-center gap-1 font-mono text-xs font-black">
                            <ArrowRight className="w-4 h-4 shrink-0 group-hover:translate-x-1 transition text-[#00F5D4]" />
                          </div>
                          <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded-full bg-slate-950/70 border border-slate-800/80 opacity-85 whitespace-nowrap shrink-0">
                            Bước {matchingStep.stepIndex}
                          </span>
                        </button>
                      );
                    })()}
                </React.Fragment>
              );
            })}
          </div>
        </div>

        {/* Scroll instruction & current step summary */}
        <div className="flex flex-wrap items-center justify-between text-[11px] text-slate-400 pt-1 px-1 gap-2">
          <span className="flex items-center gap-1.5 text-slate-400">
            <MoveHorizontal className="w-3.5 h-3.5 text-[#00F5D4]" />
            Cuộn ngang hoặc bấm nút mũi tên để xem trọn vẹn toàn bộ các chất trong chuỗi
          </span>
          <span className="font-mono text-slate-300">
            Đang chọn:{" "}
            <strong className="text-[#00F5D4]">
              {activeStep
                ? (() => {
                    const ep = getMaskedStepEndpoints(activeStep);
                    return `${ep.fromName} ➔ ${ep.toName}`;
                  })()
                : ""}
            </strong>
          </span>
        </div>
      </div>
    </section>
  );
}
