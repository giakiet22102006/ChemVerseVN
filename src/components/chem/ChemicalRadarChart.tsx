"use client";

import React, { useState } from "react";
import { Award, CheckCircle2, AlertTriangle, TrendingUp } from "lucide-react";

export interface ChemicalCompetencies {
  iupacTheory: number; // Lý thuyết Danh pháp IUPAC (0 - 100)
  conservationCalc: number; // Bài tập Tính toán Bảo toàn (0 - 100)
  labPractical: number; // Tư duy Thí nghiệm Thực hành (0 - 100)
  trueFalseHandling: number; // Xử lý câu Đúng/Sai (0 - 100)
}

interface ChemicalRadarChartProps {
  competencies?: ChemicalCompetencies;
  className?: string;
}

const AXIS_CONFIG = [
  {
    key: "iupacTheory" as const,
    label: "Lý thuyết danh pháp IUPAC",
    shortLabel: "IUPAC",
    sub: "Tên gọi thay thế, nhóm chức, phân loại chất",
    color: "#2563EB",
    inkColor: "#1D4ED8",
    angle: -90, // Top
  },
  {
    key: "conservationCalc" as const,
    label: "Bài tập tính toán bảo toàn",
    shortLabel: "Bảo toàn",
    sub: "Bảo toàn e, mol nguyên tố, khối lượng, Faraday",
    color: "#D97706",
    inkColor: "#B45309",
    angle: 0, // Right
  },
  {
    key: "labPractical" as const,
    label: "Tư duy thí nghiệm thực hành",
    shortLabel: "Thí nghiệm",
    sub: "Hiện tượng màu sắc, kết tủa tan, khí bay ra",
    color: "#0D9488",
    inkColor: "#0F766E",
    angle: 90, // Bottom
  },
  {
    key: "trueFalseHandling" as const,
    label: "Xử lý câu Đúng/Sai",
    shortLabel: "Đúng/Sai",
    sub: "Phát hiện từ khóa gài bẫy, nguyên lý Le Chatelier",
    color: "#E11D48",
    inkColor: "#BE123C",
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

  const size = 320;
  const center = size / 2;
  const radius = 104;

  const getCoordinates = (value: number, angleDegrees: number) => {
    const angleRad = (angleDegrees * Math.PI) / 180;
    const r = (value / 100) * radius;
    const x = center + r * Math.cos(angleRad);
    const y = center + r * Math.sin(angleRad);
    return { x, y };
  };

  const polygonPoints = AXIS_CONFIG.map((axis) => {
    const val = competencies[axis.key] || 0;
    const { x, y } = getCoordinates(val, axis.angle);
    return `${x},${y}`;
  }).join(" ");

  const gridLevels = [0.25, 0.5, 0.75, 1.0];

  const avgScore = Math.round(
    (competencies.iupacTheory +
      competencies.conservationCalc +
      competencies.labPractical +
      competencies.trueFalseHandling) /
      4
  );

  const getRankBadge = (score: number) => {
    if (score >= 85) {
      return {
        title: "Xuất sắc (Hạng S)",
        badgeClass: "bg-accent-soft text-accent-ink border-accent/25",
        Icon: Award,
      };
    }
    if (score >= 70) {
      return {
        title: "Thành thạo (Hạng A)",
        badgeClass: "bg-success-soft text-success-ink border-success/25",
        Icon: CheckCircle2,
      };
    }
    if (score >= 50) {
      return {
        title: "Khá (Hạng B)",
        badgeClass: "bg-warning-soft text-warning-ink border-warning/25",
        Icon: TrendingUp,
      };
    }
    return {
      title: "Cần rèn luyện (Hạng C)",
      badgeClass: "bg-phenol-soft text-phenol-ink border-phenol/25",
      Icon: AlertTriangle,
    };
  };

  const rank = getRankBadge(avgScore);
  const RankIcon = rank.Icon;

  return (
    <div className={`bg-surface rounded-3xl p-6 border border-line space-y-6 ${className}`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-lg font-bold text-ink flex items-center gap-2">
            <Award className="w-5 h-5 text-accent shrink-0" />
            Biểu đồ radar: 4 năng lực hóa học THPT
          </h3>
          <p className="text-sm text-ink-secondary mt-0.5">
            Đánh giá năng lực tư duy hóa học đa chiều theo chuẩn GDPT 2018.
          </p>
        </div>

        <div
          className={`px-3 py-1.5 rounded-xl border flex items-center gap-2 shrink-0 whitespace-nowrap ${rank.badgeClass}`}
        >
          <RankIcon className="w-4 h-4 shrink-0" />
          <span className="text-xs font-semibold tabular-nums">
            {rank.title} • {avgScore}/100
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-6 flex justify-center">
          <div className="relative w-full max-w-[320px] flex justify-center">
            <svg
              viewBox="0 0 320 320"
              role="img"
              aria-label={`Biểu đồ 4 năng lực hóa học, trung bình ${avgScore} trên 100`}
              className="w-full max-w-[320px] h-auto aspect-square overflow-visible select-none"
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
                    fill={lvl === 1.0 ? "#F8FAFC" : "none"}
                    stroke={lvl === 1.0 ? "#CBD5E1" : "#E2E8F0"}
                    strokeWidth={lvl === 1.0 ? "1.5" : "1"}
                    strokeDasharray={lvl === 1.0 ? "none" : "3,3"}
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
                    stroke="#CBD5E1"
                    strokeWidth="1"
                    strokeDasharray="2,2"
                  />
                );
              })}

              {/* Axis Labels */}
              {AXIS_CONFIG.map((axis) => {
                const { x, y } = getCoordinates(124, axis.angle);
                const textAnchor =
                  axis.angle === 0 ? "start" : axis.angle === 180 ? "end" : "middle";
                const dy = axis.angle === -90 ? "0" : axis.angle === 90 ? "0.75em" : "0.35em";

                return (
                  <text
                    key={`${axis.key}-label`}
                    x={x}
                    y={y}
                    textAnchor={textAnchor}
                    dy={dy}
                    fill={activeAxis === axis.key ? "#0F172A" : "#475569"}
                    fontSize="12"
                    fontWeight={activeAxis === axis.key ? "700" : "600"}
                  >
                    {axis.shortLabel}
                  </text>
                );
              })}

              {/* Active Student Score Area */}
              <polygon
                points={polygonPoints}
                fill="#2563EB"
                fillOpacity="0.14"
                stroke="#2563EB"
                strokeWidth="2.5"
              />

              {/* Vertex Dots */}
              {AXIS_CONFIG.map((axis) => {
                const val = competencies[axis.key] || 0;
                const { x, y } = getCoordinates(val, axis.angle);
                const isHovered = activeAxis === axis.key;

                return (
                  <g
                    key={axis.key}
                    className="cursor-pointer"
                    onMouseEnter={() => setActiveAxis(axis.key)}
                    onMouseLeave={() => setActiveAxis(null)}
                  >
                    <circle
                      cx={x}
                      cy={y}
                      r={isHovered ? 12 : 8}
                      fill={axis.color}
                      opacity={isHovered ? 0.2 : 0.1}
                    />
                    <circle
                      cx={x}
                      cy={y}
                      r={isHovered ? 7 : 5}
                      fill={axis.color}
                      stroke="#FFFFFF"
                      strokeWidth="2"
                    />
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        <div className="lg:col-span-6 space-y-3">
          {AXIS_CONFIG.map((axis) => {
            const val = competencies[axis.key] || 0;
            const isHovered = activeAxis === axis.key;

            return (
              <div
                key={axis.key}
                onMouseEnter={() => setActiveAxis(axis.key)}
                onMouseLeave={() => setActiveAxis(null)}
                className={`p-3.5 rounded-2xl border transition-colors cursor-pointer ${
                  isHovered
                    ? "bg-accent-soft/50 border-accent/40"
                    : "bg-subtle border-line hover:border-line-strong"
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-sm mb-1">
                  <span className="font-semibold text-ink flex items-center gap-2 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: axis.color }}
                    />
                    <span className="truncate">{axis.label}</span>
                  </span>
                  <span
                    className="font-semibold tabular-nums shrink-0 whitespace-nowrap"
                    style={{ color: axis.inkColor }}
                  >
                    {val}%
                  </span>
                </div>
                <div className="text-xs text-ink-muted mb-2">{axis.sub}</div>

                <div className="w-full h-2 rounded-full bg-surface overflow-hidden border border-line">
                  <div
                    className="h-full rounded-full transition-[width] duration-300"
                    style={{
                      width: `${val}%`,
                      backgroundColor: axis.color,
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
