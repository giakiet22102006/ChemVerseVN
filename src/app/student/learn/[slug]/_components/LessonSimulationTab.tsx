"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, FlaskConical, Sparkles } from "lucide-react";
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
    <div className="rounded-3xl lab-glass-card border border-slate-800 p-6 sm:p-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-4">
        <div>
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <FlaskConical className="w-5 h-5 text-pink-400" />
            Mô Phỏng Thí Nghiệm Trực Quan: <span className="text-[#00F5D4]">{meta.title}</span>
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Mô hình trực quan chuẩn sư phạm bám sát thí nghiệm thực hành SGK mới GDPT 2018.
          </p>
        </div>
        <Link
          href="/student/virtual-lab"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 hover:border-pink-500 text-xs font-semibold text-slate-300 transition"
        >
          <span>Khám Phá Tất Cả Trong Virtual Lab</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-7 relative h-80 rounded-3xl bg-slate-950/95 border border-slate-800 p-4 flex flex-col items-center justify-center overflow-hidden shadow-2xl">
          <SimulationVisual simType={simType} simStep={simStep} />
        </div>

        <div className="lg:col-span-5 space-y-4">
          <div className="p-4 sm:p-5 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-3">
            <div className="text-xs font-bold text-slate-200 flex items-center justify-between">
              <span>Điều khiển thao tác thí nghiệm:</span>
              <span className="text-[#00F5D4] font-mono">Giai đoạn {simStep}</span>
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
                    } px-3 rounded-xl text-xs font-bold text-left transition border ${
                      simStep === btn.step
                        ? btn.activeClass
                        : "bg-slate-950 text-slate-400 border-slate-800 hover:text-white"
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
                    className={`flex-1 py-2 rounded-xl text-xs font-bold transition border ${
                      simStep === step
                        ? "bg-[#00F5D4] text-slate-950 border-[#00F5D4]"
                        : "bg-slate-950 text-slate-400 border-slate-800 hover:text-white"
                    }`}
                  >
                    Bước {step}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 text-xs text-slate-300 space-y-1.5 leading-relaxed">
            <div className="font-bold text-[#00F5D4] flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-[#00F5D4]" />
              <span>Giải thích bản chất hiện tượng:</span>
            </div>
            <p>{meta.explanation}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
