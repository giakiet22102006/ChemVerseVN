"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  CheckCircle2,
  Cpu,
  FlaskConical,
  GraduationCap,
  KeyRound,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  BookOpen,
  GitFork,
  FileCheck2,
  Bot,
  Sparkles,
  ArrowRight,
  Filter,
  Atom,
  Swords,
  Trophy,
  Zap,
  Flame,
} from "lucide-react";
import { PeriodicElementCard } from "@/components/chem/PeriodicElementCard";
import { TitrationBuretteProgressBar } from "@/components/chem/TitrationBuretteProgressBar";
import { ChemFormula } from "@/components/chem/ChemFormula";
import { ChemicalRadarChart } from "@/components/chem/ChemicalRadarChart";
import {
  getStudentXp,
  getElementProgress,
  getDailyQuests,
  setActiveGamificationUser,
  DailyQuest,
} from "@/lib/gamification";

const ELEMENT_CATEGORY_BADGES: Record<string, string> = {
  nonmetal: "Phi kim",
  noble: "Khí hiếm",
  alkali: "Kiềm",
  "alkaline-earth": "Kiềm thổ",
  transition: "Chuyển tiếp",
  "post-transition": "Hậu CT",
  metalloid: "Á kim",
  halogen: "Halogen",
  lanthanide: "Lantan",
  actinide: "Actini",
  superheavy: "Siêu nặng",
};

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

  // Grade & Textbook Selection
  const [selectedGrade, setSelectedGrade] = useState<number>(12);
  const [selectedTextbook, setSelectedTextbook] = useState<string>("KNTT");
  const [savingPrefs, setSavingPrefs] = useState(false);

  // Gamification XP & Daily Quests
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

  const loadProfile = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/student/profile", { cache: "no-store" });
      const json = await res.json();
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

  useEffect(() => {
    loadProfile();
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
      const json = await res.json();
      if (json.ok && data) {
        setData({
          ...data,
          user: {
            ...data.user,
            grade: newGrade,
            textbookSeries: newTextbook,
          },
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

  // Filter topics based on grade and selectedTextbook (with graceful shared-core fallback)
  const gradeTopics = (data?.topics || []).filter((t) => t.grade === selectedGrade);
  const seriesTopics = gradeTopics.filter((t) => t.textbookSeries === selectedTextbook);
  const usingCoreFallback = seriesTopics.length === 0 && gradeTopics.length > 0;
  const filteredTopics = usingCoreFallback ? gradeTopics : seriesTopics;

  // Latest exam score if any
  const latestSub = data?.submissions?.[0];
  const hasSubmissions = Boolean(latestSub);
  const radarScores = latestSub
    ? {
        iupacTheory: Math.round(((latestSub.part1Score ?? 0) / 4.5) * 100),
        conservationCalc: Math.round(((latestSub.part3Score ?? 0) / 1.5) * 100),
        labPractical: Math.round(((latestSub.totalScore ?? 0) / 10) * 95),
        trueFalseHandling: Math.round(((latestSub.part2Score ?? 0) / 4.0) * 100),
      }
    : {
        iupacTheory: 0,
        conservationCalc: 0,
        labPractical: 0,
        trueFalseHandling: 0,
      };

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

      {/* Header Profile */}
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
              Đang học:{" "}
              <strong className="text-white">Lớp {selectedGrade}</strong> • Bộ sách{" "}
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

        {/* BỘ CHỌN KHỐI LỚP & BỘ SÁCH GIÁO KHOA */}
        <div className="p-4 sm:p-5 rounded-2xl bg-slate-950/70 border border-slate-800 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-300">
            <Filter className="w-4 h-4 text-[#00F5D4] shrink-0" />
            <span>Tùy chỉnh Lộ trình Học tập (GDPT 2018):</span>
            {savingPrefs && (
              <span className="text-[11px] text-[#00F5D4] animate-pulse whitespace-nowrap shrink-0">Đang lưu...</span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Chọn Khối Lớp */}
            <div className="flex items-center gap-1.5 flex-wrap sm:flex-nowrap bg-slate-900 p-1 rounded-xl border border-slate-800 text-xs">
              <span className="text-slate-300 px-2.5 font-mono text-[11px] whitespace-nowrap shrink-0">KHỐI LỚP:</span>
              {[10, 11, 12].map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => handleUpdatePreferences(g, selectedTextbook)}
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

            {/* Chọn Bộ Sách */}
            <div className="flex items-center gap-1.5 flex-wrap sm:flex-nowrap bg-slate-900 p-1 rounded-xl border border-slate-800 text-xs">
              <span className="text-slate-300 px-2.5 font-mono text-[11px] whitespace-nowrap shrink-0">BỘ SÁCH:</span>
              {[
                { code: "KNTT", label: "Kết nối tri thức" },
                { code: "CTST", label: "Chân trời sáng tạo" },
                { code: "CD", label: "Cánh diều" },
              ].map((book) => (
                <button
                  key={book.code}
                  type="button"
                  onClick={() => handleUpdatePreferences(selectedGrade, book.code)}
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

      {/* GAMIFICATION: TIẾN HÓA 118 NGUYÊN TỐ & NHIỆM VỤ HÀNG NGÀY */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Card Tiến Hóa Nguyên Tố */}
        <div className="lg:col-span-2 rounded-3xl p-6 sm:p-7 bg-gradient-to-br from-slate-900 via-slate-900 to-teal-950/40 border border-teal-500/30 relative overflow-hidden shadow-2xl">
          <div className="absolute top-0 right-0 w-80 h-80 bg-[#00F5D4]/10 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#00F5D4]/15 border border-[#00F5D4]/30 text-[#00F5D4] text-xs font-bold uppercase tracking-wider">
                <Atom className="w-3.5 h-3.5 animate-spin-slow" />
                Hệ Thống Tiến Hóa 118 Nguyên Tố
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-white mt-1">
                Nguyên Tố Bản Mệnh:{" "}
                <span style={{ color: elementProgress.currentElement.color }}>
                  {elementProgress.currentElement.name} ({elementProgress.currentElement.symbol})
                </span>
              </h2>
            </div>

            <div className="flex items-center gap-2 px-4 py-2 rounded-2xl bg-slate-950/80 border border-slate-800 text-xs">
              <span className="text-xl">{elementProgress.currentRank.icon}</span>
              <div>
                <div className="font-extrabold text-white">{elementProgress.currentRank.name}</div>
                <div className="text-[10px] text-slate-400">{elementProgress.currentRank.titleEn}</div>
              </div>
            </div>
          </div>

          <div className="relative z-10 grid grid-cols-1 sm:grid-cols-4 gap-6 items-center pt-5">
            {/* Element Tile Badge */}
            <div className="sm:col-span-1 flex flex-col items-center justify-center">
              <div
                className="w-24 h-28 rounded-2xl p-2.5 flex flex-col justify-between border-2 transition-transform hover:scale-105 shadow-2xl"
                style={{
                  backgroundColor: `${elementProgress.currentElement.color}15`,
                  borderColor: elementProgress.currentElement.color,
                  boxShadow: `0 10px 30px ${elementProgress.currentElement.glowColor}`,
                }}
              >
                <div className="flex justify-between items-start gap-1 text-[10px] font-mono font-bold text-slate-300">
                  <span className="shrink-0">Z={elementProgress.currentElement.z}</span>
                  <span className="text-[9px] font-semibold opacity-85 truncate text-right">
                    {ELEMENT_CATEGORY_BADGES[elementProgress.currentElement.category] ||
                      elementProgress.currentElement.category}
                  </span>
                </div>
                <div
                  className="text-3xl font-black text-center"
                  style={{ color: elementProgress.currentElement.color }}
                >
                  {elementProgress.currentElement.symbol}
                </div>
                <div className="text-center">
                  <div className="text-[11px] font-bold text-white truncate">{elementProgress.currentElement.name}</div>
                  {elementProgress.currentElement.englishName &&
                    elementProgress.currentElement.englishName !== elementProgress.currentElement.name && (
                      <div className="text-[9px] text-slate-400 truncate">
                        {elementProgress.currentElement.englishName}
                      </div>
                    )}
                </div>
              </div>
            </div>

            {/* Progress to next element */}
            <div className="sm:col-span-3 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
                <span className="text-slate-300 flex items-center gap-1.5">
                  <Flame className="w-4 h-4 text-amber-400 shrink-0" />
                  Kinh nghiệm: <strong className="text-teal-300 font-mono text-sm">{studentXp} XP</strong>
                </span>
                {elementProgress.nextElement ? (
                  <span className="text-slate-400 text-[11px]">
                    Tiếp theo: <strong className="text-white">{elementProgress.nextElement.name} ({elementProgress.nextElement.symbol})</strong> • Cần {elementProgress.nextElement.minXp} XP
                  </span>
                ) : (
                  <span className="text-[#00F5D4] text-[11px]">Đã đạt cảnh giới tối cao Oganesson (Og)!</span>
                )}
              </div>

              {/* Progress bar */}
              <div className="h-3.5 bg-slate-950 rounded-full overflow-hidden p-0.5 border border-slate-800">
                <div
                  className="h-full rounded-full transition-all duration-500 bg-gradient-to-r from-teal-500 via-cyan-400 to-amber-400"
                  style={{ width: `${elementProgress.progressPercent}%` }}
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
                <span>Tiến trình cấp bậc: <strong>{elementProgress.progressPercent}%</strong></span>
                {elementProgress.nextElement && (
                  <span>Còn thiếu {elementProgress.nextElement.minXp - studentXp} XP để thăng hoa</span>
                )}
              </div>

              <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800/80 text-[11px] text-slate-300 leading-relaxed">
                💡 <strong className="text-white">Bí ẩn nguyên tố:</strong> {elementProgress.currentElement.funFact}
              </div>
            </div>
          </div>
        </div>

        {/* Card Nhiệm Vụ Hàng Ngày */}
        <div className="rounded-3xl p-6 bg-slate-900/90 border border-slate-800 space-y-4 shadow-xl flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-800">
            <div className="flex items-center gap-2 min-w-0">
              <Trophy className="w-5 h-5 text-amber-400 shrink-0" />
              <h3 className="font-bold text-white text-base truncate">Nhiệm Vụ Hằng Ngày</h3>
            </div>
            <span className="text-[11px] font-mono text-teal-400 font-bold whitespace-nowrap shrink-0">+XP Thăng Cấp</span>
          </div>

          <div className="space-y-2.5 flex-1">
            {dailyQuests.map((q) => (
              <Link
                key={q.id}
                href={q.link}
                className="group flex items-center justify-between gap-3 p-2.5 rounded-xl bg-slate-950/70 border border-slate-800/80 hover:border-teal-500/40 hover:bg-slate-850 transition"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className={`w-5 h-5 rounded-full flex items-center justify-center text-xs shrink-0 ${
                    q.completed ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/40" : "bg-slate-800 text-slate-500 border border-slate-700"
                  }`}>
                    {q.completed ? <CheckCircle2 className="w-3.5 h-3.5 shrink-0" /> : "○"}
                  </div>
                  <div className="min-w-0">
                    <div className={`text-xs font-bold transition group-hover:text-white ${q.completed ? "text-slate-400 line-through" : "text-slate-200"}`}>
                      {q.title}
                    </div>
                    <div className="text-[10px] text-slate-400 line-clamp-2 leading-snug">{q.description}</div>
                  </div>
                </div>
                <span className="text-[11px] font-bold text-amber-400 shrink-0 whitespace-nowrap font-mono">
                  +{q.xpReward} XP
                </span>
              </Link>
            ))}
          </div>

          <div className="pt-2">
            <Link
              href="/student/chembattle"
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-rose-500 to-amber-500 hover:from-rose-600 hover:to-amber-600 text-white font-bold text-xs shadow-md shadow-rose-500/20 transition flex items-center justify-center gap-2"
            >
              <Swords className="w-4 h-4 shrink-0" />
              <span>Đấu ChemBattle Nhận Thưởng</span>
            </Link>
          </div>
        </div>
      </section>

      {/* 7 QUICK ACTION HUB CARDS - Solid Surface chuẩn Academic Tech */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7 gap-3.5">
        <Link
          href="/student/molecular-3d"
          className="group rounded-2xl p-4 bg-slate-900/95 border border-slate-800 hover:border-[#00F5D4]/60 transition-all hover:-translate-y-0.5 flex flex-col shadow-sm"
        >
          <div className="w-9 h-9 rounded-xl bg-[#00F5D4]/15 border border-[#00F5D4]/30 flex items-center justify-center text-[#00F5D4] mb-2.5 group-hover:scale-105 transition shrink-0">
            <Atom className="w-5 h-5 animate-spin-slow shrink-0" />
          </div>
          <h3 className="text-sm font-bold text-white group-hover:text-[#00F5D4] flex items-center justify-between gap-1.5">
            <span>Phân Tử 3D WebGL</span>
            <ArrowRight className="w-3.5 h-3.5 shrink-0 opacity-0 group-hover:opacity-100 transition -translate-x-1 group-hover:translate-x-0" />
          </h3>
          <p className="text-[11px] text-slate-300 mt-1 line-clamp-2">
            Xoay 360°, soi góc VSEPR, độ âm điện &amp; lai hóa orbital.
          </p>
        </Link>

        <Link
          href="/student/chembattle"
          className="group rounded-2xl p-4 bg-slate-900/95 border border-slate-800 hover:border-rose-500/60 transition-all hover:-translate-y-0.5 flex flex-col shadow-sm"
        >
          <div className="w-9 h-9 rounded-xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center text-rose-400 mb-2.5 group-hover:scale-105 transition shrink-0">
            <Swords className="w-5 h-5 shrink-0" />
          </div>
          <h3 className="text-sm font-bold text-white group-hover:text-rose-300 flex items-center justify-between gap-1.5">
            <span>ChemBattle 1v1</span>
            <ArrowRight className="w-3.5 h-3.5 shrink-0 opacity-0 group-hover:opacity-100 transition -translate-x-1 group-hover:translate-x-0" />
          </h3>
          <p className="text-[11px] text-slate-300 mt-1 line-clamp-2">
            Đấu trường đối kháng 60s, combo streak &amp; săn XP nguyên tố.
          </p>
        </Link>

        <Link
          href="/student/classrooms"
          className="group rounded-2xl p-4 bg-slate-900/95 border border-slate-800 hover:border-[#00F5D4]/60 transition-all hover:-translate-y-0.5 flex flex-col shadow-sm"
        >
          <div className="w-9 h-9 rounded-xl bg-[#00F5D4]/15 border border-[#00F5D4]/30 flex items-center justify-center text-[#00F5D4] mb-2.5 group-hover:scale-105 transition shrink-0">
            <GraduationCap className="w-5 h-5 shrink-0" />
          </div>
          <h3 className="text-sm font-bold text-white group-hover:text-[#00F5D4] flex items-center justify-between gap-1.5">
            <span>Lớp Học Online</span>
            <ArrowRight className="w-3.5 h-3.5 shrink-0 opacity-0 group-hover:opacity-100 transition -translate-x-1 group-hover:translate-x-0" />
          </h3>
          <p className="text-[11px] text-slate-300 mt-1 line-clamp-2">
            Mã lớp 6 ký tự, làm đề kiểm tra giao &amp; xem bảng xếp hạng.
          </p>
        </Link>

        <Link
          href="/student/reaction-chains"
          className="group rounded-2xl p-4 bg-slate-900/95 border border-slate-800 hover:border-sky-500/60 transition-all hover:-translate-y-0.5 flex flex-col shadow-sm"
        >
          <div className="w-9 h-9 rounded-xl bg-sky-500/15 border border-sky-500/30 flex items-center justify-center text-sky-400 mb-2.5 group-hover:scale-105 transition shrink-0">
            <GitFork className="w-5 h-5 shrink-0" />
          </div>
          <h3 className="text-sm font-bold text-white group-hover:text-sky-300 flex items-center justify-between gap-1.5">
            <span>Chuỗi Phản Ứng</span>
            <ArrowRight className="w-3.5 h-3.5 shrink-0 opacity-0 group-hover:opacity-100 transition -translate-x-1 group-hover:translate-x-0" />
          </h3>
          <p className="text-[11px] text-slate-300 mt-1 line-clamp-2">
            Sơ đồ chuỗi chuyển hóa hữu cơ/vô cơ, điều kiện xúc tác &amp; hiện tượng.
          </p>
        </Link>

        <Link
          href="/student/exams"
          className="group rounded-2xl p-4 bg-slate-900/95 border border-slate-800 hover:border-amber-500/60 transition-all hover:-translate-y-0.5 flex flex-col shadow-sm"
        >
          <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400 mb-2.5 group-hover:scale-105 transition shrink-0">
            <FileCheck2 className="w-5 h-5 shrink-0" />
          </div>
          <h3 className="text-sm font-bold text-white group-hover:text-amber-300 flex items-center justify-between gap-1.5">
            <span>Thi Thử 2025</span>
            <ArrowRight className="w-3.5 h-3.5 shrink-0 opacity-0 group-hover:opacity-100 transition -translate-x-1 group-hover:translate-x-0" />
          </h3>
          <p className="text-[11px] text-slate-300 mt-1 line-clamp-2">
            Chuẩn cấu trúc 3 phần Bộ GD&amp;ĐT: Lũy tiến Đúng/Sai &amp; AI Trap Detector.
          </p>
        </Link>

        <Link
          href="/student/virtual-lab"
          className="group rounded-2xl p-4 bg-slate-900/95 border border-slate-800 hover:border-emerald-500/60 transition-all hover:-translate-y-0.5 flex flex-col shadow-sm"
        >
          <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 mb-2.5 group-hover:scale-105 transition shrink-0">
            <FlaskConical className="w-5 h-5 shrink-0" />
          </div>
          <h3 className="text-sm font-bold text-white group-hover:text-emerald-300 flex items-center justify-between gap-1.5">
            <span>Phòng Lab Ảo</span>
            <ArrowRight className="w-3.5 h-3.5 shrink-0 opacity-0 group-hover:opacity-100 transition -translate-x-1 group-hover:translate-x-0" />
          </h3>
          <p className="text-[11px] text-slate-300 mt-1 line-clamp-2">
            Mô phỏng điện phân, pin Galvani, buret chuẩn độ &amp; kết tủa sinh động.
          </p>
        </Link>

        <Link
          href="/student/ai-tutor"
          className="group rounded-2xl p-4 bg-slate-900/95 border border-slate-800 hover:border-purple-500/60 transition-all hover:-translate-y-0.5 flex flex-col shadow-sm"
        >
          <div className="w-9 h-9 rounded-xl bg-purple-500/15 border border-purple-500/30 flex items-center justify-center text-purple-400 mb-2.5 group-hover:scale-105 transition shrink-0">
            <Bot className="w-5 h-5 shrink-0" />
          </div>
          <h3 className="text-sm font-bold text-white group-hover:text-purple-300 flex items-center justify-between gap-1.5">
            <span>Gia Sư AI</span>
            <ArrowRight className="w-3.5 h-3.5 shrink-0 opacity-0 group-hover:opacity-100 transition -translate-x-1 group-hover:translate-x-0" />
          </h3>
          <p className="text-[11px] text-slate-300 mt-1 line-clamp-2">
            Mendeleev, Curie &amp; ChemBro hướng dẫn giải toán bảo toàn.
          </p>
        </Link>
      </section>

      {/* THÔNG BÁO BẮT ĐẦU ÔN LUYỆN NẾU CHƯA CÓ BÀI THI */}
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

      {/* RADAR CHART NĂNG LỰC HÓA HỌC */}
      <ChemicalRadarChart competencies={radarScores} />

      {/* TIẾN ĐỘ CHUẨN ĐỘ BURETTE */}
      <TitrationBuretteProgressBar
        answeredCount={latestSub ? Math.round((latestSub.totalScore / 10) * 28) : 0}
        totalQuestions={28}
      />

      {/* LỘ TRÌNH ÔN TẬP CHUYÊN ĐỀ HÓA HỌC (THEO KHỐI LỚP ĐƯỢC CHỌN) */}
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
              Đang hiển thị khung chuyên đề cốt lõi GDPT 2018 dùng chung của <strong>Lớp {selectedGrade}</strong> cho bộ sách{" "}
              <strong>{selectedTextbook}</strong> (cùng chuẩn kiến thức trọng tâm thi THPT 2025).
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

      {/* LỐI TẮT HỌC TẬP & CÔNG CỤ BỔ TRỢ */}
      <section className="bg-slate-900/95 border border-slate-800 rounded-3xl p-6 space-y-5 shadow-xl">
        <div>
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#00F5D4] shrink-0" />
            Công Cụ Ôn Luyện Bổ Trợ Dành Cho Bạn
          </h3>
          <p className="text-xs text-slate-300 mt-1">
            Tận dụng tối đa các công cụ học tập thông minh trên ChemVerse VN để bứt phá điểm số Hóa học.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Link
            href="/student/exams"
            className="p-4 rounded-2xl bg-slate-950/70 border border-slate-800/80 hover:border-[#00F5D4]/60 transition group space-y-2 flex flex-col"
          >
            <div className="flex items-center gap-2 text-[#00F5D4] font-bold text-sm">
              <FileCheck2 className="w-4 h-4 shrink-0" />
              Ngân Hàng Đề Thi 2025
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              Trắc nghiệm 4 lựa chọn, Đúng/Sai đa ý và Trả lời ngắn bám sát cấu trúc đề minh họa mới nhất.
            </p>
          </Link>

          <Link
            href="/student/virtual-lab"
            className="p-4 rounded-2xl bg-slate-950/70 border border-slate-800/80 hover:border-purple-400/60 transition group space-y-2 flex flex-col"
          >
            <div className="flex items-center gap-2 text-purple-300 font-bold text-sm">
              <FlaskConical className="w-4 h-4 shrink-0" />
              Phòng Thí Nghiệm Ảo
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              Mô phỏng phản ứng chuẩn độ acid-base, kết tủa và ăn mòn điện hóa trực quan, sinh động.
            </p>
          </Link>

          <Link
            href="/tools/periodic-table"
            className="p-4 rounded-2xl bg-slate-950/70 border border-slate-800/80 hover:border-amber-400/60 transition group space-y-2 flex flex-col"
          >
            <div className="flex items-center gap-2 text-amber-300 font-bold text-sm">
              <BookOpen className="w-4 h-4 shrink-0" />
              Bảng Tuần Hoàn &amp; Độ Tan
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              Tra cứu nhanh cấu hình electron, độ âm điện Pauling, bán kính nguyên tử và màu sắc kết tủa.
            </p>
          </Link>
        </div>
      </section>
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
