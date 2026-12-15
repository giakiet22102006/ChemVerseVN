"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { m } from "framer-motion";
import { ENTER_TRANSITION } from "@/components/motion/motion-tokens";

export default function Template({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  if (pathname?.startsWith("/student/exam/")) {
    return <div className="min-h-full">{children}</div>;
  }

  return (
    <m.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={ENTER_TRANSITION}
      className="min-h-full"
    >
      {children}
    </m.div>
  );
}
