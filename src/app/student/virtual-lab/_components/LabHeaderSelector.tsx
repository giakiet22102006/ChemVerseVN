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
  return (
    <section className="lab-glass-card rounded-3xl p-6 sm:p-8 border border-emerald-500/35 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1.5">
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-mono font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/40">
            <FlaskConical className="w-3.5 h-3.5" />
            INTERACTIVE CHEMICAL VIRTUAL LAB • GDPT 2018 ({totalExperiments} THÍ NGHIỆM)
          </span>
          <h1 className="text-2xl sm:text-3xl font-black text-white">
            Phòng Thí Nghiệm Hóa Học Ảo Tương Tác
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 max-w-3xl">
            Mô phỏng chân thực và đầy đủ toàn bộ các thí nghiệm trọng tâm THPT: Phản ứng kết tủa &amp; đồ thị,
            chuẩn độ Acid - Base bước nhảy pH, phản ứng tráng bạc, phản ứng màu Biuret, hồ tinh bột,
            làm mất màu nước Bromine và Pin điện hóa Galvani.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-slate-300 font-bold">
            Đang chọn: <span className="text-[#00F5D4]">{selectedExperiment.shortName}</span>
          </span>
        </div>
      </div>

      {/* Category Tabs */}
      <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-800">
        <button
          type="button"
          onClick={() => onSelectCategory("all")}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
            activeCategory === "all"
              ? "bg-[#00F5D4] text-slate-950 shadow-md shadow-[#00F5D4]/20"
              : "bg-slate-900 text-slate-400 hover:text-white border border-slate-800"
          }`}
        >
          <Layers className="w-3.5 h-3.5" />
          <span>Tất cả ({totalExperiments})</span>
        </button>

        <button
          type="button"
          onClick={() => onSelectCategory("inorganic")}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
            activeCategory === "inorganic"
              ? "bg-[#00F5D4] text-slate-950 shadow-md shadow-[#00F5D4]/20"
              : "bg-slate-900 text-slate-400 hover:text-white border border-slate-800"
          }`}
        >
          <FlaskConical className="w-3.5 h-3.5" />
          <span>Vô cơ &amp; Đồ thị (7)</span>
        </button>

        <button
          type="button"
          onClick={() => onSelectCategory("titration")}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
            activeCategory === "titration"
              ? "bg-pink-500 text-white shadow-md shadow-pink-500/20"
              : "bg-slate-900 text-slate-400 hover:text-white border border-slate-800"
          }`}
        >
          <Droplets className="w-3.5 h-3.5" />
          <span>Chuẩn độ Acid - Base &amp; pH</span>
        </button>

        <button
          type="button"
          onClick={() => onSelectCategory("organic")}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
            activeCategory === "organic"
              ? "bg-purple-500 text-white shadow-md shadow-purple-500/20"
              : "bg-slate-900 text-slate-400 hover:text-white border border-slate-800"
          }`}
        >
          <Atom className="w-3.5 h-3.5" />
          <span>Hóa học Hữu cơ (4)</span>
        </button>

        <button
          type="button"
          onClick={() => onSelectCategory("electrochem")}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
            activeCategory === "electrochem"
              ? "bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20"
              : "bg-slate-900 text-slate-400 hover:text-white border border-slate-800"
          }`}
        >
          <Zap className="w-3.5 h-3.5" />
          <span>Pin điện &amp; Điện phân (2)</span>
        </button>
      </div>

      {/* Experiment Selector Chips */}
      <div className="flex flex-wrap gap-2 pt-2">
        {filteredExperiments.map((exp) => (
          <button
            key={exp.id}
            type="button"
            onClick={() => onSelectExperiment(exp.id)}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
              selectedExperiment.id === exp.id
                ? "bg-emerald-500/20 border-emerald-500 text-emerald-300 shadow-md shadow-emerald-500/20"
                : "bg-slate-900/90 text-slate-400 hover:text-slate-200 border border-slate-800"
            }`}
          >
            <TestTube className="w-3.5 h-3.5 shrink-0" />
            <span>{exp.shortName}</span>
            <span className="text-[10px] px-1.5 py-0.5 whitespace-nowrap shrink-0 rounded bg-slate-800 text-slate-400">
              Lớp {exp.grade}
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}
