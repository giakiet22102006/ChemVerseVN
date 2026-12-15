"use client";

import React, { useId, useState } from "react";

export interface TitrationProgressBarProps {
  answeredCount: number;
  totalQuestions?: number;
  title?: string;
  variant?: "burette" | "flask" | "combined";
  themeColor?: "phenolphthalein" | "copper-sulfate" | "dynamic";
  className?: string;
}

type View = "combined" | "burette" | "flask";

const VIEW_LABELS: Record<View, string> = {
  combined: "Cả hệ",
  burette: "Buret",
  flask: "Bình tam giác",
};

/**
 * Màu dung dịch trong bình theo hóa học thật:
 * - dynamic: phenolphthalein không màu trong môi trường acid, chỉ ửng hồng sát điểm tương đương.
 * - phenolphthalein: hồng đậm dần theo tiến độ.
 * - copper-sulfate: xanh lam đồng(II) đậm dần.
 */
function getFlaskLiquid(themeColor: TitrationProgressBarProps["themeColor"], percentage: number) {
  if (themeColor === "copper-sulfate") {
    return { fill: "#0EA5E9", opacity: 0.2 + (percentage / 100) * 0.55 };
  }
  if (themeColor === "phenolphthalein") {
    return { fill: "#E11D48", opacity: 0.15 + (percentage / 100) * 0.6 };
  }
  if (percentage >= 100) return { fill: "#E11D48", opacity: 0.6 };
  if (percentage >= 90) return { fill: "#E11D48", opacity: 0.2 };
  return { fill: "#CBD5E1", opacity: 0.45 };
}

export function TitrationProgressBar({
  answeredCount,
  totalQuestions = 28,
  title = "Tiến độ làm bài",
  variant = "combined",
  themeColor = "dynamic",
  className = "",
}: TitrationProgressBarProps) {
  const [view, setView] = useState<View>(variant);
  const rawClipId = useId();
  const flaskClipId = `flaskClip-${rawClipId.replace(/:/g, "")}`;

  const percentage = Math.min(100, Math.max(0, Math.round((answeredCount / Math.max(1, totalQuestions)) * 100)));
  const isEndpointReached = percentage >= 100;
  const liquid = getFlaskLiquid(themeColor, percentage);
  const volume = (percentage * 0.5).toFixed(1).replace(".", ",");

  // Mực chất lỏng trong bình: dịch chuyển bằng transform (không animate thuộc tính hình học)
  const flaskFillOffset = 120 - (percentage / 100) * 80;

  return (
    <div className={`surface-card p-5 sm:p-6 ${className}`}>
      <div className="flex flex-wrap items-start justify-between gap-3 mb-5">
        <div className="min-w-0">
          <div className="font-medium text-ink">{title}</div>
          <div className="text-sm text-ink-muted tabular-nums">
            Đã trả lời {answeredCount}/{totalQuestions} câu · tương đương {volume}/50,0 mL
          </div>
          {isEndpointReached && (
            <div className="mt-2 inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium bg-phenol-soft text-phenol-ink">
              Đã đạt điểm tương đương
            </div>
          )}
        </div>

        <div role="group" aria-label="Chế độ hiển thị" className="inline-flex p-1 rounded-xl bg-subtle text-sm">
          {(Object.keys(VIEW_LABELS) as View[]).map((key) => (
            <button
              key={key}
              type="button"
              aria-pressed={view === key}
              onClick={() => setView(key)}
              className={`px-3 h-8 rounded-lg whitespace-nowrap transition-colors cursor-pointer ${
                view === key ? "bg-surface text-ink font-medium shadow-sm" : "text-ink-secondary hover:text-ink"
              }`}
            >
              {VIEW_LABELS[key]}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
        {/* Buret nằm ngang: thanh tiến độ có vạch chia mL */}
        <div className={`${view === "flask" ? "hidden" : view === "burette" ? "md:col-span-12" : "md:col-span-9"} space-y-2`}>
          <div
            className="relative h-6 w-full rounded-full bg-subtle border border-line overflow-hidden"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={percentage}
            aria-label={title}
          >
            <div
              className="absolute inset-y-0 left-0 w-full origin-left rounded-full bg-accent transition-transform duration-500 ease-out"
              style={{ transform: `scaleX(${percentage / 100})` }}
            />
          </div>
          <div className="flex justify-between px-0.5 text-[11px] text-ink-muted tabular-nums" aria-hidden="true">
            {Array.from({ length: 11 }).map((_, idx) => (
              <span key={idx} className={idx % 2 === 0 ? "" : "opacity-0 sm:opacity-100"}>
                {idx * 5}
              </span>
            ))}
          </div>
          <div className="flex justify-between text-sm text-ink-secondary">
            <span>Bắt đầu</span>
            <span className="font-medium text-ink tabular-nums">{percentage}%</span>
            <span>Điểm tương đương</span>
          </div>
        </div>

        {/* Bình tam giác Erlenmeyer: màu dung dịch đổi theo chỉ thị */}
        <div
          className={`${view === "burette" ? "hidden" : view === "flask" ? "md:col-span-12" : "md:col-span-3"} flex flex-col items-center justify-center`}
        >
          <svg viewBox="0 0 100 120" className="w-20 h-24 overflow-visible" role="img" aria-label="Bình tam giác chứa dung dịch">
            <defs>
              <clipPath id={flaskClipId}>
                <path d="M 40 10 L 60 10 L 60 40 L 92 110 A 8 8 0 0 1 84 118 L 16 118 A 8 8 0 0 1 8 110 L 40 40 Z" />
              </clipPath>
            </defs>

            <g clipPath={`url(#${flaskClipId})`}>
              <g className="transition-transform duration-500 ease-out" style={{ transform: `translateY(${flaskFillOffset}px)` }}>
                <rect x="0" y="0" width="100" height="120" fill={liquid.fill} fillOpacity={liquid.opacity} />
              </g>
              {percentage > 15 && (
                <>
                  <circle cx="35" cy="108" r="2.5" fill="#FFFFFF" className="animate-chem-bubble" />
                  <circle cx="62" cy="112" r="2" fill="#FFFFFF" className="animate-chem-bubble" style={{ animationDelay: "1s" }} />
                </>
              )}
            </g>

            <path
              d="M 40 10 L 60 10 L 60 40 L 92 110 A 8 8 0 0 1 84 118 L 16 118 A 8 8 0 0 1 8 110 L 40 40 Z"
              fill="none"
              stroke="#94A3B8"
              strokeWidth="3"
              strokeLinejoin="round"
            />
            <path d="M 36 10 L 64 10" stroke="#64748B" strokeWidth="4" strokeLinecap="round" />
            <line x1="40" y1="95" x2="50" y2="95" stroke="#94A3B8" strokeWidth="1.5" />
            <line x1="43" y1="75" x2="51" y2="75" stroke="#94A3B8" strokeWidth="1.5" />
          </svg>
          <div className="text-[13px] text-ink-muted mt-1 text-center">
            {isEndpointReached ? "Dung dịch chuyển hồng" : "Chưa đổi màu"}
          </div>
        </div>
      </div>
    </div>
  );
}
