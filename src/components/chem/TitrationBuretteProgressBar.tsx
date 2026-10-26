"use client";

import React from "react";
import { TitrationProgressBar } from "./TitrationProgressBar";

export interface TitrationBuretteProgressBarProps {
  answeredCount: number;
  totalQuestions?: number;
}

export function TitrationBuretteProgressBar({
  answeredCount,
  totalQuestions = 28,
}: TitrationBuretteProgressBarProps) {
  return (
    <TitrationProgressBar
      answeredCount={answeredCount}
      totalQuestions={totalQuestions}
      variant="combined"
    />
  );
}
