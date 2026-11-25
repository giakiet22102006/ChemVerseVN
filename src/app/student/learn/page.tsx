"use client";

import React, { useEffect, useState, useMemo, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  BookOpen,
  CheckCircle2,
  Clock,
  Sparkles,
  ArrowRight,
  GraduationCap,
  FlaskConical,
  Zap,
  Layers,
  ChevronRight,
  Play,
  RotateCcw,
  Trophy,
  Filter,
  Search,
  X,
} from "lucide-react";
import { ChemFormula } from "@/components/chem/ChemFormula";
import { useSessionGuard } from "@/components/security/SessionGuardProvider";
import { setActiveGamificationUser } from "@/lib/gamification";

const SUB_MAP: Record<string, string> = {
  "0": "₀", "1": "₁", "2": "₂", "3": "₃", "4": "₄",
  "5": "₅", "6": "₆", "7": "₇", "8": "₈", "9": "₉",
};
const SUP_MAP: Record<string, string> = {
  "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴",
  "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹",
  "+": "⁺", "-": "⁻",
};
const toSub = (s: string) => s.replace(/\d/g, (d) => SUB_MAP[d] || d);
const toSup = (s: string) => s.replace(/[0-9+-]/g, (c) => SUP_MAP[c] || c);

function formatChemicalProse(text: string): string {
  if (!text) return "";
  return text
    .replace(/Delta_([rf])\s*H\^o_298/g, (_, k) => (k === "r" ? "ΔᵣH°₂₉₈" : "ΔfH°₂₉₈"))
    .replace(/10\^(-?\d+)/g, (_, p) => "10" + toSup(p))
    .replace(/\bNOx\b/g, "NOₓ")
    .replace(/([A-Za-z0-9\)])(\d+[+-])(?=$|[\s,.;:)\]])/g, (_, base, chg) => base + toSup(chg))
    .replace(/\b(H|Na|K|Ag|NH4|Cl|Br|I|OH|NO3|HCO3|CH3COO)([+-])(?=$|[\s,.;:)\]])/g, (_, base, sgn) => base + (sgn === "+" ? "⁺" : "⁻"))
    .replace(/\b((?:[A-Z][a-z]?\d*|\([A-Za-z0-9]+\)\d*)+)/g, (m) => {
      if (!/[A-Z]/.test(m) || !/\d/.test(m)) return m;
      if (/^L\d+$/.test(m)) return m;
      return m.replace(/(?<=[A-Za-z\)])(\d+)/g, (d) => toSub(d));
    })
    .replace(/\)(n)\b/g, ")ₙ");
}

function renderIupacSymbol(sym: string) {
  if (/\d/.test(sym) && !/\s/.test(sym)) {
    const normalized = sym.replace(/\)(n)$/, ")_$1");
    return <ChemFormula content={`\\ce{${normalized}}`} />;
  }
  return sym;
}

interface LessonItem {
  id: string;
  title: string;
  slug: string;
  summary: string;
  durationMinutes: number;
  orderIndex: number;
}

interface TopicItem {
  id: string;
  code: string;
  elementSymbol: string;
  atomicNumber: number;
  atomicMass: string;
  title: string;
  grade: number;
  textbookSeries: string;
  colorAccent: string;
  description: string;
  iupacTermsJson: string;
  orderIndex: number;
  lessons: LessonItem[];
  _count?: { questions: number };
}

function StudentLearnRoadmapContent() {
  const { user } = useSessionGuard();
  const searchParams = useSearchParams();
  const gradeParam = searchParams.get("grade");
  const seriesParam = searchParams.get("series");
  const topicParam = searchParams.get("topic");

  const [selectedGrade, setSelectedGrade] = useState<number>(() => {
    if (gradeParam) {
      const g = parseInt(gradeParam, 10);
      if ([10, 11, 12].includes(g)) return g;
    }
    return user?.grade || 12;
  });

  const [topics, setTopics] = useState<TopicItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [completedSlugs, setCompletedSlugs] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedSeries, setSelectedSeries] = useState<"ALL" | "KNTT" | "CTST" | "CD">(() => {
    if (seriesParam && ["ALL", "KNTT", "CTST", "CD"].includes(seriesParam.toUpperCase())) {
      return seriesParam.toUpperCase() as "ALL" | "KNTT" | "CTST" | "CD";
    }
    if (user?.textbookSeries && ["KNTT", "CTST", "CD"].includes(user.textbookSeries)) {
      return user.textbookSeries as "KNTT" | "CTST" | "CD";
    }
    return "ALL";
  });
  const [selectedTopicCode, setSelectedTopicCode] = useState<string>("ALL");
  const hasManualGradeRef = React.useRef(Boolean(gradeParam));
  const hasManualSeriesRef = React.useRef(Boolean(seriesParam));

  // Hydrate initial grade & textbookSeries once authenticated user finishes loading
  useEffect(() => {
    if (!user) return;
    setActiveGamificationUser(user.id);
    if (!hasManualGradeRef.current && !gradeParam && [10, 11, 12].includes(user.grade)) {
      setSelectedGrade(user.grade);
    }
    if (
      !hasManualSeriesRef.current &&
      !seriesParam &&
      ["KNTT", "CTST", "CD"].includes(user.textbookSeries)
    ) {
      setSelectedSeries(user.textbookSeries as "KNTT" | "CTST" | "CD");
    }
  }, [user, gradeParam, seriesParam]);

  // Update selected grade/series if searchParams changes
  useEffect(() => {
    if (gradeParam) {
      const g = parseInt(gradeParam, 10);
      if ([10, 11, 12].includes(g)) {
        setSelectedGrade(g);
      }
    }
    if (seriesParam && ["ALL", "KNTT", "CTST", "CD"].includes(seriesParam.toUpperCase())) {
      setSelectedSeries(seriesParam.toUpperCase() as "ALL" | "KNTT" | "CTST" | "CD");
    }
  }, [gradeParam, seriesParam]);

  // Load completed lessons from localStorage
  useEffect(() => {
    if (typeof window !== "undefined") {
      try {
        const saved = localStorage.getItem("chemverse_completed_lessons");
        if (saved) {
          setCompletedSlugs(JSON.parse(saved));
        }
      } catch (e) {
        console.error(e);
      }
    }
  }, []);

  const fetchTopics = async (grade: number) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/student/lessons?grade=${grade}`, {
        cache: "no-store",
      });
      const data = await res.json();
      if (data.ok) {
        setTopics(data.topics || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setSelectedTopicCode("ALL");
    fetchTopics(selectedGrade);
  }, [selectedGrade]);

  const exactSeriesTopics = useMemo(() => {
    if (selectedSeries === "ALL") return topics;
    return topics.filter((t) => t.textbookSeries === selectedSeries);
  }, [topics, selectedSeries]);

  const usingCoreFallback = selectedSeries !== "ALL" && exactSeriesTopics.length === 0 && topics.length > 0;
  const seriesTopics = usingCoreFallback ? topics : exactSeriesTopics;

  const filteredTopics = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return seriesTopics
      .filter((topic) => {
        if (selectedTopicCode !== "ALL" && topic.code !== selectedTopicCode) {
          return false;
        }
        if (!q) return true;
        const topicMatch =
          topic.title.toLowerCase().includes(q) ||
          topic.description.toLowerCase().includes(q) ||
          topic.code.toLowerCase().includes(q);
        const lessonMatch = (topic.lessons || []).some(
          (l) =>
            l.title.toLowerCase().includes(q) ||
            l.summary.toLowerCase().includes(q)
        );
        return topicMatch || lessonMatch;
      })
      .map((topic) => {
        if (!q) return topic;
        const topicMatch =
          topic.title.toLowerCase().includes(q) ||
          topic.description.toLowerCase().includes(q) ||
          topic.code.toLowerCase().includes(q);
        if (topicMatch) return topic;
        return {
          ...topic,
          lessons: (topic.lessons || []).filter(
            (l) =>
              l.title.toLowerCase().includes(q) ||
              l.summary.toLowerCase().includes(q)
          ),
        };
      });
  }, [seriesTopics, selectedTopicCode, searchQuery]);

  const handleResetFilters = () => {
    setSearchQuery("");
    setSelectedSeries("ALL");
    setSelectedTopicCode("ALL");
  };

  // Smooth scroll to topic if hash or topicParam is present
  useEffect(() => {
    if (!loading && topics.length > 0) {
      const hash = (typeof window !== "undefined" ? window.location.hash.replace("#", "") : "") || topicParam;
      if (hash) {
        setTimeout(() => {
          const el = document.getElementById(hash);
          if (el) {
            el.scrollIntoView({ behavior: "smooth", block: "start" });
          }
        }, 150);
      }
    }
  }, [loading, topics, topicParam]);

  // Calculations for progress
  const allLessons = topics.flatMap((t) => t.lessons);
  const totalLessonsCount = allLessons.length;
  const completedCount = allLessons.filter((l) =>
    completedSlugs.includes(l.slug)
  ).length;
  const progressPercent =
    totalLessonsCount > 0
      ? Math.round((completedCount / totalLessonsCount) * 100)
      : 0;

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 pb-24 space-y-8">
      {/* 1. Header Banner */}
      <section className="relative overflow-hidden rounded-3xl lab-glass-card border border-[#00F5D4]/30 p-6 sm:p-8 bg-gradient-to-br from-slate-900/90 via-[#0A0F1D] to-slate-950">
        <div className="absolute -right-20 -top-20 w-80 h-80 bg-[#00F5D4]/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -left-20 -bottom-20 w-80 h-80 bg-purple-600/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold bg-[#00F5D4]/15 text-[#00F5D4] border border-[#00F5D4]/40">
              <BookOpen className="w-3.5 h-3.5 shrink-0" />
              LỘ TRÌNH BÀI HỌC TƯƠNG TÁC 4-TRONG-1 • GDPT 2018
            </span>
            <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
              Lộ Trình Học Hóa Học — Lớp {selectedGrade}
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 max-w-2xl">
              Học lý thuyết cô đọng, tương tác với phòng thí nghiệm ảo nhúng trực tiếp,
              luyện tập trắc nghiệm tức thì và giải đáp thắc mắc cùng Gia sư Socratic AI.
            </p>
          </div>

          {/* Khối lớp filter */}
          <div className="flex items-center gap-2 p-1.5 rounded-2xl bg-slate-950/80 border border-slate-800 shrink-0">
            {[10, 11, 12].map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => {
                  hasManualGradeRef.current = true;
                  setSelectedGrade(g);
                }}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  selectedGrade === g
                    ? "bg-[#00F5D4] text-slate-950 shadow-md shadow-[#00F5D4]/20"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                Lớp {g}
              </button>
            ))}
          </div>
        </div>

        {/* Tiến độ tổng quan */}
        <div className="mt-6 pt-6 border-t border-slate-800/80 grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-4 rounded-2xl bg-slate-950/70 border border-slate-800/80 flex items-center justify-between">
            <div>
              <div className="text-xs text-slate-400 font-medium">Tiến độ lộ trình</div>
              <div className="text-xl font-black text-[#00F5D4] mt-0.5">
                {progressPercent}% Hoàn thành
              </div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-[#00F5D4]/15 border border-[#00F5D4]/30 flex items-center justify-center text-[#00F5D4]">
              <Trophy className="w-5 h-5" />
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-slate-950/70 border border-slate-800/80 flex items-center justify-between">
            <div>
              <div className="text-xs text-slate-400 font-medium">Số bài học đã xong</div>
              <div className="text-xl font-black text-white mt-0.5">
                {completedCount} / {totalLessonsCount} bài
              </div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-purple-500/15 border border-purple-500/30 flex items-center justify-center text-purple-400">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-slate-950/70 border border-slate-800/80 flex items-center justify-between">
            <div>
              <div className="text-xs text-slate-400 font-medium">Chuyên đề trọng tâm</div>
              <div className="text-xl font-black text-sky-400 mt-0.5">
                {topics.length} Chuyên đề
              </div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-sky-500/15 border border-sky-500/30 flex items-center justify-center text-sky-400">
              <Layers className="w-5 h-5" />
            </div>
          </div>
        </div>
      </section>

      {/* Search, Textbook Series & Topic Filter Bar */}
      <section className="rounded-2xl lab-glass-card border border-slate-800 p-4 sm:p-5 space-y-3">
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
          {/* Search Input */}
          <div className="relative flex-1 min-w-0">
            <Search className="w-4 h-4 text-slate-400 shrink-0 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm tên chuyên đề, bài học, từ khóa (VD: Ester, Glucose, Điện phân...)"
              className="h-11 w-full pl-10 pr-9 rounded-xl bg-slate-950/90 border border-slate-800 focus:border-[#00F5D4] text-xs sm:text-sm text-white placeholder:text-slate-500 outline-none transition"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Xóa từ khóa tìm kiếm"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Textbook Series Pills */}
          <div className="flex items-center gap-1 h-11 bg-slate-950/80 p-1 rounded-xl border border-slate-800 overflow-x-auto scrollbar-none shrink-0">
            {(
              [
                { id: "ALL", label: "Tất cả sách" },
                { id: "KNTT", label: "KNTT" },
                { id: "CTST", label: "CTST" },
                { id: "CD", label: "CD" },
              ] as const
            ).map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  hasManualSeriesRef.current = true;
                  setSelectedSeries(s.id);
                  setSelectedTopicCode("ALL");
                }}
                className={`h-9 px-3 rounded-lg text-xs font-bold transition cursor-pointer whitespace-nowrap shrink-0 inline-flex items-center justify-center ${
                  selectedSeries === s.id
                    ? "bg-[#00F5D4] text-slate-950 shadow-sm"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>

          {/* Topic Dropdown */}
          <div className="flex items-center gap-2 h-11 bg-slate-950/90 px-3 rounded-xl border border-slate-800 lg:w-72">
            <Filter className="w-4 h-4 text-[#00F5D4] shrink-0" />
            <select
              value={selectedTopicCode}
              onChange={(e) => setSelectedTopicCode(e.target.value)}
              aria-label="Lọc theo chuyên đề"
              className="h-full w-full min-w-0 bg-slate-950 text-xs sm:text-sm text-slate-200 font-semibold outline-none cursor-pointer"
            >
              <option value="ALL">Tất cả chuyên đề ({seriesTopics.length})</option>
              {seriesTopics.map((t) => (
                <option key={t.code} value={t.code}>
                  {t.title}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {/* 2. Danh sách Chuyên đề & Cây Kỹ Năng Bài Học (Skill Tree Roadmap) */}
      {loading ? (
        <div className="py-20 text-center text-slate-400 text-sm">
          <FlaskConical className="w-8 h-8 text-[#00F5D4] animate-bounce mx-auto mb-3" />
          Đang tải lộ trình bài học Lớp {selectedGrade}...
        </div>
      ) : topics.length === 0 ? (
        <div className="p-12 text-center text-slate-400 bg-slate-900/50 rounded-3xl border border-slate-800 space-y-3">
          <p className="text-sm">Chưa có bài học nào cho Khối lớp {selectedGrade}.</p>
          <button
            type="button"
            onClick={() => setSelectedGrade(12)}
            className="px-4 py-2 rounded-xl bg-[#00F5D4] text-slate-950 font-bold text-xs cursor-pointer"
          >
            Chuyển sang Lớp 12 trọng tâm
          </button>
        </div>
      ) : filteredTopics.length === 0 ? (
        <div className="p-12 text-center text-slate-400 bg-slate-900/50 rounded-3xl border border-slate-800 space-y-3">
          <p className="text-sm text-white font-semibold">
            Không tìm thấy chuyên đề hoặc bài học nào khớp với bộ lọc hiện tại.
          </p>
          <p className="text-xs text-slate-400">
            Thử đổi từ khóa, chọn lại bộ sách giáo khoa hoặc xóa bộ lọc để xem toàn bộ lộ trình Lớp {selectedGrade}.
          </p>
          <button
            type="button"
            onClick={handleResetFilters}
            className="px-5 py-2.5 rounded-xl bg-[#00F5D4] text-slate-950 font-bold text-xs cursor-pointer"
          >
            Xóa bộ lọc
          </button>
        </div>
      ) : (
        <div className="space-y-8">
          {usingCoreFallback && (
            <div className="p-4 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 text-xs text-cyan-200 flex items-center gap-2.5">
              <Sparkles className="w-4 h-4 text-cyan-300 shrink-0" />
              <span>
                Đang hiển thị khung chuyên đề cốt lõi GDPT 2018 dùng chung của <strong>Lớp {selectedGrade}</strong> cho bộ sách{" "}
                <strong>{selectedSeries}</strong> (chuẩn kiến thức tương đương theo chương trình Bộ GD&amp;ĐT).
              </span>
            </div>
          )}
          {filteredTopics.map((topic, topicIdx) => {
            const topicLessons = topic.lessons || [];
            const topicCompletedCount = topicLessons.filter((l) =>
              completedSlugs.includes(l.slug)
            ).length;
            const topicPercent =
              topicLessons.length > 0
                ? Math.round((topicCompletedCount / topicLessons.length) * 100)
                : 0;

            let iupacTerms: Array<{ symbol: string; iupacName: string }> = [];
            try {
              iupacTerms = JSON.parse(topic.iupacTermsJson || "[]");
            } catch (e) {
              // ignore
            }

            return (
              <div
                key={topic.id}
                id={topic.code}
                className="rounded-3xl lab-glass-card border border-slate-800 p-6 sm:p-8 space-y-6 relative overflow-hidden scroll-mt-24 transition-all duration-300"
                style={{ borderColor: `${topic.colorAccent}40` }}
              >
                {/* Glow góc thẻ */}
                <div
                  className="absolute -right-10 -bottom-10 w-48 h-48 rounded-full blur-3xl pointer-events-none opacity-20"
                  style={{ backgroundColor: topic.colorAccent }}
                />

                {/* Tiêu đề Chuyên đề */}
                <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border-b border-slate-800/80 pb-5">
                  <div className="flex items-center gap-4">
                    {/* Badge Sư phạm nhận diện Chuyên đề & Khối lớp */}
                    <div
                      className="w-14 h-14 rounded-2xl flex flex-col items-center justify-center p-1 font-mono shrink-0 shadow-lg"
                      style={{
                        backgroundColor: `${topic.colorAccent}15`,
                        border: `1.5px solid ${topic.colorAccent}60`,
                        boxShadow: `0 0 16px ${topic.colorAccent}25`,
                      }}
                    >
                      <span
                        className="text-[10px] font-bold uppercase tracking-wider"
                        style={{ color: topic.colorAccent }}
                      >
                        CĐ {String(topicIdx + 1).padStart(2, "0")}
                      </span>
                      <span
                        className="text-base font-black leading-none mt-0.5"
                        style={{ color: topic.colorAccent }}
                      >
                        L{topic.grade || selectedGrade}
                      </span>
                    </div>

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-slate-300 whitespace-nowrap shrink-0">
                          CHUYÊN ĐỀ #{topicIdx + 1}
                        </span>
                        <span className="text-xs text-slate-400">
                          Bộ sách: <strong>{topic.textbookSeries}</strong>
                        </span>
                      </div>
                      <h2 className="text-lg sm:text-xl font-bold text-white mt-1">
                        {topic.title}
                      </h2>
                    </div>
                  </div>

                  {/* Tiến độ chuyên đề */}
                  <div className="flex items-center gap-4 w-full md:w-auto justify-between md:justify-end">
                    <div className="text-left md:text-right">
                      <div className="text-[11px] text-slate-400 font-medium">Tiến độ hoàn thành</div>
                      <div
                        className="text-sm font-bold font-mono"
                        style={{ color: topic.colorAccent }}
                      >
                        {topicCompletedCount} / {topicLessons.length} bài ({topicPercent}%)
                      </div>
                    </div>
                    {/* Vòng tròn phần trăm */}
                    <div className="w-11 h-11 rounded-full border-2 border-slate-800 flex items-center justify-center text-[11px] font-mono font-bold text-white shrink-0">
                      {topicPercent}%
                    </div>
                  </div>
                </div>

                {/* Mô tả & Thuật ngữ IUPAC */}
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                  {topic.description}
                </p>

                {iupacTerms.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <span className="text-[11px] font-mono text-slate-400 mr-1">
                      Danh pháp trọng tâm:
                    </span>
                    {iupacTerms.slice(0, 4).map((term, i) => (
                      <span
                        key={i}
                        className="text-[11px] px-2 py-0.5 rounded-lg bg-slate-900/90 border border-slate-800 text-slate-200 font-mono inline-flex items-center gap-1"
                      >
                        <span>{renderIupacSymbol(term.symbol)}</span>
                        <span>➔</span>
                        <strong className="text-[#00F5D4]">{term.iupacName}</strong>
                      </span>
                    ))}
                  </div>
                )}

                {/* Danh sách các bài học thuộc Chuyên đề */}
                <div className="space-y-3 pt-2">
                  <div className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                    <BookOpen className="w-3.5 h-3.5 text-[#00F5D4] shrink-0" />
                    Các Bài Học Trong Chuyên Đề:
                  </div>

                  <div className="grid grid-cols-1 gap-3">
                    {topicLessons.map((lesson, lessonIdx) => {
                      const isCompleted = completedSlugs.includes(lesson.slug);

                      return (
                        <div
                          key={lesson.id}
                          className={`p-4 sm:p-5 rounded-2xl border transition-all duration-300 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 ${
                            isCompleted
                              ? "bg-emerald-500/5 border-emerald-500/30"
                              : "bg-slate-950/80 border-slate-800/80 hover:border-slate-700 hover:bg-slate-900/50"
                          }`}
                        >
                          <div className="flex items-start gap-3.5 min-w-0">
                            {/* Icon trạng thái */}
                            <div
                              className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                                isCompleted
                                  ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/40"
                                  : "bg-slate-900 text-slate-400 border border-slate-800"
                              }`}
                            >
                              {isCompleted ? (
                                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                              ) : (
                                <span className="font-mono text-xs font-bold">
                                  {lessonIdx + 1}
                                </span>
                              )}
                            </div>

                            <div className="space-y-1 min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <h3 className="text-sm font-bold text-white hover:text-[#00F5D4] transition">
                                  <Link href={`/student/learn/${lesson.slug}`}>
                                    {lesson.title}
                                  </Link>
                                </h3>
                                {isCompleted && (
                                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 whitespace-nowrap shrink-0">
                                    ĐÃ HOÀN THÀNH
                                  </span>
                                )}
                              </div>
                              <p className="text-xs text-slate-400 line-clamp-2">
                                {formatChemicalProse(lesson.summary)}
                              </p>
                              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500 font-mono pt-1">
                                <span className="flex items-center gap-1 text-slate-400 whitespace-nowrap">
                                  <Clock className="w-3 h-3 shrink-0" />
                                  {lesson.durationMinutes} phút học
                                </span>
                                <span>•</span>
                                <span className="text-slate-400">
                                  Tích hợp Mô phỏng &amp; Trắc nghiệm
                                </span>
                              </div>
                            </div>
                          </div>

                          {/* Nút hành động */}
                          <Link
                            href={`/student/learn/${lesson.slug}`}
                            className={`w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition shadow-md shrink-0 whitespace-nowrap cursor-pointer ${
                              isCompleted
                                ? "bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-700"
                                : "bg-gradient-to-r from-[#00F5D4] to-cyan-400 text-slate-950 hover:brightness-110 shadow-[#00F5D4]/20"
                            }`}
                          >
                            <span>{isCompleted ? "Ôn lại bài học" : "Bắt đầu học ngay"}</span>
                            <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                          </Link>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </main>
  );
}

export default function StudentLearnRoadmapPage() {
  return (
    <Suspense
      fallback={
        <div className="py-20 text-center text-slate-400 text-sm">
          <FlaskConical className="w-8 h-8 text-[#00F5D4] animate-bounce mx-auto mb-3" />
          Đang tải lộ trình học Hóa học...
        </div>
      }
    >
      <StudentLearnRoadmapContent />
    </Suspense>
  );
}
