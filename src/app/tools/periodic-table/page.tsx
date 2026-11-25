"use client";

import React, { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import {
  Atom,
  ChevronLeft,
  Flame,
  Info,
  Layers,
  Search,
  Sparkles,
  Volume2,
  X,
  Zap,
} from "lucide-react";
import {
  ALL_118_ELEMENTS,
  CATEGORY_LABELS,
  ChemicalElement,
} from "@/lib/chem-data/elements";
import { ChemFormula } from "@/components/chem/ChemFormula";

const ELEMENT_STATE_LABELS: Record<string, string> = {
  solid: "Thể Rắn",
  liquid: "Thể Lỏng",
  gas: "Thể Khí",
  artificial: "Nhân tạo",
  unknown: "Chưa xác định",
};

export default function PeriodicTablePage() {
  const [selectedElement, setSelectedElement] = useState<ChemicalElement | null>(null);
  const [isMobileDetailOpen, setIsMobileDetailOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [selectedState, setSelectedState] = useState<string>("all");
  const [displayProperty, setDisplayProperty] = useState<"mass" | "electronegativity" | "config">("mass");
  const [isSpeaking, setIsSpeaking] = useState(false);

  // Mặc định chọn Sodium (Na) cho khung desktop; không tự mở modal trên mobile
  useEffect(() => {
    const na = ALL_118_ELEMENTS.find((e) => e.symbol === "Na");
    if (na) setSelectedElement(na);
  }, []);

  // Đóng modal chi tiết trên mobile bằng phím Escape
  useEffect(() => {
    if (!isMobileDetailOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsMobileDetailOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isMobileDetailOpen]);

  const handleSelectElement = (cell: ChemicalElement) => {
    setSelectedElement(cell);
    setIsMobileDetailOpen(true);
  };

  const handleResetFilters = () => {
    setSearchQuery("");
    setSelectedCategory("all");
    setSelectedState("all");
  };

  // Web Speech API phát âm chuẩn tiếng Anh bản ngữ
  const handleSpeak = (text: string) => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = "en-US";
      utterance.rate = 0.85;
      utterance.pitch = 1.0;
      utterance.onstart = () => setIsSpeaking(true);
      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = () => setIsSpeaking(false);
      window.speechSynthesis.speak(utterance);
    }
  };

  // Lọc nguyên tố theo từ khóa tìm kiếm & danh mục
  const filteredElementsMap = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const map = new Map<number, boolean>();

    ALL_118_ELEMENTS.forEach((el) => {
      const matchSearch =
        !q ||
        el.symbol.toLowerCase().includes(q) ||
        el.iupacName.toLowerCase().includes(q) ||
        el.vietnameseOldName.toLowerCase().includes(q) ||
        el.z.toString() === q;

      const matchCategory =
        selectedCategory === "all" || el.category === selectedCategory;

      const matchState =
        selectedState === "all" || el.state === selectedState;

      map.set(el.z, matchSearch && matchCategory && matchState);
    });

    return map;
  }, [searchQuery, selectedCategory, selectedState]);

  const matchingCount = useMemo(() => {
    let count = 0;
    filteredElementsMap.forEach((isMatch) => {
      if (isMatch) count++;
    });
    return count;
  }, [filteredElementsMap]);

  // Phân chia layout Bảng tuần hoàn:
  // Hàng chính 1 -> 7 (ngoại trừ Lanthanides 57-71 và Actinides 89-103)
  const mainGrid = useMemo(() => {
    const grid: Array<Array<ChemicalElement | null>> = Array.from({ length: 7 }, () =>
      Array.from({ length: 18 }, () => null)
    );

    ALL_118_ELEMENTS.forEach((el) => {
      // Họ Lantan (57-71) và Họ Actini (89-103) sẽ đưa vào 2 hàng riêng bên dưới
      if (el.z >= 57 && el.z <= 71) return;
      if (el.z >= 89 && el.z <= 103) return;

      const rowIndex = el.period - 1;
      const colIndex = el.group - 1;
      if (rowIndex >= 0 && rowIndex < 7 && colIndex >= 0 && colIndex < 18) {
        grid[rowIndex][colIndex] = el;
      }
    });

    return grid;
  }, []);

  const lanthanides = useMemo(
    () => ALL_118_ELEMENTS.filter((el) => el.z >= 57 && el.z <= 71),
    []
  );

  const actinides = useMemo(
    () => ALL_118_ELEMENTS.filter((el) => el.z >= 89 && el.z <= 103),
    []
  );

  const renderElementDetailContent = (element: ChemicalElement) => (
    <>
      {/* Background Glow */}
      <div
        className="absolute right-0 top-0 w-64 h-64 rounded-full blur-3xl pointer-events-none opacity-20"
        style={{
          backgroundColor: CATEGORY_LABELS[element.category].color,
        }}
      />

      <div className="flex flex-col lg:flex-row items-start justify-between gap-8 relative z-10">
        {/* Cột 1: Thẻ nguyên tố phóng to & Phát âm chuẩn IUPAC */}
        <div className="flex flex-col sm:flex-row items-center gap-6 flex-1 min-w-0">
          <div
            className="w-36 h-44 shrink-0 rounded-2xl p-4 flex flex-col justify-between border-2 shadow-2xl relative"
            style={{
              backgroundColor: "rgba(10, 15, 29, 0.95)",
              borderColor: CATEGORY_LABELS[element.category].color,
              boxShadow: `0 0 30px ${CATEGORY_LABELS[element.category].color}30`,
            }}
          >
            <div className="flex justify-between text-xs font-mono font-bold text-slate-300">
              <span>Z = {element.z}</span>
              <span>
                {typeof element.atomicMass === "number"
                  ? element.atomicMass.toFixed(2)
                  : element.atomicMass}
              </span>
            </div>
            <div className="text-center my-auto">
              <span
                className="text-6xl font-black tracking-tight"
                style={{
                  color: CATEGORY_LABELS[element.category].color,
                  textShadow: `0 0 25px ${CATEGORY_LABELS[element.category].color}80`,
                }}
              >
                {element.symbol}
              </span>
            </div>
            <div className="text-center">
              <div className="text-xs font-bold text-white truncate">
                {element.iupacName}
              </div>
              <div className="text-[10px] text-slate-400 font-mono truncate">
                {element.vietnameseOldName}
              </div>
            </div>
          </div>

          {/* Thông tin tên IUPAC & Nút Web Speech API */}
          <div className="space-y-3 text-center sm:text-left min-w-0">
            <div className="flex flex-wrap items-center gap-2 justify-center sm:justify-start">
              <span
                className="px-3 py-1 rounded-full text-xs font-mono font-bold border"
                style={{
                  backgroundColor: `${CATEGORY_LABELS[element.category].color}20`,
                  color: CATEGORY_LABELS[element.category].color,
                  borderColor: `${CATEGORY_LABELS[element.category].color}40`,
                }}
              >
                {CATEGORY_LABELS[element.category].name}
              </span>
              <span className="px-2.5 py-1 rounded-full bg-slate-900 border border-slate-700 text-xs font-mono text-slate-300">
                Chu kỳ {element.period} • Nhóm {element.group}
              </span>
              <span className="px-2.5 py-1 rounded-full bg-slate-900 border border-slate-700 text-xs font-mono text-slate-300">
                {ELEMENT_STATE_LABELS[element.state] || element.state}
              </span>
            </div>

            <div>
              <div className="text-2xl sm:text-3xl font-black text-white flex flex-wrap items-center gap-3 justify-center sm:justify-start">
                <span>{element.iupacName}</span>
                <span className="text-base text-slate-400 font-normal">
                  ({element.vietnameseOldName})
                </span>
                {/* Nút phát âm Web Speech API */}
                <button
                  type="button"
                  onClick={() => handleSpeak(element.iupacName)}
                  title="Nghe phát âm tiếng Anh bản ngữ chuẩn IUPAC (Web Speech API)"
                  className={`p-2 rounded-xl transition cursor-pointer flex items-center gap-1 text-xs font-mono font-bold ${
                    isSpeaking
                      ? "bg-[#00F5D4] text-slate-950 animate-pulse"
                      : "bg-slate-900 hover:bg-slate-800 text-[#00F5D4] border border-[#00F5D4]/40"
                  }`}
                >
                  <Volume2 className="w-4 h-4 shrink-0" />
                  <span>Phát âm</span>
                </button>
              </div>
              <p className="text-xs sm:text-sm text-slate-300 mt-2 max-w-xl leading-relaxed">
                {element.description}
              </p>
            </div>
          </div>
        </div>

        {/* Cột 2: Bảng thông số Hóa Lý chuẩn */}
        <div className="w-full lg:w-auto shrink-0 grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs font-mono">
          <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800">
            <div className="text-slate-400 text-[10px] whitespace-nowrap">Cấu hình electron</div>
            <div className="text-sm font-bold text-[#00F5D4] mt-1">
              {element.electronConfig}
            </div>
          </div>

          <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800">
            <div className="text-slate-400 text-[10px] whitespace-nowrap">Độ âm điện (Pauling)</div>
            <div className="text-sm font-bold text-amber-400 mt-1">
              {element.electronegativity ?? "Không xác định"}
            </div>
          </div>

          <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800">
            <div className="text-slate-400 text-[10px] whitespace-nowrap">Số oxi hóa phổ biến</div>
            <div className="text-sm font-bold text-purple-300 mt-1">
              {element.oxidationStates || "0"}
            </div>
          </div>

          <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800">
            <div className="text-slate-400 text-[10px] whitespace-nowrap">Số proton / electron</div>
            <div className="text-sm font-bold text-white mt-1">
              {element.z} e⁻ / {element.z} p⁺
            </div>
          </div>

          <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800">
            <div className="text-slate-400 text-[10px] whitespace-nowrap">Khối lượng mol nguyên tử</div>
            <div className="text-sm font-bold text-white mt-1">
              {element.atomicMass} g/mol
            </div>
          </div>

          <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800">
            <div className="text-slate-400 text-[10px] whitespace-nowrap">Phân loại chương trình</div>
            <div className="text-sm font-bold text-white mt-1 truncate">
              GDPT 2018
            </div>
          </div>
        </div>
      </div>

      {/* Cột 3: Các phản ứng Hóa học đặc trưng trong chương trình THPT */}
      {element.typicalReactions && element.typicalReactions.length > 0 && (
        <div className="mt-8 pt-6 border-t border-slate-800/80">
          <div className="flex items-center gap-2 mb-4">
            <FlaskConical className="w-5 h-5 text-[#00F5D4] shrink-0" />
            <h3 className="text-base font-bold text-white">
              Các Phản Ứng Đặc Trưng Trong Chương Trình THPT (GDPT 2018)
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {element.typicalReactions.map((rx, idx) => (
              <div
                key={`${element.z}-rx-${idx}`}
                className="p-4 rounded-2xl bg-slate-950/70 border border-slate-800 hover:border-[#00F5D4]/40 transition space-y-2"
              >
                <div className="text-xs font-mono font-bold text-[#00F5D4] flex items-center gap-1.5">
                  <Zap className="w-3.5 h-3.5 shrink-0" />
                  <span>{rx.title}</span>
                </div>
                <div className="text-sm py-1.5 px-3 rounded-xl bg-slate-900/90 border border-slate-800/80 overflow-x-auto text-white">
                  <ChemFormula content={rx.equation} />
                </div>
                <div className="text-xs text-slate-300">
                  <strong className="text-amber-400 font-mono">Hiện tượng: </strong>
                  {rx.phenomenon}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  );

  return (
    <div className="min-h-screen pb-20">
      {/* Top Header Bar */}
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
                Chuẩn hóa Danh pháp IUPAC mới, tích hợp phát âm tiếng Anh chuẩn Web Speech API & Phản ứng đặc trưng THPT.
              </p>
            </div>
          </div>

          {/* Quick Stats & Tools switch */}
          <div className="flex items-center gap-2">
            <Link
              href="/tools/chem-reference"
              className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-slate-200 hover:text-[#00F5D4] transition whitespace-nowrap"
            >
              Xem Bảng Tính Tan & Dãy Điện Hóa →
            </Link>
          </div>
        </div>

        {/* Search & Filter Controls */}
        <div className="max-w-7xl mx-auto px-4 pt-2 pb-3 flex flex-wrap items-center justify-between gap-3 text-xs">
          {/* Ô tìm kiếm tức thì */}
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
            <button
              type="button"
              onClick={() => setDisplayProperty("mass")}
              className={`px-3 py-1.5 rounded-lg transition font-semibold whitespace-nowrap cursor-pointer ${
                displayProperty === "mass"
                  ? "bg-[#00F5D4]/20 text-[#00F5D4] border border-[#00F5D4]/40"
                  : "border border-transparent text-slate-300 hover:text-white"
              }`}
            >
              Khối lượng (Ar)
            </button>
            <button
              type="button"
              onClick={() => setDisplayProperty("electronegativity")}
              className={`px-3 py-1.5 rounded-lg transition font-semibold whitespace-nowrap cursor-pointer ${
                displayProperty === "electronegativity"
                  ? "bg-[#00F5D4]/20 text-[#00F5D4] border border-[#00F5D4]/40"
                  : "border border-transparent text-slate-300 hover:text-white"
              }`}
            >
              Độ âm điện (χ)
            </button>
            <button
              type="button"
              onClick={() => setDisplayProperty("config")}
              className={`px-3 py-1.5 rounded-lg transition font-semibold whitespace-nowrap cursor-pointer ${
                displayProperty === "config"
                  ? "bg-[#00F5D4]/20 text-[#00F5D4] border border-[#00F5D4]/40"
                  : "border border-transparent text-slate-300 hover:text-white"
              }`}
            >
              Cấu hình e
            </button>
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

      {/* Main Content Layout */}
      <main className="max-w-7xl mx-auto px-2 sm:px-4 py-6 space-y-6">
        {matchingCount === 0 ? (
          <div className="lab-glass-card rounded-3xl p-10 text-center border border-slate-800 space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-center mx-auto text-slate-400">
              <Search className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h2 className="text-base sm:text-lg font-bold text-white">
                Không tìm thấy nguyên tố nào khớp với bộ lọc hiện tại
              </h2>
              <p className="text-xs sm:text-sm text-slate-400">
                Thử xóa bộ lọc tìm kiếm, trạng thái thể hoặc nhóm nguyên tố để hiển thị lại toàn bộ 118 nguyên tố.
              </p>
            </div>
            <button
              type="button"
              onClick={handleResetFilters}
              className="px-5 py-2.5 rounded-xl bg-[#00F5D4] hover:bg-[#00F5D4]/90 text-slate-950 font-bold text-xs transition cursor-pointer shadow-md shadow-[#00F5D4]/20"
            >
              Xóa bộ lọc
            </button>
          </div>
        ) : (
        /* Table View Container */
        <div className="overflow-x-auto pb-4">
          <div className="min-w-[1080px] space-y-2">
            {/* 18 Cột Header */}
            <div className="grid grid-cols-18 gap-1.5 text-center font-mono text-[10px] text-slate-400 pb-1">
              {Array.from({ length: 18 }, (_, idx) => (
                <div key={`group-hdr-${idx}`} className="py-1">
                  Nhóm {idx + 1}
                </div>
              ))}
            </div>

            {/* 7 Chu Kỳ Grid */}
            {mainGrid.map((row, rowIdx) => (
              <div key={`period-${rowIdx}`} className="grid grid-cols-18 gap-1.5 relative">
                {/* Số thứ tự chu kỳ ở góc trái */}
                {row.map((cell, colIdx) => {
                  if (!cell) {
                    // Ô đặc biệt đánh dấu chỗ cho Lantan và Actini ở cột 3
                    if (rowIdx === 5 && colIdx === 2) {
                      return (
                        <div
                          key={`lan-slot-${rowIdx}-${colIdx}`}
                          className="h-16 rounded-xl border border-dashed border-indigo-500/40 bg-indigo-500/10 flex flex-col items-center justify-center p-1 text-[10px] font-mono text-indigo-300"
                        >
                          <span>57-71</span>
                          <span className="font-bold text-[9px]">Lantan</span>
                        </div>
                      );
                    }
                    if (rowIdx === 6 && colIdx === 2) {
                      return (
                        <div
                          key={`act-slot-${rowIdx}-${colIdx}`}
                          className="h-16 rounded-xl border border-dashed border-fuchsia-500/40 bg-fuchsia-500/10 flex flex-col items-center justify-center p-1 text-[10px] font-mono text-fuchsia-300"
                        >
                          <span>89-103</span>
                          <span className="font-bold text-[9px]">Actini</span>
                        </div>
                      );
                    }
                    return <div key={`empty-${rowIdx}-${colIdx}`} className="h-16" />;
                  }

                  const isVisible = filteredElementsMap.get(cell.z);
                  const isSelected = selectedElement?.z === cell.z;
                  const catInfo = CATEGORY_LABELS[cell.category];

                  return (
                    <button
                      key={`el-${cell.z}`}
                      type="button"
                      onClick={() => handleSelectElement(cell)}
                      className={`h-16 rounded-xl p-1.5 flex flex-col justify-between text-left transition-all duration-200 relative group cursor-pointer ${
                        isSelected
                          ? "ring-2 ring-white scale-105 z-20 shadow-lg shadow-[#00F5D4]/30"
                          : "hover:scale-105 hover:z-10"
                      } ${
                        !isVisible
                          ? "opacity-20 grayscale pointer-events-none"
                          : "opacity-100"
                      }`}
                      style={{
                        backgroundColor: isSelected
                          ? `${catInfo.color}35`
                          : "rgba(15, 23, 42, 0.75)",
                        borderColor: isSelected
                          ? "#FFFFFF"
                          : `${catInfo.color}40`,
                        borderWidth: "1px",
                      }}
                    >
                      {/* Top Row: Z and secondary info */}
                      <div className="flex items-center justify-between text-[10px] font-mono leading-none">
                        <span className="text-slate-400 group-hover:text-white font-bold">
                          {cell.z}
                        </span>
                        <span className="text-[9px] text-slate-300 truncate max-w-[34px]">
                          {displayProperty === "mass"
                            ? typeof cell.atomicMass === "number"
                              ? cell.atomicMass.toFixed(1)
                              : cell.atomicMass
                            : displayProperty === "electronegativity"
                            ? cell.electronegativity ?? "-"
                            : cell.electronConfig.split(" ").pop()}
                        </span>
                      </div>

                      {/* Element Symbol */}
                      <div className="my-auto text-center">
                        <span
                          className="text-base sm:text-lg font-black tracking-tight"
                          style={{
                            color: catInfo.color,
                            textShadow: `0 0 10px ${catInfo.color}50`,
                          }}
                        >
                          {cell.symbol}
                        </span>
                      </div>

                      {/* Bottom IUPAC Name */}
                      <div className="text-[9px] font-semibold text-slate-300 truncate text-center leading-none">
                        {cell.iupacName}
                      </div>
                    </button>
                  );
                })}
              </div>
            ))}

            {/* 2 Hàng Họ Lantan & Actini */}
            <div className="pt-6 space-y-1.5">
              {/* Họ Lantan */}
              <div className="grid grid-cols-18 gap-1.5">
                <div className="col-span-3 flex items-center justify-end pr-2 text-[11px] font-mono font-bold text-indigo-400 whitespace-nowrap">
                  Họ Lantan:
                </div>
                {lanthanides.map((cell) => {
                  const isVisible = filteredElementsMap.get(cell.z);
                  const isSelected = selectedElement?.z === cell.z;
                  const catInfo = CATEGORY_LABELS[cell.category];
                  return (
                    <button
                      key={`lan-${cell.z}`}
                      type="button"
                      onClick={() => handleSelectElement(cell)}
                      className={`h-14 rounded-xl p-1 flex flex-col justify-between text-left transition relative cursor-pointer ${
                        isSelected
                          ? "ring-2 ring-white scale-105 z-20"
                          : "hover:scale-105 hover:z-10"
                      } ${!isVisible ? "opacity-20 grayscale" : "opacity-100"}`}
                      style={{
                        backgroundColor: isSelected
                          ? `${catInfo.color}35`
                          : "rgba(15, 23, 42, 0.75)",
                        borderColor: `${catInfo.color}40`,
                        borderWidth: "1px",
                      }}
                    >
                      <div className="flex justify-between text-[9px] font-mono leading-none">
                        <span className="text-slate-400">{cell.z}</span>
                        <span className="text-slate-300">{cell.atomicMass.toFixed(0)}</span>
                      </div>
                      <div className="text-center font-black text-sm" style={{ color: catInfo.color }}>
                        {cell.symbol}
                      </div>
                      <div className="text-[8px] text-slate-300 truncate text-center leading-none">
                        {cell.iupacName}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Họ Actini */}
              <div className="grid grid-cols-18 gap-1.5">
                <div className="col-span-3 flex items-center justify-end pr-2 text-[11px] font-mono font-bold text-fuchsia-400 whitespace-nowrap">
                  Họ Actini:
                </div>
                {actinides.map((cell) => {
                  const isVisible = filteredElementsMap.get(cell.z);
                  const isSelected = selectedElement?.z === cell.z;
                  const catInfo = CATEGORY_LABELS[cell.category];
                  return (
                    <button
                      key={`act-${cell.z}`}
                      type="button"
                      onClick={() => handleSelectElement(cell)}
                      className={`h-14 rounded-xl p-1 flex flex-col justify-between text-left transition relative cursor-pointer ${
                        isSelected
                          ? "ring-2 ring-white scale-105 z-20"
                          : "hover:scale-105 hover:z-10"
                      } ${!isVisible ? "opacity-20 grayscale" : "opacity-100"}`}
                      style={{
                        backgroundColor: isSelected
                          ? `${catInfo.color}35`
                          : "rgba(15, 23, 42, 0.75)",
                        borderColor: `${catInfo.color}40`,
                        borderWidth: "1px",
                      }}
                    >
                      <div className="flex justify-between text-[9px] font-mono leading-none">
                        <span className="text-slate-400">{cell.z}</span>
                        <span className="text-slate-300">{cell.atomicMass.toFixed(0)}</span>
                      </div>
                      <div className="text-center font-black text-sm" style={{ color: catInfo.color }}>
                        {cell.symbol}
                      </div>
                      <div className="text-[8px] text-slate-300 truncate text-center leading-none">
                        {cell.iupacName}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
        )}

        {/* Desktop Detail Card (>= lg) */}
        {selectedElement && (
          <section className="hidden lg:block lab-glass-card rounded-3xl p-6 md:p-8 border border-[#00F5D4]/40 relative overflow-hidden transition-all duration-300">
            {renderElementDetailContent(selectedElement)}
          </section>
        )}

        {/* Mobile Modal / Bottom Sheet (< lg) */}
        {selectedElement && isMobileDetailOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Chi tiết nguyên tố ${selectedElement.iupacName}`}
            className="fixed inset-0 z-50 lg:hidden flex items-end sm:items-center justify-center bg-slate-950/80 backdrop-blur-sm p-0 sm:p-4"
            onClick={() => setIsMobileDetailOpen(false)}
          >
            <div
              className="lab-glass-card w-full max-h-[88vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl p-5 sm:p-6 border border-[#00F5D4]/40 relative shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="sticky top-0 z-20 flex justify-end pb-2">
                <button
                  type="button"
                  onClick={() => setIsMobileDetailOpen(false)}
                  aria-label="Đóng chi tiết nguyên tố"
                  className="p-2 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-white cursor-pointer"
                >
                  <X className="w-5 h-5 shrink-0" />
                </button>
              </div>
              {renderElementDetailContent(selectedElement)}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

// Định nghĩa bổ sung icon FlaskConical nếu chưa import
function FlaskConical(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <path d="M10 2v7.31L4.75 18.1A2 2 0 0 0 6.46 21h11.08a2 2 0 0 0 1.71-2.9L14 9.31V2" />
      <path d="M8.5 2h7" />
      <path d="M7 16h10" />
    </svg>
  );
}
