"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, ChevronLeft, Search, X } from "lucide-react";
import { CATEGORY_LABELS } from "@/lib/chem-data/elements";

export type DisplayProperty = "mass" | "electronegativity" | "config";

interface PeriodicFilterHeaderProps {
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  displayProperty: DisplayProperty;
  setDisplayProperty: (p: DisplayProperty) => void;
  selectedState: string;
  setSelectedState: (s: string) => void;
  selectedCategory: string;
  setSelectedCategory: (c: string) => void;
}

export function PeriodicFilterHeader({
  searchQuery,
  setSearchQuery,
  displayProperty,
  setDisplayProperty,
  selectedState,
  setSelectedState,
  selectedCategory,
  setSelectedCategory,
}: PeriodicFilterHeaderProps) {
  return (
    <div className="border-b border-line bg-surface pt-5 pb-4">
      <div className="max-w-7xl mx-auto px-4 py-2 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            href="/"
            className="p-2.5 shrink-0 rounded-xl bg-subtle hover:bg-line/70 border border-line text-ink-secondary hover:text-ink transition-colors"
            title="Quay lại trang chủ"
          >
            <ChevronLeft className="w-5 h-5 shrink-0" />
          </Link>
          <div className="min-w-0">
            <h1 className="font-display text-xl sm:text-2xl font-bold text-ink flex flex-wrap items-center gap-2.5">
              <span>Bảng tuần hoàn các nguyên tố hóa học</span>
              <span className="font-sans text-xs px-3 py-1 rounded-full bg-accent-soft text-accent-ink border border-accent/20 font-semibold whitespace-nowrap tabular-nums">
                GDPT 2018 · 118 nguyên tố
              </span>
            </h1>
            <p className="text-sm text-ink-secondary mt-1">
              Danh pháp IUPAC mới, phát âm tiếng Anh chuẩn Web Speech API và phản ứng đặc trưng THPT.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Link
            href="/tools/chem-reference"
            className="btn-secondary text-sm py-2 px-4 min-h-10"
          >
            <span>Bảng tính tan &amp; dãy điện hóa</span>
            <ArrowRight className="w-4 h-4 shrink-0" />
          </Link>
        </div>
      </div>

      {/* Search & Filter Controls — bố cục wrap thoáng, không cắt placeholder hoặc nút cuối */}
      <div className="max-w-7xl mx-auto px-4 pt-3 pb-3 flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative w-full md:flex-1 md:min-w-[300px] lg:max-w-lg">
            <Search className="w-4 h-4 text-ink-muted shrink-0 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm ký hiệu (Na, Fe), tên IUPAC, tiếng Việt hoặc số Z..."
              aria-label="Tìm kiếm nguyên tố hóa học"
              className="w-full pl-10 pr-9 py-2.5 rounded-xl bg-surface border border-line-strong text-ink placeholder:text-ink-muted focus:outline-none focus:border-accent text-sm"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Xóa từ khóa tìm kiếm"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink transition-colors cursor-pointer"
              >
                <X className="w-4 h-4 shrink-0" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Chọn thông số hiển thị */}
            <div
              role="tablist"
              aria-label="Thông số hiển thị trên ô nguyên tố"
              className="inline-flex flex-wrap items-center gap-1 bg-subtle p-1 rounded-xl border border-line text-xs sm:text-sm"
            >
              <span className="text-ink-muted px-2 font-medium whitespace-nowrap">Hiển thị:</span>
              {(
                [
                  { key: "mass", label: "Khối lượng (Ar)" },
                  { key: "electronegativity", label: "Độ âm điện (χ)" },
                  { key: "config", label: "Cấu hình e" },
                ] as const
              ).map((item) => {
                const active = displayProperty === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setDisplayProperty(item.key)}
                    className={`px-3 py-1.5 rounded-lg transition-colors font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? "bg-surface text-accent-ink border border-line shadow-sm font-semibold"
                        : "border border-transparent text-ink-secondary hover:text-ink"
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>

            {/* Lọc trạng thái thể */}
            <div
              role="tablist"
              aria-label="Lọc theo trạng thái vật lý"
              className="inline-flex flex-wrap items-center gap-1 bg-subtle p-1 rounded-xl border border-line text-xs sm:text-sm"
            >
              {(
                [
                  { key: "all", label: "Tất cả thể" },
                  { key: "solid", label: "Rắn" },
                  { key: "liquid", label: "Lỏng (Br, Hg)" },
                  { key: "gas", label: "Khí" },
                ] as const
              ).map((item) => {
                const active = selectedState === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setSelectedState(item.key)}
                    className={`px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? "bg-surface text-accent-ink border border-line shadow-sm font-semibold"
                        : "border border-transparent text-ink-secondary hover:text-ink font-medium"
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Category Legend Bar */}
      <div className="max-w-7xl mx-auto px-4 pt-1 pb-1 flex lg:flex-wrap items-center gap-2 overflow-x-auto lg:overflow-x-visible text-xs font-medium scrollbar-none [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <button
          type="button"
          onClick={() => setSelectedCategory("all")}
          className={`px-3.5 py-1.5 rounded-full whitespace-nowrap shrink-0 transition-colors cursor-pointer border font-semibold tabular-nums ${
            selectedCategory === "all"
              ? "bg-accent text-white border-accent"
              : "bg-surface text-ink-secondary border-line-strong hover:bg-subtle hover:text-ink"
          }`}
        >
          Tất cả 118 nguyên tố
        </button>
        {Object.entries(CATEGORY_LABELS).map(([catKey, info]) => {
          const isSelected = selectedCategory === catKey;
          return (
            <button
              key={catKey}
              type="button"
              onClick={() => setSelectedCategory(isSelected ? "all" : catKey)}
              className={`px-3 py-1.5 rounded-full whitespace-nowrap shrink-0 transition-colors cursor-pointer border flex items-center gap-2 ${
                isSelected
                  ? `${info.bg} ${info.border} font-semibold`
                  : "bg-surface text-ink-secondary border-line hover:bg-subtle hover:text-ink font-medium"
              }`}
              style={isSelected ? { color: info.color } : undefined}
            >
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: info.color }}
              />
              <span>{info.name}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
