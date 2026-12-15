"use client";

import React, { useEffect, useRef, useState } from "react";
import { m } from "framer-motion";
import { HERO_SHOWCASE_ITEMS } from "./hero-molecules";
import { useHeroShowcaseOptional } from "./HeroShowcaseProvider";

/** Ô nguyên tố tương tác ngay trong tiêu đề Hero: bấm để xoay vòng qua 5 nguyên tố kinh điển và đồng bộ phân tử 3D. */
export function InteractiveElementTile() {
  const showcase = useHeroShowcaseOptional();
  const [localIndex, setLocalIndex] = useState(0);
  const [showTip, setShowTip] = useState(false);
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const activeIndex = showcase ? showcase.activeIndex : localIndex;
  const el = HERO_SHOWCASE_ITEMS[activeIndex] ?? HERO_SHOWCASE_ITEMS[0];

  useEffect(() => {
    return () => {
      if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    };
  }, []);

  const handleCycle = () => {
    if (showcase) {
      showcase.cycleNext();
    } else {
      setLocalIndex((prev) => (prev + 1) % HERO_SHOWCASE_ITEMS.length);
    }
    setShowTip(true);
    if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    hideTimerRef.current = setTimeout(() => setShowTip(false), 2400);
  };

  return (
    <span className="relative inline-block align-middle mx-[0.14em] -mt-[0.12em] group">
      <button
        type="button"
        onClick={handleCycle}
        aria-label={`Nguyên tố ${el.name} (${el.symbol}, số hiệu ${el.z}), đang hiển thị ${el.moleculeName}. Bấm để đổi nguyên tố khác.`}
        className={`relative inline-flex items-center justify-center w-[0.95em] h-[0.95em] rounded-[0.18em] text-white cursor-pointer select-none transition-[transform,background-color,box-shadow] duration-150 hover:-rotate-3 active:translate-y-[2px] active:rotate-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent ${el.bgClass} ${el.lipShadowClass}`}
      >
        <span className="absolute left-[12%] top-[10%] text-[0.19em] font-sans font-semibold leading-none tabular-nums opacity-95">
          {el.z}
        </span>
        <m.span
          key={el.symbol}
          initial={{ scale: 0.72, opacity: 0.45 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", stiffness: 520, damping: 24 }}
          className="text-[0.5em] font-bold leading-none tracking-tight mt-[0.06em]"
        >
          {el.symbol}
        </m.span>
      </button>

      {/* Tooltip nhỏ hiện khi rê chuột, focus bàn phím, hoặc vừa bấm trên mobile */}
      <span
        role="status"
        aria-live="polite"
        className={`pointer-events-none absolute -top-10 left-1/2 -translate-x-1/2 z-20 px-2.5 py-1 rounded-lg bg-ink text-white text-xs font-sans font-medium tracking-normal leading-snug whitespace-nowrap shadow-sm transition-opacity duration-150 ${
          showTip ? "opacity-100" : "opacity-0 group-hover:opacity-100 group-focus-within:opacity-100"
        }`}
      >
        {el.name} · {el.moleculeShort}{" "}
        <span className="text-white/70">· Bấm đổi</span>
        <span
          aria-hidden="true"
          className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-ink"
        />
      </span>
    </span>
  );
}
