"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, FlaskConical, Info } from "lucide-react";
import { type SimType } from "../_data/types";
import { SIMULATION_META } from "../_data/simulations";
import { SimulationVisual } from "./SimulationVisual";

interface LessonSimulationTabProps {
  simType: SimType;
  simStep: number;
  onSelectStep: (step: number) => void;
}

export function LessonSimulationTab({
  simType,
  simStep,
  onSelectStep,
}: LessonSimulationTabProps) {
  const meta = SIMULATION_META[simType];

  return (
    <div className="rounded-3xl bg-surface border border-line p-6 sm:p-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
        <div>
          <h3 className="font-display text-lg font-bold text-ink flex items-center gap-2">
            <FlaskConical className="w-5 h-5 text-copper shrink-0" />
            <span>
              Mô phỏng thí nghiệm: <span className="text-copper-ink">{meta.title}</span>
            </span>
          </h3>
          <p className="text-sm text-ink-secondary mt-0.5">
            Mô hình trực quan bám sát thí nghiệm thực hành SGK mới GDPT 2018.
          </p>
        </div>
        <Link href="/student/virtual-lab" className="btn-secondary text-sm">
          <span>Mở phòng thí nghiệm ảo</span>
          <ArrowRight className="w-4 h-4 shrink-0" />
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        {/* Buồng quan sát tối cục bộ cho mô phỏng thí nghiệm */}
        <div className="lg:col-span-7 relative h-80 rounded-3xl surface-optical border border-line-strong p-4 flex flex-col items-center justify-center overflow-hidden">
          <SimulationVisual simType={simType} simStep={simStep} />
        </div>

        <div className="lg:col-span-5 space-y-4">
          <div className="p-4 sm:p-5 rounded-2xl bg-subtle border border-line space-y-3">
            <div className="text-sm font-semibold text-ink flex items-center justify-between">
              <span>Điều khiển thao tác thí nghiệm</span>
              <span className="text-accent-ink text-xs font-semibold tabular-nums">
                Giai đoạn {simStep}
              </span>
            </div>

            {meta.steps ? (
              <div className="space-y-2">
                {meta.steps.map((btn) => (
                  <button
                    key={btn.step}
                    type="button"
                    onClick={() => onSelectStep(btn.step)}
                    className={`w-full ${
                      btn.compact ? "py-2" : "py-2.5"
                    } px-3.5 rounded-xl text-xs font-semibold text-left transition-colors border cursor-pointer ${
                      simStep === btn.step
                        ? btn.activeClass
                        : "bg-surface text-ink-secondary border-line-strong hover:text-ink hover:bg-subtle"
                    }`}
                  >
                    {btn.label}
                  </button>
                ))}
              </div>
            ) : (
              <div className="flex items-center gap-2">
                {[1, 2, 3].map((step) => (
                  <button
                    key={step}
                    type="button"
                    onClick={() => onSelectStep(step)}
                    className={`flex-1 py-2 rounded-xl text-sm font-semibold transition-colors border cursor-pointer ${
                      simStep === step
                        ? "bg-accent text-white border-accent"
                        : "bg-surface text-ink-secondary border-line-strong hover:text-ink"
                    }`}
                  >
                    Bước {step}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="p-4 rounded-2xl bg-accent-soft/60 border border-accent/25 text-sm text-ink-secondary space-y-1.5 leading-relaxed">
            <div className="font-semibold text-accent-ink flex items-center gap-1.5">
              <Info className="w-4 h-4 text-accent shrink-0" />
              <span>Giải thích bản chất hiện tượng</span>
            </div>
            <p className="text-ink">{meta.explanation}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
