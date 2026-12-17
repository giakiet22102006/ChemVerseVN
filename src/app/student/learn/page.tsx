"use client";

import React, { useEffect, useState, useMemo, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { Filter, Info, Loader2, Search, X } from "lucide-react";
import { useSessionGuard } from "@/components/security/SessionGuardProvider";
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
    let cancelled = false;
    const loadProgress = async () => {
      try {
        const res = await fetch("/api/student/lessons/progress", { cache: "no-store" });
        if (!res.ok) return;
        const json = (await res.json()) as {
          ok?: boolean;
          completedLessonSlugs?: string[];
        };
        if (!cancelled && json.ok && Array.isArray(json.completedLessonSlugs)) {
          setCompletedSlugs(json.completedLessonSlugs);
        }
      } catch {
        // Giữ nguyên danh sách trống nếu mất mạng tạm thời
      }
    };
    void loadProgress();
    return () => {
      cancelled = true;
    };
  }, [user?.id]);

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
      <section className="rounded-2xl bg-surface border border-line p-4 sm:p-5 space-y-3">
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
          <div className="relative flex-1 min-w-0">
            <Search className="w-4 h-4 text-ink-muted shrink-0 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm tên chuyên đề, bài học, từ khóa (VD: Ester, Glucose, Điện phân...)"
              className="h-11 w-full pl-10 pr-9 rounded-xl bg-surface border border-line-strong focus:border-accent text-sm text-ink placeholder:text-ink-muted outline-none transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Xóa từ khóa tìm kiếm"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink cursor-pointer transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div
            role="group"
            aria-label="Lọc theo bộ sách giáo khoa"
            className="flex items-center gap-1 h-11 bg-subtle p-1 rounded-xl border border-line overflow-x-auto scrollbar-none shrink-0"
          >
            {SERIES_OPTIONS.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  hasManualSeriesRef.current = true;
                  setSelectedSeries(s.id);
                  setSelectedTopicCode("ALL");
                }}
                className={`h-9 px-3 rounded-lg text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 inline-flex items-center justify-center ${
                  selectedSeries === s.id
                    ? "bg-accent text-white"
                    : "text-ink-secondary hover:text-ink"
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 h-11 bg-surface px-3 rounded-xl border border-line-strong lg:w-72">
            <Filter className="w-4 h-4 text-accent shrink-0" />
            <select
              value={selectedTopicCode}
              onChange={(e) => setSelectedTopicCode(e.target.value)}
              aria-label="Lọc theo chuyên đề"
              className="h-full w-full min-w-0 bg-surface text-sm text-ink font-medium outline-none cursor-pointer"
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
        <div className="py-20 text-center text-ink-secondary text-sm">
          <Loader2 className="w-7 h-7 text-accent animate-spin mx-auto mb-3" />
          Đang tải lộ trình bài học Lớp {selectedGrade}...
        </div>
      ) : loadError ? (
        <div className="p-12 text-center bg-phenol-soft rounded-3xl border border-phenol/30 space-y-3">
          <p className="text-sm text-phenol-ink font-semibold">{loadError}</p>
          <button
            type="button"
            onClick={() => fetchTopics(selectedGrade)}
            className="btn-primary text-sm"
          >
            Thử tải lại
          </button>
        </div>
      ) : topics.length === 0 ? (
        <div className="p-12 text-center text-ink-secondary bg-surface rounded-3xl border border-line space-y-3">
          <p className="text-sm">Chưa có bài học nào cho khối lớp {selectedGrade}.</p>
          <button
            type="button"
            onClick={() => setSelectedGrade(12)}
            className="btn-primary text-sm"
          >
            Chuyển sang Lớp 12 trọng tâm
          </button>
        </div>
      ) : filteredTopics.length === 0 ? (
        <div className="p-12 text-center text-ink-secondary bg-surface rounded-3xl border border-line space-y-3">
          <p className="text-base text-ink font-semibold">
            Không tìm thấy chuyên đề hoặc bài học nào khớp với bộ lọc hiện tại.
          </p>
          <p className="text-sm text-ink-secondary">
            Thử đổi từ khóa, chọn lại bộ sách giáo khoa hoặc xóa bộ lọc để xem toàn bộ lộ trình Lớp{" "}
            {selectedGrade}.
          </p>
          <button type="button" onClick={handleResetFilters} className="btn-primary text-sm">
            Xóa bộ lọc
          </button>
        </div>
      ) : (
        <div className="space-y-8">
          {usingCoreFallback && (
            <div className="p-4 rounded-2xl bg-copper-soft border border-copper/25 text-sm text-copper-ink flex items-center gap-2.5">
              <Info className="w-4 h-4 text-copper shrink-0" />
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
        <div className="py-20 text-center text-ink-secondary text-sm">
          <Loader2 className="w-7 h-7 text-accent animate-spin mx-auto mb-3" />
          Đang tải lộ trình học hóa học...
        </div>
      }
    >
      <StudentLearnRoadmapContent />
    </Suspense>
  );
}
