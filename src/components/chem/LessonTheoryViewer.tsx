"use client";

import React, { useState, useMemo } from "react";
import {
  BookOpen,
  FlaskConical,
  Atom,
  Flame,
  Zap,
  Lightbulb,
  Copy,
  Check,
  ChevronRight,
  Eye,
  CheckCircle2,
  Bookmark,
  ArrowRight,
  Compass,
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
  topicTitle: _topicTitle,
  durationMinutes: _durationMinutes = 45,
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

  const getSectionIcon = (title: string) => {
    const t = title.toLowerCase();
    if (
      t.includes("cấu tạo") ||
      t.includes("nguyên tử") ||
      t.includes("phân tử") ||
      t.includes("đồng phân")
    ) {
      return <Atom className="w-5 h-5 text-accent" />;
    }
    if (t.includes("tính chất") || t.includes("phản ứng") || t.includes("hóa học")) {
      return <FlaskConical className="w-5 h-5 text-copper" />;
    }
    if (t.includes("thí nghiệm") || t.includes("điều chế") || t.includes("nhận biết")) {
      return <Flame className="w-5 h-5 text-sodium" />;
    }
    if (
      t.includes("điện phân") ||
      t.includes("pin") ||
      t.includes("điện cực") ||
      t.includes("năng lượng")
    ) {
      return <Zap className="w-5 h-5 text-warning" />;
    }
    if (t.includes("ứng dụng") || t.includes("đời sống") || t.includes("sản xuất")) {
      return <Compass className="w-5 h-5 text-accent" />;
    }
    return <BookOpen className="w-5 h-5 text-accent" />;
  };

  const renderLineBlock = (line: string, lineIndex: number) => {
    const trimmed = line.trim();
    if (!trimmed) return null;

    // 1. Display Equations ($$...$$)
    if (trimmed.startsWith("$$") && trimmed.endsWith("$$")) {
      return (
        <div
          key={lineIndex}
          className="my-4 p-4 sm:p-5 rounded-2xl bg-subtle border border-line-strong relative overflow-x-auto"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-accent-soft text-accent-ink border border-accent/20 flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5 text-accent shrink-0" />
              Phương trình phản ứng hóa học
            </span>
            <button
              type="button"
              onClick={() => handleCopy(trimmed)}
              className="px-2.5 py-1 rounded-lg bg-surface hover:bg-accent-soft border border-line-strong text-ink-secondary hover:text-accent-ink text-xs font-medium flex items-center gap-1 transition-colors cursor-pointer shrink-0 whitespace-nowrap"
              title="Sao chép công thức"
            >
              {copiedEq === trimmed ? (
                <>
                  <Check className="w-3.5 h-3.5 text-success shrink-0" />
                  <span className="text-success-ink font-semibold">Đã chép</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 shrink-0" />
                  <span>Sao chép</span>
                </>
              )}
            </button>
          </div>
          <div className="py-2 text-center text-base text-ink overflow-x-auto">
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
          className="my-3 p-4 rounded-2xl bg-warning-soft border border-warning/30 flex items-start gap-3 text-ink"
        >
          <div className="p-1.5 rounded-xl bg-surface text-warning-ink border border-warning/25 shrink-0 mt-0.5">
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
          className="my-3 p-4 rounded-2xl bg-copper-soft border border-copper/30 flex items-start gap-3 text-ink"
        >
          <div className="p-1.5 rounded-xl bg-surface text-copper-ink border border-copper/25 shrink-0 mt-0.5">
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
          className="my-3 p-4 rounded-2xl bg-accent-soft border border-accent/25 flex items-start gap-3 text-ink"
        >
          <div className="p-1.5 rounded-xl bg-surface text-accent-ink border border-accent/20 shrink-0 mt-0.5">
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
          className="my-3 p-4 rounded-2xl bg-subtle border border-line-strong flex items-start gap-3 text-ink"
        >
          <div className="p-1.5 rounded-xl bg-surface text-accent-ink border border-line shrink-0 mt-0.5">
            <Compass className="w-4 h-4" />
          </div>
          <div className="min-w-0 flex-1 leading-relaxed">
            <ChemFormula content={trimmed} />
          </div>
        </div>
      );
    }

    // 3. Sub-heading inside section
    if (/^[0-9]+\.\s+\*\*/.test(trimmed) || /^[a-z]\)\s+\*\*/.test(trimmed)) {
      return (
        <div key={lineIndex} className="pt-3 pb-1">
          <div className="text-base font-semibold text-ink flex items-start gap-2">
            <span className="w-2 h-2 rounded-full bg-accent mt-2 shrink-0" />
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
          className="ml-5 sm:ml-7 my-1.5 flex items-start gap-2 text-ink-secondary leading-relaxed"
        >
          <span className="w-1.5 h-1.5 rounded-full bg-accent mt-2.5 shrink-0" />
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
          className="my-2 flex items-start gap-2.5 text-ink leading-relaxed"
        >
          <span className="w-2 h-2 rounded-sm bg-accent/20 border border-accent mt-2 shrink-0" />
          <div className="min-w-0 flex-1">
            <ChemFormula content={trimmed.slice(2)} />
          </div>
        </div>
      );
    }

    // 6. Regular Paragraph
    return (
      <div key={lineIndex} className="my-2 text-ink leading-relaxed">
        <ChemFormula content={trimmed} />
      </div>
    );
  };

  const textSizeClass =
    textSize === "xlarge"
      ? "text-lg"
      : textSize === "large"
      ? "text-base"
      : "text-sm sm:text-base";

  return (
    <div className="space-y-6">
      {/* 1. Interactive Header & Table of Contents Ribbon */}
      <div className="rounded-2xl p-4 sm:p-5 bg-surface border border-line flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-2.5 flex-1">
          <div className="flex items-center gap-2 text-xs text-ink-secondary">
            <Bookmark className="w-3.5 h-3.5 text-accent shrink-0" />
            <span className="font-semibold text-ink">Mục lục trọng tâm</span>
            <span className="px-2 py-0.5 rounded-full bg-subtle border border-line text-ink-muted tabular-nums">
              {sections.length} phần học
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {sections.map((sec, idx) => {
              const isDone = completedSections.includes(sec.id);
              return (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => scrollToSection(sec.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer flex items-center gap-1.5 border ${
                    isDone
                      ? "bg-success-soft text-success-ink border-success/30 hover:bg-success/15"
                      : "bg-subtle text-ink-secondary border-line hover:border-accent/40 hover:text-ink"
                  }`}
                >
                  {isDone ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-success shrink-0" />
                  ) : (
                    <span className="w-4 h-4 rounded-full bg-surface border border-line-strong text-ink-secondary text-[11px] flex items-center justify-center font-semibold shrink-0 tabular-nums">
                      {idx + 1}
                    </span>
                  )}
                  <span className="text-left leading-snug">
                    <ChemFormula content={sec.title} className="font-semibold" />
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0 self-start md:self-center">
          <div
            role="group"
            aria-label="Điều chỉnh cỡ chữ"
            className="flex items-center gap-1 bg-subtle rounded-xl p-1 border border-line text-xs"
          >
            <span className="px-2 text-ink-muted font-medium whitespace-nowrap shrink-0">
              Cỡ chữ
            </span>
            {(["normal", "large", "xlarge"] as const).map((sz) => (
              <button
                key={sz}
                type="button"
                onClick={() => setTextSize(sz)}
                className={`px-2.5 py-1 rounded-lg font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  textSize === sz
                    ? "bg-accent text-white"
                    : "text-ink-secondary hover:text-ink"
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
              className={`rounded-3xl border overflow-hidden transition-colors bg-surface ${
                isDone ? "border-success/40" : "border-line"
              }`}
            >
              <div
                className={`p-5 sm:p-6 border-b flex items-center justify-between gap-4 ${
                  isDone ? "bg-success-soft/40 border-success/25" : "bg-subtle/60 border-line"
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-surface border border-line flex items-center justify-center shrink-0">
                    {getSectionIcon(section.title)}
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-semibold text-accent-ink bg-accent-soft px-2.5 py-0.5 rounded-full border border-accent/20 whitespace-nowrap shrink-0 tabular-nums">
                        Phần {idx + 1}
                      </span>
                      {isDone && (
                        <span className="text-xs font-semibold text-success-ink flex items-center gap-1 whitespace-nowrap shrink-0">
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" /> Đã hoàn thành
                        </span>
                      )}
                    </div>
                    <h2 className="font-display text-base sm:text-lg font-bold text-ink mt-0.5">
                      <ChemFormula content={section.title} className="font-bold" />
                    </h2>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => toggleSectionRead(section.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer flex items-center gap-1.5 shrink-0 whitespace-nowrap border ${
                    isDone
                      ? "bg-success-soft text-success-ink border-success/30 hover:bg-success/15"
                      : "bg-surface text-ink-secondary border-line-strong hover:text-ink hover:bg-subtle"
                  }`}
                >
                  <CheckCircle2
                    className={`w-3.5 h-3.5 shrink-0 ${
                      isDone ? "text-success" : "text-ink-muted"
                    }`}
                  />
                  <span className="hidden sm:inline">
                    {isDone ? "Đã hiểu" : "Đánh dấu đã hiểu"}
                  </span>
                </button>
              </div>

              <div className="p-5 sm:p-7 space-y-2">
                {section.rawLines.map((line, lIdx) => renderLineBlock(line, lIdx))}
              </div>
            </section>
          );
        })}
      </div>

      {/* 3. Action Cards Banner at Bottom */}
      <div className="rounded-3xl p-6 sm:p-7 bg-accent-soft/60 border border-accent/25 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h3 className="font-display text-lg font-bold text-ink">
              Đã nắm vững lý thuyết? Chuyển sang thực hành
            </h3>
            <p className="text-sm text-ink-secondary">
              Quan sát biến đổi màu sắc, bọt khí trong mô phỏng thí nghiệm hoặc làm ngay câu hỏi
              luyện tập để củng cố kiến thức.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {onNavigateToSimulation && (
              <button
                type="button"
                onClick={onNavigateToSimulation}
                className="btn-primary text-sm"
              >
                <FlaskConical className="w-4 h-4 shrink-0" />
                <span>Mô phỏng nhúng</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </button>
            )}

            {onNavigateToQuiz && (
              <button
                type="button"
                onClick={onNavigateToQuiz}
                className="btn-secondary text-sm"
              >
                <span>Luyện tập nhanh</span>
                <ChevronRight className="w-4 h-4 shrink-0" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
