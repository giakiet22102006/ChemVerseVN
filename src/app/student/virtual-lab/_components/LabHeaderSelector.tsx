"use client";

import React from "react";
import { Atom, Droplets, FlaskConical, Layers, TestTube, Zap } from "lucide-react";
import type { LabCategory, LabExperiment } from "../_data/types";

interface LabHeaderSelectorProps {
  totalExperiments: number;
  selectedExperiment: LabExperiment;
  activeCategory: LabCategory;
  filteredExperiments: LabExperiment[];
  onSelectCategory: (cat: LabCategory) => void;
  onSelectExperiment: (expId: string) => void;
}

export function LabHeaderSelector({
  totalExperiments,
  selectedExperiment,
  activeCategory,
  filteredExperiments,
  onSelectCategory,
  onSelectExperiment,
}: LabHeaderSelectorProps) {
  const categories: Array<{
    key: LabCategory;
    label: string;
    icon: React.ReactNode;
  }> = [
    { key: "all", label: `Tất cả (${totalExperiments})`, icon: <Layers className="w-4 h-4 shrink-0" /> },
    { key: "inorganic", label: "Vô cơ & đồ thị (7)", icon: <FlaskConical className="w-4 h-4 shrink-0" /> },
    { key: "titration", label: "Chuẩn độ Acid - Base & pH", icon: <Droplets className="w-4 h-4 shrink-0" /> },
    { key: "organic", label: "Hóa học hữu cơ (4)", icon: <Atom className="w-4 h-4 shrink-0" /> },
    { key: "electrochem", label: "Pin điện & điện phân (2)", icon: <Zap className="w-4 h-4 shrink-0" /> },
  ];

  return (
    <section className="surface-card rounded-3xl p-6 sm:p-8 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-ink">
              Phòng thí nghiệm hóa học ảo tương tác
            </h1>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-copper-soft text-copper-ink border border-copper/25 tabular-nums">
              <FlaskConical className="w-3.5 h-3.5 shrink-0" />
              <span>GDPT 2018 · {totalExperiments} thí nghiệm</span>
            </span>
          </div>
          <p className="text-sm text-ink-secondary max-w-3xl leading-relaxed">
            Thực hành trực quan các thí nghiệm trọng tâm THPT: phản ứng kết tủa kèm đồ thị, chuẩn độ Acid - Base với bước nhảy pH, phản ứng tráng bạc, màu Biuret, hồ tinh bột, nước Bromine và pin điện hóa Galvani.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="px-3.5 py-2 rounded-xl bg-subtle border border-line text-xs sm:text-sm text-ink-secondary font-medium">
            Đang chọn:{" "}
            <strong className="text-accent-ink font-semibold">{selectedExperiment.shortName}</strong>
          </span>
        </div>
      </div>

      {/* Category Tabs */}
      <div
        role="tablist"
        aria-label="Lọc nhóm thí nghiệm"
        className="flex flex-wrap gap-1.5 pt-3 border-t border-line"
      >
        {categories.map((cat) => {
          const active = activeCategory === cat.key;
          return (
            <button
              key={cat.key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onSelectCategory(cat.key)}
              className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors flex items-center gap-1.5 cursor-pointer tabular-nums ${
                active
                  ? "bg-accent text-white"
                  : "bg-subtle text-ink-secondary hover:text-ink hover:bg-line/70 border border-line"
              }`}
            >
              {cat.icon}
              <span>{cat.label}</span>
            </button>
          );
        })}
      </div>

      {/* Experiment Selector Chips */}
      <div className="flex flex-wrap gap-2">
        {filteredExperiments.map((exp) => {
          const active = selectedExperiment.id === exp.id;
          return (
            <button
              key={exp.id}
              type="button"
              onClick={() => onSelectExperiment(exp.id)}
              className={`px-3 py-2 rounded-xl text-xs font-semibold transition-colors flex items-center gap-2 cursor-pointer border ${
                active
                  ? "bg-accent-soft border-accent text-accent-ink"
                  : "bg-surface text-ink-secondary hover:text-ink border-line hover:border-line-strong"
              }`}
            >
              <TestTube className="w-3.5 h-3.5 shrink-0" />
              <span>{exp.shortName}</span>
              <span className="text-[11px] px-1.5 py-0.5 whitespace-nowrap shrink-0 rounded-md bg-subtle text-ink-muted border border-line tabular-nums">
                Lớp {exp.grade}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
