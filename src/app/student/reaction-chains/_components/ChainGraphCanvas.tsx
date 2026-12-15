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
    <section className="surface-card rounded-3xl p-6 sm:p-8 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-bold text-ink flex items-center gap-2">
            <span
              className="w-3 h-3 rounded-full shrink-0"
              style={{ backgroundColor: currentChain.colorAccent }}
            />
            <span>{displayedHeaderTitle}</span>
          </h2>
          <p className="text-sm text-ink-secondary mt-0.5">{displayedHeaderDescription}</p>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs text-ink-muted font-medium hidden sm:inline tabular-nums">
            {currentChain.steps.length} giai đoạn chuyển hóa
          </span>
          {/* Scroll Navigation Buttons */}
          <div className="flex items-center gap-1 bg-subtle p-1 rounded-xl border border-line">
            <button
              type="button"
              onClick={scrollLeft}
              aria-label="Cuộn sang trái"
              className="p-1.5 rounded-lg text-ink-secondary hover:text-ink hover:bg-surface transition-colors cursor-pointer"
              title="Cuộn sang trái"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-xs font-medium text-ink-secondary px-1.5 select-none">
              Cuộn chuỗi
            </span>
            <button
              type="button"
              onClick={scrollRight}
              aria-label="Cuộn sang phải"
              className="p-1.5 rounded-lg text-ink-secondary hover:text-ink hover:bg-surface transition-colors cursor-pointer"
              title="Cuộn sang phải"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Dynamic Nodes & Arrows Flow */}
      <div className="space-y-2.5">
        <div
          ref={scrollContainerRef}
          className="p-4 sm:p-6 rounded-2xl bg-subtle/70 border border-line overflow-x-auto scroll-smooth focus:outline-none"
        >
          <div className="flex items-center gap-2.5 sm:gap-3.5 min-w-max py-2 pr-6">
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
                    role={isMysteryMasked ? "button" : undefined}
                    tabIndex={isMysteryMasked ? 0 : undefined}
                    onClick={() => {
                      if (isMysteryMasked) {
                        onOpenMysteryChallenge(currentChain.id, idx + 1);
                      }
                    }}
                    onKeyDown={(e) => {
                      if (isMysteryMasked && (e.key === "Enter" || e.key === " ")) {
                        e.preventDefault();
                        onOpenMysteryChallenge(currentChain.id, idx + 1);
                      }
                    }}
                    className={`flex flex-col items-center justify-center p-4 rounded-2xl border transition-[border-color,background-color,box-shadow] duration-150 text-center min-w-[155px] sm:min-w-[175px] w-max max-w-[280px] overflow-visible shrink-0 ${
                      isMysteryMasked
                        ? "bg-warning-soft border-warning text-warning-ink cursor-pointer hover:bg-warning-soft/80"
                        : isSourceActive || isTargetActive
                          ? "bg-surface border-accent ring-2 ring-accent/25 shadow-sm"
                          : "bg-surface border-line"
                    }`}
                  >
                    <div className="text-xs text-ink-muted mb-1 tabular-nums">({idx + 1})</div>
                    <div className="text-sm sm:text-base font-bold text-ink my-1 px-1 overflow-visible">
                      {isMysteryMasked ? (
                        <span className="text-warning-ink font-display font-bold text-base px-2.5 py-0.5 rounded-lg bg-surface border border-warning/40 whitespace-nowrap">
                          Ẩn số [X]
                        </span>
                      ) : (
                        <ChemFormula content={node.formula} />
                      )}
                    </div>
                    <div className="text-xs font-semibold text-ink-secondary mt-0.5 leading-snug break-words">
                      {isMysteryMasked ? (
                        <span className="text-warning-ink text-xs">Nhấn để giải mã chất</span>
                      ) : (
                        node.name
                      )}
                    </div>
                    <div className="text-[11px] text-ink-muted mt-1">{node.state}</div>
                  </div>

                  {/* Transition Arrow Button */}
                  {matchingStep &&
                    (() => {
                      const endpoints = getMaskedStepEndpoints(matchingStep);
                      const isStepActive = activeStep?.stepIndex === matchingStep.stepIndex;
                      return (
                        <button
                          type="button"
                          onClick={() => onSelectStep(matchingStep)}
                          className={`group flex flex-col items-center justify-center gap-1 px-3 py-2 rounded-2xl border transition-[border-color,background-color,box-shadow] duration-150 cursor-pointer min-w-[156px] max-w-[200px] shrink-0 ${
                            isStepActive
                              ? "bg-accent-soft border-accent text-accent-ink ring-2 ring-accent/20"
                              : "bg-surface hover:bg-subtle border-line-strong text-ink-secondary hover:text-ink"
                          }`}
                          title={`Nhấn để xem phản ứng bước ${matchingStep.stepIndex}: ${endpoints.fromName} -> ${endpoints.toName}`}
                        >
                          <span className="text-[11px] font-semibold text-center px-1 leading-tight break-words whitespace-normal">
                            {matchingStep.conditionLabel}
                          </span>
                          <div className="flex items-center gap-1">
                            <ArrowRight
                              className={`w-4 h-4 shrink-0 group-hover:translate-x-0.5 transition-transform ${
                                isStepActive ? "text-accent" : "text-ink-muted group-hover:text-accent"
                              }`}
                            />
                          </div>
                          <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-subtle border border-line text-ink-secondary whitespace-nowrap shrink-0 tabular-nums">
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
        <div className="flex flex-wrap items-center justify-between text-xs text-ink-muted pt-1 px-1 gap-2">
          <span className="flex items-center gap-1.5">
            <MoveHorizontal className="w-3.5 h-3.5 text-accent shrink-0" />
            <span>Cuộn ngang hoặc bấm nút mũi tên để xem trọn vẹn chuỗi phản ứng</span>
          </span>
          <span className="text-ink-secondary">
            Đang chọn:{" "}
            <strong className="text-accent-ink font-semibold">
              {activeStep
                ? (() => {
                    const ep = getMaskedStepEndpoints(activeStep);
                    return `${ep.fromName} → ${ep.toName}`;
                  })()
                : ""}
            </strong>
          </span>
        </div>
      </div>
    </section>
  );
}
