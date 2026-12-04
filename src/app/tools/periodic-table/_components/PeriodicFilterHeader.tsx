"use client";

import React from "react";
import Link from "next/link";
import { ChevronLeft, Search, X } from "lucide-react";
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
    <div className="border-b border-slate-800/80 bg-slate-950/90 backdrop-blur-md pt-5 pb-3">
      <div className="max-w-7xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="p-2.5 shrink-0 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-white transition"
            title="Quay lại trang chủ"
          >
            <ChevronLeft className="w-5 h-5 shrink-0" />
          </Link>
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-white flex flex-wrap items-center gap-2.5">
              <span>Bảng Tuần Hoàn Các Nguyên Tố Hóa Học</span>
              <span className="text-xs px-3 py-1 rounded-full bg-[#00F5D4]/15 text-[#00F5D4] border border-[#00F5D4]/40 font-bold tracking-wide whitespace-nowrap">
                GDPT 2018 • 118 NGUYÊN TỐ
              </span>
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 mt-1">
              Chuẩn hóa Danh pháp IUPAC mới, tích hợp phát âm tiếng Anh chuẩn Web Speech API &amp; Phản ứng đặc trưng THPT.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/tools/chem-reference"
            className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-slate-200 hover:text-[#00F5D4] transition whitespace-nowrap"
          >
            Xem Bảng Tính Tan &amp; Dãy Điện Hóa →
          </Link>
        </div>
      </div>

      {/* Search & Filter Controls */}
      <div className="max-w-7xl mx-auto px-4 pt-2 pb-3 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="relative flex-1 min-w-[260px] max-w-md">
          <Search className="w-4 h-4 text-slate-400 shrink-0 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tìm theo ký hiệu (Na, Fe), IUPAC (Sodium), tiếng Việt (Natri) hoặc số Z..."
            className="w-full pl-10 pr-9 py-2.5 rounded-xl bg-slate-900/90 border border-slate-700/80 text-white placeholder-slate-400 focus:outline-none focus:border-[#00F5D4] text-xs sm:text-sm font-medium"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4 shrink-0" />
            </button>
          )}
        </div>

        {/* Chọn thông số hiển thị */}
        <div className="flex flex-wrap items-center gap-1.5 bg-slate-900/90 p-1.5 rounded-xl border border-slate-800 text-xs">
          <span className="text-slate-400 px-2 font-medium whitespace-nowrap">Hiển thị ô:</span>
          {(
            [
              { key: "mass", label: "Khối lượng (Ar)" },
              { key: "electronegativity", label: "Độ âm điện (χ)" },
              { key: "config", label: "Cấu hình e" },
            ] as const
          ).map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setDisplayProperty(item.key)}
              className={`px-3 py-1.5 rounded-lg transition font-semibold whitespace-nowrap cursor-pointer ${
                displayProperty === item.key
                  ? "bg-[#00F5D4]/20 text-[#00F5D4] border border-[#00F5D4]/40"
                  : "border border-transparent text-slate-300 hover:text-white"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* Lọc Trạng thái */}
        <div className="flex flex-wrap items-center gap-1.5 bg-slate-900/90 p-1.5 rounded-xl border border-slate-800 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setSelectedState("all")}
            className={`px-3 py-1.5 rounded-lg transition whitespace-nowrap cursor-pointer ${
              selectedState === "all"
                ? "bg-slate-800 text-white border border-slate-700"
                : "border border-transparent text-slate-400 hover:text-slate-200"
            }`}
          >
            Tất cả thể
          </button>
          <button
            type="button"
            onClick={() => setSelectedState("solid")}
            className={`px-3 py-1.5 rounded-lg transition whitespace-nowrap cursor-pointer ${
              selectedState === "solid"
                ? "bg-slate-800 text-white border border-slate-700"
                : "border border-transparent text-slate-400 hover:text-slate-200"
            }`}
          >
            Rắn
          </button>
          <button
            type="button"
            onClick={() => setSelectedState("liquid")}
            className={`px-3 py-1.5 rounded-lg transition whitespace-nowrap cursor-pointer ${
              selectedState === "liquid"
                ? "bg-cyan-500/20 text-[#00F5D4] border border-cyan-500/40"
                : "border border-transparent text-slate-400 hover:text-slate-200"
            }`}
          >
            Lỏng (Br, Hg)
          </button>
          <button
            type="button"
            onClick={() => setSelectedState("gas")}
            className={`px-3 py-1.5 rounded-lg transition whitespace-nowrap cursor-pointer ${
              selectedState === "gas"
                ? "bg-purple-500/20 text-purple-300 border border-purple-500/40"
                : "border border-transparent text-slate-400 hover:text-slate-200"
            }`}
          >
            Khí
          </button>
        </div>
      </div>

      {/* Category Legend Bar */}
      <div className="max-w-7xl mx-auto px-4 pb-2 flex lg:flex-wrap items-center gap-2 overflow-x-auto lg:overflow-x-visible text-xs font-medium scrollbar-none [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <button
          type="button"
          onClick={() => setSelectedCategory("all")}
          className={`px-3.5 py-1.5 rounded-full whitespace-nowrap transition cursor-pointer border font-semibold ${
            selectedCategory === "all"
              ? "bg-[#00F5D4] text-slate-950 border-[#00F5D4] shadow-md shadow-[#00F5D4]/20"
              : "bg-slate-900/80 text-slate-300 border-slate-800 hover:border-slate-600"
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
              className={`px-3.5 py-1.5 rounded-full whitespace-nowrap transition cursor-pointer border flex items-center gap-2 font-medium ${
                isSelected
                  ? "text-white font-bold"
                  : "bg-slate-900/80 text-slate-300 border-slate-800 hover:border-slate-700"
              }`}
              style={{
                backgroundColor: isSelected ? `${info.color}35` : undefined,
                borderColor: isSelected ? info.color : undefined,
              }}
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
