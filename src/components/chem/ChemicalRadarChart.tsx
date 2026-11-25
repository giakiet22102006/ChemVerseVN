"use client";

import React, { useState } from "react";
import { Sparkles, Award, TrendingUp, AlertTriangle } from "lucide-react";

export interface ChemicalCompetencies {
  iupacTheory: number;       // Lý thuyết Danh pháp IUPAC (0 - 100)
  conservationCalc: number;  // Bài tập Tính toán Bảo toàn (0 - 100)
  labPractical: number;      // Tư duy Thí nghiệm Thực hành (0 - 100)
  trueFalseHandling: number; // Xử lý câu Đúng/Sai (0 - 100)
}

interface ChemicalRadarChartProps {
  competencies?: ChemicalCompetencies;
  className?: string;
}

const AXIS_CONFIG = [
  {
    key: "iupacTheory" as const,
    label: "Lý Thuyết Danh Pháp IUPAC",
    sub: "Tên gọi thay thế, nhóm chức, phân loại chất",
    color: "#00F5D4",
    angle: -90, // Top
  },
  {
    key: "conservationCalc" as const,
    label: "Bài Tập Tính Toán Bảo Toàn",
    sub: "Bảo toàn e, mol nguyên tố, khối lượng, Faraday",
    color: "#F59E0B",
    angle: 0, // Right
  },
  {
    key: "labPractical" as const,
    label: "Tư Duy Thí Nghiệm Thực Hành",
    sub: "Hiện tượng màu sắc, kết tủa tan, khí bay ra",
    color: "#10B981",
    angle: 90, // Bottom
  },
  {
    key: "trueFalseHandling" as const,
    label: "Xử Lý Câu Đúng/Sai (Chống Bẫy)",
    sub: "Phát hiện từ khóa gài bẫy, nguyên lý Le Chatelier",
    color: "#FF2A85",
    angle: 180, // Left
  },
];

export function ChemicalRadarChart({
  competencies = {
    iupacTheory: 85,
    conservationCalc: 78,
    labPractical: 90,
    trueFalseHandling: 72,
  },
  className = "",
}: ChemicalRadarChartProps) {
  const [activeAxis, setActiveAxis] = useState<string | null>(null);

  // SVG dimensions
  const size = 320;
  const center = size / 2;
  const radius = 110;

  // Compute point coordinates from angle and value (0-100)
  const getCoordinates = (value: number, angleDegrees: number) => {
    const angleRad = (angleDegrees * Math.PI) / 180;
    const r = (value / 100) * radius;
    const x = center + r * Math.cos(angleRad);
    const y = center + r * Math.sin(angleRad);
    return { x, y };
  };

  // Points for polygon
  const polygonPoints = AXIS_CONFIG.map((axis) => {
    const val = competencies[axis.key] || 0;
    const { x, y } = getCoordinates(val, axis.angle);
    return `${x},${y}`;
  }).join(" ");

  // Grid levels (25%, 50%, 75%, 100%)
  const gridLevels = [0.25, 0.5, 0.75, 1.0];

  const avgScore = Math.round(
    (competencies.iupacTheory +
      competencies.conservationCalc +
      competencies.labPractical +
      competencies.trueFalseHandling) /
      4
  );

  const getRankBadge = (score: number) => {
    if (score >= 85) return { title: "Xuất Sắc (Rank S)", color: "#00F5D4", bg: "bg-[#00F5D4]/15" };
    if (score >= 70) return { title: "Thành Thạo (Rank A)", color: "#10B981", bg: "bg-emerald-500/15" };
    if (score >= 50) return { title: "Khá (Rank B)", color: "#F59E0B", bg: "bg-amber-500/15" };
    return { title: "Cần Rèn Luyện (Rank C)", color: "#FF2A85", bg: "bg-rose-500/15" };
  };

  const rank = getRankBadge(avgScore);

  return (
    <div className={`lab-glass-card rounded-3xl p-6 border border-slate-800 space-y-6 ${className}`}>
      {/* Title & Overall Rating */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-[#00F5D4] animate-pulse shrink-0" />
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Award className="w-4 h-4 text-[#00F5D4] shrink-0" />
              Biểu Đồ Radar: 4 Năng Lực Hóa Học THPT
            </h3>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Đánh giá năng lực tư duy hóa học đa chiều theo chuẩn GDPT 2018
          </p>
        </div>

        <div className={`px-3 py-1.5 rounded-xl border border-slate-700 ${rank.bg} flex items-center gap-2 shrink-0 whitespace-nowrap`}>
          <Sparkles className="w-4 h-4 shrink-0" style={{ color: rank.color }} />
          <span className="text-xs font-mono font-bold" style={{ color: rank.color }}>
            {rank.title} • {avgScore}/100
          </span>
        </div>
      </div>

      {/* Radar SVG and Details */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        {/* SVG Container */}
        <div className="lg:col-span-6 flex justify-center">
          <div className="relative w-full max-w-[320px] flex justify-center">
            <svg
              viewBox="0 0 320 320"
              className="w-full max-w-[320px] h-auto aspect-square overflow-visible select-none drop-shadow-2xl"
            >
              {/* Concentric Grid Polygons */}
              {gridLevels.map((lvl) => {
                const pts = AXIS_CONFIG.map((axis) => {
                  const { x, y } = getCoordinates(lvl * 100, axis.angle);
                  return `${x},${y}`;
                }).join(" ");

                return (
                  <polygon
                    key={lvl}
                    points={pts}
                    fill="none"
                    stroke="#334155"
                    strokeWidth={lvl === 1.0 ? "1.5" : "0.75"}
                    strokeDasharray={lvl === 1.0 ? "none" : "3,3"}
                    opacity={0.6}
                  />
                );
              })}

              {/* Axis lines from center */}
              {AXIS_CONFIG.map((axis) => {
                const { x, y } = getCoordinates(100, axis.angle);
                return (
                  <line
                    key={axis.key}
                    x1={center}
                    y1={center}
                    x2={x}
                    y2={y}
                    stroke="#475569"
                    strokeWidth="1"
                    strokeDasharray="2,2"
                  />
                );
              })}

              {/* Active Student Score Area */}
              <polygon
                points={polygonPoints}
                fill="url(#radarGradient)"
                stroke="#00F5D4"
                strokeWidth="2.5"
                className="transition-all duration-700 ease-out"
              />

              {/* Gradient definition */}
              <defs>
                <linearGradient id="radarGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#00F5D4" stopOpacity="0.45" />
                  <stop offset="50%" stopColor="#8B5CF6" stopOpacity="0.35" />
                  <stop offset="100%" stopColor="#FF2A85" stopOpacity="0.30" />
                </linearGradient>
              </defs>

              {/* Vertex Dots */}
              {AXIS_CONFIG.map((axis) => {
                const val = competencies[axis.key] || 0;
                const { x, y } = getCoordinates(val, axis.angle);
                const isHovered = activeAxis === axis.key;

                return (
                  <g
                    key={axis.key}
                    className="cursor-pointer transition-transform"
                    onMouseEnter={() => setActiveAxis(axis.key)}
                    onMouseLeave={() => setActiveAxis(null)}
                  >
                    <circle
                      cx={x}
                      cy={y}
                      r={isHovered ? 8 : 5}
                      fill={axis.color}
                      stroke="#0A0F1D"
                      strokeWidth="2"
                      className="transition-all duration-300"
                    />
                    <circle
                      cx={x}
                      cy={y}
                      r={isHovered ? 14 : 9}
                      fill={axis.color}
                      opacity={isHovered ? 0.35 : 0.15}
                    />
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        {/* Competencies Progress Bars & Detail Cards */}
        <div className="lg:col-span-6 space-y-3.5">
          {AXIS_CONFIG.map((axis) => {
            const val = competencies[axis.key] || 0;
            const isHovered = activeAxis === axis.key;

            return (
              <div
                key={axis.key}
                onMouseEnter={() => setActiveAxis(axis.key)}
                onMouseLeave={() => setActiveAxis(null)}
                className={`p-3.5 rounded-2xl border transition-all cursor-pointer ${
                  isHovered
                    ? "bg-slate-900 border-cyan-500/50 shadow-lg shadow-cyan-500/10"
                    : "bg-slate-950/60 border-slate-800/80 hover:bg-slate-900/60"
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-xs mb-1.5">
                  <span className="font-bold text-slate-200 flex items-center gap-1.5 min-w-0">
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: axis.color }}
                    />
                    <span className="truncate">{axis.label}</span>
                  </span>
                  <span className="font-mono font-bold shrink-0 whitespace-nowrap" style={{ color: axis.color }}>
                    {val}%
                  </span>
                </div>
                <div className="text-[11px] text-slate-400 mb-2">{axis.sub}</div>

                {/* Progress Track */}
                <div className="w-full h-2 rounded-full bg-slate-900 overflow-hidden border border-slate-800">
                  <div
                    className="h-full rounded-full transition-all duration-700 ease-out"
                    style={{
                      width: `${val}%`,
                      backgroundColor: axis.color,
                      boxShadow: `0 0 8px ${axis.color}80`,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
