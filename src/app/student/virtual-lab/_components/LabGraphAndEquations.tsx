"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Bot,
  Info,
  RefreshCw,
  Send,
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
      <div className="surface-card rounded-3xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
          <h2 className="font-display text-base sm:text-lg font-bold text-ink flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-accent shrink-0" />
            <span>Đồ thị biến thiên theo thời gian thực</span>
          </h2>
          <span className="text-xs sm:text-sm text-sodium-ink font-semibold whitespace-nowrap tabular-nums">
            {state.metricValue || `n(kết tủa) = ${state.precipitateMol.toFixed(2)} mol`}
          </span>
        </div>

        {/* SVG Dynamic Graph */}
        <div className="p-4 rounded-2xl bg-subtle/60 border border-line flex justify-center">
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
              fill="#475569"
              fontSize="11"
              textAnchor="end"
              fontWeight="500"
            >
              {experiment.xAxisLabel || "n(thuốc thử)"}
            </text>
            <text
              x={GRAPH_PADDING + 10}
              y={14}
              fill="#475569"
              fontSize="11"
              textAnchor="start"
              fontWeight="500"
            >
              {experiment.yAxisLabel || "n(kết tủa)"}
            </text>

            {/* Theoretical Curve Line */}
            <path
              d={graphSvgPath}
              fill="none"
              stroke="#2563EB"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Milestone Points */}
            {experiment.graphPoints.map((pt, idx) => (
              <circle
                key={idx}
                cx={toSvgX(pt.x, experiment.reagentMaxMol)}
                cy={toSvgY(pt.y)}
                r="4"
                fill="#2563EB"
                stroke="#FFFFFF"
                strokeWidth="2"
              />
            ))}

            {/* Real-time Dynamic Cursor Tracking Point */}
            <line
              x1={currentGraphX}
              y1={GRAPH_HEIGHT - GRAPH_PADDING}
              x2={currentGraphX}
              y2={currentGraphY}
              stroke="#E11D48"
              strokeWidth="1.5"
              strokeDasharray="3,3"
            />
            <circle
              cx={currentGraphX}
              cy={currentGraphY}
              r="6.5"
              fill="#E11D48"
              stroke="#FFFFFF"
              strokeWidth="2"
            />
          </svg>
        </div>

        {/* Current Stage Explanation */}
        <div className="p-4 rounded-2xl bg-warning-soft/70 border border-warning/25 space-y-2">
          <div className="text-xs sm:text-sm font-semibold text-warning-ink flex items-start gap-2 tabular-nums">
            <Info className="w-4 h-4 text-warning shrink-0 mt-0.5" />
            <span>
              Hiện tượng quan sát ở {reagentMol.toFixed(2)} {experiment.reagentUnit || "mol"}{" "}
              <ChemFormula content={experiment.reagentFormula} className="inline text-ink" />:
            </span>
          </div>
          <p className="text-sm text-ink-secondary leading-relaxed">{state.stageDescription}</p>
        </div>

        {/* Chemical & Net Ionic Equations */}
        <div className="p-4 rounded-2xl bg-subtle/70 border border-line space-y-3 text-xs sm:text-sm">
          <div>
            <span className="text-accent-ink font-semibold block mb-1">Phương trình phân tử</span>
            <div className="text-sm text-ink bg-surface border border-line rounded-xl px-3 py-2 overflow-x-auto">
              <ChemFormula content={state.currentEquation} block />
            </div>
          </div>

          <div>
            <span className="text-copper-ink font-semibold block mb-1">Phương trình ion thu gọn</span>
            <div className="text-sm text-ink bg-surface border border-line rounded-xl px-3 py-2 overflow-x-auto">
              <ChemFormula content={netIonicEquation} block />
            </div>
          </div>
        </div>

        {/* Virtual Lab AI Tutor Card */}
        <div className="p-4 rounded-2xl bg-accent-soft/60 border border-accent/25 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-ink">
              <Bot className="w-4 h-4 text-accent shrink-0" />
              <span>Gia sư AI phòng thí nghiệm</span>
            </div>
            <button
              type="button"
              onClick={() => onAskAi()}
              disabled={aiLabLoading}
              className="btn-primary text-xs py-1.5 px-3 min-h-9"
            >
              {aiLabLoading ? (
                <RefreshCw className="w-3.5 h-3.5 animate-spin shrink-0" />
              ) : (
                <Bot className="w-3.5 h-3.5 shrink-0" />
              )}
              <span>Giải thích thí nghiệm này</span>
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
              aria-label="Câu hỏi cho Gia sư AI về thí nghiệm"
              disabled={aiLabLoading}
              className="flex-1 h-10 min-w-0 px-3 rounded-xl bg-surface border border-line-strong text-ink placeholder:text-ink-muted text-sm focus:outline-none focus:border-accent transition-colors disabled:opacity-50"
            />
            <button
              type="submit"
              disabled={aiLabLoading || !aiLabQuestion.trim()}
              className="btn-secondary h-10 min-h-10 px-3.5 text-xs shrink-0"
            >
              <Send className="w-3.5 h-3.5 shrink-0" />
              <span>Hỏi</span>
            </button>
          </form>

          {aiLabReply && (
            <div className="p-3.5 rounded-xl bg-surface border border-line text-sm text-ink leading-relaxed space-y-2.5">
              <ChemFormula content={aiLabReply} />
              {aiLabActions.length > 0 && (
                <div className="pt-2 border-t border-line flex flex-wrap gap-2">
                  {aiLabActions.map((a, idx) => (
                    <Link
                      key={idx}
                      href={a.href}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-accent-soft hover:bg-accent/15 border border-accent/25 text-accent-ink text-xs font-semibold transition-colors"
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
