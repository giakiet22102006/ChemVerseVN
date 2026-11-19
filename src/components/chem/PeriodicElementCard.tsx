"use client";

import React from "react";
import { ElementCard } from "./ElementCard";

export interface PeriodicElementCardProps {
  atomicNumber: number;
  elementSymbol: string;
  atomicMass: string;
  title: string;
  grade: number;
  textbookSeries: string;
  topicCode?: string;
  chapterIndex?: number;
  colorAccent?: string;
  iupacTerms?: Array<{ symbol: string; oldName?: string; iupacName: string }>;
  href?: string;
}

export function PeriodicElementCard({
  atomicNumber,
  elementSymbol,
  atomicMass,
  title,
  grade,
  textbookSeries,
  topicCode,
  chapterIndex,
  colorAccent = "#00F5D4",
  iupacTerms = [],
  href = "#",
}: PeriodicElementCardProps) {
  return (
    <ElementCard
      atomicNumber={atomicNumber}
      symbol={elementSymbol}
      name={title}
      atomicMass={atomicMass}
      grade={grade}
      textbookSeries={textbookSeries}
      topicCode={topicCode}
      chapterIndex={chapterIndex}
      colorAccent={colorAccent}
      iupacTerms={iupacTerms}
      href={href}
      size="md"
    />
  );
}
