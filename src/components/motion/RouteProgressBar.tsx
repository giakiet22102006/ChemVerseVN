"use client";

import React, { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";

type ProgressPhase = "idle" | "loading" | "completing";

function RouteProgressBarInner() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const searchKey = searchParams?.toString() ?? "";

  const [phase, setPhase] = useState<ProgressPhase>("idle");
  const [scale, setScale] = useState(0);
  const [opacity, setOpacity] = useState(0);
  const [inActiveExam, setInActiveExam] = useState(false);

  const phaseRef = useRef<ProgressPhase>("idle");
  const safetyTimerRef = useRef<number | null>(null);
  const fadeTimerRef = useRef<number | null>(null);
  const resetTimerRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);

  const clearTimers = useCallback(() => {
    if (safetyTimerRef.current !== null) {
      window.clearTimeout(safetyTimerRef.current);
      safetyTimerRef.current = null;
    }
    if (fadeTimerRef.current !== null) {
      window.clearTimeout(fadeTimerRef.current);
      fadeTimerRef.current = null;
    }
    if (resetTimerRef.current !== null) {
      window.clearTimeout(resetTimerRef.current);
      resetTimerRef.current = null;
    }
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  const resetImmediately = useCallback(() => {
    clearTimers();
    phaseRef.current = "idle";
    setPhase("idle");
    setScale(0);
    setOpacity(0);
  }, [clearTimers]);

  const finishProgress = useCallback(() => {
    if (phaseRef.current !== "loading") return;
    clearTimers();
    phaseRef.current = "completing";
    setPhase("completing");
    setScale(1);

    fadeTimerRef.current = window.setTimeout(() => {
      setOpacity(0);
      resetTimerRef.current = window.setTimeout(() => {
        phaseRef.current = "idle";
        setPhase("idle");
        setScale(0);
      }, 220);
    }, 180);
  }, [clearTimers]);

  const startProgress = useCallback(() => {
    if (document.body.dataset.inActiveExam === "true") return;
    clearTimers();
    phaseRef.current = "loading";
    setPhase("loading");
    setOpacity(1);
    setScale(0.12);

    rafRef.current = window.requestAnimationFrame(() => {
      rafRef.current = window.requestAnimationFrame(() => {
        if (phaseRef.current === "loading") {
          setScale(0.82);
        }
      });
    });

    safetyTimerRef.current = window.setTimeout(() => {
      finishProgress();
    }, 4000);
  }, [clearTimers, finishProgress]);

  useEffect(() => {
    const syncExamState = () => {
      const active = document.body.dataset.inActiveExam === "true";
      setInActiveExam(active);
      if (active) resetImmediately();
    };
    syncExamState();

    const handleExamState = (event: Event) => {
      const custom = event as CustomEvent<{ inActiveExam?: boolean }>;
      const active =
        typeof custom.detail?.inActiveExam === "boolean"
          ? custom.detail.inActiveExam
          : document.body.dataset.inActiveExam === "true";
      setInActiveExam(active);
      if (active) resetImmediately();
    };

    window.addEventListener("chemverse:exam-state", handleExamState);
    return () =>
      window.removeEventListener("chemverse:exam-state", handleExamState);
  }, [resetImmediately]);

  useEffect(() => {
    finishProgress();
  }, [pathname, searchKey, finishProgress]);

  useEffect(() => {
    const handleClickCapture = (event: MouseEvent) => {
      if (event.defaultPrevented) return;
      if (event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
        return;
      }
      if (document.body.dataset.inActiveExam === "true") return;

      const target = event.target as HTMLElement | null;
      const anchor = target?.closest("a[href]") as HTMLAnchorElement | null;
      if (!anchor) return;

      const rawHref = anchor.getAttribute("href");
      if (!rawHref || rawHref.startsWith("#")) return;
      if (anchor.hasAttribute("download")) return;
      const targetAttr = anchor.getAttribute("target");
      if (targetAttr && targetAttr !== "_self") return;

      let url: URL;
      try {
        url = new URL(anchor.href, window.location.href);
      } catch {
        return;
      }

      if (url.origin !== window.location.origin) return;

      const currentDest = window.location.pathname + window.location.search;
      const nextDest = url.pathname + url.search;
      if (nextDest === currentDest) return;

      startProgress();
    };

    document.addEventListener("click", handleClickCapture, true);
    return () => {
      document.removeEventListener("click", handleClickCapture, true);
      clearTimers();
    };
  }, [startProgress, clearTimers]);

  if (inActiveExam || (phase === "idle" && opacity === 0)) {
    return null;
  }

  const transformTransition =
    phase === "loading"
      ? "transform 2200ms cubic-bezier(0.22, 1, 0.36, 1), opacity 180ms ease-out"
      : "transform 180ms cubic-bezier(0.22, 1, 0.36, 1), opacity 220ms ease-out";

  return (
    <div
      aria-hidden="true"
      className="fixed top-0 inset-x-0 z-50 h-[2.5px] pointer-events-none no-print"
    >
      <div
        className="h-full w-full origin-left bg-accent will-change-transform"
        style={{
          transform: `scaleX(${scale})`,
          opacity,
          transition: transformTransition,
        }}
      />
    </div>
  );
}

export function RouteProgressBar() {
  return (
    <Suspense fallback={null}>
      <RouteProgressBarInner />
    </Suspense>
  );
}
