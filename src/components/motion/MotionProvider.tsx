"use client";

import React, { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { LazyMotion, MotionConfig } from "framer-motion";

const loadMotionFeatures = () =>
  import("./motion-features").then((mod) => mod.default);

export function MotionProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [inActiveExam, setInActiveExam] = useState(false);

  useEffect(() => {
    const syncFromDom = () => {
      setInActiveExam(document.body.dataset.inActiveExam === "true");
    };
    syncFromDom();

    const handleExamState = (event: Event) => {
      const custom = event as CustomEvent<{ inActiveExam?: boolean }>;
      if (typeof custom.detail?.inActiveExam === "boolean") {
        setInActiveExam(custom.detail.inActiveExam);
      } else {
        syncFromDom();
      }
    };

    window.addEventListener("chemverse:exam-state", handleExamState);
    return () =>
      window.removeEventListener("chemverse:exam-state", handleExamState);
  }, []);

  useEffect(() => {
    if (!pathname?.startsWith("/student/exam")) {
      setInActiveExam(false);
    } else if (typeof document !== "undefined") {
      setInActiveExam(document.body.dataset.inActiveExam === "true");
    }
  }, [pathname]);

  return (
    <LazyMotion features={loadMotionFeatures} strict>
      <MotionConfig reducedMotion={inActiveExam ? "always" : "user"}>
        {children}
      </MotionConfig>
    </LazyMotion>
  );
}
