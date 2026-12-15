"use client";

import React, { useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { m, useReducedMotion } from "framer-motion";
import { ArrowRight, Move3d } from "lucide-react";
import { HERO_SHOWCASE_ITEMS, type FormulaToken } from "./hero-molecules";
import { useHeroShowcaseOptional } from "./HeroShowcaseProvider";
import { HeroMoleculeFallbackSvg } from "./HeroMoleculeFallbackSvg";

const HeroMoleculeCanvas = dynamic(
  () => import("./HeroMoleculeCanvas").then((mod) => mod.HeroMoleculeCanvas),
  { ssr: false },
);

function FormulaDisplay({ tokens }: { tokens: readonly FormulaToken[] }) {
  return (
    <span className="font-semibold text-ink tabular-nums">
      {tokens.map((tok, i) => {
        if (tok.sub) return <sub key={i} className="text-[0.72em] leading-none">{tok.text}</sub>;
        if (tok.sup) return <sup key={i} className="text-[0.72em] leading-none">{tok.text}</sup>;
        return <React.Fragment key={i}>{tok.text}</React.Fragment>;
      })}
    </span>
  );
}

/**
 * Sân khấu phân tử 3D nền sáng theo phong cách Vibrant Lab Studio:
 * - Đồng bộ 2 chiều với ô nguyên tố [6 C] qua HeroShowcaseProvider
 * - Tự lùi về SVG 2D tĩnh khi prefers-reduced-motion hoặc WebGL không khả dụng
 */
export function HeroMoleculeStage() {
  const showcase = useHeroShowcaseOptional();
  const [localIndex, setLocalIndex] = useState(0);
  const [webglFailed, setWebglFailed] = useState(false);
  const [canvasReady, setCanvasReady] = useState(false);
  // Tạm hoãn khởi tạo WebGL Three.js trong lúc BrandSplash đang diễn để tránh biên dịch shader GLSL
  // tranh main-thread/GPU làm khựng hoạt ảnh màn chào; ngay khi vén màn xong thì bật 3D mượt mà.
  const [deferForSplash, setDeferForSplash] = useState(true);
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    const syncSplashState = () => {
      const ds = document.documentElement.dataset;
      const active =
        ds.brandSplash === "pending" || ds.brandSplashActive === "true";
      setDeferForSplash(active);
    };

    syncSplashState();

    const handleSplashEvent = (event: Event) => {
      const custom = event as CustomEvent<{ active?: boolean }>;
      if (typeof custom.detail?.active === "boolean") {
        setDeferForSplash(custom.detail.active);
      } else {
        syncSplashState();
      }
    };

    window.addEventListener("chemverse:splash-state", handleSplashEvent);
    return () => {
      window.removeEventListener("chemverse:splash-state", handleSplashEvent);
    };
  }, []);

  const activeIndex = showcase ? showcase.activeIndex : localIndex;
  const activeItem = HERO_SHOWCASE_ITEMS[activeIndex] ?? HERO_SHOWCASE_ITEMS[0];

  const handleSelect = (index: number) => {
    if (showcase) {
      showcase.setActiveIndex(index);
    } else {
      setLocalIndex(index);
    }
  };

  const handleContextLost = useCallback(() => {
    setWebglFailed(true);
    setCanvasReady(false);
  }, []);

  const handleCanvasReady = useCallback(() => {
    setCanvasReady(true);
  }, []);

  const showStaticFallback = Boolean(prefersReducedMotion) || webglFailed;

  return (
    <div className="relative flex flex-col w-full">
      {/* Khung sân khấu sáng cố định chiều cao (CLS = 0), lưới chấm mờ dần ra mép */}
      <div className="relative w-full min-h-[300px] sm:min-h-[360px] lg:min-h-[430px] flex items-center justify-center overflow-hidden rounded-3xl">
        {/* Lưới chấm phòng lab tinh tế, mờ dần ở viền — không đóng hộp đen */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage: "radial-gradient(var(--color-line-strong) 1.15px, transparent 1.15px)",
            backgroundSize: "20px 20px",
            maskImage: "radial-gradient(ellipse 72% 72% at 50% 48%, #000 35%, transparent 100%)",
            WebkitMaskImage:
              "radial-gradient(ellipse 72% 72% at 50% 48%, #000 35%, transparent 100%)",
            opacity: 0.72,
          }}
        />

        {/* Nhãn chương trình lớp ở góc trên trái */}
        <div className="pointer-events-none absolute top-3 left-3 z-10 inline-flex items-center gap-1.5 rounded-full bg-surface/90 backdrop-blur-xs border border-line px-3 py-1 text-xs font-medium text-ink-secondary shadow-2xs">
          <span
            aria-hidden="true"
            className="w-2 h-2 rounded-full shrink-0"
            style={{ backgroundColor: activeItem.accentHex }}
          />
          <span>{activeItem.gradeLabel}</span>
        </div>

        {/* Vùng hiển thị 3D WebGL hoặc SVG tĩnh (hiển thị SVG ngay ở SSR & lúc đang tải chunk 3D để CLS = 0) */}
        <div className="relative z-0 w-full h-[300px] sm:h-[360px] lg:h-[430px]">
          {(showStaticFallback || !canvasReady) && (
            <div className="absolute inset-0 flex items-center justify-center p-4">
              <HeroMoleculeFallbackSvg item={activeItem} className="max-w-[380px]" />
            </div>
          )}
          {!showStaticFallback && !deferForSplash && (
            <HeroMoleculeCanvas
              item={activeItem}
              onContextLost={handleContextLost}
              onReady={handleCanvasReady}
              className={canvasReady ? "opacity-100 transition-opacity duration-200" : "opacity-0"}
            />
          )}
        </div>
      </div>

      {/* Thanh HUD gọn phía dưới sân khấu */}
      <div className="mt-3 rounded-2xl border border-line bg-surface/95 px-3.5 py-3 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
          <m.div
            key={activeItem.id}
            initial={prefersReducedMotion ? false : { opacity: 0.4, y: 3 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2 }}
            className="min-w-0 flex-1"
          >
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 text-sm">
              <span
                aria-hidden="true"
                className="inline-block w-2.5 h-2.5 rounded-full shrink-0 translate-y-[0.5px]"
                style={{ backgroundColor: activeItem.accentHex }}
              />
              <span className="font-semibold text-ink">{activeItem.moleculeName}</span>
              <span className="text-ink-muted" aria-hidden="true">·</span>
              <FormulaDisplay tokens={activeItem.formulaTokens} />
            </div>
            <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-ink-secondary">
              <span>{activeItem.geometryHint}</span>
              {!showStaticFallback && (
                <>
                  <span className="text-line-strong" aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 text-ink-muted">
                    <Move3d aria-hidden="true" className="w-3.5 h-3.5" />
                    Kéo xoay 360°
                  </span>
                </>
              )}
            </div>
          </m.div>

          <Link
            href="/student/molecular-3d"
            className="inline-flex items-center gap-1 text-xs font-semibold text-accent hover:text-accent-hover transition-colors whitespace-nowrap shrink-0"
          >
            Mở xưởng 3D
            <ArrowRight aria-hidden="true" className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* Bộ chọn nhanh 5 nguyên tố đồng bộ với ô [6 C] */}
        <div
          role="group"
          aria-label="Chọn nhanh nguyên tố và phân tử 3D"
          className="mt-2.5 pt-2.5 border-t border-line flex items-center justify-between gap-1.5"
        >
          <div className="flex items-center gap-1.5 flex-wrap">
            {HERO_SHOWCASE_ITEMS.map((item, idx) => {
              const selected = idx === activeIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelect(idx)}
                  aria-pressed={selected}
                  aria-label={`${item.name} (${item.symbol}) — ${item.moleculeName}`}
                  className={`inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg text-xs font-semibold cursor-pointer transition-[background-color,color,border-color] duration-150 ${
                    selected
                      ? "bg-subtle text-ink border border-line-strong"
                      : "bg-transparent text-ink-secondary border border-transparent hover:bg-subtle/70 hover:text-ink"
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: item.accentHex }}
                  />
                  <span className="tabular-nums text-[10px] text-ink-muted font-medium">
                    {item.z}
                  </span>
                  <span>{item.symbol}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
