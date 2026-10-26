"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Activity,
  AlertTriangle,
  Award,
  BrainCircuit,
  FileSpreadsheet,
  Flame,
  Layers,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Users,
} from "lucide-react";
import { ChemFormula } from "@/components/chem/ChemFormula";
import { MisconceptionCategory } from "@/lib/ai-exam-generator";

// ============================================================================
// TYPES
// ============================================================================

interface TeacherOverviewResponse {
  ok: boolean;
  user: {
    fullName: string;
    email: string;
    role: string;
    activeSessionId: string;
    activeDeviceFingerprint: string | null;
  };
  stats: {
    studentCount: number;
    examCount: number;
    questionCount: number;
  };
  recentSubmissions: Array<{
    id: string;
    totalScore: number;
    part1Score: number;
    part2Score: number;
    part3Score: number;
    submittedAt: string;
    user: { fullName: string; email: string; grade: number };
    exam: { code: string; title: string };
  }>;
}

interface AnalyticsData {
  ok: boolean;
  overview: {
    totalSubmissions: number;
    uniqueStudents: number;
    averageScore: number;
    highestScore: number;
    lowestScore: number;
    medianScore: number;
    partAverageScores: {
      part1: number;
      part2: number;
      part3: number;
    };
    scoreTiers: {
      excellent: number;
      good: number;
      average: number;
      atRisk: number;
    };
  };
  topicHeatmap: Array<{
    topicId: string;
    topicCode: string;
    topicTitle: string;
    elementSymbol: string;
    grade: number;
    colorAccent: string;
    totalAttempts: number;
    correctAttempts: number;
    wrongAttempts: number;
    errorRate: number;
    correctRate: number;
    riskLevel: "CRITICAL" | "WARNING" | "SAFE";
    dominantMisconception: MisconceptionCategory;
    dominantMisconceptionLabel: string;
    pedagogicalSuggestion: string;
  }>;
  statementHeatmap: Array<{
    examId: string;
    examCode: string;
    examTitle: string;
    questionId: string;
    questionNumber: number;
    topicTitle: string;
    statementKey: "a" | "b" | "c" | "d";
    statementText: string;
    isTrue: boolean;
    trapExplanation: string;
    totalAttempts: number;
    wrongCount: number;
    correctCount: number;
    errorRate: number;
    misconceptionCategory: MisconceptionCategory;
    misconceptionCategoryLabel: string;
    severity: "HIGH" | "MEDIUM" | "LOW";
    pedagogicalAction: string;
  }>;
  topTraps: Array<{
    questionNumber: number;
    statementKey: string;
    statementText: string;
    isTrue: boolean;
    errorRate: number;
    trapExplanation: string;
    misconceptionCategoryLabel: string;
    pedagogicalAction: string;
  }>;
  misconceptionDistribution: Array<{
    category: MisconceptionCategory;
    label: string;
    count: number;
    percentage: number;
    description: string;
    classroomAction: string;
  }>;
  atRiskStudents: Array<{
    userId: string;
    fullName: string;
    email: string;
    grade: number;
    latestScore: number;
    weakestTopics: string[];
    primaryMisconception: string;
    recommendedReview: string;
  }>;
}

interface GeneratedExamState {
  title: string;
  description: string;
  grade: number;
  topic: string;
  isAiGenerated: boolean;
  aiModel?: string;
  fallbackUsed: boolean;
  warning?: string;
  stats: {
    totalQuestions: number;
    part1Count: number;
    part2Count: number;
    part3Count: number;
  };
  questions: any[];
  savedExam?: { id: string; code: string };
}

// ============================================================================
// MAIN COMPONENT
// ============================================================================

function TeacherDashboardContent() {
  const searchParams = useSearchParams();
  const forbiddenPortal = searchParams.get("forbiddenPortal");

  // Tab State: "HEATMAP" | "AI_GENERATOR" | "OVERVIEW"
  const [activeTab, setActiveTab] = useState<"HEATMAP" | "AI_GENERATOR" | "OVERVIEW">("HEATMAP");

  // Overview Data
  const [data, setData] = useState<TeacherOverviewResponse | null>(null);
  const [loadingOverview, setLoadingOverview] = useState(true);

  // Analytics Heatmap Data
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [loadingAnalytics, setLoadingAnalytics] = useState(false);
  const [filterGrade, setFilterGrade] = useState<number | undefined>(undefined);

  // AI Exam Generator Form State
  const [genGrade, setGenGrade] = useState<number>(12);
  const [genTopic, setGenTopic] = useState<string>("Ester — Lipid. Xà phòng và Chất giặt rửa");
  const [genP1Count, setGenP1Count] = useState<number>(18);
  const [genP2Count, setGenP2Count] = useState<number>(4);
  const [genP3Count, setGenP3Count] = useState<number>(6);
  const [ratioNhanBiet, setRatioNhanBiet] = useState<number>(40);
  const [ratioThongHieu, setRatioThongHieu] = useState<number>(40);
  const [ratioVanDung, setRatioVanDung] = useState<number>(20);
  const [autoSaveToDb, setAutoSaveToDb] = useState<boolean>(true);
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [generatedExam, setGeneratedExam] = useState<GeneratedExamState | null>(null);
  const [examPartFilter, setExamPartFilter] = useState<number>(0); // 0 = all, 1 = P1, 2 = P2, 3 = P3

  // Load Overview Data
  useEffect(() => {
    fetch("/api/teacher/overview", { cache: "no-store" })
      .then((r) => r.json())
      .then((json) => {
        if (json.ok) setData(json);
      })
      .finally(() => setLoadingOverview(false));
  }, []);

  // Load Analytics Heatmap Data
  const fetchAnalytics = (grade?: number) => {
    setLoadingAnalytics(true);
    const url = grade ? `/api/teacher/analytics?grade=${grade}` : "/api/teacher/analytics";
    fetch(url, { cache: "no-store" })
      .then((r) => r.json())
      .then((json) => {
        if (json.ok) setAnalytics(json);
      })
      .finally(() => setLoadingAnalytics(false));
  };

  useEffect(() => {
    fetchAnalytics(filterGrade);
  }, [filterGrade]);

  // Handle AI Exam Generation
  const handleGenerateExam = async () => {
    setIsGenerating(true);
    try {
      const res = await fetch("/api/ai/generate-exam", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          grade: genGrade,
          topic: genTopic,
          part1Count: genP1Count,
          part2Count: genP2Count,
          part3Count: genP3Count,
          cognitiveDistribution: {
            nhanBiet: ratioNhanBiet,
            thongHieu: ratioThongHieu,
            vanDung: ratioVanDung,
          },
          saveToDatabase: autoSaveToDb,
        }),
      });
      const result = await res.json();
      if (result.ok) {
        setGeneratedExam(result);
      } else {
        alert("Lỗi sinh đề: " + (result.error || "Không xác định"));
      }
    } catch (err: any) {
      alert("Lỗi kết nối máy chủ: " + err.message);
    } finally {
      setIsGenerating(false);
    }
  };

  if (loadingOverview) {
    return (
      <div className="max-w-7xl mx-auto px-6 py-24 text-center text-slate-400 text-sm">
        <div className="w-10 h-10 border-2 border-[#00F5D4] border-t-transparent rounded-full animate-spin mx-auto mb-4" />
        Đang khởi động Không gian Giảng dạy &amp; Trí tuệ Nhân tạo Hóa học...
      </div>
    );
  }

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      {forbiddenPortal && (
        <div className="flex items-center gap-3 p-4 rounded-2xl bg-rose-500/15 border border-[#FF2A85]/50 text-xs text-rose-200">
          <ShieldAlert className="w-5 h-5 text-[#FF2A85] shrink-0" />
          <span>
            <strong>Middleware RBAC Guard:</strong> Phân luồng Giáo viên (<code>TEACHER</code>) không có quyền truy cập <code>{forbiddenPortal}</code>.
          </span>
        </div>
      )}

      {/* HEADER BANNER */}
      <section className="lab-glass-card rounded-3xl p-6 sm:p-8 border border-[#8B5CF6]/40 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-mono font-bold bg-[#8B5CF6]/20 text-purple-300 border border-[#8B5CF6]/40">
              <ShieldCheck className="w-3.5 h-3.5 text-[#00F5D4]" />
              TEACHER PORTAL • AI EDTECH ARCHITECT ACTIVE
            </span>
            <h1 className="text-2xl sm:text-3xl font-black text-white">
              Phòng Thí Nghiệm Giảng Dạy &amp; AI Engine — {data?.user.fullName}
            </h1>
            <p className="text-xs sm:text-sm text-slate-300">
              Tài khoản: <strong className="text-purple-300">{data?.user.email}</strong> • Phiên làm việc:{" "}
              <code className="text-[#00F5D4] font-mono">{data?.user.activeSessionId}</code>
            </p>
          </div>

          <div className="px-4 py-3 rounded-2xl bg-slate-950/90 border border-slate-800 text-xs font-mono">
            <div className="text-[#00F5D4] font-bold mb-1">Phương trình &amp; Danh pháp IUPAC 2018:</div>
            <ChemFormula content="$\ce{CH3COOC6H5 + 2NaOH ->[t^\circ] CH3COONa + C6H5ONa + H2O}$" />
          </div>
        </div>

        {/* TOP STATS CARDS */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-4 rounded-2xl bg-slate-900/80 border border-[#00F5D4]/30 flex items-center gap-4">
            <Users className="w-8 h-8 text-[#00F5D4]" />
            <div>
              <div className="text-xs text-slate-400">Học sinh THPT trong lớp</div>
              <div className="text-2xl font-black text-white">{analytics?.overview.uniqueStudents || data?.stats.studentCount || 0}</div>
            </div>
          </div>
          <div className="p-4 rounded-2xl bg-slate-900/80 border border-[#8B5CF6]/30 flex items-center gap-4">
            <FileSpreadsheet className="w-8 h-8 text-purple-400" />
            <div>
              <div className="text-xs text-slate-400">Số bài thi đã nộp</div>
              <div className="text-2xl font-black text-white">{analytics?.overview.totalSubmissions || 0}</div>
            </div>
          </div>
          <div className="p-4 rounded-2xl bg-slate-900/80 border border-[#F59E0B]/30 flex items-center gap-4">
            <Award className="w-8 h-8 text-[#F59E0B]" />
            <div>
              <div className="text-xs text-slate-400">Điểm trung bình cả lớp</div>
              <div className="text-2xl font-black text-white">{analytics?.overview.averageScore.toFixed(2) || "0.00"} <span className="text-xs text-slate-400">/ 10</span></div>
            </div>
          </div>
        </div>

        {/* TABS SWITCHER */}
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-800/80">
          <button
            onClick={() => setActiveTab("HEATMAP")}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer ${
              activeTab === "HEATMAP"
                ? "bg-[#FF2A85] text-white shadow-lg shadow-[#FF2A85]/20"
                : "bg-slate-900 text-slate-300 hover:bg-slate-800 border border-slate-700"
            }`}
          >
            <Flame className="w-4 h-4 text-amber-300" />
            <span>Bản Đồ Nhiệt Lỗ Hổng Kiến Thức (Heatmap)</span>
          </button>

          <button
            onClick={() => setActiveTab("AI_GENERATOR")}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer ${
              activeTab === "AI_GENERATOR"
                ? "bg-[#00F5D4] text-slate-950 shadow-lg shadow-[#00F5D4]/20"
                : "bg-slate-900 text-slate-300 hover:bg-slate-800 border border-slate-700"
            }`}
          >
            <Sparkles className="w-4 h-4 text-purple-900" />
            <span>AI Sinh Đề Chuẩn 2025 (/api/ai/generate-exam)</span>
          </button>

          <button
            onClick={() => setActiveTab("OVERVIEW")}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer ${
              activeTab === "OVERVIEW"
                ? "bg-purple-600 text-white shadow-lg shadow-purple-600/20"
                : "bg-slate-900 text-slate-300 hover:bg-slate-800 border border-slate-700"
            }`}
          >
            <Activity className="w-4 h-4 text-[#00F5D4]" />
            <span>Bảng Phổ Điểm &amp; Bài Nộp</span>
          </button>
        </div>
      </section>

      {/* ==================================================================== */}
      {/* TAB 1: BẢN ĐỒ NHIỆT LỖ HỔNG KIẾN THỨC LỚP HỌC                       */}
      {/* ==================================================================== */}
      {activeTab === "HEATMAP" && (
        <div className="space-y-8 animate-fadeIn">
          {/* FILTER TOOLBAR */}
          <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-2xl bg-slate-900/90 border border-slate-800">
            <div className="flex items-center gap-3">
              <span className="text-xs font-bold text-slate-300">Lọc theo khối lớp:</span>
              <button
                onClick={() => setFilterGrade(undefined)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                  filterGrade === undefined ? "bg-[#00F5D4] text-slate-950" : "bg-slate-800 text-slate-300 hover:bg-slate-700"
                }`}
              >
                Tất cả khối
              </button>
              <button
                onClick={() => setFilterGrade(12)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                  filterGrade === 12 ? "bg-[#00F5D4] text-slate-950" : "bg-slate-800 text-slate-300 hover:bg-slate-700"
                }`}
              >
                Lớp 12
              </button>
              <button
                onClick={() => setFilterGrade(11)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                  filterGrade === 11 ? "bg-[#00F5D4] text-slate-950" : "bg-slate-800 text-slate-300 hover:bg-slate-700"
                }`}
              >
                Lớp 11
              </button>
              <button
                onClick={() => setFilterGrade(10)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                  filterGrade === 10 ? "bg-[#00F5D4] text-slate-950" : "bg-slate-800 text-slate-300 hover:bg-slate-700"
                }`}
              >
                Lớp 10
              </button>
            </div>

            <button
              onClick={() => fetchAnalytics(filterGrade)}
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 border border-slate-700 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-[#00F5D4] ${loadingAnalytics ? "animate-spin" : ""}`} />
              <span>Cập nhật dữ liệu</span>
            </button>
          </div>

          {/* 4 NGUYÊN NHÂN LỖ HỔNG LỚN (MISCONCEPTION CATEGORIES) */}
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <BrainCircuit className="w-5 h-5 text-purple-400" />
                Phân Loại 4 Nhóm Lỗ Hổng Kiến Thức Cả Lớp
              </h2>
              <span className="text-xs text-slate-400">Tổng hợp từ tất cả các bài làm của học sinh</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {analytics?.misconceptionDistribution.map((cat) => {
                const colorBorder =
                  cat.category === "LAB_PRACTICAL"
                    ? "border-[#FF2A85]/50 bg-rose-950/20"
                    : cat.category === "IUPAC_NOMENCLATURE"
                    ? "border-[#00F5D4]/50 bg-cyan-950/20"
                    : cat.category === "CONSERVATION_FORMULA"
                    ? "border-purple-500/50 bg-purple-950/20"
                    : "border-amber-500/50 bg-amber-950/20";

                const badgeColor =
                  cat.category === "LAB_PRACTICAL"
                    ? "text-[#FF2A85]"
                    : cat.category === "IUPAC_NOMENCLATURE"
                    ? "text-[#00F5D4]"
                    : cat.category === "CONSERVATION_FORMULA"
                    ? "text-purple-400"
                    : "text-amber-400";

                return (
                  <div key={cat.category} className={`p-4 rounded-2xl border ${colorBorder} space-y-3`}>
                    <div className="flex items-center justify-between">
                      <span className={`text-xs font-bold uppercase tracking-wider ${badgeColor}`}>
                        {cat.label}
                      </span>
                      <span className="text-xl font-black text-white">{cat.percentage}%</span>
                    </div>

                    <div className="w-full bg-slate-800 rounded-full h-2 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-purple-500 to-[#FF2A85]"
                        style={{ width: `${Math.min(100, cat.percentage)}%` }}
                      />
                    </div>

                    <p className="text-[11px] text-slate-300 leading-relaxed">{cat.description}</p>

                    <div className="p-2.5 rounded-xl bg-slate-950/80 border border-slate-800/80 text-[10px] text-slate-300">
                      <strong className="text-amber-400 block mb-0.5">Khuyến nghị sư phạm:</strong>
                      {cat.classroomAction}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* BẢN ĐỒ NHIỆT THEO CHUYÊN ĐỀ (TOPIC HEATMAP) */}
          <section className="space-y-4">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <Layers className="w-5 h-5 text-[#00F5D4]" />
              Bản Đồ Nhiệt Theo Chuyên Đề (Topic Risk Heatmap)
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {analytics?.topicHeatmap.map((t) => {
                const isCritical = t.riskLevel === "CRITICAL";
                const isWarning = t.riskLevel === "WARNING";

                const badgeBg = isCritical
                  ? "bg-rose-500/20 text-[#FF2A85] border-rose-500/40"
                  : isWarning
                  ? "bg-amber-500/20 text-amber-400 border-amber-500/40"
                  : "bg-emerald-500/20 text-emerald-400 border-emerald-500/40";

                return (
                  <div
                    key={t.topicId}
                    className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 hover:border-slate-700 transition space-y-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div
                          className="w-11 h-11 rounded-xl flex items-center justify-center font-black text-slate-950 text-base shadow-md"
                          style={{ backgroundColor: t.colorAccent || "#00F5D4" }}
                        >
                          {t.elementSymbol}
                        </div>
                        <div>
                          <div className="text-xs font-mono text-slate-400">Lớp {t.grade} • {t.topicCode}</div>
                          <div className="text-sm font-bold text-white line-clamp-1">{t.topicTitle}</div>
                        </div>
                      </div>

                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${badgeBg}`}>
                        {t.riskLevel === "CRITICAL" ? "BÁO ĐỘNG" : t.riskLevel === "WARNING" ? "CẦN LƯU Ý" : "AN TOÀN"}
                      </span>
                    </div>

                    <div>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="text-slate-400">Tỷ lệ sai của lớp:</span>
                        <span className="font-bold text-rose-400">{t.errorRate}%</span>
                      </div>
                      <div className="w-full bg-slate-800 rounded-full h-2.5 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            isCritical ? "bg-[#FF2A85]" : isWarning ? "bg-amber-400" : "bg-[#00F5D4]"
                          }`}
                          style={{ width: `${t.errorRate}%` }}
                        />
                      </div>
                    </div>

                    <div className="text-xs text-slate-300">
                      <span className="text-slate-400">Lỗi chủ yếu: </span>
                      <strong className="text-purple-300">{t.dominantMisconceptionLabel}</strong>
                    </div>

                    <div className="text-[11px] p-2.5 rounded-xl bg-slate-950/70 border border-slate-800 text-slate-300">
                      💡 {t.pedagogicalSuggestion}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* BẢN ĐỒ NHIỆT TỪNG MỆNH ĐỀ (a, b, c, d) CỦA CÂU ĐÚNG/SAI */}
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-white flex items-center gap-2">
                  <Flame className="w-5 h-5 text-[#FF2A85]" />
                  Bản Đồ Nhiệt Từng Mệnh Đề (a, b, c, d) Trong Câu Đúng/Sai
                </h2>
                <p className="text-xs text-slate-400">
                  Xác định chính xác từng phát biểu học sinh đang có tỷ lệ sai cao nhất và chỉ rõ bẫy lý thuyết
                </p>
              </div>
              <span className="text-xs font-mono text-purple-300">
                Phân tích {analytics?.statementHeatmap.length || 0} mệnh đề
              </span>
            </div>

            <div className="space-y-3">
              {analytics?.statementHeatmap.slice(0, 12).map((st) => {
                const isHigh = st.severity === "HIGH";
                const isMed = st.severity === "MEDIUM";

                return (
                  <div
                    key={`${st.questionId}-${st.statementKey}`}
                    className={`p-4 rounded-2xl border transition ${
                      isHigh
                        ? "bg-rose-950/15 border-[#FF2A85]/50"
                        : isMed
                        ? "bg-amber-950/15 border-amber-500/40"
                        : "bg-slate-900/60 border-slate-800"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                      <div className="flex items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded-lg text-xs font-mono font-bold bg-slate-800 text-white">
                          Câu {st.questionNumber}{st.statementKey})
                        </span>
                        <span className="text-xs text-slate-400 font-mono">[{st.examCode}]</span>
                        <span className="text-xs text-purple-300">{st.topicTitle}</span>
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            st.isTrue ? "bg-emerald-500/20 text-emerald-400" : "bg-rose-500/20 text-rose-400"
                          }`}
                        >
                          Đáp án đúng: {st.isTrue ? "ĐÚNG" : "SAI"}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="text-xs text-slate-400">Tỷ lệ học sinh sai:</span>
                        <span
                          className={`text-sm font-mono font-black ${
                            isHigh ? "text-[#FF2A85]" : isMed ? "text-amber-400" : "text-[#00F5D4]"
                          }`}
                        >
                          {st.errorRate}%
                        </span>
                      </div>
                    </div>

                    <div className="text-xs sm:text-sm text-slate-200 mb-3">
                      <ChemFormula content={st.statementText} />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                      <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800/80 space-y-1">
                        <span className="text-rose-400 font-bold flex items-center gap-1.5">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          Phân tích bẫy đề thi:
                        </span>
                        <p className="text-slate-300 text-[11px] leading-relaxed">{st.trapExplanation}</p>
                      </div>

                      <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800/80 space-y-1">
                        <span className="text-[#00F5D4] font-bold flex items-center gap-1.5">
                          <TrendingUp className="w-3.5 h-3.5" />
                          Giải pháp giảng dạy:
                        </span>
                        <p className="text-slate-300 text-[11px] leading-relaxed">{st.pedagogicalAction}</p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* DANH SÁCH HỌC SINH CẦN LƯU Ý (AT RISK STUDENTS) */}
          {analytics?.atRiskStudents && analytics.atRiskStudents.length > 0 && (
            <section className="space-y-4">
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-amber-400" />
                Học Sinh Cần Phụ Đạo &amp; Bổ Trợ Kiến Thức (Điểm &lt; 6.5)
              </h2>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs bg-slate-900/80 rounded-2xl border border-slate-800 overflow-hidden">
                  <thead className="text-slate-400 border-b border-slate-800 bg-slate-950/60">
                    <tr>
                      <th className="p-3">Học sinh</th>
                      <th className="p-3">Điểm gần nhất</th>
                      <th className="p-3">Chuyên đề yếu nhất</th>
                      <th className="p-3">Nguyên nhân sai chính</th>
                      <th className="p-3">Gợi ý hành động</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800">
                    {analytics.atRiskStudents.map((st) => (
                      <tr key={st.userId} className="text-slate-200">
                        <td className="p-3">
                          <div className="font-bold text-white">{st.fullName}</div>
                          <div className="text-[11px] text-slate-400 font-mono">{st.email}</div>
                        </td>
                        <td className="p-3 font-mono font-bold text-[#FF2A85]">{st.latestScore.toFixed(2)}</td>
                        <td className="p-3 text-purple-300">{st.weakestTopics.join(", ")}</td>
                        <td className="p-3 text-amber-300">{st.primaryMisconception}</td>
                        <td className="p-3 text-slate-300 text-[11px]">{st.recommendedReview}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </div>
      )}

      {/* ==================================================================== */}
      {/* TAB 2: AI SINH ĐỀ THI CHUẨN MA TRẬN 2025                             */}
      {/* ==================================================================== */}
      {activeTab === "AI_GENERATOR" && (
        <div className="space-y-8 animate-fadeIn">
          {/* CONFIGURATION STUDIO */}
          <section className="lab-glass-card rounded-3xl p-6 sm:p-8 border border-[#00F5D4]/40 space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl font-black text-white flex items-center gap-2.5">
                  <Sparkles className="w-6 h-6 text-[#00F5D4]" />
                  AI Exam Generator Studio (Chuẩn Ma Trận 2025)
                </h2>
                <p className="text-xs text-slate-300 mt-1">
                  Khởi tạo bộ câu hỏi khảo thí 3 phần: Trắc nghiệm 4 lựa chọn, Đúng/Sai chùm 4 mệnh đề cài cắm bẫy, và Trả lời ngắn điền số.
                </p>
              </div>

              <span className="px-3 py-1 rounded-full text-xs font-mono font-bold bg-[#00F5D4]/15 text-[#00F5D4] border border-[#00F5D4]/30">
                100% IUPAC GDPT 2018
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-2">
              {/* CỘT 1: KHỐI LỚP & CHUYÊN ĐỀ */}
              <div className="space-y-4">
                <div>
                  <label className="text-xs font-bold text-slate-300 block mb-2">1. Khối Lớp:</label>
                  <div className="grid grid-cols-3 gap-2">
                    {[12, 11, 10].map((g) => (
                      <button
                        key={g}
                        type="button"
                        onClick={() => setGenGrade(g)}
                        className={`py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                          genGrade === g
                            ? "bg-[#00F5D4] text-slate-950 shadow-md shadow-[#00F5D4]/20"
                            : "bg-slate-900 text-slate-300 hover:bg-slate-800 border border-slate-700"
                        }`}
                      >
                        Lớp {g}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-300 block mb-2">2. Chuyên Đề Trọng Tâm:</label>
                  <select
                    value={genTopic}
                    onChange={(e) => setGenTopic(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-[#00F5D4]"
                  >
                    <option value="Ester — Lipid. Xà phòng và Chất giặt rửa">Ester — Lipid. Xà phòng và Chất giặt rửa (Lớp 12)</option>
                    <option value="Carbohydrate (Glucose, Fructose, Sucrose, Tinh bột, Cellulose)">Carbohydrate (Glucose, Fructose, Sucrose...) (Lớp 12)</option>
                    <option value="Pin điện hóa & Điện phân (Galvanic & Electrolytic Cells)">Pin điện hóa &amp; Điện phân (Lớp 12)</option>
                    <option value="Amine — Amino Acid — Peptide — Protein">Amine — Amino Acid — Peptide — Protein (Lớp 12)</option>
                    <option value="Đại cương Kim loại, Thế điện cực chuẩn & Hợp chất Iron - Copper">Đại cương Kim loại &amp; Hợp chất Fe, Cu (Lớp 12)</option>
                    <option value="Polymer và Vật liệu Polymer">Polymer và Vật liệu Polymer (Lớp 12)</option>
                    <option value="Cân bằng hóa học & Thuyết Acid - Base Bronsted - Lowry">Cân bằng hóa học &amp; Acid - Base (Lớp 11)</option>
                    <option value="Hợp chất Carbonyl (Aldehyde - Ketone) & Carboxylic Acid">Hợp chất Carbonyl &amp; Carboxylic Acid (Lớp 11)</option>
                    <option value="Nitrogen, Sulfur và Hiện tượng Mưa acid">Nitrogen, Sulfur và Mưa acid (Lớp 11)</option>
                    <option value="Năng lượng Hóa học & Biến thiên Enthalpy">Năng lượng Hóa học &amp; Biến thiên Enthalpy (Lớp 10)</option>
                    <option value="Tốc độ phản ứng hóa học & Phản ứng Oxi hóa - Khử">Tốc độ phản ứng &amp; Oxi hóa - Khử (Lớp 10)</option>
                    <option value="Cấu tạo nguyên tử & Bảng tuần hoàn các nguyên tố hóa học">Cấu tạo nguyên tử &amp; Bảng tuần hoàn (Lớp 10)</option>
                  </select>
                </div>

                <div className="flex items-center gap-2 pt-2">
                  <input
                    type="checkbox"
                    id="autoSave"
                    checked={autoSaveToDb}
                    onChange={(e) => setAutoSaveToDb(e.target.checked)}
                    className="rounded border-slate-700 text-[#00F5D4] focus:ring-0"
                  />
                  <label htmlFor="autoSave" className="text-xs text-slate-300 cursor-pointer">
                    Lưu trực tiếp vào CSDL đề thi sau khi sinh
                  </label>
                </div>
              </div>

              {/* CỘT 2: SỐ LƯỢNG CÂU HỎI 3 PHẦN */}
              <div className="space-y-4">
                <label className="text-xs font-bold text-slate-300 block">3. Số Lượng Câu Hỏi Từng Phần:</label>

                <div className="space-y-3 bg-slate-900/80 p-4 rounded-2xl border border-slate-800 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-300">Phần I (Trắc nghiệm 4 lựa chọn):</span>
                    <input
                      type="number"
                      min={1}
                      max={24}
                      value={genP1Count}
                      onChange={(e) => setGenP1Count(Number(e.target.value))}
                      className="w-16 px-2 py-1 rounded bg-slate-950 border border-slate-700 text-right font-mono font-bold text-[#00F5D4]"
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-slate-300">Phần II (Đúng/Sai chùm 4 ý):</span>
                    <input
                      type="number"
                      min={1}
                      max={8}
                      value={genP2Count}
                      onChange={(e) => setGenP2Count(Number(e.target.value))}
                      className="w-16 px-2 py-1 rounded bg-slate-950 border border-slate-700 text-right font-mono font-bold text-[#FF2A85]"
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-slate-300">Phần III (Trả lời ngắn điền số):</span>
                    <input
                      type="number"
                      min={1}
                      max={10}
                      value={genP3Count}
                      onChange={(e) => setGenP3Count(Number(e.target.value))}
                      className="w-16 px-2 py-1 rounded bg-slate-950 border border-slate-700 text-right font-mono font-bold text-amber-400"
                    />
                  </div>

                  <div className="pt-2 border-t border-slate-800 flex justify-between font-bold text-white">
                    <span>Tổng số câu hỏi:</span>
                    <span className="text-[#00F5D4]">{genP1Count + genP2Count + genP3Count} câu</span>
                  </div>
                </div>
              </div>

              {/* CỘT 3: TỶ LỆ MỨC ĐỘ NHẬN THỨC */}
              <div className="space-y-4">
                <label className="text-xs font-bold text-slate-300 block">4. Tỷ Lệ Mức Độ Nhận Thức (%):</label>

                <div className="space-y-3 bg-slate-900/80 p-4 rounded-2xl border border-slate-800 text-xs">
                  <div>
                    <div className="flex justify-between mb-1">
                      <span className="text-slate-400">Nhận biết:</span>
                      <span className="font-mono font-bold text-emerald-400">{ratioNhanBiet}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={ratioNhanBiet}
                      onChange={(e) => setRatioNhanBiet(Number(e.target.value))}
                      className="w-full accent-emerald-400"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between mb-1">
                      <span className="text-slate-400">Thông hiểu:</span>
                      <span className="font-mono font-bold text-[#00F5D4]">{ratioThongHieu}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={ratioThongHieu}
                      onChange={(e) => setRatioThongHieu(Number(e.target.value))}
                      className="w-full accent-[#00F5D4]"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between mb-1">
                      <span className="text-slate-400">Vận dụng &amp; Vận dụng cao:</span>
                      <span className="font-mono font-bold text-[#FF2A85]">{ratioVanDung}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={ratioVanDung}
                      onChange={(e) => setRatioVanDung(Number(e.target.value))}
                      className="w-full accent-[#FF2A85]"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* ACTION BUTTON */}
            <div className="pt-4 border-t border-slate-800 flex flex-wrap items-center justify-between gap-4">
              <div className="text-xs text-slate-400 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#00F5D4]" />
                <span>Cơ chế Smart Fallback Bank đảm bảo 100% hoạt động mượt mà không bao giờ gián đoạn.</span>
              </div>

              <button
                type="button"
                disabled={isGenerating}
                onClick={handleGenerateExam}
                className="inline-flex items-center gap-2.5 px-6 py-3 rounded-2xl bg-gradient-to-r from-[#00F5D4] to-cyan-400 hover:brightness-110 text-slate-950 text-sm font-black shadow-lg shadow-[#00F5D4]/20 transition cursor-pointer disabled:opacity-50"
              >
                {isGenerating ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Đang Tạo Đề Thi Bằng AI...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    <span>Khởi Tạo Đề Thi Chuẩn Ma Trận 2025</span>
                  </>
                )}
              </button>
            </div>
          </section>

          {/* KẾT QUẢ ĐỀ THI VỪA SINH */}
          {generatedExam && (
            <section className="lab-glass-card rounded-3xl p-6 sm:p-8 border border-slate-800 space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-slate-800">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-[#00F5D4]/15 text-[#00F5D4] border border-[#00F5D4]/30">
                      {generatedExam.isAiGenerated ? `AI Model: ${generatedExam.aiModel}` : "SMART FALLBACK BANK"}
                    </span>
                    {generatedExam.savedExam && (
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                        ĐÃ LƯU CSDL: {generatedExam.savedExam.code}
                      </span>
                    )}
                  </div>
                  <h3 className="text-xl font-bold text-white">{generatedExam.title}</h3>
                  <p className="text-xs text-slate-400 mt-1">{generatedExam.description}</p>
                </div>

                {/* FILTER PARTS */}
                <div className="flex items-center gap-1.5 p-1 rounded-xl bg-slate-900 border border-slate-800 text-xs">
                  <button
                    onClick={() => setExamPartFilter(0)}
                    className={`px-3 py-1.5 rounded-lg font-bold transition ${
                      examPartFilter === 0 ? "bg-[#00F5D4] text-slate-950" : "text-slate-300 hover:text-white"
                    }`}
                  >
                    Tất cả ({generatedExam.questions.length})
                  </button>
                  <button
                    onClick={() => setExamPartFilter(1)}
                    className={`px-3 py-1.5 rounded-lg font-bold transition ${
                      examPartFilter === 1 ? "bg-[#00F5D4] text-slate-950" : "text-slate-300 hover:text-white"
                    }`}
                  >
                    Phần I ({generatedExam.stats.part1Count})
                  </button>
                  <button
                    onClick={() => setExamPartFilter(2)}
                    className={`px-3 py-1.5 rounded-lg font-bold transition ${
                      examPartFilter === 2 ? "bg-[#00F5D4] text-slate-950" : "text-slate-300 hover:text-white"
                    }`}
                  >
                    Phần II ({generatedExam.stats.part2Count})
                  </button>
                  <button
                    onClick={() => setExamPartFilter(3)}
                    className={`px-3 py-1.5 rounded-lg font-bold transition ${
                      examPartFilter === 3 ? "bg-[#00F5D4] text-slate-950" : "text-slate-300 hover:text-white"
                    }`}
                  >
                    Phần III ({generatedExam.stats.part3Count})
                  </button>
                </div>
              </div>

              {/* LIST QUESTIONS */}
              <div className="space-y-4">
                {generatedExam.questions
                  .filter((q) => (examPartFilter === 0 ? true : q.partNumber === examPartFilter))
                  .map((q) => (
                    <div
                      key={q.orderIndex}
                      className="p-5 rounded-2xl bg-slate-900/70 border border-slate-800 space-y-4"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="px-2.5 py-1 rounded-lg text-xs font-mono font-bold bg-slate-800 text-white">
                            Câu {q.orderIndex} (Phần {q.partNumber})
                          </span>
                          <span className="text-[11px] font-mono text-slate-400">[{q.cognitiveLevel}]</span>
                        </div>
                        {q.misconceptionCategory && (
                          <span className="text-[10px] font-mono text-purple-300 bg-purple-950/40 px-2 py-0.5 rounded border border-purple-800/40">
                            Lỗ hổng: {q.misconceptionCategory}
                          </span>
                        )}
                      </div>

                      {/* STEM */}
                      <div className="text-sm text-slate-200">
                        <ChemFormula content={q.stem} />
                      </div>

                      {/* PART 1 OPTIONS */}
                      {q.partNumber === 1 && q.options && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                          {Object.entries(q.options).map(([optKey, optText]) => (
                            <div
                              key={optKey}
                              className={`p-2.5 rounded-xl border flex items-center gap-2 ${
                                q.correctOption === optKey
                                  ? "bg-emerald-950/30 border-emerald-500/60 text-emerald-200 font-bold"
                                  : "bg-slate-950/60 border-slate-800 text-slate-300"
                              }`}
                            >
                              <span className="font-mono font-bold text-[#00F5D4]">{optKey}.</span>
                              <ChemFormula content={String(optText)} />
                            </div>
                          ))}
                        </div>
                      )}

                      {/* PART 2 STATEMENTS */}
                      {q.partNumber === 2 && q.statements && (
                        <div className="space-y-2 text-xs">
                          {q.statements.map((st: any) => (
                            <div
                              key={st.key}
                              className="p-3 rounded-xl bg-slate-950/70 border border-slate-800/80 space-y-1.5"
                            >
                              <div className="flex items-center justify-between">
                                <span className="font-bold text-purple-300">Mệnh đề {st.key})</span>
                                <span
                                  className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                    st.isTrue ? "bg-emerald-500/20 text-emerald-400" : "bg-rose-500/20 text-rose-400"
                                  }`}
                                >
                                  {st.isTrue ? "ĐÚNG" : "SAI"}
                                </span>
                              </div>
                              <div className="text-slate-200">
                                <ChemFormula content={st.text} />
                              </div>
                              {st.trapExplanation && (
                                <div className="text-[11px] text-amber-300/90 pt-1 border-t border-slate-800/60">
                                  ⚠️ <strong>Bẫy lý thuyết:</strong> {st.trapExplanation}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      )}

                      {/* PART 3 SHORT ANSWER */}
                      {q.partNumber === 3 && (
                        <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 text-xs flex items-center justify-between">
                          <span className="text-slate-400">Đáp số chuẩn (điền số):</span>
                          <span className="text-base font-mono font-black text-[#00F5D4]">
                            {q.shortAnswerValue} {q.shortAnswerUnit}
                          </span>
                        </div>
                      )}

                      {/* EXPLANATION & CONSERVATION METHOD */}
                      <div className="p-3 rounded-xl bg-slate-950/90 border border-slate-800/80 text-xs space-y-1.5">
                        <div className="text-[#00F5D4] font-bold">Lời giải chi tiết &amp; Phương pháp Bảo toàn:</div>
                        <div className="text-slate-300 text-[11px]">
                          <ChemFormula content={q.explanation} />
                        </div>
                        {q.conservationMethod && (
                          <div className="text-purple-300 text-[11px] pt-1 border-t border-slate-800">
                            ⚛️ <strong>Định luật Bảo toàn áp dụng:</strong> {q.conservationMethod}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
              </div>
            </section>
          )}
        </div>
      )}

      {/* ==================================================================== */}
      {/* TAB 3: BẢNG PHỔ ĐIỂM & KẾT QUẢ BÀI NỘP CỦA HỌC SINH                 */}
      {/* ==================================================================== */}
      {activeTab === "OVERVIEW" && (
        <section className="lab-glass-card rounded-3xl p-6 border border-slate-800 space-y-4 animate-fadeIn">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <Award className="w-5 h-5 text-[#F59E0B]" />
              Kết Quả Bài Làm Mới Nhất Của Học Sinh (Chấm Lũy Tiến Đúng/Sai)
            </h2>
            <span className="text-xs text-slate-400">Hiển thị {data?.recentSubmissions.length || 0} bài nộp gần đây</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="py-2.5 pr-4">Học sinh</th>
                  <th className="py-2.5 pr-4">Mã đề</th>
                  <th className="py-2.5 pr-4">Phần I (4.5đ)</th>
                  <th className="py-2.5 pr-4">Phần II (4.0đ)</th>
                  <th className="py-2.5 pr-4">Phần III (1.5đ)</th>
                  <th className="py-2.5">Tổng điểm</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {data?.recentSubmissions.map((sub) => (
                  <tr key={sub.id} className="text-slate-200">
                    <td className="py-3 pr-4">
                      <div className="font-bold">{sub.user.fullName}</div>
                      <div className="text-[11px] text-slate-400 font-mono">{sub.user.email}</div>
                    </td>
                    <td className="py-3 pr-4 font-mono text-[#00F5D4]">{sub.exam.code}</td>
                    <td className="py-3 pr-4 font-mono">{sub.part1Score.toFixed(2)}</td>
                    <td className="py-3 pr-4 font-mono">{sub.part2Score.toFixed(2)}</td>
                    <td className="py-3 pr-4 font-mono">{sub.part3Score.toFixed(2)}</td>
                    <td className="py-3 font-mono font-black text-emerald-400 text-sm">
                      {sub.totalScore.toFixed(2)} / 10
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </main>
  );
}

export default function TeacherDashboardPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-slate-400">Đang tải...</div>}>
      <TeacherDashboardContent />
    </Suspense>
  );
}
