"use client";

import React, { createContext, useCallback, useContext, useMemo, useState } from "react";
import { HERO_SHOWCASE_ITEMS, type HeroShowcaseItem } from "./hero-molecules";

export interface HeroShowcaseContextValue {
  activeIndex: number;
  setActiveIndex: (index: number) => void;
  cycleNext: () => void;
  activeItem: HeroShowcaseItem;
}

const HeroShowcaseContext = createContext<HeroShowcaseContextValue | null>(null);

interface HeroShowcaseProviderProps {
  children: React.ReactNode;
  initialIndex?: number;
}

/** Đồng bộ nguyên tố đang chọn giữa ô [6 C] trong tiêu đề Hero và sân khấu phân tử 3D. */
export function HeroShowcaseProvider({
  children,
  initialIndex = 0,
}: HeroShowcaseProviderProps) {
  const safeInitial =
    initialIndex >= 0 && initialIndex < HERO_SHOWCASE_ITEMS.length ? initialIndex : 0;
  const [activeIndex, setActiveIndexState] = useState<number>(safeInitial);

  const setActiveIndex = useCallback((index: number) => {
    const total = HERO_SHOWCASE_ITEMS.length;
    const normalized = ((index % total) + total) % total;
    setActiveIndexState(normalized);
  }, []);

  const cycleNext = useCallback(() => {
    setActiveIndexState((prev) => (prev + 1) % HERO_SHOWCASE_ITEMS.length);
  }, []);

  const value = useMemo<HeroShowcaseContextValue>(
    () => ({
      activeIndex,
      setActiveIndex,
      cycleNext,
      activeItem: HERO_SHOWCASE_ITEMS[activeIndex],
    }),
    [activeIndex, setActiveIndex, cycleNext],
  );

  return (
    <HeroShowcaseContext.Provider value={value}>
      {children}
    </HeroShowcaseContext.Provider>
  );
}

/** Trả về context đồng bộ nếu nằm trong HeroShowcaseProvider, hoặc null khi dùng độc lập. */
export function useHeroShowcaseOptional(): HeroShowcaseContextValue | null {
  return useContext(HeroShowcaseContext);
}
