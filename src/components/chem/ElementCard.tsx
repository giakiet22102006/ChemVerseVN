"use client";

import React from "react";
import Link from "next/link";
import { Volume2, BookOpen } from "lucide-react";

/**
 * Định dạng nhanh công thức hóa học ngắn (H2O, H2SO4, (C6H10O5)n, ΔrH°298...) bằng thẻ <sub> ngữ nghĩa.
 * Tránh phải kéo cả engine KaTeX + 10 font .woff2 và hàng nghìn thẻ <span> lồng nhau xuống trang chủ.
 */
function renderSimpleChemSymbol(sym: string): React.ReactNode {
  if (!/[A-Za-z)\]°](?:\d+|n\b)/.test(sym) || /\s/.test(sym)) {
    return sym;
  }

  const parts: React.ReactNode[] = [];
  const tokenRegex = /([A-Za-z)\]°])(\d+)|(\))(n)(?=$|-)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = tokenRegex.exec(sym)) !== null) {
    if (match.index > lastIndex) {
      parts.push(sym.slice(lastIndex, match.index));
    }
    if (match[1] && match[2]) {
      parts.push(match[1]);
      parts.push(<sub key={match.index} className="text-[0.8em]">{match[2]}</sub>);
    } else if (match[3] && match[4]) {
      parts.push(match[3]);
      parts.push(<sub key={match.index} className="text-[0.8em]">{match[4]}</sub>);
    }
    lastIndex = tokenRegex.lastIndex;
  }

  if (lastIndex < sym.length) {
    parts.push(sym.slice(lastIndex));
  }

  return parts.length > 0 ? parts : sym;
}

export interface ElementCardProps {
  // Thông tin cốt lõi ô nguyên tố
  atomicNumber: number; // Z hoặc Số thứ tự chuyên đề
  symbol: string; // Ký hiệu (Fe, Na, hoặc mã tham chiếu)
  name: string; // Tên IUPAC (Iron, Sodium, hoặc Tên chuyên đề)
  atomicMass?: string | number; // Nguyên tử khối A (chỉ dùng cho Bảng tuần hoàn)
  
  // Dành cho chuyên đề học tập
  subtitle?: string; // Ví dụ: "LỚP 12 • KNTT"
  grade?: number;
  textbookSeries?: string;
  topicCode?: string;
  chapterIndex?: number;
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
  subtitle: _subtitle,
  grade,
  textbookSeries,
  topicCode,
  chapterIndex,
  iupacTerms = [],
  colorAccent = "#00F5D4",
  categoryName,
  electronConfig,
  oxidationStates: _oxidationStates,
  href,
  onClick,
  onPronounce,
  size = "md",
  isActive = false,
}: ElementCardProps) {
  const isCompact = size === "sm";
  const isLarge = size === "lg";
  const isTopicMode = grade !== undefined;

  const renderTermSymbol = (sym: string) => renderSimpleChemSymbol(sym);

  const cardContent = (
    <div
      onClick={onClick}
      className={`group relative h-full flex flex-col justify-between rounded-2xl lab-glass-card glass-reflection transition-all duration-300 text-left select-none cursor-pointer ${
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
      {/* Góc trên: Số hiệu nguyên tử (Z) & Nguyên tử khối / Phân loại chuyên đề */}
      <div className="flex items-center justify-between gap-2 text-xs font-mono tracking-wider w-full min-w-0">
        <span
          className="px-2 py-0.5 rounded-md font-black tracking-tight shrink-0 whitespace-nowrap"
          style={{ backgroundColor: `${colorAccent}25`, color: colorAccent }}
        >
          {isTopicMode
            ? chapterIndex
              ? `CHƯƠNG ${chapterIndex} • LỚP ${grade}`
              : `LỚP ${grade}`
            : atomicNumber}
        </span>

        {isTopicMode ? (
          <span className="text-[11px] font-mono text-slate-300 font-semibold px-2 py-0.5 rounded-md bg-slate-900/90 border border-slate-800 truncate">
            {topicCode || "GDPT 2018"}
          </span>
        ) : (
          atomicMass !== undefined && (
            <span className="text-[11px] font-mono text-slate-300 font-medium">
              {typeof atomicMass === "number" ? atomicMass.toFixed(2) : atomicMass}
            </span>
          )
        )}
      </div>

      {/* Trung tâm: Ký hiệu nguyên tố lớn (Bảng tuần hoàn) hoặc Monogram Chương học */}
      <div className="my-auto py-2 flex items-center justify-between gap-2">
        {isTopicMode ? (
          <div className="flex items-center gap-3">
            <div
              className={`inline-flex items-center justify-center rounded-xl border font-black tracking-tight whitespace-nowrap shrink-0 transition-transform duration-300 group-hover:scale-105 ${
                isCompact ? "px-2.5 py-1.5 text-lg" : isLarge ? "px-4 py-2.5 text-3xl" : "px-3.5 py-2 text-2xl sm:text-3xl"
              }`}
              style={{
                backgroundColor: `${colorAccent}18`,
                borderColor: `${colorAccent}55`,
                color: colorAccent,
                boxShadow: `0 0 20px ${colorAccent}25`,
              }}
            >
              {`CĐ ${String(chapterIndex ?? atomicNumber).padStart(2, "0")}`}
            </div>
            <div
              className={`rounded-xl border flex items-center justify-center shrink-0 transition-transform duration-300 group-hover:scale-105 ${
                isCompact ? "w-8 h-8" : isLarge ? "w-12 h-12" : "w-10 h-10"
              }`}
              style={{
                backgroundColor: `${colorAccent}15`,
                borderColor: `${colorAccent}40`,
                color: colorAccent,
              }}
            >
              <BookOpen className={isCompact ? "w-4 h-4" : isLarge ? "w-6 h-6" : "w-5 h-5"} />
            </div>
          </div>
        ) : (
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
        )}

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
      <div className="w-full pt-2 border-t border-slate-800/80">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs sm:text-sm font-bold text-slate-100 group-hover:text-white truncate min-w-0">
            {name}
          </span>
          {textbookSeries && (
            <span className="text-[11px] uppercase font-mono px-1.5 py-0.5 rounded bg-slate-900 text-slate-300 border border-slate-800 shrink-0 whitespace-nowrap">
              {textbookSeries}
            </span>
          )}
        </div>

        {categoryName && (
          <div className="text-[11px] font-medium text-slate-400 truncate mt-0.5">
            {categoryName}
          </div>
        )}

        {/* Các thuật ngữ IUPAC nổi bật nếu có */}
        {iupacTerms.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mt-2">
            {iupacTerms.slice(0, 3).map((term, i) => (
              <span
                key={i}
                className="text-[11px] px-2 py-0.5 rounded-full bg-slate-900/90 text-slate-300 border border-slate-800 max-w-full truncate"
              >
                <strong style={{ color: colorAccent }}>{renderTermSymbol(term.symbol)}:</strong> {term.iupacName}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );

  if (href) {
    return (
      <Link href={href} className="block h-full">
        {cardContent}
      </Link>
    );
  }

  return cardContent;
}
