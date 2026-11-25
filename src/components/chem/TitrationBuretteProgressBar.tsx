"use client";

import React, { useState } from "react";
import { Sparkles } from "lucide-react";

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
      const alpha = 0.2 + (percentage / 100) * 0.8;
      return {
        background: `linear-gradient(180deg, rgba(255, 42, 133, 0.4) 0%, rgba(255, 42, 133, ${alpha}) 100%)`,
        glow: isEndpointReached
          ? "0 0 24px rgba(255, 42, 133, 0.8)"
          : "0 0 12px rgba(255, 42, 133, 0.4)",
        primaryColor: "#FF2A85",
      };
    }

    if (themeColor === "copper-sulfate") {
      const alpha = 0.2 + (percentage / 100) * 0.8;
      return {
        background: `linear-gradient(180deg, rgba(0, 245, 212, 0.4) 0%, rgba(0, 245, 212, ${alpha}) 100%)`,
        glow: isEndpointReached
          ? "0 0 24px rgba(0, 245, 212, 0.8)"
          : "0 0 12px rgba(0, 245, 212, 0.4)",
        primaryColor: "#00F5D4",
      };
    }

    if (isEndpointReached) {
      return {
        background: "linear-gradient(90deg, #00F5D4 0%, #8B5CF6 45%, #FF2A85 100%)",
        glow: "0 0 28px rgba(255, 42, 133, 0.85)",
        primaryColor: "#FF2A85",
      };
    }
    if (percentage > 60) {
      return {
        background: "linear-gradient(90deg, #00F5D4 0%, #8B5CF6 100%)",
        glow: "0 0 16px rgba(139, 92, 246, 0.5)",
        primaryColor: "#8B5CF6",
      };
    }
    return {
      background: "linear-gradient(90deg, rgba(0, 245, 212, 0.3) 0%, #00F5D4 100%)",
      glow: "0 0 14px rgba(0, 245, 212, 0.4)",
      primaryColor: "#00F5D4",
    };
  };

  const liquid = getLiquidStyle();

  return (
    <div className={`lab-glass-card rounded-2xl p-5 border border-cyan-500/30 ${className}`}>
      {/* Header bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className="w-3 h-3 rounded-full animate-ping shrink-0"
            style={{ backgroundColor: liquid.primaryColor }}
          />
          <div className="min-w-0">
            <div className="text-xs font-mono font-bold uppercase tracking-wider text-slate-200 flex flex-wrap items-center gap-1.5">
              <span>{title}</span>
              {isEndpointReached && (
                <span className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full bg-[#FF2A85]/20 text-[#FF2A85] border border-[#FF2A85]/40 animate-pulse font-mono font-bold whitespace-nowrap shrink-0">
                  <Sparkles className="w-3 h-3 shrink-0" /> ĐIỂM TƯƠNG ĐƯƠNG PHENOLPHTHALEIN
                </span>
              )}
            </div>
            <div className="text-[11px] text-slate-400 font-mono flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
              <span className="whitespace-nowrap shrink-0">
                Chuẩn độ: {answeredCount}/{totalQuestions} câu
              </span>
              <span>•</span>
              <span className="whitespace-nowrap shrink-0">
                Thể tích tương đương:{" "}
                <span className="whitespace-nowrap shrink-0">
                  {(percentage * 0.5).toFixed(1)}/50.0 mL
                </span>
              </span>
            </div>
          </div>
        </div>

        {/* View Switcher: Combined / Burette / Flask */}
        <div className="flex flex-wrap items-center gap-1.5 bg-slate-900/80 p-1 rounded-xl border border-slate-800 text-[11px] font-mono">
          <button
            type="button"
            onClick={() => setActiveTab("combined")}
            className={`px-2.5 py-1 rounded-lg transition cursor-pointer whitespace-nowrap shrink-0 ${
              activeTab === "combined"
                ? "bg-[#00F5D4]/20 text-[#00F5D4] font-bold"
                : "text-slate-400 hover:text-white"
            }`}
          >
            Hệ thống
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("burette")}
            className={`px-2.5 py-1 rounded-lg transition cursor-pointer whitespace-nowrap shrink-0 ${
              activeTab === "burette"
                ? "bg-[#00F5D4]/20 text-[#00F5D4] font-bold"
                : "text-slate-400 hover:text-white"
            }`}
          >
            Ống Burette
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("flask")}
            className={`px-2.5 py-1 rounded-lg transition cursor-pointer whitespace-nowrap shrink-0 ${
              activeTab === "flask"
                ? "bg-[#00F5D4]/20 text-[#00F5D4] font-bold"
                : "text-slate-400 hover:text-white"
            }`}
          >
            Bình Erlenmeyer
          </button>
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
          <div className="relative h-7 w-full rounded-full bg-slate-950/90 border border-slate-700/80 overflow-hidden p-1 shadow-inner">
            <div
              className="h-full rounded-full transition-all duration-700 ease-out"
              style={{
                width: `${percentage}%`,
                background: liquid.background,
                boxShadow: liquid.glow,
              }}
            />

            <div className="absolute inset-0 flex justify-between px-3 items-center pointer-events-none opacity-40">
              {Array.from({ length: 11 }).map((_, idx) => (
                <div key={idx} className="flex flex-col items-center">
                  <div className={`w-[1px] bg-slate-200 ${idx % 2 === 0 ? "h-3" : "h-1.5"}`} />
                  <span className="text-[9px] font-mono text-slate-400 select-none">
                    {idx * 5}
                  </span>
                </div>
              ))}
            </div>

            {percentage > 0 && percentage < 100 && (
              <div
                className="absolute top-1/2 -translate-y-1/2 transition-all duration-700 pointer-events-none"
                style={{ left: `calc(${percentage}% - 10px)` }}
              >
                <div className="w-2.5 h-2.5 rounded-full bg-white animate-ping opacity-75" />
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-slate-400 px-1">
            <span className="whitespace-nowrap shrink-0">0 mL (Bắt đầu chuẩn độ)</span>
            <span className="font-bold text-white whitespace-nowrap shrink-0">
              Tiến độ: <span style={{ color: liquid.primaryColor }}>{percentage}%</span>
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
          } flex flex-col items-center justify-center p-3 rounded-xl bg-slate-900/60 border border-slate-800`}
        >
          <div className="relative w-20 h-24 flex items-end justify-center">
            <svg viewBox="0 0 100 120" className="w-full h-full drop-shadow-md overflow-visible">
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
                  fill={isEndpointReached ? "#FF2A85" : percentage > 60 ? "#8B5CF6" : "#00F5D4"}
                  fillOpacity={0.25 + (percentage / 100) * 0.65}
                  className="transition-all duration-700 ease-out"
                />

                <ellipse
                  cx="50"
                  cy={120 - (percentage * 100) / 100}
                  rx="40"
                  ry="5"
                  fill={liquid.primaryColor}
                  fillOpacity="0.8"
                />

                {percentage > 15 && (
                  <>
                    <circle
                      cx="35"
                      cy="100"
                      r="2.5"
                      fill="#FFFFFF"
                      className="animate-chem-bubble opacity-60"
                    />
                    <circle
                      cx="65"
                      cy="108"
                      r="3"
                      fill="#FFFFFF"
                      className="animate-chem-bubble opacity-50"
                      style={{ animationDelay: "1s" }}
                    />
                    <circle
                      cx="50"
                      cy="95"
                      r="2"
                      fill="#FFFFFF"
                      className="animate-chem-bubble opacity-70"
                      style={{ animationDelay: "1.8s" }}
                    />
                  </>
                )}
              </g>

              <path
                d="M 40 10 L 60 10 L 60 40 L 92 110 A 8 8 0 0 1 84 118 L 16 118 A 8 8 0 0 1 8 110 L 40 40 Z"
                fill="none"
                stroke="rgba(0, 245, 212, 0.45)"
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M 37 10 L 63 10"
                stroke="rgba(0, 245, 212, 0.7)"
                strokeWidth="4"
                strokeLinecap="round"
              />
              <line x1="38" y1="95" x2="48" y2="95" stroke="rgba(255,255,255,0.4)" strokeWidth="1.5" />
              <line x1="42" y1="75" x2="50" y2="75" stroke="rgba(255,255,255,0.4)" strokeWidth="1.5" />
              <line x1="45" y1="55" x2="52" y2="55" stroke="rgba(255,255,255,0.4)" strokeWidth="1.5" />
            </svg>
          </div>

          <div className="text-[10px] font-mono text-center text-slate-300 mt-1 whitespace-nowrap">
            Bình Erlenmeyer
          </div>
        </div>
      </div>
    </div>
  );
}
