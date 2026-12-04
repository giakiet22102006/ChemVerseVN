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
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import { PeriodicElementCard } from "@/components/chem/PeriodicElementCard";
import { TitrationBuretteProgressBar } from "@/components/chem/TitrationBuretteProgressBar";
import { ChemFormula } from "@/components/chem/ChemFormula";
import { ChemicalRadarChart } from "@/components/chem/ChemicalRadarChart";
import {
  DailyQuest,
  getDailyQuests,
  getElementProgress,
  getStudentXp,
  setActiveGamificationUser,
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

  const [studentXp, setStudentXp] = useState(350);
  const [dailyQuests, setDailyQuests] = useState<DailyQuest[]>([]);
  const userIdRef = React.useRef<string | undefined>(undefined);

  useEffect(() => {
    setStudentXp(getStudentXp(userIdRef.current));
    setDailyQuests(getDailyQuests(userIdRef.current));

    const handleXpUpdate = () => {
      setStudentXp(getStudentXp(userIdRef.current));
      setDailyQuests(getDailyQuests(userIdRef.current));
    };
    window.addEventListener("chemverse-xp-updated", handleXpUpdate);
    return () => window.removeEventListener("chemverse-xp-updated", handleXpUpdate);
  }, []);

  const elementProgress = getElementProgress(studentXp);

  useEffect(() => {
    const loadProfile = async () => {
      setLoading(true);
      try {
        const res = await fetch("/api/student/profile", { cache: "no-store" });
        const json: StudentProfileResponse = await res.json();
        if (json.ok && json.user) {
          setData(json);
          setSelectedGrade(json.user.grade || 12);
          setSelectedTextbook(json.user.textbookSeries || "KNTT");
          userIdRef.current = json.user.id;
          setActiveGamificationUser(json.user.id);
          setStudentXp(getStudentXp(json.user.id));
          setDailyQuests(getDailyQuests(json.user.id));
        }
      } finally {
        setLoading(false);
      }
    };
    void loadProfile();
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
      <div className="max-w-7xl mx-auto px-6 py-20 text-center text-slate-400 text-sm">
        <FlaskConical className="w-8 h-8 text-[#00F5D4] animate-bounce mx-auto mb-3" />
        Đang khởi tạo không gian Molecular Lab của Học sinh...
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
        <div className="flex items-center gap-3 p-4 rounded-2xl bg-rose-500/15 border border-[#FF2A85]/50 text-xs text-rose-200">
          <ShieldAlert className="w-5 h-5 text-[#FF2A85] shrink-0" />
          <span>
            <strong>Thông báo:</strong> Bạn không có quyền truy cập khu vực {forbiddenPortal}. Hệ thống đã điều hướng bạn về khu vực học tập dành cho Học sinh.
          </span>
        </div>
      )}

      <section className="bg-slate-900/95 border border-slate-800 rounded-3xl p-6 sm:p-8 space-y-6 shadow-xl">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2 min-w-0">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#00F5D4]/10 text-[#00F5D4] border border-[#00F5D4]/30">
              <GraduationCap className="w-3.5 h-3.5 shrink-0" />
              Học viên GDPT 2018
            </span>
            <h1 className="text-2xl sm:text-3xl font-black text-white">
              {data?.user?.fullName ? `Xin chào, ${data.user.fullName}` : "Xin chào Học viên ChemVerse"}
            </h1>
            <p className="text-xs sm:text-sm text-slate-300">
              {data?.user?.email ? (
                <>
                  Tài khoản: <strong className="text-[#00F5D4]">{data.user.email}</strong> •{" "}
                </>
              ) : null}
              Đang học: <strong className="text-white">Lớp {selectedGrade}</strong> • Bộ sách{" "}
              <strong className="text-white">
                {selectedTextbook === "KNTT"
                  ? "Kết nối tri thức"
                  : selectedTextbook === "CTST"
                  ? "Chân trời sáng tạo"
                  : "Cánh diều"}
              </strong>
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 text-xs space-y-2 min-w-[240px]">
            <div className="flex items-center justify-between gap-4">
              <span className="text-slate-300">Trạng thái:</span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 font-semibold border border-emerald-500/30">
                <CheckCircle2 className="w-3 h-3 shrink-0" /> Sẵn sàng ôn luyện
              </span>
            </div>
            <div className="flex items-center justify-between gap-4 pt-1.5 border-t border-slate-800/80">
              <span className="text-slate-300">Mục tiêu:</span>
              <span className="text-[#00F5D4] font-bold">Kỳ thi THPT 2025</span>
            </div>
            <div className="flex items-center justify-between gap-4">
              <span className="text-slate-300">Chương trình:</span>
              <span className="text-slate-200 font-medium">GDPT 2018 Chuẩn</span>
            </div>
          </div>
        </div>

        <div className="p-4 sm:p-5 rounded-2xl bg-slate-950/70 border border-slate-800 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-300">
            <Filter className="w-4 h-4 text-[#00F5D4] shrink-0" />
            <span>Tùy chỉnh Lộ trình Học tập (GDPT 2018):</span>
            {savingPrefs && (
              <span className="text-[11px] text-[#00F5D4] animate-pulse whitespace-nowrap shrink-0">
                Đang lưu...
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1.5 flex-wrap sm:flex-nowrap bg-slate-900 p-1 rounded-xl border border-slate-800 text-xs">
              <span className="text-slate-300 px-2.5 font-mono text-[11px] whitespace-nowrap shrink-0">
                KHỐI LỚP:
              </span>
              {[10, 11, 12].map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => void handleUpdatePreferences(g, selectedTextbook)}
                  className={`px-3 py-1 rounded-lg font-bold transition cursor-pointer whitespace-nowrap shrink-0 ${
                    selectedGrade === g
                      ? "bg-[#00F5D4] text-slate-950 shadow-sm"
                      : "text-slate-300 hover:text-white"
                  }`}
                >
                  Lớp {g}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5 flex-wrap sm:flex-nowrap bg-slate-900 p-1 rounded-xl border border-slate-800 text-xs">
              <span className="text-slate-300 px-2.5 font-mono text-[11px] whitespace-nowrap shrink-0">
                BỘ SÁCH:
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
                  className={`px-3 py-1 rounded-lg font-medium transition cursor-pointer text-xs whitespace-nowrap shrink-0 ${
                    selectedTextbook === book.code
                      ? "bg-purple-600 text-white font-bold shadow-sm"
                      : "text-slate-300 hover:text-white"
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
        elementProgress={elementProgress}
        dailyQuests={dailyQuests}
      />

      <QuickActionHub />

      {!hasSubmissions && (
        <div className="p-4 rounded-2xl bg-slate-900/90 border border-[#00F5D4]/30 flex flex-wrap sm:flex-nowrap items-center justify-between gap-4 text-xs text-slate-300">
          <div className="flex items-center gap-3">
            <Sparkles className="w-5 h-5 text-[#00F5D4] shrink-0" />
            <span>
              <strong className="text-white">Chào mừng bạn đến với ChemVerse VN:</strong> Bạn chưa thực hiện bài thi nào. Hãy tham gia làm bài thi thử THPT 2025 hoặc bài tập lớp học để hệ thống bắt đầu đo lường 4 trục năng lực Hóa học và tiến độ chuẩn độ.
            </span>
          </div>
          <Link
            href="/student/exams"
            className="px-4 py-2 rounded-xl bg-[#00F5D4] text-slate-950 font-bold text-xs whitespace-nowrap hover:bg-[#00F5D4]/90 transition shadow-lg shadow-[#00F5D4]/15"
          >
            Làm bài thi thử ngay →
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
            <h2 className="text-lg sm:text-xl font-bold text-white flex items-center gap-2">
              <FlaskConical className="w-5 h-5 text-[#00F5D4] shrink-0" />
              Lộ Trình Chuyên Đề Hóa Học — Lớp {selectedGrade} ({filteredTopics.length} Chuyên đề)
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Hệ thống chuyên đề theo chương trình GDPT 2018 kết hợp danh pháp thay thế IUPAC mới
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/student/learn"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-[#00F5D4] to-cyan-400 text-slate-950 hover:brightness-110 shadow-lg shadow-[#00F5D4]/20 transition whitespace-nowrap"
            >
              <BookOpen className="w-3.5 h-3.5 shrink-0" />
              <span>Vào Học Lộ Trình Chi Tiết</span>
              <ArrowRight className="w-3.5 h-3.5 shrink-0" />
            </Link>
            <span className="text-xs font-mono text-slate-400 hidden sm:block">
              <ChemFormula content="$\ce{CuSO4.5H2O} \quad \text{IUPAC 2025}$" />
            </span>
          </div>
        </div>

        {usingCoreFallback && (
          <div className="p-3.5 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 text-xs text-cyan-200 flex items-center gap-2.5">
            <Sparkles className="w-4 h-4 text-cyan-300 shrink-0" />
            <span>
              Đang hiển thị khung chuyên đề cốt lõi GDPT 2018 dùng chung của{" "}
              <strong>Lớp {selectedGrade}</strong> cho bộ sách <strong>{selectedTextbook}</strong>{" "}
              (cùng chuẩn kiến thức trọng tâm thi THPT 2025).
            </span>
          </div>
        )}

        {filteredTopics.length === 0 ? (
          <div className="p-8 text-center text-slate-400 bg-slate-900/50 rounded-2xl border border-slate-800 text-xs">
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
    <Suspense fallback={<div className="p-12 text-center text-slate-400">Đang tải...</div>}>
      <StudentDashboardContent />
    </Suspense>
  );
}
