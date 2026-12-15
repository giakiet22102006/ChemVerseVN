"use client";

import React, { useState } from "react";
import { CheckCircle2 } from "lucide-react";

export interface TitrationBuretteProgressBarProps {
  answeredCount: number;
  totalQuestions?: number;
  title?: string;
  variant?: "burette" | "flask" | "combined";
  themeColor?: "phenolphthalein" | "copper-sulfate" | "dynamic";
  className?: string;
}

export function TitrationBuretteProgressBar({
  answeredCount,
  totalQuestions = 28,
  title = "Tiến độ chuẩn độ bài học / đề thi",
  variant = "combined",
  themeColor = "dynamic",
  className = "",
}: TitrationBuretteProgressBarProps) {
  const [activeTab, setActiveTab] = useState<"combined" | "burette" | "flask">(variant);

  const percentage = Math.min(
    100,
    Math.max(0, Math.round((answeredCount / Math.max(1, totalQuestions)) * 100))
  );
  const isEndpointReached = percentage >= 100;

  const getLiquidStyle = () => {
    if (themeColor === "phenolphthalein") {
      return {
        fill: "#E11D48",
        inkClass: "text-phenol-ink",
        dotBg: "#E11D48",
      };
    }

    if (themeColor === "copper-sulfate") {
      return {
        fill: "#0D9488",
        inkClass: "text-copper-ink",
        dotBg: "#0D9488",
      };
    }

    if (isEndpointReached) {
      return {
        fill: "#E11D48",
        inkClass: "text-phenol-ink",
        dotBg: "#E11D48",
      };
    }
    if (percentage > 60) {
      return {
        fill: "#2563EB",
        inkClass: "text-accent-ink",
        dotBg: "#2563EB",
      };
    }
    return {
      fill: "#0D9488",
      inkClass: "text-copper-ink",
      dotBg: "#0D9488",
    };
  };

  const liquid = getLiquidStyle();

  return (
    <div className={`surface-card p-5 ${className}`}>
      {/* Header bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className="w-3 h-3 rounded-full shrink-0"
            style={{ backgroundColor: liquid.dotBg }}
          />
          <div className="min-w-0">
            <div className="text-sm font-semibold text-ink flex flex-wrap items-center gap-2">
              <span>{title}</span>
              {isEndpointReached && (
                <span className="inline-flex items-center gap-1 text-xs px-2.5 py-0.5 rounded-full bg-phenol-soft text-phenol-ink border border-phenol/25 font-semibold whitespace-nowrap shrink-0">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  <span>Đạt điểm tương đương</span>
                </span>
              )}
            </div>
            <div className="text-xs text-ink-muted flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-0.5 tabular-nums">
              <span className="whitespace-nowrap shrink-0">
                Chuẩn độ: {answeredCount}/{totalQuestions} câu
              </span>
              <span>·</span>
              <span className="whitespace-nowrap shrink-0">
                Thể tích tương đương: {(percentage * 0.5).toFixed(1)}/50.0 mL
              </span>
            </div>
          </div>
        </div>

        {/* View Switcher: Combined / Burette / Flask */}
        <div
          role="tablist"
          aria-label="Chế độ hiển thị tiến độ chuẩn độ"
          className="flex flex-wrap items-center gap-1 bg-subtle p-1 rounded-xl border border-line text-xs"
        >
          {(
            [
              { key: "combined", label: "Hệ thống" },
              { key: "burette", label: "Ống Burette" },
              { key: "flask", label: "Bình Erlenmeyer" },
            ] as const
          ).map((tab) => {
            const active = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.key)}
                className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 font-medium ${
                  active
                    ? "bg-surface text-accent-ink border border-line shadow-sm font-semibold"
                    : "border border-transparent text-ink-secondary hover:text-ink"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Titration Visual */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
        {/* Visual 1: Thanh chuẩn độ ngang Burette Tube */}
        <div
          className={`${
            activeTab === "flask"
              ? "hidden"
              : activeTab === "burette"
              ? "md:col-span-12"
              : "md:col-span-9"
          } space-y-2`}
        >
          <div className="relative h-7 w-full rounded-full bg-subtle border border-line-strong overflow-hidden p-1">
            <div
              className="h-full rounded-full transition-[width,background-color] duration-500 ease-out"
              style={{
                width: `${percentage}%`,
                backgroundColor: liquid.fill,
              }}
            />

            <div className="absolute inset-0 flex justify-between px-3 items-center pointer-events-none opacity-60">
              {Array.from({ length: 11 }).map((_, idx) => (
                <div key={idx} className="flex flex-col items-center">
                  <div className={`w-[1px] bg-ink-secondary ${idx % 2 === 0 ? "h-2.5" : "h-1.5"}`} />
                  <span className="text-[9px] font-medium text-ink-muted select-none tabular-nums">
                    {idx * 5}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted px-1 tabular-nums">
            <span className="whitespace-nowrap shrink-0">0 mL (Bắt đầu)</span>
            <span className="font-semibold text-ink whitespace-nowrap shrink-0">
              Tiến độ: <span className={liquid.inkClass}>{percentage}%</span>
            </span>
            <span className="whitespace-nowrap shrink-0">50 mL (Điểm tương đương)</span>
          </div>
        </div>

        {/* Visual 2: Bình tam giác Erlenmeyer chứa dung dịch đổi màu */}
        <div
          className={`${
            activeTab === "burette"
              ? "hidden"
              : activeTab === "flask"
              ? "md:col-span-12"
              : "md:col-span-3"
          } flex flex-col items-center justify-center p-3 rounded-xl bg-subtle border border-line`}
        >
          <div className="relative w-20 h-24 flex items-end justify-center">
            <svg viewBox="0 0 100 120" className="w-full h-full overflow-visible">
              <defs>
                <clipPath id="buretteFlaskClip">
                  <path d="M 40 10 L 60 10 L 60 40 L 92 110 A 8 8 0 0 1 84 118 L 16 118 A 8 8 0 0 1 8 110 L 40 40 Z" />
                </clipPath>
              </defs>

              <g clipPath="url(#buretteFlaskClip)">
                <rect
                  x="0"
                  y={120 - (percentage * 100) / 100}
                  width="100"
                  height="120"
                  fill={liquid.fill}
                  fillOpacity={0.25 + (percentage / 100) * 0.65}
                  className="transition-[y,fill] duration-500 ease-out"
                />

                <ellipse
                  cx="50"
                  cy={120 - (percentage * 100) / 100}
                  rx="40"
                  ry="5"
                  fill={liquid.fill}
                  fillOpacity="0.85"
                />

                {percentage > 15 && (
                  <>
                    <circle
                      cx="35"
                      cy="100"
                      r="2.5"
                      fill="#FFFFFF"
                      className="animate-chem-bubble opacity-70"
                    />
                    <circle
                      cx="65"
                      cy="108"
                      r="3"
                      fill="#FFFFFF"
                      className="animate-chem-bubble opacity-60"
                      style={{ animationDelay: "1s" }}
                    />
                    <circle
                      cx="50"
                      cy="95"
                      r="2"
                      fill="#FFFFFF"
                      className="animate-chem-bubble opacity-75"
                      style={{ animationDelay: "1.8s" }}
                    />
                  </>
                )}
              </g>

              <path
                d="M 40 10 L 60 10 L 60 40 L 92 110 A 8 8 0 0 1 84 118 L 16 118 A 8 8 0 0 1 8 110 L 40 40 Z"
                fill="none"
                stroke="#64748B"
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M 37 10 L 63 10"
                stroke="#475569"
                strokeWidth="4"
                strokeLinecap="round"
              />
              <line x1="38" y1="95" x2="48" y2="95" stroke="#94A3B8" strokeWidth="1.5" />
              <line x1="42" y1="75" x2="50" y2="75" stroke="#94A3B8" strokeWidth="1.5" />
              <line x1="45" y1="55" x2="52" y2="55" stroke="#94A3B8" strokeWidth="1.5" />
            </svg>
          </div>

          <div className="text-[11px] font-medium text-center text-ink-secondary mt-1 whitespace-nowrap">
            Bình Erlenmeyer
          </div>
        </div>
      </div>
    </div>
  );
}
