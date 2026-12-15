"use client";

import React from "react";
import Link from "next/link";
import { Volume2 } from "lucide-react";
import { resolveThemeAccent } from "@/lib/theme-accents";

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
  atomicMass?: string | number; // Nguyên tử khối A

  // Dành cho chuyên đề học tập
  subtitle?: string;
  grade?: number;
  textbookSeries?: string;
  topicCode?: string;
  chapterIndex?: number;
  iupacTerms?: Array<{ symbol: string; oldName?: string; iupacName: string }>;

  // Phân loại & Màu sắc (mã màu legacy từ DB được chuẩn hóa qua theme-accents)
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

const SIZE_STYLES = {
  sm: { padding: "p-3", tile: "w-12 h-12", symbol: "text-xl" },
  md: { padding: "p-5", tile: "w-16 h-16", symbol: "text-3xl" },
  lg: { padding: "p-6", tile: "w-20 h-20", symbol: "text-4xl" },
} as const;

function formatMass(atomicMass?: string | number): string | null {
  if (atomicMass === undefined) return null;
  return typeof atomicMass === "number" ? atomicMass.toFixed(2) : atomicMass;
}

function topicMetaLabel(grade: number, chapterIndex?: number, textbookSeries?: string): string {
  const chapter = chapterIndex ? `Chương ${chapterIndex} · ` : "";
  const series = textbookSeries ? ` · ${textbookSeries}` : "";
  return `${chapter}Lớp ${grade}${series}`;
}

function PronounceButton({ name, onPronounce }: { name: string; onPronounce: (e: React.MouseEvent) => void }) {
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onPronounce(e);
      }}
      title={`Nghe phát âm tiếng Anh: ${name}`}
      aria-label={`Nghe phát âm tiếng Anh: ${name}`}
      className="p-1.5 rounded-lg text-ink-secondary hover:text-accent hover:bg-subtle transition-colors cursor-pointer shrink-0"
    >
      <Volume2 aria-hidden="true" className="w-4 h-4" />
    </button>
  );
}

function IupacTermList({
  terms,
  inkColor,
}: {
  terms: Array<{ symbol: string; oldName?: string; iupacName: string }>;
  inkColor: string;
}) {
  return (
    <ul className="mt-auto pt-3 border-t border-line space-y-1 text-[13px] text-ink-secondary">
      {terms.slice(0, 3).map((term, i) => (
        <li key={i} className="truncate" title={term.oldName ? `${term.iupacName} (tên cũ: ${term.oldName})` : term.iupacName}>
          <span className="font-semibold" style={{ color: inkColor }}>
            {renderSimpleChemSymbol(term.symbol)}
          </span>{" "}
          <span className="text-ink">{term.iupacName}</span>
        </li>
      ))}
    </ul>
  );
}

export function ElementCard({
  atomicNumber,
  symbol,
  name,
  atomicMass,
  subtitle: _subtitle,
  grade,
  textbookSeries,
  topicCode: _topicCode,
  chapterIndex,
  iupacTerms = [],
  colorAccent,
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
  const isTopicMode = grade !== undefined;
  const accent = resolveThemeAccent(colorAccent);
  const sizes = SIZE_STYLES[size];
  const interactive = Boolean(onClick || href);
  const metaLabel = isTopicMode ? topicMetaLabel(grade, chapterIndex, textbookSeries) : formatMass(atomicMass);
  const tileNumber = isTopicMode ? chapterIndex ?? atomicNumber : atomicNumber;

  const cardContent = (
    <div
      onClick={onClick}
      className={`group relative h-full flex flex-col gap-4 rounded-2xl bg-surface border text-left transition-colors ${sizes.padding} ${
        interactive ? "cursor-pointer hover:border-accent" : ""
      } ${isActive ? "border-accent ring-2 ring-accent/30" : "border-line"}`}
    >
      <div className="flex items-start gap-4 min-w-0">
        {/* Ô nguyên tố — chữ ký thị giác của ChemVerse */}
        <div
          className={`relative shrink-0 rounded-xl flex items-center justify-center ${sizes.tile}`}
          style={{ backgroundColor: accent.soft, color: accent.ink }}
        >
          <span className="absolute left-1.5 top-1 text-[11px] leading-none font-medium tabular-nums opacity-80">
            {tileNumber}
          </span>
          <span className={`font-display font-semibold leading-none ${sizes.symbol}`}>{symbol}</span>
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2 text-[13px] text-ink-muted tabular-nums">
            <span className="truncate">{metaLabel}</span>
            {onPronounce && <PronounceButton name={name} onPronounce={onPronounce} />}
          </div>
          <div
            className={`mt-1 font-medium text-ink group-hover:text-accent-ink transition-colors ${
              isCompact ? "text-sm truncate" : "text-base leading-snug line-clamp-2"
            }`}
          >
            {name}
          </div>
          {categoryName && <div className="text-[13px] text-ink-muted truncate">{categoryName}</div>}
          {electronConfig && !isCompact && (
            <div className="text-[13px] text-ink-secondary tabular-nums truncate">{electronConfig}</div>
          )}
        </div>
      </div>

      {/* Thuật ngữ IUPAC: nội dung thật nên hiển thị dạng văn bản, không bọc chip trang trí */}
      {iupacTerms.length > 0 && !isCompact && <IupacTermList terms={iupacTerms} inkColor={accent.ink} />}
    </div>
  );

  if (href) {
    return (
      <Link href={href} className="block h-full rounded-2xl">
        {cardContent}
      </Link>
    );
  }

  return cardContent;
}
