"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Filter,
  FlaskConical,
  GraduationCap,
  Info,
  Loader2,
  ShieldAlert,
} from "lucide-react";
import { PeriodicElementCard } from "@/components/chem/PeriodicElementCard";
import { TitrationBuretteProgressBar } from "@/components/chem/TitrationBuretteProgressBar";
import { ChemFormula } from "@/components/chem/ChemFormula";
import { ChemicalRadarChart } from "@/components/chem/ChemicalRadarChart";
import {
  DEFAULT_DAILY_QUESTS,
  DEFAULT_STARTING_XP,
  type DailyQuest,
  type ElementProgress,
  type GamificationSnapshot,
  getElementProgress,
} from "@/lib/gamification";
import { GamificationSection } from "./_components/GamificationSection";
import { AuxiliaryToolsSection, QuickActionHub } from "./_components/QuickActionHub";

interface StudentProfileResponse {
  ok: boolean;
  user: {
    id: string;
    email: string;
    fullName: string;
    role: string;
    grade: number;
    textbookSeries: string;
    activeSessionId: string;
    activeDeviceFingerprint: string | null;
  };
  topics: Array<{
    id: string;
    code: string;
    atomicNumber: number;
    elementSymbol: string;
    atomicMass: string;
    title: string;
    grade: number;
    textbookSeries: string;
    colorAccent: string;
    description: string;
    iupacTermsJson: string;
    _count?: { lessons: number; questions: number };
  }>;
  exams: Array<{
    id: string;
    code: string;
    title: string;
    durationMinutes: number;
    totalScore: number;
    _count: { questions: number };
    submissions?: Array<{
      id: string;
      totalScore: number;
      submittedAt: string;
    }>;
  }>;
  submissions: Array<{
    id: string;
    examId: string;
    totalScore: number;
    part1Score: number;
    part2Score: number;
    part3Score: number;
    submittedAt: string;
    exam?: { code: string; title: string };
  }>;
  recentSessions: Array<{
    id: string;
    sessionId: string;
    deviceName: string;
    browser: string;
    os: string;
    ipAddress: string;
    status: string;
    loginAt: string;
    revokedByDevice: string | null;
  }>;
}

function StudentDashboardContent() {
  const searchParams = useSearchParams();
  const forbiddenPortal = searchParams.get("forbiddenPortal");

  const [data, setData] = useState<StudentProfileResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedGrade, setSelectedGrade] = useState<number>(12);
  const [selectedTextbook, setSelectedTextbook] = useState<string>("KNTT");
  const [savingPrefs, setSavingPrefs] = useState(false);

  const [studentXp, setStudentXp] = useState<number>(DEFAULT_STARTING_XP);
  const [currentStreak, setCurrentStreak] = useState<number>(0);
  const [longestStreak, setLongestStreak] = useState<number>(0);
  const [dailyQuests, setDailyQuests] = useState<DailyQuest[]>(DEFAULT_DAILY_QUESTS);
  const [elementProgress, setElementProgress] = useState<ElementProgress>(() =>
    getElementProgress(DEFAULT_STARTING_XP)
  );

  useEffect(() => {
    let cancelled = false;
    const loadProfileAndGamification = async () => {
      setLoading(true);
      try {
        const [profileRes, gamificationRes] = await Promise.all([
          fetch("/api/student/profile", { cache: "no-store" }),
          fetch("/api/student/gamification", { cache: "no-store" }).catch(() => null),
        ]);

        const json: StudentProfileResponse = await profileRes.json();
        if (!cancelled && json.ok && json.user) {
          setData(json);
          setSelectedGrade(json.user.grade || 12);
          setSelectedTextbook(json.user.textbookSeries || "KNTT");
        }

        if (!cancelled && gamificationRes && gamificationRes.ok) {
          const gJson = (await gamificationRes.json()) as { ok?: boolean } & Partial<GamificationSnapshot>;
          if (gJson.ok) {
            const nextXp = typeof gJson.xp === "number" ? gJson.xp : DEFAULT_STARTING_XP;
            setStudentXp(nextXp);
            setCurrentStreak(typeof gJson.currentStreak === "number" ? gJson.currentStreak : 0);
            setLongestStreak(typeof gJson.longestStreak === "number" ? gJson.longestStreak : 0);
            if (Array.isArray(gJson.dailyQuests)) {
              setDailyQuests(gJson.dailyQuests);
            }
            setElementProgress(gJson.elementProgress ?? getElementProgress(nextXp));
          }
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };
    void loadProfileAndGamification();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleUpdatePreferences = async (newGrade: number, newTextbook: string) => {
    setSelectedGrade(newGrade);
    setSelectedTextbook(newTextbook);
    setSavingPrefs(true);
    try {
      const res = await fetch("/api/student/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ grade: newGrade, textbookSeries: newTextbook }),
      });
      const json: { ok?: boolean } = await res.json();
      if (json.ok && data) {
        setData({
          ...data,
          user: { ...data.user, grade: newGrade, textbookSeries: newTextbook },
        });
      }
    } finally {
      setSavingPrefs(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-6 py-20 text-center text-ink-secondary text-sm">
        <Loader2 className="w-7 h-7 text-accent animate-spin mx-auto mb-3" />
        Đang tải không gian học tập của học sinh...
      </div>
    );
  }

  const gradeTopics = (data?.topics || []).filter((t) => t.grade === selectedGrade);
  const seriesTopics = gradeTopics.filter((t) => t.textbookSeries === selectedTextbook);
  const usingCoreFallback = seriesTopics.length === 0 && gradeTopics.length > 0;
  const filteredTopics = usingCoreFallback ? gradeTopics : seriesTopics;

  const latestSub = data?.submissions?.[0];
  const hasSubmissions = Boolean(latestSub);
  const radarScores = latestSub
    ? {
        iupacTheory: Math.round(((latestSub.part1Score ?? 0) / 4.5) * 100),
        conservationCalc: Math.round(((latestSub.part3Score ?? 0) / 1.5) * 100),
        labPractical: Math.round(((latestSub.totalScore ?? 0) / 10) * 95),
        trueFalseHandling: Math.round(((latestSub.part2Score ?? 0) / 4.0) * 100),
      }
    : { iupacTheory: 0, conservationCalc: 0, labPractical: 0, trueFalseHandling: 0 };

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 pb-24 space-y-8">
      {forbiddenPortal && (
        <div className="flex items-center gap-3 p-4 rounded-2xl bg-phenol-soft border border-phenol/30 text-sm text-phenol-ink">
          <ShieldAlert className="w-5 h-5 text-phenol shrink-0" />
          <span>
            <strong>Thông báo:</strong> Bạn không có quyền truy cập khu vực {forbiddenPortal}. Hệ
            thống đã điều hướng bạn về khu vực học tập dành cho học sinh.
          </span>
        </div>
      )}

      <section className="bg-surface border border-line rounded-3xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-6">
          <div className="space-y-2 min-w-0">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-accent-soft text-accent-ink border border-accent/20">
              <GraduationCap className="w-3.5 h-3.5 shrink-0" />
              Học viên GDPT 2018
            </span>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-ink tracking-tight">
              {data?.user?.fullName
                ? `Xin chào, ${data.user.fullName}`
                : "Xin chào học viên ChemVerse"}
            </h1>
            <p className="text-sm text-ink-secondary">
              {data?.user?.email ? (
                <>
                  Tài khoản: <strong className="text-ink font-semibold">{data.user.email}</strong>{" "}
                  •{" "}
                </>
              ) : null}
              Đang học: <strong className="text-ink font-semibold">Lớp {selectedGrade}</strong> •
              Bộ sách{" "}
              <strong className="text-ink font-semibold">
                {selectedTextbook === "KNTT"
                  ? "Kết nối tri thức"
                  : selectedTextbook === "CTST"
                  ? "Chân trời sáng tạo"
                  : "Cánh diều"}
              </strong>
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-subtle border border-line text-sm space-y-2.5 min-w-[260px]">
            <div className="flex items-center justify-between gap-4">
              <span className="text-ink-secondary">Trạng thái</span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-success-soft text-success-ink text-xs font-semibold border border-success/25">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" /> Sẵn sàng ôn luyện
              </span>
            </div>
            <div className="flex items-center justify-between gap-4 pt-2 border-t border-line">
              <span className="text-ink-secondary">Mục tiêu</span>
              <span className="text-accent-ink font-semibold">Kỳ thi THPT 2025</span>
            </div>
            <div className="flex items-center justify-between gap-4">
              <span className="text-ink-secondary">Chương trình</span>
              <span className="text-ink font-medium">GDPT 2018</span>
            </div>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-subtle border border-line flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-ink">
            <Filter className="w-4 h-4 text-accent shrink-0" />
            <span>Tùy chỉnh lộ trình học tập</span>
            {savingPrefs && (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-accent-ink whitespace-nowrap shrink-0">
                <Loader2 className="w-3.5 h-3.5 animate-spin" /> Đang lưu...
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
            <div
              role="group"
              aria-label="Chọn khối lớp"
              className="flex flex-wrap items-center gap-1 bg-surface p-1 rounded-xl border border-line-strong text-sm max-w-full"
            >
              <span className="text-ink-muted px-2 text-xs font-medium whitespace-nowrap shrink-0">
                Khối lớp
              </span>
              {[10, 11, 12].map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => void handleUpdatePreferences(g, selectedTextbook)}
                  className={`px-2.5 sm:px-3 py-1 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    selectedGrade === g
                      ? "bg-accent text-white"
                      : "text-ink-secondary hover:text-ink hover:bg-subtle"
                  }`}
                >
                  Lớp {g}
                </button>
              ))}
            </div>

            <div
              role="group"
              aria-label="Chọn bộ sách giáo khoa"
              className="flex items-center gap-1 bg-surface p-1 rounded-xl border border-line-strong text-sm"
            >
              <span className="text-ink-muted px-2.5 text-xs font-medium whitespace-nowrap shrink-0">
                Bộ sách
              </span>
              {[
                { code: "KNTT", label: "Kết nối tri thức" },
                { code: "CTST", label: "Chân trời sáng tạo" },
                { code: "CD", label: "Cánh diều" },
              ].map((book) => (
                <button
                  key={book.code}
                  type="button"
                  onClick={() => void handleUpdatePreferences(selectedGrade, book.code)}
                  title={book.label}
                  className={`px-3 py-1 rounded-lg text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    selectedTextbook === book.code
                      ? "bg-accent text-white"
                      : "text-ink-secondary hover:text-ink hover:bg-subtle"
                  }`}
                >
                  {book.code}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      <GamificationSection
        studentXp={studentXp}
        currentStreak={currentStreak}
        longestStreak={longestStreak}
        elementProgress={elementProgress}
        dailyQuests={dailyQuests}
      />

      <QuickActionHub />

      {!hasSubmissions && (
        <div className="p-4 sm:p-5 rounded-2xl bg-accent-soft border border-accent/25 flex flex-wrap sm:flex-nowrap items-center justify-between gap-4 text-sm text-ink-secondary">
          <div className="flex items-start sm:items-center gap-3">
            <Info className="w-5 h-5 text-accent shrink-0 mt-0.5 sm:mt-0" />
            <span>
              <strong className="text-ink font-semibold">Bắt đầu đo năng lực hóa học:</strong> Bạn
              chưa thực hiện bài thi nào. Hãy làm một đề thi thử THPT 2025 hoặc bài tập lớp học để
              hệ thống thống kê 4 trục năng lực và tiến độ chuẩn độ.
            </span>
          </div>
          <Link href="/student/exams" className="btn-primary text-sm shrink-0">
            Làm bài thi thử
            <ArrowRight className="w-4 h-4 shrink-0" />
          </Link>
        </div>
      )}

      <ChemicalRadarChart competencies={radarScores} />

      <TitrationBuretteProgressBar
        answeredCount={latestSub ? Math.round((latestSub.totalScore / 10) * 28) : 0}
        totalQuestions={28}
      />

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-bold text-ink flex items-center gap-2">
              <FlaskConical className="w-5 h-5 text-copper shrink-0" />
              Lộ trình chuyên đề hóa học — Lớp {selectedGrade}{" "}
              <span className="tabular-nums">({filteredTopics.length} chuyên đề)</span>
            </h2>
            <p className="text-sm text-ink-secondary mt-0.5">
              Hệ thống chuyên đề theo chương trình GDPT 2018 kết hợp danh pháp thay thế IUPAC.
            </p>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-sm text-ink-muted hidden sm:block">
              <ChemFormula content="$\ce{CuSO4.5H2O} \quad \text{IUPAC 2025}$" />
            </span>
            <Link href="/student/learn" className="btn-primary text-sm">
              <BookOpen className="w-4 h-4 shrink-0" />
              <span>Xem lộ trình chi tiết</span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </Link>
          </div>
        </div>

        {usingCoreFallback && (
          <div className="p-3.5 rounded-2xl bg-copper-soft border border-copper/25 text-sm text-copper-ink flex items-center gap-2.5">
            <Info className="w-4 h-4 text-copper shrink-0" />
            <span>
              Đang hiển thị khung chuyên đề cốt lõi GDPT 2018 dùng chung của{" "}
              <strong>Lớp {selectedGrade}</strong> cho bộ sách <strong>{selectedTextbook}</strong>{" "}
              (cùng chuẩn kiến thức trọng tâm thi THPT 2025).
            </span>
          </div>
        )}

        {filteredTopics.length === 0 ? (
          <div className="p-8 text-center text-ink-secondary bg-surface rounded-2xl border border-line text-sm">
            Chưa có chuyên đề cho khối lớp này. Vui lòng chuyển sang Lớp 10, 11 hoặc 12.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {filteredTopics.map((topic, idx) => (
              <PeriodicElementCard
                key={topic.id}
                atomicNumber={topic.atomicNumber}
                elementSymbol={topic.elementSymbol}
                atomicMass={topic.atomicMass}
                title={topic.title}
                grade={topic.grade}
                textbookSeries={topic.textbookSeries}
                topicCode={topic.code}
                chapterIndex={idx + 1}
                colorAccent={topic.colorAccent}
                iupacTerms={JSON.parse(topic.iupacTermsJson || "[]")}
                href={`/student/learn?grade=${topic.grade}&series=${selectedTextbook}#${topic.code}`}
              />
            ))}
          </div>
        )}
      </section>

      <AuxiliaryToolsSection />
    </main>
  );
}

export default function StudentDashboardPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-ink-secondary text-sm">Đang tải...</div>}>
      <StudentDashboardContent />
    </Suspense>
  );
}
