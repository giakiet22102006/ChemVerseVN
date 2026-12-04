"use client";

import React, { useEffect, useState, useMemo, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { Sparkles, FlaskConical, Filter, Search, X } from "lucide-react";
import { useSessionGuard } from "@/components/security/SessionGuardProvider";
import { setActiveGamificationUser } from "@/lib/gamification";
import { type TextbookSeriesFilter, type TopicItem } from "./_data/types";
import { RoadmapHeader } from "./_components/RoadmapHeader";
import { TopicCard } from "./_components/TopicCard";

const SERIES_OPTIONS: ReadonlyArray<{ id: TextbookSeriesFilter; label: string }> = [
  { id: "ALL", label: "Tất cả sách" },
  { id: "KNTT", label: "KNTT" },
  { id: "CTST", label: "CTST" },
  { id: "CD", label: "CD" },
];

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
  const [loadError, setLoadError] = useState<string | null>(null);
  const [completedSlugs, setCompletedSlugs] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedSeries, setSelectedSeries] = useState<TextbookSeriesFilter>(() => {
    if (seriesParam && ["ALL", "KNTT", "CTST", "CD"].includes(seriesParam.toUpperCase())) {
      return seriesParam.toUpperCase() as TextbookSeriesFilter;
    }
    if (user?.textbookSeries && ["KNTT", "CTST", "CD"].includes(user.textbookSeries)) {
      return user.textbookSeries as TextbookSeriesFilter;
    }
    return "ALL";
  });
  const [selectedTopicCode, setSelectedTopicCode] = useState<string>("ALL");
  const hasManualGradeRef = React.useRef(Boolean(gradeParam));
  const hasManualSeriesRef = React.useRef(Boolean(seriesParam));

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
      setSelectedSeries(user.textbookSeries as TextbookSeriesFilter);
    }
  }, [user, gradeParam, seriesParam]);

  useEffect(() => {
    if (gradeParam) {
      const g = parseInt(gradeParam, 10);
      if ([10, 11, 12].includes(g)) {
        setSelectedGrade(g);
      }
    }
    if (seriesParam && ["ALL", "KNTT", "CTST", "CD"].includes(seriesParam.toUpperCase())) {
      setSelectedSeries(seriesParam.toUpperCase() as TextbookSeriesFilter);
    }
  }, [gradeParam, seriesParam]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const saved = localStorage.getItem("chemverse_completed_lessons");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          setCompletedSlugs(parsed);
        }
      }
    } catch {
      setCompletedSlugs([]);
    }
  }, []);

  const fetchTopics = async (grade: number) => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await fetch(`/api/student/lessons?grade=${grade}`, {
        cache: "no-store",
      });
      const data = await res.json();
      if (data.ok) {
        setTopics(data.topics || []);
      } else {
        setTopics([]);
        setLoadError(data.error || "Không thể tải danh sách bài học.");
      }
    } catch {
      setTopics([]);
      setLoadError("Lỗi kết nối máy chủ khi tải lộ trình bài học.");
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

  const usingCoreFallback =
    selectedSeries !== "ALL" && exactSeriesTopics.length === 0 && topics.length > 0;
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
          (l) => l.title.toLowerCase().includes(q) || l.summary.toLowerCase().includes(q)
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
            (l) => l.title.toLowerCase().includes(q) || l.summary.toLowerCase().includes(q)
          ),
        };
      });
  }, [seriesTopics, selectedTopicCode, searchQuery]);

  const handleResetFilters = () => {
    setSearchQuery("");
    setSelectedSeries("ALL");
    setSelectedTopicCode("ALL");
  };

  useEffect(() => {
    if (!loading && topics.length > 0) {
      const hash =
        (typeof window !== "undefined" ? window.location.hash.replace("#", "") : "") || topicParam;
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

  const allLessons = topics.flatMap((t) => t.lessons);
  const totalLessonsCount = allLessons.length;
  const completedCount = allLessons.filter((l) => completedSlugs.includes(l.slug)).length;
  const progressPercent =
    totalLessonsCount > 0 ? Math.round((completedCount / totalLessonsCount) * 100) : 0;

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 pb-24 space-y-8">
      <RoadmapHeader
        selectedGrade={selectedGrade}
        onSelectGrade={(g) => {
          hasManualGradeRef.current = true;
          setSelectedGrade(g);
        }}
        progressPercent={progressPercent}
        completedCount={completedCount}
        totalLessonsCount={totalLessonsCount}
        topicsCount={topics.length}
      />

      {/* Search, Textbook Series & Topic Filter Bar */}
      <section className="rounded-2xl lab-glass-card border border-slate-800 p-4 sm:p-5 space-y-3">
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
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

          <div className="flex items-center gap-1 h-11 bg-slate-950/80 p-1 rounded-xl border border-slate-800 overflow-x-auto scrollbar-none shrink-0">
            {SERIES_OPTIONS.map((s) => (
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

      {/* Danh sách Chuyên đề */}
      {loading ? (
        <div className="py-20 text-center text-slate-400 text-sm">
          <FlaskConical className="w-8 h-8 text-[#00F5D4] animate-bounce mx-auto mb-3" />
          Đang tải lộ trình bài học Lớp {selectedGrade}...
        </div>
      ) : loadError ? (
        <div className="p-12 text-center text-slate-300 bg-rose-950/20 rounded-3xl border border-rose-500/30 space-y-3">
          <p className="text-sm text-rose-300 font-semibold">{loadError}</p>
          <button
            type="button"
            onClick={() => fetchTopics(selectedGrade)}
            className="px-4 py-2 rounded-xl bg-[#00F5D4] text-slate-950 font-bold text-xs cursor-pointer"
          >
            Thử tải lại
          </button>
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
            Thử đổi từ khóa, chọn lại bộ sách giáo khoa hoặc xóa bộ lọc để xem toàn bộ lộ trình Lớp{" "}
            {selectedGrade}.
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
                Đang hiển thị khung chuyên đề cốt lõi GDPT 2018 dùng chung của{" "}
                <strong>Lớp {selectedGrade}</strong> cho bộ sách{" "}
                <strong>{selectedSeries}</strong> (chuẩn kiến thức tương đương theo chương trình Bộ
                GD&amp;ĐT).
              </span>
            </div>
          )}
          {filteredTopics.map((topic, topicIdx) => (
            <TopicCard
              key={topic.id}
              topic={topic}
              topicIdx={topicIdx}
              selectedGrade={selectedGrade}
              completedSlugs={completedSlugs}
            />
          ))}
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
