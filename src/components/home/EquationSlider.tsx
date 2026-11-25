"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import {
  Sparkles,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  FlaskConical,
  Flame,
  ArrowRightLeft,
  Copy,
  Check,
  Volume2,
  Atom,
  Layers,
  Eye,
  ExternalLink,
  Zap,
} from "lucide-react";
import { ChemFormula } from "@/components/chem/ChemFormula";

interface EquationSlide {
  id: string;
  topic: string;
  category: "REDOX" | "EQUILIBRIUM" | "ORGANIC" | "ELECTROCHEM";
  categoryLabel: string;
  gradeBadge: string;
  title: string;
  iupacNames: string;
  formula: string;
  latexCode: string;
  mechanismTitle: string;
  mechanismFormula: string;
  observation: string;
  observationHighlight: string;
  relatedLabUrl: string;
  relatedLabLabel: string;
  features: {
    gas: boolean;
    gasLabel?: string;
    precipitate: boolean;
    precipitateLabel?: string;
    temperature: boolean;
    tempLabel?: string;
    reversible: boolean;
    revLabel?: string;
  };
}

const EQUATION_SLIDES: EquationSlide[] = [
  {
    id: "redox-fe3o4",
    topic: "Kim Loại & Acid Oxi Hóa Mạnh",
    category: "REDOX",
    categoryLabel: "Oxi Hóa - Khử",
    gradeBadge: "Lớp 10 & 12",
    title: "Hòa tan Iron(II,III) oxide trong dung dịch Nitric Acid đặc nóng",
    iupacNames: "Iron(II,III) oxide + Nitric acid → Iron(III) nitrate + Nitrogen monoxide + Water",
    formula: "$$\\ce{3Fe3O4 + 28HNO3 ->[t^\\circ] 9Fe(NO3)3 + NO ^ + 14H2O}$$",
    latexCode: "\\ce{3Fe3O4 + 28HNO3 ->[t^\\circ] 9Fe(NO3)3 + NO ^ + 14H2O}",
    mechanismTitle: "Bản chất thăng bằng Electron (Oxi hóa - Khử)",
    mechanismFormula: "$$\\begin{cases} \\text{Quá trình oxi hóa: } 3\\ce{Fe}^{+8/3} \\longrightarrow 3\\ce{Fe}^{+3} + 1\\text{e} & | \\times 3 \\\\ \\text{Quá trình khử: } \\ce{N}^{+5} + 3\\text{e} \\longrightarrow \\ce{N}^{+2}\\ (\\ce{NO}\\uparrow) & | \\times 1 \\end{cases}$$",
    observation: "Chất rắn màu đen Fe3O4 tan dần, dung dịch chuyển sang màu nâu vàng của ion Fe3+, có bọt khí không màu NO thoát ra và hóa nâu đỏ ngoài không khí.",
    observationHighlight: "Khí NO hóa nâu đỏ thành NO2 trong không khí",
    relatedLabUrl: "/student/virtual-lab",
    relatedLabLabel: "Mô phỏng Thí nghiệm Ăn mòn & Oxi hóa",
    features: {
      gas: true,
      gasLabel: "Khí NO ↑ (hóa nâu)",
      precipitate: false,
      temperature: true,
      tempLabel: "Đun nóng t°",
      reversible: false,
    },
  },
  {
    id: "haber-bosch",
    topic: "Cân Bằng Hóa Học & Tốc Độ Phản Ứng",
    category: "EQUILIBRIUM",
    categoryLabel: "Cân Bằng Hóa Học",
    gradeBadge: "Lớp 11",
    title: "Quy trình tổng hợp Ammonia công nghiệp (Haber - Bosch)",
    iupacNames: "Nitrogen + Hydrogen ⇌ Ammonia (ΔrH°298 = -92 kJ/mol)",
    formula: "$$\\ce{N2 (g) + 3H2 (g) <=> [t^\\circ = 450^\\circ\\text{C}][p = 200\\text{ bar},\\ \\ce{Fe}] 2NH3 (g)} \\quad \\Delta_r H^\\circ_{298} = -92\\text{ kJ}$$",
    latexCode: "\\ce{N2 (g) + 3H2 (g) <=> [t^\\circ, p, Fe] 2NH3 (g)} \\quad \\Delta_r H^\\circ_{298} = -92\\text{ kJ}",
    mechanismTitle: "Nguyên lý chuyển dịch cân bằng Le Chatelier",
    mechanismFormula: "$$K_C = \\frac{[\\ce{NH3}]^2}{[\\ce{N2}][\\ce{H2}]^3} \\quad (\\text{Tăng áp suất } p \\uparrow \\implies \\text{Cân bằng dịch chuyển theo chiều thuận})$$",
    observation: "Phản ứng tỏa nhiệt thuận nghịch. Hỗn hợp khí sau phản ứng được làm lạnh để ngưng tụ NH3 lỏng, khí N2 và H2 chưa phản ứng được tuần hoàn tái sử dụng.",
    observationHighlight: "Tối ưu hóa: p = 200 bar, t = 450°C, xúc tác Fe hoạt hóa",
    relatedLabUrl: "/student/learn",
    relatedLabLabel: "Học lý thuyết Cân bằng Hóa học Lớp 11",
    features: {
      gas: true,
      gasLabel: "Hỗn hợp khí (g)",
      precipitate: false,
      temperature: true,
      tempLabel: "t° = 450°C, p = 200 bar",
      reversible: true,
      revLabel: "Thuận nghịch ⇌",
    },
  },
  {
    id: "silver-mirror",
    topic: "Hóa Học Hữu Cơ • Hợp Chất Carbonyl",
    category: "ORGANIC",
    categoryLabel: "Phản Ứng Tráng Bạc",
    gradeBadge: "Lớp 12",
    title: "Phản ứng tráng gương của Acetaldehyde trong thuốc thử Tollens",
    iupacNames: "Acetaldehyde + Diamminesilver(I) hydroxide → Ammonium acetate + Silver + Ammonia + Water",
    formula: "$$\\ce{CH3CHO + 2[Ag(NH3)2]OH ->[t^\\circ] CH3COONH4 + 2Ag v + 3NH3 ^ + H2O}$$",
    latexCode: "\\ce{CH3CHO + 2[Ag(NH3)2]OH ->[t^\\circ] CH3COONH4 + 2Ag v + 3NH3 ^ + H2O}",
    mechanismTitle: "Bản chất ion thu gọn & Sự oxi hóa nhóm Aldehyde",
    mechanismFormula: "$$\\ce{CH3CHO + 2[Ag(NH3)2]^+ + 3OH^- ->[t^\\circ] CH3COO^- + 2Ag v + 4NH3 + 2H2O}$$",
    observation: "Đun nóng nhẹ ống nghiệm trong cốc nước nóng, trên thành ống nghiệm xuất hiện lớp bạc kim loại sáng bóng như gương, có mùi khai nhẹ của NH3 thoát ra.",
    observationHighlight: "1 mol nhóm -CHO sinh ra đúng 2 mol Ag kết tủa",
    relatedLabUrl: "/student/reaction-chains",
    relatedLabLabel: "Xem Chuỗi Phản Ứng Hợp Chất Hữu Cơ",
    features: {
      gas: true,
      gasLabel: "Khí NH3 ↑",
      precipitate: true,
      precipitateLabel: "Bạc Ag ↓ bám gương",
      temperature: true,
      tempLabel: "Đun cách thủy t°",
      reversible: false,
    },
  },
  {
    id: "electrolysis-nacl",
    topic: "Điện Hóa Học • Sản Xuất Công Nghiệp",
    category: "ELECTROCHEM",
    categoryLabel: "Điện Phân Dung Dịch",
    gradeBadge: "Lớp 12",
    title: "Điện phân dung dịch Sodium Chloride có màng ngăn xốp (SX NaOH - Chlorine)",
    iupacNames: "Sodium chloride + Water → Sodium hydroxide + Chlorine + Hydrogen (Electrolysis)",
    formula: "$$\\ce{2NaCl + 2H2O ->[\\text{đpdd}][\\text{màng ngăn xốp}] 2NaOH + Cl2 ^ + H2 ^}$$",
    latexCode: "\\ce{2NaCl + 2H2O ->[dpdd][mnx] 2NaOH + Cl2 ^ + H2 ^}",
    mechanismTitle: "Phản ứng điện cực tại Anode (+) và Cathode (-)",
    mechanismFormula: "$$\\begin{cases} \\text{Tại Anode (+): } 2\\ce{Cl}^- \\longrightarrow \\ce{Cl2}\\uparrow + 2\\text{e} & (\\text{Quá trình oxi hóa}) \\\\ \\text{Tại Cathode (-): } 2\\ce{H2O} + 2\\text{e} \\longrightarrow \\ce{H2}\\uparrow + 2\\ce{OH}^- & (\\text{Quá trình khử}) \\end{cases}$$",
    observation: "Tại Anode sinh ra bọt khí màu vàng lục có mùi hắc (Cl2 làm quỳ tím ẩm hóa đỏ rồi mất màu). Tại Cathode thoát khí không màu (H2), dung dịch quanh cathode làm phenolphthalein hóa hồng do có ion OH-.",
    observationHighlight: "Màng ngăn xốp ngăn Cl2 phản ứng với NaOH",
    relatedLabUrl: "/student/virtual-lab",
    relatedLabLabel: "Mở Mô Phỏng Ảo Điện Phân Dung Dịch",
    features: {
      gas: true,
      gasLabel: "Khí Cl2 ↑ & H2 ↑",
      precipitate: false,
      temperature: false,
      reversible: false,
      revLabel: "Điện phân (đpdd)",
    },
  },
  {
    id: "esterification",
    topic: "Hóa Học Hữu Cơ • Ester & Hóa Học Đời Sống",
    category: "ORGANIC",
    categoryLabel: "Phản Ứng Ester Hóa",
    gradeBadge: "Lớp 12",
    title: "Phản ứng Ester hóa điều chế Ethyl Acetate có mùi thơm hoa quả",
    iupacNames: "Acetic acid + Ethanol ⇌ Ethyl acetate + Water (Sulfuric acid catalyst)",
    formula: "$$\\ce{CH3COOH + C2H5OH <=> [\\ce{H2SO4}\\ \\text{đặc}, t^\\circ] CH3COOC2H5 + H2O}$$",
    latexCode: "\\ce{CH3COOH + C2H5OH <=> [H2SO4\\ \\text{đặc}, t^\\circ] CH3COOC2H5 + H2O}",
    mechanismTitle: "Cơ chế đứt liên kết C-OH của Carboxylic Acid và H-O của Alcohol",
    mechanismFormula: "$$\\ce{R-CO-\\mathbf{OH} + \\mathbf{H}-O-R' <=> [\\ce{H2SO4}, t^\\circ] R-COO-R' + H2O}$$",
    observation: "Đun sôi nhẹ hỗn hợp phản ứng có lắp ống sinh hàn hồi lưu. Thêm dung dịch NaCl bão hòa để tách ester nổi lên trên thành chất lỏng trong suốt có mùi thơm đặc trưng của quả táo/chuối chín.",
    observationHighlight: "H2SO4 đặc đóng vai trò kép: Xúc tác acid & Hút nước",
    relatedLabUrl: "/student/molecular-3d",
    relatedLabLabel: "Xem Mô Hình Phân Tử 3D Ethyl Acetate",
    features: {
      gas: false,
      precipitate: false,
      precipitateLabel: "Tách lớp ester nhẹ",
      temperature: true,
      tempLabel: "H2SO4 đặc, t°",
      reversible: true,
      revLabel: "Thuận nghịch ⇌",
    },
  },
];

const AUTOPLAY_INTERVAL = 6000; // 6 giây mỗi slide

export function EquationSlider() {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [activeTab, setActiveTab] = useState<"OVERALL" | "MECHANISM" | "OBSERVATION">("OVERALL");
  const [isPlaying, setIsPlaying] = useState(true);
  const [progress, setProgress] = useState(0);
  const [copied, setCopied] = useState(false);
  const isHoveredRef = useRef(false);

  const nextSlide = useCallback(() => {
    setCurrentIndex((prev) => (prev + 1) % EQUATION_SLIDES.length);
    setProgress(0);
  }, []);

  const prevSlide = useCallback(() => {
    setCurrentIndex((prev) => (prev - 1 + EQUATION_SLIDES.length) % EQUATION_SLIDES.length);
    setProgress(0);
  }, []);

  const goToSlide = (idx: number) => {
    setCurrentIndex(idx);
    setProgress(0);
  };

  // Vòng lặp autoplay kèm progress bar
  useEffect(() => {
    if (!isPlaying) return;

    const stepMs = 50;
    const timer = setInterval(() => {
      if (isHoveredRef.current) return;

      setProgress((old) => {
        const nextVal = old + (stepMs / AUTOPLAY_INTERVAL) * 100;
        if (nextVal >= 100) {
          nextSlide();
          return 0;
        }
        return nextVal;
      });
    }, stepMs);

    return () => clearInterval(timer);
  }, [isPlaying, nextSlide]);

  const currentSlide = EQUATION_SLIDES[currentIndex];

  // Chức năng Sao chép mã LaTeX
  const handleCopyLatex = async () => {
    try {
      await navigator.clipboard.writeText(currentSlide.latexCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // Fallback
    }
  };

  // Chức năng Phát âm mô tả phản ứng
  const handleSpeak = () => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const textToSpeak = `${currentSlide.title}. ${currentSlide.iupacNames}`;
    const utterance = new SpeechSynthesisUtterance(textToSpeak);
    utterance.lang = "vi-VN";
    utterance.rate = 0.95;
    window.speechSynthesis.speak(utterance);
  };

  return (
    <div
      className="p-5 sm:p-6 rounded-3xl bg-slate-950/95 border border-[#00F5D4]/30 shadow-2xl backdrop-blur-2xl relative overflow-hidden transition-all duration-300 hover:border-[#00F5D4]/60 group"
      onMouseEnter={() => {
        isHoveredRef.current = true;
      }}
      onMouseLeave={() => {
        isHoveredRef.current = false;
      }}
    >
      {/* 1. Neon Progress Bar ở viền trên */}
      <div className="absolute top-0 left-0 right-0 h-1.5 bg-slate-900/90 overflow-hidden">
        <div
          className="h-full bg-gradient-to-r from-[#00F5D4] via-sky-400 to-[#8B5CF6] transition-all duration-75 ease-linear shadow-[0_0_12px_#00F5D4]"
          style={{ width: `${progress}%` }}
        />
      </div>

      {/* 2. Top Header: Status Reactor Badge & Category Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        {/* Status Badge */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-900 border border-emerald-500/30 text-emerald-400 text-[11px] font-bold tracking-wide">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping shrink-0" />
            <span>TRÌNH MÔ PHỎNG PHẢN ỨNG THPT</span>
          </div>
          <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-[#00F5D4]/15 text-[#00F5D4] border border-[#00F5D4]/30 whitespace-nowrap shrink-0">
            {currentSlide.gradeBadge}
          </span>
        </div>

        {/* Action Controls: Copy LaTeX, Text-to-Speech, Play/Pause, Next/Prev */}
        <div className="flex items-center gap-1 shrink-0 self-end sm:self-auto">
          {/* Copy LaTeX button */}
          <button
            type="button"
            onClick={handleCopyLatex}
            className="flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800 hover:border-slate-700 text-[11px] font-medium transition cursor-pointer"
            title="Sao chép mã KaTeX / LaTeX"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-400" />
                <span className="text-emerald-400 font-bold">Đã chép</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 text-slate-400" />
                <span className="hidden sm:inline">Copy KaTeX</span>
              </>
            )}
          </button>

          {/* Text-to-Speech button */}
          <button
            type="button"
            onClick={handleSpeak}
            className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-[#00F5D4] border border-slate-800 transition cursor-pointer"
            title="Phát âm tên phản ứng"
            aria-label="Phát âm"
          >
            <Volume2 className="w-3.5 h-3.5" />
          </button>

          {/* Autoplay Play/Pause */}
          <button
            type="button"
            onClick={() => setIsPlaying(!isPlaying)}
            className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white border border-slate-800 transition cursor-pointer"
            title={isPlaying ? "Tạm dừng tự động trượt" : "Tiếp tục trượt"}
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 text-[#00F5D4]" />}
          </button>

          {/* Prev / Next buttons */}
          <div className="flex items-center rounded-lg bg-slate-900 border border-slate-800 p-0.5">
            <button
              type="button"
              onClick={prevSlide}
              className="p-1 rounded-md text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
              aria-label="Phương trình trước"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={nextSlide}
              className="p-1 rounded-md text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
              aria-label="Phương trình sau"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* 3. Phân loại nhanh (Quick Pill Switcher) */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 mb-3 scrollbar-none [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {EQUATION_SLIDES.map((slide, idx) => (
          <button
            key={slide.id}
            type="button"
            onClick={() => goToSlide(idx)}
            className={`px-2.5 py-1 rounded-lg text-xs font-semibold whitespace-nowrap transition cursor-pointer shrink-0 ${
              idx === currentIndex
                ? "bg-[#00F5D4]/20 text-[#00F5D4] border border-[#00F5D4]/50 shadow-sm shadow-[#00F5D4]/20"
                : "bg-slate-900/80 text-slate-400 hover:text-slate-200 border border-slate-800/80"
            }`}
          >
            {slide.categoryLabel}
          </button>
        ))}
      </div>

      {/* 4. Tên phản ứng & Danh pháp Quốc tế IUPAC */}
      <div className="mb-3">
        <div className="text-[11px] font-medium text-slate-400 flex items-center gap-1.5">
          <FlaskConical className="w-3.5 h-3.5 text-[#00F5D4] shrink-0" />
          <span>{currentSlide.topic}</span>
        </div>
        <h3 className="text-base sm:text-lg font-bold text-white tracking-tight mt-0.5 leading-snug">
          {currentSlide.title}
        </h3>
        <p className="text-[11px] font-mono text-cyan-300/80 mt-1 line-clamp-1">
          {currentSlide.iupacNames}
        </p>
      </div>

      {/* 5. Chế độ Xem Đa Tầng (Multi-Tab Inspection): Phương trình | Bản chất e | Hiện tượng */}
      <div className="flex items-center gap-2 mb-2 border-b border-slate-800/80 pb-2 overflow-x-auto scrollbar-none [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <button
          type="button"
          onClick={() => setActiveTab("OVERALL")}
          className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 transition cursor-pointer ${
            activeTab === "OVERALL"
              ? "bg-[#00F5D4]/15 text-[#00F5D4] border border-[#00F5D4]/40"
              : "border border-transparent text-slate-400 hover:text-slate-200"
          }`}
        >
          <Atom className="w-3.5 h-3.5 shrink-0" />
          <span>Phương Trình Tổng Quát</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("MECHANISM")}
          className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 transition cursor-pointer ${
            activeTab === "MECHANISM"
              ? "bg-purple-500/15 text-purple-300 border border-purple-500/40"
              : "border border-transparent text-slate-400 hover:text-slate-200"
          }`}
        >
          <Zap className="w-3.5 h-3.5 shrink-0" />
          <span>Bản Chất Ion &amp; e</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("OBSERVATION")}
          className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 transition cursor-pointer ${
            activeTab === "OBSERVATION"
              ? "bg-amber-500/15 text-amber-300 border border-amber-500/40"
              : "border border-transparent text-slate-400 hover:text-slate-200"
          }`}
        >
          <Eye className="w-3.5 h-3.5 shrink-0" />
          <span>Hiện Tượng Thực Nghiệm</span>
        </button>
      </div>

      {/* 6. Vùng Hiển Thị Nội Dung Theo Tab Với Hiệu Ứng Cao Cấp */}
      <div className="relative min-h-[120px] rounded-2xl bg-slate-900/90 border border-slate-800/90 p-4 flex flex-col justify-center items-center shadow-inner overflow-hidden">
        {/* Glow nền mờ huyền ảo theo từng chuyên đề */}
        <div
          className={`absolute inset-0 bg-radial pointer-events-none transition-colors duration-500 ${
            currentSlide.category === "REDOX"
              ? "from-cyan-500/10 via-transparent to-transparent"
              : currentSlide.category === "EQUILIBRIUM"
              ? "from-purple-500/10 via-transparent to-transparent"
              : currentSlide.category === "ORGANIC"
              ? "from-amber-500/10 via-transparent to-transparent"
              : "from-emerald-500/10 via-transparent to-transparent"
          }`}
        />

        <div key={`${currentSlide.id}-${activeTab}`} className="w-full animate-in fade-in zoom-in-95 duration-250">
          {activeTab === "OVERALL" && (
            <div className="text-center text-sm sm:text-base md:text-lg text-white overflow-x-auto py-2">
              <ChemFormula content={currentSlide.formula} block={true} />
            </div>
          )}

          {activeTab === "MECHANISM" && (
            <div className="text-center text-xs sm:text-sm text-purple-200 overflow-x-auto py-1">
              <div className="text-[11px] font-bold uppercase tracking-wider text-purple-400 mb-1">
                {currentSlide.mechanismTitle}
              </div>
              <ChemFormula content={currentSlide.mechanismFormula} block={true} />
            </div>
          )}

          {activeTab === "OBSERVATION" && (
            <div className="text-left text-xs sm:text-sm text-slate-200 space-y-2 py-1">
              <div className="flex items-start gap-2">
                <span className="p-1 rounded bg-amber-500/20 text-amber-300 text-xs shrink-0 mt-0.5">👁</span>
                <p className="leading-relaxed">{currentSlide.observation}</p>
              </div>
              <div className="px-3 py-1.5 rounded-xl bg-slate-950/80 border border-amber-500/30 text-[11px] text-amber-300 font-semibold flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span>Trọng tâm ghi nhớ: {currentSlide.observationHighlight}</span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 7. Bộ 4 Huy Hiệu Trực Quan Tương Thích Chuẩn Hóa */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-300 mt-3.5">
        <div
          className={`flex items-center gap-2 px-3 py-2 rounded-xl border transition-all duration-300 ${
            currentSlide.features.gas
              ? "bg-cyan-500/15 border-cyan-500/40 text-cyan-200 shadow-sm shadow-cyan-500/10"
              : "bg-slate-900/50 border-slate-800/50 text-slate-500 opacity-60"
          }`}
        >
          <span className={`shrink-0 ${currentSlide.features.gas ? "text-cyan-400 font-bold" : "text-slate-600"}`}>✓</span>
          <span className="truncate">
            Chất khí:{" "}
            <strong className="text-cyan-300 font-semibold">
              {currentSlide.features.gas && (
                <>
                  <ChemFormula content="$\uparrow$" />{" "}
                </>
              )}
              {currentSlide.features.gasLabel || "Không"}
            </strong>
          </span>
        </div>

        <div
          className={`flex items-center gap-2 px-3 py-2 rounded-xl border transition-all duration-300 ${
            currentSlide.features.precipitate
              ? "bg-amber-500/15 border-amber-500/40 text-amber-200 shadow-sm shadow-amber-500/10"
              : "bg-slate-900/50 border-slate-800/50 text-slate-500 opacity-60"
          }`}
        >
          <span className={`shrink-0 ${currentSlide.features.precipitate ? "text-amber-400 font-bold" : "text-slate-600"}`}>✓</span>
          <span className="truncate">
            Kết tủa:{" "}
            <strong className="text-amber-300 font-semibold">
              {currentSlide.features.precipitate && (
                <>
                  <ChemFormula content="$\downarrow$" />{" "}
                </>
              )}
              {currentSlide.features.precipitateLabel || "Không"}
            </strong>
          </span>
        </div>

        <div
          className={`flex items-center gap-2 px-3 py-2 rounded-xl border transition-all duration-300 ${
            currentSlide.features.temperature
              ? "bg-rose-500/15 border-rose-500/40 text-rose-200 shadow-sm shadow-rose-500/10"
              : "bg-slate-900/50 border-slate-800/50 text-slate-500 opacity-60"
          }`}
        >
          <span className={`shrink-0 ${currentSlide.features.temperature ? "text-rose-400 font-bold" : "text-slate-600"}`}>✓</span>
          <span className="truncate">
            Đun nóng:{" "}
            <strong className="text-rose-400 font-semibold">
              {currentSlide.features.temperature && (
                <>
                  <ChemFormula content="$t^\circ$" />{" "}
                </>
              )}
              {currentSlide.features.tempLabel || "Nhiệt độ phòng"}
            </strong>
          </span>
        </div>

        <div
          className={`flex items-center gap-2 px-3 py-2 rounded-xl border transition-all duration-300 ${
            currentSlide.features.reversible
              ? "bg-purple-500/15 border-purple-500/40 text-purple-200 shadow-sm shadow-purple-500/10"
              : "bg-slate-900/50 border-slate-800/50 text-slate-500 opacity-60"
          }`}
        >
          <span className={`shrink-0 ${currentSlide.features.reversible ? "text-purple-400 font-bold" : "text-slate-600"}`}>✓</span>
          <span className="truncate">
            Chiều phản ứng:{" "}
            <strong className="text-purple-300 font-semibold">
              {currentSlide.features.reversible ? (
                <>
                  <ChemFormula content="$\rightleftharpoons$" /> Thuận nghịch
                </>
              ) : (
                "Một chiều →"
              )}
            </strong>
          </span>
        </div>
      </div>

      {/* 8. Bottom Bar: Link tới phòng thí nghiệm ảo tương ứng & Bộ Dots hiện đại */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 mt-4 pt-3.5 border-t border-slate-900">
        <Link
          href={currentSlide.relatedLabUrl}
          className="inline-flex items-center gap-1.5 text-xs text-[#00F5D4] hover:underline font-semibold group/link"
        >
          <span>{currentSlide.relatedLabLabel}</span>
          <ExternalLink className="w-3.5 h-3.5 shrink-0 group-hover/link:translate-x-0.5 transition-transform" />
        </Link>

        {/* Dots chỉ báo hiện đại */}
        <div className="flex items-center gap-1.5">
          {EQUATION_SLIDES.map((slide, idx) => (
            <button
              key={slide.id}
              type="button"
              onClick={() => goToSlide(idx)}
              className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${
                idx === currentIndex
                  ? "w-8 bg-[#00F5D4] shadow-sm shadow-[#00F5D4]/60"
                  : "w-2 bg-slate-700 hover:bg-slate-500"
              }`}
              title={slide.title}
              aria-label={`Phương trình ${idx + 1}`}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
