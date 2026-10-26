"use client";

import React from "react";
import Link from "next/link";
import { Volume2 } from "lucide-react";

export interface ElementCardProps {
  // Thông tin cốt lõi ô nguyên tố
  atomicNumber: number; // Z hoặc Số thứ tự chuyên đề
  symbol: string; // Ký hiệu (Fe, Na, hoặc Es, Th)
  name: string; // Tên IUPAC (Iron, Sodium, hoặc Tên chuyên đề)
  atomicMass?: string | number; // Nguyên tử khối A hoặc số lượng bài học
  
  // Dành cho chuyên đề học tập
  subtitle?: string; // Ví dụ: "LỚP 12 • KNTT"
  grade?: number;
  textbookSeries?: string;
  iupacTerms?: Array<{ symbol: string; oldName?: string; iupacName: string }>;
  
  // Phân loại & Màu sắc
  colorAccent?: string;
  categoryName?: string;
  electronConfig?: string;
  oxidationStates?: string;
  
  // Hành động tương tác
  href?: string;
  onClick?: () => void;
  onPronounce?: (e: React.MouseEvent) => void;
  size?: "sm" | "md" | "lg";
  isActive?: boolean;
}

export function ElementCard({
  atomicNumber,
  symbol,
  name,
  atomicMass,
  subtitle,
  grade,
  textbookSeries,
  iupacTerms = [],
  colorAccent = "#00F5D4",
  categoryName,
  electronConfig,
  oxidationStates,
  href,
  onClick,
  onPronounce,
  size = "md",
  isActive = false,
}: ElementCardProps) {
  const isCompact = size === "sm";
  const isLarge = size === "lg";

  const cardContent = (
    <div
      onClick={onClick}
      className={`group relative flex flex-col justify-between rounded-2xl lab-glass-card glass-reflection transition-all duration-300 text-left select-none cursor-pointer ${
        isActive ? "ring-2 ring-white brightness-125" : "hover:-translate-y-1.5"
      } ${
        isCompact ? "p-3 h-28" : isLarge ? "p-6 min-h-[220px]" : "p-5 min-h-[180px]"
      }`}
      style={{
        borderColor: `${colorAccent}55`,
        boxShadow: isActive
          ? `0 0 24px ${colorAccent}66, inset 0 0 16px ${colorAccent}25`
          : `0 8px 30px -10px ${colorAccent}30`,
      }}
    >
      {/* Góc trên: Số hiệu nguyên tử (Z) & Nguyên tử khối / Phân loại */}
      <div className="flex items-center justify-between text-xs font-mono tracking-wider w-full">
        <span
          className="px-2 py-0.5 rounded-md font-black tracking-tight"
          style={{ backgroundColor: `${colorAccent}25`, color: colorAccent }}
        >
          {grade ? `Z=${atomicNumber} • LỚP ${grade}` : atomicNumber}
        </span>

        {atomicMass !== undefined && (
          <span className="text-[11px] font-mono text-slate-300 font-medium">
            {typeof atomicMass === "number" ? atomicMass.toFixed(2) : atomicMass}
          </span>
        )}
      </div>

      {/* Trung tâm: Ký hiệu nguyên tố lớn & Phát âm */}
      <div className="my-auto py-2 flex items-baseline justify-between">
        <div className="flex items-baseline gap-2">
          <span
            className={`font-black tracking-tighter transition-transform duration-300 group-hover:scale-105 ${
              isCompact ? "text-3xl" : isLarge ? "text-6xl" : "text-4xl sm:text-5xl"
            }`}
            style={{
              color: colorAccent,
              textShadow: `0 0 20px ${colorAccent}60`,
            }}
          >
            {symbol}
          </span>

          {electronConfig && !isCompact && (
            <span className="text-[11px] font-mono text-slate-400 hidden sm:inline-block">
              {electronConfig}
            </span>
          )}
        </div>

        {onPronounce && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onPronounce(e);
            }}
            title={`Nghe phát âm tiếng Anh: ${name}`}
            className="p-1.5 rounded-lg bg-slate-900/90 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-700/80 transition"
          >
            <Volume2 className="w-3.5 h-3.5 text-[#00F5D4]" />
          </button>
        )}
      </div>

      {/* Dưới: Tên IUPAC & Danh pháp bổ sung */}
      <div className="w-full pt-1.5 border-t border-slate-800/80">
        <div className="flex items-center justify-between gap-1">
          <span className="text-xs sm:text-sm font-bold text-slate-100 group-hover:text-white truncate">
            {name}
          </span>
          {textbookSeries && (
            <span className="text-[10px] uppercase font-mono px-1.5 py-0.5 rounded bg-slate-900 text-slate-300 border border-slate-800 shrink-0">
              {textbookSeries}
            </span>
          )}
        </div>

        {categoryName && (
          <div className="text-[10px] font-medium text-slate-400 truncate mt-0.5">
            {categoryName}
          </div>
        )}

        {/* Các thuật ngữ IUPAC nổi bật nếu có */}
        {iupacTerms.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-2">
            {iupacTerms.slice(0, 3).map((term, i) => (
              <span
                key={i}
                className="text-[10px] px-1.5 py-0.5 rounded-full bg-slate-900/90 text-slate-300 border border-slate-800"
              >
                <strong style={{ color: colorAccent }}>{term.symbol}:</strong> {term.iupacName}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );

  if (href) {
    return (
      <Link href={href} className="block">
        {cardContent}
      </Link>
    );
  }

  return cardContent;
}
