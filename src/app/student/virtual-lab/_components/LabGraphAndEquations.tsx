"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Bot,
  Info,
  RefreshCw,
  Send,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import { ChemFormula } from "@/components/chem/ChemFormula";
import type { AiLabAction, LabExperiment, LabExperimentState } from "../_data/types";

const GRAPH_WIDTH = 380;
const GRAPH_HEIGHT = 210;
const GRAPH_PADDING = 42;

function toSvgX(x: number, maxX: number): number {
  return GRAPH_PADDING + (x / maxX) * (GRAPH_WIDTH - GRAPH_PADDING * 2);
}

function toSvgY(y: number): number {
  return GRAPH_HEIGHT - GRAPH_PADDING - y * (GRAPH_HEIGHT - GRAPH_PADDING * 2);
}

interface LabGraphAndEquationsProps {
  experiment: LabExperiment;
  reagentMol: number;
  state: LabExperimentState;
  netIonicEquation: string;
  aiLabQuestion: string;
  onAiLabQuestionChange: (val: string) => void;
  aiLabReply: string | null;
  aiLabActions: AiLabAction[];
  aiLabLoading: boolean;
  onAskAi: (customPrompt?: string) => void;
}

export function LabGraphAndEquations({
  experiment,
  reagentMol,
  state,
  netIonicEquation,
  aiLabQuestion,
  onAiLabQuestionChange,
  aiLabReply,
  aiLabActions,
  aiLabLoading,
  onAskAi,
}: LabGraphAndEquationsProps) {
  const graphSvgPath = useMemo(() => {
    const pts = experiment.graphPoints;
    if (pts.length < 2) return "";
    return pts
      .map(
        (p, idx) =>
          `${idx === 0 ? "M" : "L"} ${toSvgX(p.x, experiment.reagentMaxMol)} ${toSvgY(p.y)}`
      )
      .join(" ");
  }, [experiment.graphPoints, experiment.reagentMaxMol]);

  const currentGraphX = toSvgX(reagentMol, experiment.reagentMaxMol);
  const currentGraphY = toSvgY(state.precipitateMol);

  return (
    <div className="lg:col-span-6 space-y-4">
      <div className="lab-glass-card rounded-3xl p-6 sm:p-7 border border-slate-800 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
          <h3 className="text-sm sm:text-base font-bold text-white flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-amber-400 shrink-0" />
            Đồ Thị Biến Thiên Theo Thời Gian Thực
          </h3>
          <span className="text-xs font-mono text-amber-400 font-bold whitespace-nowrap">
            {state.metricValue || `n(kết tủa) = ${state.precipitateMol.toFixed(2)} mol`}
          </span>
        </div>

        {/* SVG Dynamic Graph */}
        <div className="p-4 rounded-2xl bg-slate-950/90 border border-slate-800 flex justify-center">
          <svg
            viewBox={`0 0 ${GRAPH_WIDTH} ${GRAPH_HEIGHT}`}
            className="w-full max-w-[380px] h-auto overflow-visible select-none"
          >
            {/* Axes */}
            <line
              x1={GRAPH_PADDING}
              y1={GRAPH_HEIGHT - GRAPH_PADDING}
              x2={GRAPH_WIDTH - 15}
              y2={GRAPH_HEIGHT - GRAPH_PADDING}
              stroke="#64748B"
              strokeWidth="2"
            />
            <line
              x1={GRAPH_PADDING}
              y1={GRAPH_HEIGHT - GRAPH_PADDING}
              x2={GRAPH_PADDING}
              y2={15}
              stroke="#64748B"
              strokeWidth="2"
            />

            {/* Arrow heads */}
            <polygon
              points={`${GRAPH_WIDTH - 15},${GRAPH_HEIGHT - GRAPH_PADDING - 4} ${GRAPH_WIDTH - 5},${GRAPH_HEIGHT - GRAPH_PADDING} ${GRAPH_WIDTH - 15},${GRAPH_HEIGHT - GRAPH_PADDING + 4}`}
              fill="#64748B"
            />
            <polygon
              points={`${GRAPH_PADDING - 4},15 ${GRAPH_PADDING},5 ${GRAPH_PADDING + 4},15`}
              fill="#64748B"
            />

            {/* Axis Labels */}
            <text
              x={GRAPH_WIDTH - 20}
              y={GRAPH_HEIGHT - GRAPH_PADDING + 20}
              fill="#94A3B8"
              fontSize="10"
              textAnchor="end"
              fontFamily="monospace"
            >
              {experiment.xAxisLabel || "n(thuốc thử)"}
            </text>
            <text
              x={8}
              y={16}
              fill="#94A3B8"
              fontSize="10"
              textAnchor="start"
              fontFamily="monospace"
            >
              {experiment.yAxisLabel || "n(kết tủa)"}
            </text>

            {/* Theoretical Curve Line */}
            <path
              d={graphSvgPath}
              fill="none"
              stroke="#38BDF8"
              strokeWidth="3"
              className="drop-shadow-lg"
            />

            {/* Milestone Points */}
            {experiment.graphPoints.map((pt, idx) => (
              <circle
                key={idx}
                cx={toSvgX(pt.x, experiment.reagentMaxMol)}
                cy={toSvgY(pt.y)}
                r="4"
                fill="#38BDF8"
                stroke="#0A0F1D"
                strokeWidth="2"
              />
            ))}

            {/* Real-time Dynamic Cursor Tracking Point */}
            <circle
              cx={currentGraphX}
              cy={currentGraphY}
              r="7"
              fill="#FF2A85"
              stroke="#FFFFFF"
              strokeWidth="2"
              className="transition-all duration-150 animate-pulse"
            />
            <line
              x1={currentGraphX}
              y1={GRAPH_HEIGHT - GRAPH_PADDING}
              x2={currentGraphX}
              y2={currentGraphY}
              stroke="#FF2A85"
              strokeWidth="1.5"
              strokeDasharray="3,3"
            />
          </svg>
        </div>

        {/* Current Stage Explanation */}
        <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-2">
          <div className="text-xs font-bold text-amber-300 flex items-start gap-1.5">
            <Info className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
            <span>
              Hiện tượng quan sát ở {reagentMol.toFixed(2)} {experiment.reagentUnit || "mol"}{" "}
              <ChemFormula content={experiment.reagentFormula} className="inline text-white" />:
            </span>
          </div>
          <p className="text-xs text-slate-200 leading-relaxed">{state.stageDescription}</p>
        </div>

        {/* Chemical & Net Ionic Equations */}
        <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-3 font-mono text-xs">
          <div>
            <span className="text-[#00F5D4] font-bold block mb-1">PHƯƠNG TRÌNH PHÂN TỬ:</span>
            <div className="text-sm text-white overflow-x-auto py-1">
              <ChemFormula content={state.currentEquation} block />
            </div>
          </div>

          <div className="pt-2 border-t border-slate-800">
            <span className="text-[#8B5CF6] font-bold block mb-1">PHƯƠNG TRÌNH ION THU GỌN:</span>
            <div className="text-sm text-white overflow-x-auto py-1">
              <ChemFormula content={netIonicEquation} block />
            </div>
          </div>
        </div>

        {/* Virtual Lab AI Tutor Card */}
        <div className="p-4 rounded-2xl bg-purple-950/30 border border-purple-500/35 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-bold text-purple-300">
              <Bot className="w-4 h-4 text-[#00F5D4]" />
              <span>Gia Sư AI Phòng Thí Nghiệm</span>
            </div>
            <button
              type="button"
              onClick={() => onAskAi()}
              disabled={aiLabLoading}
              className="px-3.5 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white font-bold text-xs flex items-center gap-1.5 transition cursor-pointer shadow-md shadow-purple-600/20"
            >
              {aiLabLoading ? (
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Sparkles className="w-3.5 h-3.5" />
              )}
              <span>Hỏi Gia sư AI về thí nghiệm này</span>
            </button>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (aiLabQuestion.trim()) {
                onAskAi(aiLabQuestion);
              }
            }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              value={aiLabQuestion}
              onChange={(e) => onAiLabQuestionChange(e.target.value)}
              placeholder="Hoặc nhập câu hỏi riêng về thí nghiệm đang chạy..."
              disabled={aiLabLoading}
              className="flex-1 h-9 min-w-0 px-3 rounded-xl bg-slate-950/80 border border-slate-800 text-white text-xs focus:outline-none focus:border-purple-500 transition disabled:opacity-50"
            />
            <button
              type="submit"
              disabled={aiLabLoading || !aiLabQuestion.trim()}
              className="h-9 px-3.5 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-purple-200 font-bold text-xs inline-flex items-center justify-center gap-1.5 transition cursor-pointer shrink-0 whitespace-nowrap"
            >
              <Send className="w-3.5 h-3.5 shrink-0" />
              <span>Hỏi</span>
            </button>
          </form>

          {aiLabReply && (
            <div className="p-3.5 rounded-xl bg-slate-950/90 border border-purple-500/30 text-xs text-slate-200 leading-relaxed space-y-2.5">
              <ChemFormula content={aiLabReply} />
              {aiLabActions.length > 0 && (
                <div className="pt-2 border-t border-slate-800 flex flex-wrap gap-2">
                  {aiLabActions.map((a, idx) => (
                    <Link
                      key={idx}
                      href={a.href}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#00F5D4]/15 hover:bg-[#00F5D4]/25 border border-[#00F5D4]/40 text-[#00F5D4] text-[11px] font-bold transition"
                    >
                      <ArrowRight className="w-3 h-3 shrink-0" />
                      <span>{a.label}</span>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
