"use client";

import React, { useState, useMemo } from "react";
import {
  BookOpen,
  FlaskConical,
  Atom,
  Flame,
  Zap,
  Sparkles,
  Lightbulb,
  Copy,
  Check,
  ChevronRight,
  Eye,
  CheckCircle2,
  Bookmark,
  Layers,
  ArrowRight,
  Maximize2,
} from "lucide-react";
import { ChemFormula } from "@/components/chem/ChemFormula";

interface LessonTheoryViewerProps {
  contentMarkdown: string;
  topicTitle?: string;
  durationMinutes?: number;
  onNavigateToSimulation?: () => void;
  onNavigateToQuiz?: () => void;
}

interface SectionData {
  id: string;
  title: string;
  rawLines: string[];
}

export function LessonTheoryViewer({
  contentMarkdown,
  topicTitle,
  durationMinutes = 45,
  onNavigateToSimulation,
  onNavigateToQuiz,
}: LessonTheoryViewerProps) {
  const [copiedEq, setCopiedEq] = useState<string | null>(null);
  const [textSize, setTextSize] = useState<"normal" | "large" | "xlarge">("normal");
  const [completedSections, setCompletedSections] = useState<string[]>([]);

  // Parse markdown into sections based on ### or ##
  const sections: SectionData[] = useMemo(() => {
    if (!contentMarkdown) return [];

    const lines = contentMarkdown.split("\n");
    const result: SectionData[] = [];
    let currentSection: SectionData = {
      id: "sec-intro",
      title: "Tổng quan bài học",
      rawLines: [],
    };

    for (const line of lines) {
      const trimmed = line.trim();
      if (trimmed.startsWith("### ") || trimmed.startsWith("## ")) {
        if (currentSection.rawLines.length > 0 || currentSection.title !== "Tổng quan bài học") {
          result.push(currentSection);
        }
        const titleText = trimmed.replace(/^#{2,3}\s+/, "");
        currentSection = {
          id: `sec-${result.length + 1}`,
          title: titleText,
          rawLines: [],
        };
      } else {
        currentSection.rawLines.push(line);
      }
    }

    if (currentSection.rawLines.length > 0 || result.length === 0) {
      result.push(currentSection);
    }

    return result;
  }, [contentMarkdown]);

  const handleCopy = (text: string) => {
    // Extract inner LaTeX for clean clipboard copy
    const cleanText = text.replace(/^\$\$|\$\$$/g, "").trim();
    navigator.clipboard.writeText(cleanText);
    setCopiedEq(text);
    setTimeout(() => setCopiedEq(null), 2000);
  };

  const toggleSectionRead = (secId: string) => {
    setCompletedSections((prev) =>
      prev.includes(secId) ? prev.filter((id) => id !== secId) : [...prev, secId]
    );
  };

  const scrollToSection = (secId: string) => {
    const el = document.getElementById(secId);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  // Determine section icon by keywords
  const getSectionIcon = (title: string, index: number) => {
    const t = title.toLowerCase();
    if (t.includes("cấu tạo") || t.includes("nguyên tử") || t.includes("phân tử") || t.includes("đồng phân")) {
      return <Atom className="w-5 h-5 text-cyan-400" />;
    }
    if (t.includes("tính chất") || t.includes("phản ứng") || t.includes("hóa học")) {
      return <FlaskConical className="w-5 h-5 text-emerald-400" />;
    }
    if (t.includes("thí nghiệm") || t.includes("điều chế") || t.includes("nhận biết")) {
      return <Flame className="w-5 h-5 text-pink-400" />;
    }
    if (t.includes("điện phân") || t.includes("pin") || t.includes("điện cực") || t.includes("năng lượng")) {
      return <Zap className="w-5 h-5 text-amber-400" />;
    }
    if (t.includes("ứng dụng") || t.includes("đời sống") || t.includes("sản xuất")) {
      return <Sparkles className="w-5 h-5 text-purple-400" />;
    }
    return <BookOpen className="w-5 h-5 text-sky-400" />;
  };

  // Render individual content line or block
  const renderLineBlock = (line: string, lineIndex: number) => {
    const trimmed = line.trim();
    if (!trimmed) return null;

    // 1. Display Equations ($$...$$)
    if (trimmed.startsWith("$$") && trimmed.endsWith("$$")) {
      return (
        <div
          key={lineIndex}
          className="my-3.5 p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-slate-950 via-[#0B132B] to-slate-950 border border-cyan-500/30 shadow-lg shadow-cyan-950/20 relative group overflow-x-auto"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-cyan-500/10 text-cyan-300 border border-cyan-500/20 flex items-center gap-1">
              <Zap className="w-3 h-3 text-cyan-400 shrink-0" />
              Phương trình phản ứng hóa học
            </span>
            <button
              onClick={() => handleCopy(trimmed)}
              className="px-2 py-1 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white text-[11px] flex items-center gap-1 transition cursor-pointer shrink-0 whitespace-nowrap"
              title="Sao chép công thức"
            >
              {copiedEq === trimmed ? (
                <>
                  <Check className="w-3 h-3 text-emerald-400 shrink-0" />
                  <span className="text-emerald-400 font-bold">Đã chép</span>
                </>
              ) : (
                <>
                  <Copy className="w-3 h-3 text-slate-400 shrink-0" />
                  <span>Sao chép</span>
                </>
              )}
            </button>
          </div>
          <div className="py-2 text-center text-sm sm:text-base text-cyan-100 overflow-x-auto">
            <ChemFormula content={trimmed} block />
          </div>
        </div>
      );
    }

    // 2. Alert / Pro-Tip / Hiện tượng / Bản chất Box
    if (
      trimmed.includes("*Điểm mấu chốt*:") ||
      trimmed.includes("*Chú ý*:") ||
      trimmed.includes("*Lưu ý*:")
    ) {
      return (
        <div
          key={lineIndex}
          className="my-3 p-3.5 sm:p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-start gap-3 text-amber-200"
        >
          <div className="p-1.5 rounded-xl bg-amber-500/20 text-amber-300 shrink-0 mt-0.5">
            <Lightbulb className="w-4 h-4" />
          </div>
          <div className="min-w-0 flex-1 leading-relaxed">
            <ChemFormula content={trimmed} />
          </div>
        </div>
      );
    }

    if (trimmed.includes("*Hiện tượng*:") || trimmed.includes("Hiện tượng:")) {
      return (
        <div
          key={lineIndex}
          className="my-3 p-3.5 sm:p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-start gap-3 text-emerald-200"
        >
          <div className="p-1.5 rounded-xl bg-emerald-500/20 text-emerald-300 shrink-0 mt-0.5">
            <Eye className="w-4 h-4" />
          </div>
          <div className="min-w-0 flex-1 leading-relaxed">
            <ChemFormula content={trimmed} />
          </div>
        </div>
      );
    }

    if (trimmed.includes("*Bản chất*:") || trimmed.startsWith("Bản chất:")) {
      return (
        <div
          key={lineIndex}
          className="my-3 p-3.5 sm:p-4 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 flex items-start gap-3 text-cyan-100"
        >
          <div className="p-1.5 rounded-xl bg-cyan-500/20 text-cyan-300 shrink-0 mt-0.5">
            <Atom className="w-4 h-4" />
          </div>
          <div className="min-w-0 flex-1 leading-relaxed">
            <ChemFormula content={trimmed} />
          </div>
        </div>
      );
    }

    if (trimmed.includes("*Ứng dụng*:") || trimmed.includes("Ứng dụng:")) {
      return (
        <div
          key={lineIndex}
          className="my-3 p-3.5 sm:p-4 rounded-2xl bg-purple-500/10 border border-purple-500/30 flex items-start gap-3 text-purple-200"
        >
          <div className="p-1.5 rounded-xl bg-purple-500/20 text-purple-300 shrink-0 mt-0.5">
            <Sparkles className="w-4 h-4" />
          </div>
          <div className="min-w-0 flex-1 leading-relaxed">
            <ChemFormula content={trimmed} />
          </div>
        </div>
      );
    }

    // 3. Sub-heading inside section (e.g. 1. Tính chất..., a. Khái niệm...)
    if (/^[0-9]+\.\s+\*\*/.test(trimmed) || /^[a-z]\)\s+\*\*/.test(trimmed)) {
      return (
        <div key={lineIndex} className="pt-3 pb-1">
          <div className="text-sm sm:text-base font-bold text-white flex items-start gap-2">
            <span className="w-2 h-2 rounded-full bg-[#00F5D4] mt-2 shrink-0" />
            <div className="min-w-0 flex-1">
              <ChemFormula content={trimmed} />
            </div>
          </div>
        </div>
      );
    }

    // 4. Nested bullet points (+ ...)
    if (trimmed.startsWith("+ ")) {
      return (
        <div
          key={lineIndex}
          className="ml-5 sm:ml-7 my-1.5 flex items-start gap-2 text-slate-300 leading-relaxed"
        >
          <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 mt-2 shrink-0 opacity-80" />
          <div className="min-w-0 flex-1">
            <ChemFormula content={trimmed.slice(2)} />
          </div>
        </div>
      );
    }

    // 5. Standard bullet point (- ...)
    if (trimmed.startsWith("- ")) {
      return (
        <div
          key={lineIndex}
          className="my-2 flex items-start gap-2.5 text-slate-200 leading-relaxed"
        >
          <span className="w-2 h-2 rounded-md bg-[#00F5D4]/40 border border-[#00F5D4] mt-1.5 shrink-0" />
          <div className="min-w-0 flex-1">
            <ChemFormula content={trimmed.slice(2)} />
          </div>
        </div>
      );
    }

    // 6. Regular Paragraph
    return (
      <div
        key={lineIndex}
        className="my-2 text-slate-200 leading-relaxed"
      >
        <ChemFormula content={trimmed} />
      </div>
    );
  };

  const textSizeClass =
    textSize === "xlarge"
      ? "text-base sm:text-lg"
      : textSize === "large"
      ? "text-sm sm:text-base"
      : "text-xs sm:text-sm";

  return (
    <div className="space-y-6">
      {/* 1. Interactive Header & Table of Contents Ribbon */}
      <div className="rounded-2xl p-4 sm:p-5 bg-gradient-to-r from-slate-900/90 via-[#0D1527] to-slate-900/90 border border-slate-800 shadow-md flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Left: Section Navigator */}
        <div className="space-y-2 flex-1">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <Bookmark className="w-3.5 h-3.5 text-[#00F5D4]" />
            <span className="font-semibold text-slate-300">Mục lục trọng tâm:</span>
            <span className="text-[11px] px-2 py-0.5 rounded-full bg-slate-800 text-slate-400">
              {sections.length} phần học
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {sections.map((sec, idx) => {
              const isDone = completedSections.includes(sec.id);
              return (
                <button
                  key={sec.id}
                  onClick={() => scrollToSection(sec.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer flex items-center gap-1.5 border ${
                    isDone
                      ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30 hover:bg-emerald-500/25"
                      : "bg-slate-950/80 text-slate-300 border-slate-800 hover:border-cyan-500/50 hover:text-white"
                  }`}
                >
                  {isDone ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  ) : (
                    <span className="w-4 h-4 rounded-full bg-slate-800 text-slate-400 text-[10px] flex items-center justify-center font-bold shrink-0">
                      {idx + 1}
                    </span>
                  )}
                  <span className="inline-block max-w-[160px] truncate align-bottom">
                    <ChemFormula content={sec.title} className="font-semibold" />
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Readability Controls (self-start trên mobile để căn thẳng lề trái mục lục và tránh vùng FAB góc phải) */}
        <div className="flex items-center gap-3 shrink-0 self-start md:self-center">
          <div className="flex items-center gap-1 bg-slate-950/90 rounded-xl p-1 border border-slate-800 text-[11px]">
            <span className="px-2 text-slate-500 font-bold whitespace-nowrap shrink-0">Cỡ chữ:</span>
            {(["normal", "large", "xlarge"] as const).map((sz) => (
              <button
                key={sz}
                onClick={() => setTextSize(sz)}
                className={`px-2.5 py-1 rounded-lg font-bold transition cursor-pointer whitespace-nowrap shrink-0 ${
                  textSize === sz
                    ? "bg-[#00F5D4]/20 text-[#00F5D4] border border-[#00F5D4]/40"
                    : "border border-transparent text-slate-400 hover:text-white"
                }`}
              >
                {sz === "normal" ? "A" : sz === "large" ? "A+" : "A++"}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 2. Structured Section Cards */}
      <div className={`space-y-6 ${textSizeClass}`}>
        {sections.map((section, idx) => {
          const isDone = completedSections.includes(section.id);
          return (
            <section
              key={section.id}
              id={section.id}
              className={`rounded-3xl border transition-all duration-300 overflow-hidden ${
                isDone
                  ? "bg-gradient-to-b from-slate-900/80 to-slate-950/90 border-emerald-500/30 shadow-lg shadow-emerald-950/10"
                  : "bg-gradient-to-b from-slate-900/90 via-[#0B1120] to-slate-950 border-slate-800 hover:border-slate-700 shadow-xl"
              }`}
            >
              {/* Section Header */}
              <div className="p-5 sm:p-6 border-b border-slate-800/80 flex items-center justify-between gap-4 bg-slate-950/40">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-slate-800 to-slate-900 border border-slate-700/80 flex items-center justify-center shrink-0 shadow-inner">
                    {getSectionIcon(section.title, idx)}
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#00F5D4] bg-[#00F5D4]/10 px-2 py-0.5 rounded-full border border-[#00F5D4]/20 whitespace-nowrap shrink-0">
                        Phần {idx + 1}
                      </span>
                      {isDone && (
                        <span className="text-[10px] font-bold text-emerald-400 flex items-center gap-1 whitespace-nowrap shrink-0">
                          <CheckCircle2 className="w-3 h-3 shrink-0" /> Đã hoàn thành
                        </span>
                      )}
                    </div>
                    <h2 className="text-base sm:text-lg font-black text-white mt-0.5">
                      <ChemFormula content={section.title} className="font-black" />
                    </h2>
                  </div>
                </div>

                {/* Mark as Done Toggle */}
                <button
                  onClick={() => toggleSectionRead(section.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer flex items-center gap-1.5 shrink-0 whitespace-nowrap border ${
                    isDone
                      ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/40 hover:bg-emerald-500/30"
                      : "bg-slate-900 text-slate-400 border-slate-800 hover:text-white hover:border-slate-600"
                  }`}
                >
                  <CheckCircle2
                    className={`w-3.5 h-3.5 shrink-0 ${
                      isDone ? "text-emerald-400" : "text-slate-500"
                    }`}
                  />
                  <span className="hidden sm:inline">
                    {isDone ? "Đã hiểu" : "Đánh dấu đã hiểu"}
                  </span>
                </button>
              </div>

              {/* Section Body */}
              <div className="p-5 sm:p-7 space-y-2">
                {section.rawLines.map((line, lIdx) => renderLineBlock(line, lIdx))}
              </div>
            </section>
          );
        })}
      </div>

      {/* 3. Action Cards Banner at Bottom */}
      <div className="rounded-3xl p-6 sm:p-7 bg-gradient-to-br from-cyan-950/30 via-slate-900 to-purple-950/30 border border-cyan-500/30 shadow-xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-bold text-[#00F5D4]">
              <Sparkles className="w-4 h-4" />
              <span>Tiếp nối hành trình học tập</span>
            </div>
            <h3 className="text-base sm:text-lg font-black text-white">
              Đã nắm vững lý thuyết? Chuyển sang thực hành trực quan ngay!
            </h3>
            <p className="text-xs text-slate-300">
              Quan sát biến đổi màu sắc, bọt khí và thao tác điều khiển thiết bị thí nghiệm ảo để nhớ bài gấp 3 lần.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {onNavigateToSimulation && (
              <button
                onClick={onNavigateToSimulation}
                className="px-5 py-2.5 rounded-xl text-xs font-black bg-gradient-to-r from-[#00F5D4] to-cyan-400 text-slate-950 hover:brightness-110 shadow-lg shadow-cyan-500/20 transition cursor-pointer flex items-center gap-2"
              >
                <FlaskConical className="w-4 h-4" />
                <span>Mô Phỏng Nhúng</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}

            {onNavigateToQuiz && (
              <button
                onClick={onNavigateToQuiz}
                className="px-5 py-2.5 rounded-xl text-xs font-bold bg-slate-900 text-slate-200 border border-slate-700 hover:border-amber-400/50 hover:text-amber-300 transition cursor-pointer flex items-center gap-2"
              >
                <span>Luyện Tập Nhanh</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
