"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import {
  FlaskConical,
  Box,
  Swords,
  FileCheck2,
  Bot,
  TableProperties,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Play,
  Pause,
} from "lucide-react";

interface FeatureSlide {
  id: string;
  badge: {
    text: string;
    icon: React.ElementType;
    color: string;
  };
  title: string;
  highlight: string;
  description: string;
  ctaPrimary: {
    label: string;
    href: string;
    icon: React.ElementType;
  };
  ctaSecondary?: {
    label: string;
    href: string;
  };
  preview: {
    statusDotColor: string;
    statusTitle: string;
    statusSub: string;
    metricLabel: string;
    metricValue: string;
    metricBarPercent: number;
    metricBarGradient: string;
    tagsHeader: string;
    tags: string[];
    accentGradient: string;
  };
}

const FEATURE_SLIDES: FeatureSlide[] = [
  {
    id: "virtual-lab",
    badge: {
      text: "Thực Nghiệm Đột Phá 2026",
      icon: FlaskConical,
      color: "bg-emerald-500/20 border-emerald-400/40 text-emerald-300",
    },
    title: "Phòng Thí Nghiệm Ảo",
    highlight: "Mô Phỏng Phản Ứng 100% Chân Thực",
    description:
      "Tương tác thực tế với điện phân dung dịch, chuẩn độ acid - base, quan sát bọt khí bay hơi và kết tủa kim loại an toàn không cháy nổ.",
    ctaPrimary: {
      label: "Vào Phòng Thí Nghiệm",
      href: "/student/virtual-lab",
      icon: FlaskConical,
    },
    ctaSecondary: {
      label: "Chuỗi Phản Ứng",
      href: "/student/reaction-chains",
    },
    preview: {
      statusDotColor: "bg-emerald-400",
      statusTitle: "Điện Phân Dung Dịch CuSO₄",
      statusSub: "Anode O₂ ↑ | Cathode Cu ↓",
      metricLabel: "Khối lượng đồng bám Cathode:",
      metricValue: "Δm = +1.28g Cu",
      metricBarPercent: 88,
      metricBarGradient: "from-emerald-400 to-[#00F5D4]",
      tagsHeader: "Công nghệ mô phỏng tương tác:",
      tags: ["✓ Đổi màu chỉ thị", "✓ Chuẩn độ Burette", "✓ Ăn mòn điện hóa", "✓ Đồ thị pH"],
      accentGradient: "from-emerald-500/20 via-teal-500/10 to-transparent",
    },
  },
  {
    id: "molecular-3d",
    badge: {
      text: "Công Nghệ 3D Tương Tác Cao",
      icon: Box,
      color: "bg-cyan-500/20 border-cyan-400/40 text-cyan-300",
    },
    title: "Mô Hình Phân Tử 3D",
    highlight: "Xưởng Tự Lắp Ghép Nguyên Tử",
    description:
      "Khám phá góc liên kết 360°, tự tay kéo thả các nguyên tử Carbon, Hydrogen, Oxygen để lắp ráp hợp chất mới với thuật toán Auto-Bão Hòa Hydrogen thông minh.",
    ctaPrimary: {
      label: "Mở Xưởng Lắp Ghép 3D",
      href: "/student/molecular-3d",
      icon: Box,
    },
    ctaSecondary: {
      label: "Bảng Tuần Hoàn 118",
      href: "/tools/periodic-table",
    },
    preview: {
      statusDotColor: "bg-cyan-400",
      statusTitle: "Cấu Trúc Không Gian 360°",
      statusSub: "Ethanol (C₂H₅OH) & Vòng Benzene",
      metricLabel: "Góc liên kết nguyên tử:",
      metricValue: "∠C-O-H ≈ 109.5°",
      metricBarPercent: 95,
      metricBarGradient: "from-cyan-400 to-[#00F5D4]",
      tagsHeader: "Tính năng lắp ráp:",
      tags: ["✓ Tự ghép liên kết", "✓ Auto-Bão hòa Hydrogen", "✓ Xoay 360 độ", "✓ Cấu hình e"],
      accentGradient: "from-cyan-500/20 via-sky-500/10 to-transparent",
    },
  },
  {
    id: "chembattle",
    badge: {
      text: "Đấu Trường Đối Kháng 1v1",
      icon: Swords,
      color: "bg-rose-500/20 border-rose-400/40 text-rose-300",
    },
    title: "Đấu Trường ChemBattle",
    highlight: "Tạo Phòng Thi Đấu Realtime",
    description:
      "Tạo phòng thi đấu riêng với mã PIN độc quyền, mời bạn bè cùng lớp tranh tài đối kháng tốc độ và cùng nhau leo bảng xếp hạng toàn quốc.",
    ctaPrimary: {
      label: "Vào Đấu Trường 1v1",
      href: "/student/chembattle",
      icon: Swords,
    },
    ctaSecondary: {
      label: "Bảng Xếp Hạng",
      href: "/student/dashboard",
    },
    preview: {
      statusDotColor: "bg-rose-400",
      statusTitle: "Trận Đấu Realtime #CHEM-2025",
      statusSub: "Đang so găng trực tiếp 1v1",
      metricLabel: "Tỷ số đối kháng hiện tại:",
      metricValue: "950 pts ⚔️ 920 pts",
      metricBarPercent: 78,
      metricBarGradient: "from-rose-500 to-amber-400",
      tagsHeader: "Tính năng phòng đấu:",
      tags: ["✓ Tạo phòng nhanh", "✓ Mã PIN riêng tư", "✓ Ma trận 2025", "✓ BXH Quốc Gia"],
      accentGradient: "from-rose-500/20 via-pink-500/10 to-transparent",
    },
  },
  {
    id: "exams-2025",
    badge: {
      text: "Đổi Mới Đề Thi 2025+",
      icon: FileCheck2,
      color: "bg-amber-500/20 border-amber-400/40 text-amber-300",
    },
    title: "Phòng Luyện Đề Chuẩn",
    highlight: "Cấu Trúc 3 Phần Chuẩn Bộ GD&ĐT",
    description:
      "Ngân hàng đề thi phân hóa cao: Phần I (Trắc nghiệm nhiều lựa chọn), Phần II (Đúng / Sai ngữ cảnh thí nghiệm), Phần III (Trả lời ngắn điền số).",
    ctaPrimary: {
      label: "Luyện Đề Chuẩn 2025",
      href: "/student/exams",
      icon: FileCheck2,
    },
    ctaSecondary: {
      label: "Lộ Trình Ôn Thi 12",
      href: "/student/learn?grade=12",
    },
    preview: {
      statusDotColor: "bg-amber-400",
      statusTitle: "Đề Minh Họa Tốt Nghiệp 2025",
      statusSub: "50 Phút • 28 Câu hỏi 3 phần",
      metricLabel: "Độ chuẩn xác theo ma trận Bộ:",
      metricValue: "100% Khung Đề 2025",
      metricBarPercent: 100,
      metricBarGradient: "from-amber-400 to-[#00F5D4]",
      tagsHeader: "Cấu trúc đề chuẩn:",
      tags: ["✓ 18 Câu Trắc nghiệm", "✓ 4 Câu Đúng/Sai", "✓ 6 Câu Điền số", "✓ Lời giải chi tiết"],
      accentGradient: "from-amber-500/20 via-orange-500/10 to-transparent",
    },
  },
  {
    id: "ai-tutor",
    badge: {
      text: "Trí Tuệ Nhân Tạo 24/7",
      icon: Bot,
      color: "bg-purple-500/20 border-purple-400/40 text-purple-300",
    },
    title: "Gia Sư AI Socratic",
    highlight: "Đồng Hành Giải Theo 4 Định Luật",
    description:
      "Không giải vẹt, AI định hướng tư duy khoa học theo phương pháp Socratic, bám sát 4 định luật: Bảo toàn khối lượng, electron, điện tích và nguyên tố.",
    ctaPrimary: {
      label: "Hỏi Gia Sư AI Ngay",
      href: "/student/ai-tutor",
      icon: Bot,
    },
    ctaSecondary: {
      label: "Bảng Tuần Hoàn 118",
      href: "/tools/periodic-table",
    },
    preview: {
      statusDotColor: "bg-purple-400",
      statusTitle: "Socratic AI Chemical Engine",
      statusSub: "Phản hồi thông minh < 1 giây",
      metricLabel: "Độ chính xác tư duy bảo toàn:",
      metricValue: "99.8% Chuẩn SGK Mới",
      metricBarPercent: 99,
      metricBarGradient: "from-purple-500 to-[#00F5D4]",
      tagsHeader: "Phương pháp định hướng:",
      tags: ["✓ 4 Định luật bảo toàn", "✓ Tư duy phản biện", "✓ 3 Bộ SGK mới", "✓ Hỗ trợ 24/7"],
      accentGradient: "from-purple-500/20 via-indigo-500/10 to-transparent",
    },
  },
  {
    id: "periodic-table",
    badge: {
      text: "Tra Cứu Khoa Học IUPAC",
      icon: TableProperties,
      color: "bg-teal-500/20 border-teal-400/40 text-teal-300",
    },
    title: "Bảng Tuần Hoàn 118",
    highlight: "Phát Âm Song Ngữ & Dãy Điện Hóa",
    description:
      "Tra cứu độ âm điện, cấu hình electron, bán kính nguyên tử, bảng tính tan và phát âm tiếng Anh quốc tế chuẩn hóa cho 118 nguyên tố.",
    ctaPrimary: {
      label: "Tra Cứu Nguyên Tố",
      href: "/tools/periodic-table",
      icon: TableProperties,
    },
    ctaSecondary: {
      label: "Bảng Tính Tan",
      href: "/tools/chem-reference",
    },
    preview: {
      statusDotColor: "bg-teal-400",
      statusTitle: "Bảng Tuần Hoàn 118 Nguyên Tố",
      statusSub: "Chuẩn IUPAC & Phiên Âm Quốc Tế",
      metricLabel: "Dữ liệu tra cứu tương tác:",
      metricValue: "118 Elements Live",
      metricBarPercent: 100,
      metricBarGradient: "from-teal-400 to-[#00F5D4]",
      tagsHeader: "Công cụ tích hợp:",
      tags: ["✓ Phát âm tiếng Anh", "✓ Bảng tính tan", "✓ Dãy điện hóa", "✓ Quy tắc Alpha"],
      accentGradient: "from-teal-500/20 via-emerald-500/10 to-transparent",
    },
  },
];

const AUTOPLAY_INTERVAL = 6000; // 6 giây mỗi slide

export function HeroFeatureSlider() {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const isHoveredRef = useRef(false);

  const nextSlide = useCallback(() => {
    setCurrentIndex((prev) => (prev + 1) % FEATURE_SLIDES.length);
  }, []);

  const prevSlide = useCallback(() => {
    setCurrentIndex((prev) => (prev - 1 + FEATURE_SLIDES.length) % FEATURE_SLIDES.length);
  }, []);

  const goToSlide = (idx: number) => {
    setCurrentIndex(idx);
  };

  // Vòng lặp autoplay chuẩn như Tuyen-dung-IT (không có thanh chạy)
  useEffect(() => {
    if (!isPlaying) return;

    const timer = setInterval(() => {
      if (!isHoveredRef.current) {
        nextSlide();
      }
    }, AUTOPLAY_INTERVAL);

    return () => clearInterval(timer);
  }, [isPlaying, nextSlide]);

  return (
    <div
      className="relative overflow-hidden rounded-2xl sm:rounded-3xl bg-slate-950/95 border border-slate-800/80 shadow-2xl select-none group transition-all duration-300 hover:border-slate-700"
      onMouseEnter={() => {
        isHoveredRef.current = true;
      }}
      onMouseLeave={() => {
        isHoveredRef.current = false;
      }}
    >
      {/* 1. Ambient Radial Morphing Glow (Tiết chế opacity tinh tế) */}
      <div
        className={`absolute top-0 right-0 w-56 h-56 sm:w-72 sm:h-72 rounded-full blur-[80px] pointer-events-none opacity-40 transition-colors duration-1000 ${
          currentIndex === 0
            ? "bg-emerald-500/15"
            : currentIndex === 1
            ? "bg-cyan-500/15"
            : currentIndex === 2
            ? "bg-rose-500/15"
            : currentIndex === 3
            ? "bg-amber-500/15"
            : currentIndex === 4
            ? "bg-purple-500/15"
            : "bg-teal-500/15"
        }`}
      />

      {/* 2. Hệ thống Morph Grid Carousel */}
      <div className="hero-morph-carousel">
        {FEATURE_SLIDES.map((slide, idx) => {
          const isActive = idx === currentIndex;
          const BadgeIcon = slide.badge.icon;
          const PrimaryIcon = slide.ctaPrimary.icon;

          return (
            <div
              key={slide.id}
              className={`hero-morph-slide px-13 py-5 sm:px-16 sm:py-6 lg:py-7 ${isActive ? "active" : ""}`}
              aria-hidden={!isActive}
              inert={!isActive || undefined}
            >
              {/* Top Row: Badge & Số trang / Nút tạm dừng */}
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3 slide-morph-text">
                <div
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-[11px] sm:text-xs font-semibold uppercase tracking-wider ${slide.badge.color}`}
                >
                  <BadgeIcon className="w-3.5 h-3.5 shrink-0" />
                  <span>{slide.badge.text}</span>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="text-[11px] font-medium text-slate-300 whitespace-nowrap tabular-nums">
                    {idx + 1} / {FEATURE_SLIDES.length}
                  </span>
                  <button
                    type="button"
                    tabIndex={isActive ? undefined : -1}
                    onClick={() => setIsPlaying(!isPlaying)}
                    aria-label={isPlaying ? "Tạm dừng tự động trượt" : "Tiếp tục trượt"}
                    className="min-w-[44px] min-h-[44px] p-2.5 flex items-center justify-center rounded-lg bg-slate-900 border border-slate-800 hover:bg-slate-800 text-slate-300 hover:text-white transition cursor-pointer"
                    title={isPlaying ? "Tạm dừng tự động trượt" : "Tiếp tục trượt"}
                  >
                    {isPlaying ? <Pause className="w-3.5 h-3.5 shrink-0" /> : <Play className="w-3.5 h-3.5 text-[#00F5D4] shrink-0" />}
                  </button>
                </div>
              </div>

              {/* Title & Description with Morph Stagger */}
              <div className="slide-morph-text mb-4">
                <h2 className="font-extrabold text-lg sm:text-xl text-white tracking-tight leading-snug">
                  {slide.title}{" "}
                  <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#00F5D4] via-cyan-300 to-sky-300">
                    {slide.highlight}
                  </span>
                </h2>
                <p className="text-slate-300 text-xs sm:text-sm mt-1.5 leading-relaxed line-clamp-2">
                  {slide.description}
                </p>
              </div>

              {/* Interactive Preview Mockup Card - Solid Surface chống drop FPS */}
              <div className="slide-morph-card bg-slate-900/95 border border-slate-800 rounded-2xl p-3.5 sm:p-4 shadow-lg relative overflow-hidden mb-4">
                {/* Subtle Accent Hue */}
                <div
                  className={`absolute inset-0 bg-gradient-to-br ${slide.preview.accentGradient} pointer-events-none opacity-50`}
                />

                {/* Header Mockup */}
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-800 mb-3 relative z-10">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className={`w-2 h-2 rounded-full shrink-0 ${slide.preview.statusDotColor} ring-4 ring-white/5`} />
                    <span className="font-bold text-xs sm:text-sm text-white">
                      {slide.preview.statusTitle}
                    </span>
                  </div>
                  <span className="text-[11px] font-medium text-slate-300 whitespace-nowrap">
                    {slide.preview.statusSub}
                  </span>
                </div>

                {/* Metric & Progress */}
                <div className="relative z-10 space-y-1.5 mb-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="text-slate-300 font-medium">{slide.preview.metricLabel}</span>
                    <span className="font-bold text-[#00F5D4] text-xs sm:text-sm shrink-0 whitespace-nowrap">
                      {slide.preview.metricValue}
                    </span>
                  </div>
                  <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full bg-gradient-to-r ${slide.preview.metricBarGradient} transition-all duration-700`}
                      style={{ width: `${slide.preview.metricBarPercent}%` }}
                    />
                  </div>
                </div>

                {/* Feature Tags */}
                <div className="relative z-10 space-y-1.5">
                  <div className="text-[11px] font-semibold text-slate-300 uppercase tracking-wider">
                    {slide.preview.tagsHeader}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {slide.preview.tags.map((tag, tIdx) => (
                      <span
                        key={tIdx}
                        className="bg-slate-800/80 border border-slate-700/60 text-slate-200 text-[11px] font-medium px-2 py-0.5 rounded-md"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Action Buttons - Academic Tech Styling */}
              <div className="slide-morph-text flex items-center gap-2.5 flex-wrap">
                <Link
                  href={slide.ctaPrimary.href}
                  tabIndex={isActive ? undefined : -1}
                  className="inline-flex items-center gap-1.5 sm:gap-2 bg-[#00F5D4] hover:bg-[#00e0c2] text-slate-950 font-bold text-xs sm:text-sm px-3.5 sm:px-4 py-2.5 rounded-xl shadow-sm transition-all hover:scale-[1.01] active:scale-[0.99] cursor-pointer whitespace-nowrap max-w-full"
                >
                  <PrimaryIcon className="w-4 h-4 shrink-0" />
                  <span>{slide.ctaPrimary.label}</span>
                  <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                </Link>

                {slide.ctaSecondary && (
                  <Link
                    href={slide.ctaSecondary.href}
                    tabIndex={isActive ? undefined : -1}
                    className="inline-flex items-center gap-1.5 bg-slate-900 hover:bg-slate-800 border border-slate-700/80 text-slate-200 hover:text-white font-medium text-xs sm:text-sm px-3.5 py-2.5 rounded-xl transition-all whitespace-nowrap"
                  >
                    <span>{slide.ctaSecondary.label}</span>
                  </Link>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* 3. Nút chuyển Slide Trước / Sau (Thiết kế Kính Mờ Pha Lê như Tuyen-dung-IT) */}
      <button
        type="button"
        onClick={prevSlide}
        className="absolute left-1 sm:left-2 top-1/2 -translate-y-1/2 w-10 h-10 sm:w-11 sm:h-11 min-w-[40px] min-h-[40px] sm:min-w-[44px] sm:min-h-[44px] rounded-full bg-black/50 hover:bg-black/75 active:scale-90 backdrop-blur-md text-white flex items-center justify-center border border-white/20 hover:border-white/50 transition-all duration-300 cursor-pointer shadow-lg z-20 group/nav"
        aria-label="Slide trước"
      >
        <ChevronLeft className="w-4 h-4 shrink-0 text-white transition-transform duration-200 group-hover/nav:-translate-x-0.5" />
      </button>

      <button
        type="button"
        onClick={nextSlide}
        className="absolute right-1 sm:right-2 top-1/2 -translate-y-1/2 w-10 h-10 sm:w-11 sm:h-11 min-w-[40px] min-h-[40px] sm:min-w-[44px] sm:min-h-[44px] rounded-full bg-black/50 hover:bg-black/75 active:scale-90 backdrop-blur-md text-white flex items-center justify-center border border-white/20 hover:border-white/50 transition-all duration-300 cursor-pointer shadow-lg z-20 group/nav"
        aria-label="Slide kế tiếp"
      >
        <ChevronRight className="w-4 h-4 shrink-0 text-white transition-transform duration-200 group-hover/nav:translate-x-0.5" />
      </button>

      {/* 4. Chấm tròn chỉ báo (Dock Kính Mờ Cao Cấp như Tuyen-dung-IT) */}
      <div className="flex items-center justify-center pb-3.5 pt-1 relative z-20">
        <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-black/40 backdrop-blur-md border border-white/15 shadow-sm">
          {FEATURE_SLIDES.map((slide, idx) => (
            <button
              key={slide.id}
              type="button"
              onClick={() => goToSlide(idx)}
              className="min-w-[28px] min-h-[28px] flex items-center justify-center p-1 cursor-pointer group/dot"
              title={slide.title}
              aria-label={`Slide ${idx + 1}`}
            >
              <span
                className={`block h-2 rounded-full transition-all duration-500 ${
                  idx === currentIndex
                    ? "w-8 bg-white shadow-[0_0_12px_rgba(255,255,255,0.9)]"
                    : "w-2 bg-white/40 group-hover/dot:bg-white/80"
                }`}
              />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
