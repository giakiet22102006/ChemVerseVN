"use client";

import React, { useEffect, useState, useMemo, useRef } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { useSessionGuard } from "@/components/security/SessionGuardProvider";
import { ExamProctorGuard } from "@/components/security/ExamProctorGuard";
import {
  Clock,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  HelpCircle,
  ChevronLeft,
  ChevronRight,
  Send,
  Sparkles,
  Award,
  Zap,
  ArrowLeft,
  RotateCcw,
  Check,
  ShieldAlert,
  Flame,
  Printer,
} from "lucide-react";
import { TitrationProgressBar } from "@/components/chem/TitrationProgressBar";
import { ChemFormula } from "@/components/chem/ChemFormula";
import { FullGradingResult } from "@/lib/exam-grading";
import { ExamExportModal } from "@/components/exam/ExamExportModal";

const COGNITIVE_LEVEL_LABELS: Record<string, string> = {
  NHAN_BIET: "Nhận biết",
  THONG_HIEU: "Thông hiểu",
  VAN_DUNG: "Vận dụng",
  VAN_DUNG_CAO: "Vận dụng cao",
};

interface QuestionData {
  id: string;
  partNumber: number;
  orderIndex: number;
  type: string;
  cognitiveLevel: string;
  stem: string;
  options?: Record<string, string> | null;
  statements?: Array<{
    key: "a" | "b" | "c" | "d";
    text: string;
    isTrue: boolean;
    trapExplanation?: string;
  }> | null;
  shortAnswerUnit?: string | null;
  explanation: string;
  conservationMethod?: string | null;
  commonMisconception?: string | null;
}

interface ExamData {
  id: string;
  code: string;
  title: string;
  description: string;
  durationMinutes: number;
  totalScore: number;
  questions: QuestionData[];
  assignedClassroomId?: string | null;
  assignmentInfo?: any;
  attemptsCount?: number;
  maxAttempts?: number;
  canRetake?: boolean;
  remainingAttempts?: number | null;
  submissions?: any[];
}

export default function ExamTakingPage() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClassroomId = searchParams.get("classroomId") || searchParams.get("class");
  const [activeClassroomId, setActiveClassroomId] = useState<string | null>(queryClassroomId);
  const { user } = useSessionGuard();
  const examId = params.id as string;

  const [exam, setExam] = useState<ExamData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Anti-cheat & Proctoring state
  const [violationsCount, setViolationsCount] = useState<number>(0);
  const [integrityScore, setIntegrityScore] = useState<number>(100);
  const [proctoringLog, setProctoringLog] = useState<any[]>([]);

  // Active question index (1-based orderIndex: 1 to 28)
  const [activeQuestionNumber, setActiveQuestionNumber] = useState<number>(1);

  // Answers state
  const [part1Answers, setPart1Answers] = useState<Record<string, string>>({});
  const [part2Answers, setPart2Answers] = useState<
    Record<string, Record<string, boolean>>
  >({});
  const [part3Answers, setPart3Answers] = useState<Record<string, string>>({});

  // 50-minute Countdown Timer (50 * 60 = 3000s)
  const [timeLeftSeconds, setTimeLeftSeconds] = useState<number>(50 * 60);
  const [timerRunning, setTimerRunning] = useState<boolean>(true);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Submission state
  const [submitting, setSubmitting] = useState(false);
  const [gradingResult, setGradingResult] = useState<FullGradingResult | null>(null);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [showExportModal, setShowExportModal] = useState(false);

  // LocalStorage draft persistence state + hydration guard
  const draftKey = `chemverse_exam_draft_${examId}`;
  const draftHydratedRef = useRef<boolean>(false);
  const [hasRestoredDraft, setHasRestoredDraft] = useState<boolean>(false);
  const [lastDraftSavedAt, setLastDraftSavedAt] = useState<string | null>(null);

  useEffect(() => {
    draftHydratedRef.current = false;
    setHasRestoredDraft(false);
    setLastDraftSavedAt(null);
  }, [examId]);

  // Load Exam
  useEffect(() => {
    async function loadExam() {
      setLoading(true);
      try {
        const res = await fetch(`/api/student/exams/${examId}`);
        const json = await res.json();
        if (json.ok) {
          setExam(json.exam);
          setTimeLeftSeconds((json.exam.durationMinutes || 50) * 60);
          if (!queryClassroomId && json.exam.assignedClassroomId) {
            setActiveClassroomId(json.exam.assignedClassroomId);
          }
        } else {
          setError(json.error || "Không tìm thấy đề thi.");
        }
      } catch (err) {
        setError("Lỗi kết nối khi tải đề thi.");
      } finally {
        setLoading(false);
      }
    }
    loadExam();
  }, [examId]);

  // Hydrate exam draft from localStorage once exam is loaded
  useEffect(() => {
    if (loading || !exam || draftHydratedRef.current) return;
    draftHydratedRef.current = true;
    if (typeof window === "undefined") return;

    try {
      const raw = localStorage.getItem(draftKey);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object") return;

      const p1 = parsed.part1Answers && typeof parsed.part1Answers === "object" ? parsed.part1Answers : {};
      const p2 = parsed.part2Answers && typeof parsed.part2Answers === "object" ? parsed.part2Answers : {};
      const p3 = parsed.part3Answers && typeof parsed.part3Answers === "object" ? parsed.part3Answers : {};
      const maxQ = exam.questions?.length || 28;
      const qNum =
        typeof parsed.activeQuestionNumber === "number" &&
        parsed.activeQuestionNumber >= 1 &&
        parsed.activeQuestionNumber <= maxQ
          ? parsed.activeQuestionNumber
          : 1;

      const hasAnyAnswer =
        Object.keys(p1).length > 0 ||
        Object.keys(p2).length > 0 ||
        Object.keys(p3).length > 0;

      if (hasAnyAnswer || qNum > 1) {
        setPart1Answers(p1);
        setPart2Answers(p2);
        setPart3Answers(p3);
        setActiveQuestionNumber(qNum);
        setHasRestoredDraft(true);
        if (typeof parsed.savedAt === "string") {
          setLastDraftSavedAt(parsed.savedAt);
        }
      }
    } catch {
      // Bỏ qua nếu dữ liệu nháp trong localStorage không hợp lệ
    }
  }, [loading, exam, draftKey]);

  // Persist exam draft to localStorage after hydration
  useEffect(() => {
    if (!draftHydratedRef.current || loading || !exam || gradingResult) return;
    if (typeof window === "undefined") return;

    const hasAnyData =
      Object.keys(part1Answers).length > 0 ||
      Object.keys(part2Answers).length > 0 ||
      Object.keys(part3Answers).length > 0 ||
      activeQuestionNumber > 1;

    try {
      if (!hasAnyData) {
        localStorage.removeItem(draftKey);
        setLastDraftSavedAt(null);
        return;
      }
      const nowLabel = new Date().toLocaleTimeString("vi-VN", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      });
      localStorage.setItem(
        draftKey,
        JSON.stringify({
          part1Answers,
          part2Answers,
          part3Answers,
          activeQuestionNumber,
          savedAt: nowLabel,
          updatedAt: Date.now(),
        })
      );
      setLastDraftSavedAt(nowLabel);
    } catch {
      // Bỏ qua nếu trình duyệt chặn hoặc đầy localStorage
    }
  }, [part1Answers, part2Answers, part3Answers, activeQuestionNumber, loading, exam, gradingResult, draftKey]);

  // Timer Tick
  useEffect(() => {
    if (!timerRunning || gradingResult) return;

    timerRef.current = setInterval(() => {
      setTimeLeftSeconds((prev) => {
        if (prev <= 1) {
          clearInterval(timerRef.current!);
          handleAutoSubmit();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [timerRunning, gradingResult]);

  // Format Time: mm:ss
  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  };

  // Compute total answered questions
  const answeredCount = useMemo(() => {
    let count = 0;
    // Part 1
    count += Object.keys(part1Answers).length;
    // Part 2: Each of the 4 questions is considered answered when all 4 sub-statements a,b,c,d are chosen
    for (const qNum of [19, 20, 21, 22]) {
      const qAns = part2Answers[String(qNum)];
      if (qAns && Object.keys(qAns).length === 4) {
        count++;
      }
    }
    // Part 3: Count answered if not empty
    for (const qNum of [23, 24, 25, 26, 27, 28]) {
      const val = part3Answers[String(qNum)];
      if (val !== undefined && val.trim() !== "") {
        count++;
      }
    }
    return count;
  }, [part1Answers, part2Answers, part3Answers]);

  // Active question object
  const currentQuestion = useMemo(() => {
    if (!exam?.questions) return null;
    return (
      exam.questions.find((q) => q.orderIndex === activeQuestionNumber) ||
      exam.questions[0]
    );
  }, [exam, activeQuestionNumber]);

  // Handler for Part 1 choice
  const handleSelectPart1 = (qNum: number, optKey: string) => {
    if (gradingResult) return;
    setHasRestoredDraft(false);
    setPart1Answers((prev) => ({
      ...prev,
      [String(qNum)]: optKey,
    }));
  };

  // Handler for Part 2 True/False toggle
  const handleTogglePart2 = (
    qNum: number,
    subKey: "a" | "b" | "c" | "d",
    value: boolean
  ) => {
    if (gradingResult) return;
    setHasRestoredDraft(false);
    setPart2Answers((prev) => {
      const existing = prev[String(qNum)] || {};
      return {
        ...prev,
        [String(qNum)]: {
          ...existing,
          [subKey]: value,
        },
      };
    });
  };

  /**
   * Handler for Part 3 Short Answer input:
   * STRICT VALIDATION PER 2025 EXAM SPEC:
   * Only allows digits (0-9), negative sign '-', and decimal separator (',' or '.')
   * Maximum length: 4 characters!
   */
  const handleInputPart3 = (qNum: number, rawValue: string) => {
    if (gradingResult) return;
    setHasRestoredDraft(false);

    // Filter characters: only allow 0-9, -, ., ,
    const filtered = rawValue.replace(/[^0-9\-.,]/g, "");

    // Restrict max length to 4 characters per official 2025 optical sheet standard
    const truncated = filtered.slice(0, 4);

    setPart3Answers((prev) => ({
      ...prev,
      [String(qNum)]: truncated,
    }));
  };

  // Submit Handler
  const handleSubmitExam = async () => {
    if (submitting || gradingResult) return;
    setSubmitting(true);
    setShowConfirmModal(false);

    try {
      const timeSpent = (exam?.durationMinutes || 50) * 60 - timeLeftSeconds;
      const res = await fetch(`/api/student/exams/${exam?.id || examId}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          answers: {
            part1: part1Answers,
            part2: part2Answers,
            part3: part3Answers,
          },
          timeSpentSeconds: timeSpent,
          violationsCount,
          integrityScore,
          proctoringLog,
        }),
      });

      const json = await res.json();
      if (json.ok) {
        setGradingResult(json.gradingResult);
        setTimerRunning(false);
        try {
          localStorage.removeItem(draftKey);
        } catch {}
        setHasRestoredDraft(false);
        setLastDraftSavedAt(null);
      } else {
        alert("Lỗi khi nộp bài: " + (json.error || "Vui lòng thử lại"));
      }
    } catch (err) {
      alert("Lỗi kết nối khi nộp bài thi.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleAutoSubmit = () => {
    handleSubmitExam();
  };

  const handleRetakeExam = () => {
    if (exam?.canRetake === false) {
      alert(`Bài kiểm tra này chỉ cho phép làm tối đa ${exam?.maxAttempts} lần. Bạn đã dùng hết số lượt quy định.`);
      return;
    }
    try {
      localStorage.removeItem(draftKey);
    } catch {}
    setHasRestoredDraft(false);
    setLastDraftSavedAt(null);
    setGradingResult(null);
    setPart1Answers({});
    setPart2Answers({});
    setPart3Answers({});
    setTimeLeftSeconds((exam?.durationMinutes || 50) * 60);
    setTimerRunning(true);
    setActiveQuestionNumber(1);
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-6 py-24 text-center text-slate-400 text-sm">
        <Clock className="w-8 h-8 text-[#00F5D4] animate-spin mx-auto mb-3" />
        Đang khởi tạo phòng thi thử Tốt nghiệp THPT 2025...
      </div>
    );
  }

  if (error || !exam) {
    return (
      <div className="max-w-xl mx-auto px-6 py-20 text-center space-y-4">
        <div className="p-6 rounded-3xl bg-rose-500/15 border border-[#FF2A85]/50 text-rose-200 text-sm">
          {error || "Không tìm thấy thông tin đề thi."}
        </div>
        <Link
          href="/student/exams"
          className="inline-flex items-center gap-2 text-xs text-[#00F5D4] font-bold"
        >
          <ArrowLeft className="w-4 h-4" /> Quay lại danh sách đề thi
        </Link>
      </div>
    );
  }

  const isLowTime = timeLeftSeconds < 5 * 60; // Dưới 5 phút

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 pb-24 space-y-6">
      {/* Top Header & Sticky Control Bar */}
      <section className="lab-glass-card rounded-2xl p-4 sm:p-5 border border-slate-800 flex flex-wrap items-center justify-between gap-4 relative sm:sticky sm:top-28 z-30 shadow-xl">
        <div className="flex items-center gap-3 min-w-0 max-w-full">
          <Link
            href="/student/exams"
            className="p-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white transition shrink-0"
            title="Quay lại danh sách đề thi"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2 py-0.5 rounded-md bg-amber-500/15 border border-amber-500/30 text-amber-300 font-mono text-[11px] font-bold">
                {exam.code}
              </span>
              <span className="text-xs text-slate-400 font-mono hidden sm:inline">
                28 CÂU • 50 PHÚT
              </span>
              {!gradingResult && (hasRestoredDraft || lastDraftSavedAt) && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 font-mono text-[10px]">
                  <Check className="w-3 h-3" />
                  {hasRestoredDraft ? "Đã khôi phục nháp" : `Đã lưu nháp ${lastDraftSavedAt}`}
                </span>
              )}
            </div>
            <h1 className="text-sm sm:text-base font-bold text-white truncate max-w-md sm:max-w-xl">
              {exam.title}
            </h1>
          </div>
        </div>

        {/* Live Proctoring & Anti-Cheat Status */}
        {!gradingResult && (
          <div className="hidden lg:flex items-center gap-2.5 px-3 py-1.5 rounded-xl bg-slate-900/90 border border-slate-700/80 text-xs font-mono">
            <span className="flex items-center gap-1.5 text-emerald-400 font-semibold">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </span>
              Camera &amp; Giám Sát AI
            </span>
            <span className="text-slate-600">|</span>
            <span className={violationsCount > 0 ? "text-rose-400 font-bold" : "text-slate-400"}>
              Vi phạm: {violationsCount}/3
            </span>
            <span className="text-slate-600">|</span>
            <span className={integrityScore < 70 ? "text-amber-400 font-bold" : "text-cyan-400"}>
              Điểm trung thực: {integrityScore}%
            </span>
          </div>
        )}

        {/* Đồng hồ đếm ngược & Nút nộp bài */}
        <div className="flex items-center gap-3">
          {!gradingResult ? (
            <>
              {/* Countdown timer */}
              <div
                className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl border font-mono font-bold text-xs sm:text-sm ${
                  isLowTime
                    ? "bg-rose-500/20 border-[#FF2A85] text-[#FF2A85] animate-pulse"
                    : "bg-slate-900 border-slate-700 text-[#00F5D4]"
                }`}
              >
                <Clock className="w-4 h-4" />
                <span>{formatTime(timeLeftSeconds)}</span>
              </div>

              {/* Submit button */}
              <button
                type="button"
                onClick={() => setShowConfirmModal(true)}
                disabled={submitting}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 shadow-lg shadow-emerald-500/20 cursor-pointer disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Nộp Bài Thi</span>
              </button>

              {/* Nút In / Xuất Đề Chuẩn Bộ */}
              <button
                type="button"
                onClick={() => setShowExportModal(true)}
                className="p-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-amber-400 transition cursor-pointer"
                title="In / Xuất Đề Thi Chuẩn Bộ GD&ĐT (A4/Word)"
              >
                <Printer className="w-4 h-4" />
              </button>
            </>
          ) : (
            <div className="flex items-center gap-2">
              <div className="px-3.5 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 font-mono font-bold text-sm">
                ĐIỂM: {gradingResult.totalScore.toFixed(2)} / 10.0
              </div>
              <button
                type="button"
                onClick={() => setShowExportModal(true)}
                className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-amber-400 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                title="In Đề & Đáp Án Chi Tiết"
              >
                <Printer className="w-3.5 h-3.5" /> Xuất Đề &amp; Lời Giải
              </button>
              {exam?.canRetake === false ? (
                <span className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-400 text-xs font-semibold">
                  Đã hết lượt thi ({exam.maxAttempts}/{exam.maxAttempts} lần)
                </span>
              ) : (
                <button
                  type="button"
                  onClick={handleRetakeExam}
                  className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-[#00F5D4]" /> Làm Lại {exam?.remainingAttempts !== null && exam?.remainingAttempts !== undefined ? `(Còn ${exam.remainingAttempts} lượt)` : ""}
                </button>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Banner thông báo hết lượt làm bài nếu đã hoàn thành */}
      {exam?.canRetake === false && (exam?.attemptsCount || 0) > 0 && !gradingResult && (
        <div className="p-4 rounded-2xl bg-amber-500/15 border border-amber-500/30 text-amber-200 text-xs flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#00F5D4] shrink-0" />
            <span>
              Em đã hoàn thành đủ số lượt làm bài của bài kiểm tra này ({exam.attemptsCount}/{exam.maxAttempts} lần). Hệ thống mở khóa toàn bộ đáp án chuẩn và phân tích bẫy sai bên dưới để em ôn luyện.
            </span>
          </div>
        </div>
      )}

      {/* Titration Burette Progress Bar */}
      <TitrationProgressBar
        answeredCount={answeredCount}
        totalQuestions={28}
        title="Tiến độ chuẩn độ đề thi THPT 2025"
        variant="combined"
        themeColor="dynamic"
      />

      {/* POST-SUBMISSION SCORECARD & AI TRAP DETECTOR OVERVIEW */}
      {gradingResult && (
        <section className="lab-glass-card rounded-3xl p-6 sm:p-8 border border-emerald-500/40 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-5">
            <div className="space-y-1">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/40">
                <Award className="w-3.5 h-3.5" />
                KẾT QUẢ CHẤM ĐIỂM CHUẨN BỘ GIÁO DỤC &amp; ĐÀO TẠO
              </span>
              <h2 className="text-2xl font-black text-white">
                Tổng điểm:{" "}
                <span className="text-[#00F5D4]">
                  {gradingResult.totalScore.toFixed(2)}
                </span>{" "}
                / 10.00 điểm
              </h2>
            </div>

            {/* Score pill per part */}
            <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
              <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800 text-center min-w-[100px]">
                <div className="text-slate-400 text-[10px]">Phần I (MCQ)</div>
                <div className="text-sm font-bold text-[#00F5D4]">
                  {gradingResult.part1Score.toFixed(2)} / 4.50đ
                </div>
                <div className="text-[10px] text-slate-500">
                  {gradingResult.correctCountPart1}/18 câu
                </div>
              </div>
              <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800 text-center min-w-[100px]">
                <div className="text-slate-400 text-[10px]">Phần II (Đúng/Sai)</div>
                <div className="text-sm font-bold text-[#FF2A85]">
                  {gradingResult.part2Score.toFixed(2)} / 4.00đ
                </div>
                <div className="text-[10px] text-slate-500">
                  {gradingResult.correctStatementsPart2}/16 ý
                </div>
              </div>
              <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800 text-center min-w-[100px]">
                <div className="text-slate-400 text-[10px]">Phần III (Điền số)</div>
                <div className="text-sm font-bold text-[#F59E0B]">
                  {gradingResult.part3Score.toFixed(2)} / 1.50đ
                </div>
                <div className="text-[10px] text-slate-500">
                  {gradingResult.correctCountPart3}/6 câu
                </div>
              </div>
            </div>
          </div>

          {/* AI TRAP DETECTOR CALLOUT (Nếu có bẫy Đúng/Sai học sinh làm sai) */}
          {gradingResult.trapsDetected.length > 0 && (
            <div className="p-5 rounded-2xl bg-rose-950/30 border border-[#FF2A85]/50 space-y-3">
              <div className="flex items-center gap-2 text-sm font-bold text-[#FF2A85]">
                <ShieldAlert className="w-5 h-5 text-[#FF2A85]" />
                <span>AI Trap Detector — Cảnh Báo {gradingResult.trapsDetected.length} Bẫy Mệnh Đề Đúng/Sai Vừa Mắc Phải:</span>
              </div>
              <p className="text-xs text-rose-200/90 leading-relaxed">
                Đề thi chuẩn 2025 thường gài bẫy ở các từ khóa tuyệt đối hóa hoặc trạng thái vật lý/môi trường.
                Dưới đây là các vị trí bẫy tinh vi trong bài làm của em:
              </p>

              <div className="space-y-2.5 pt-1">
                {gradingResult.trapsDetected.map((trap, idx) => (
                  <div
                    key={idx}
                    className="p-3 rounded-xl bg-slate-950/80 border border-rose-900/50 text-xs space-y-1.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] font-mono">
                      <span className="font-bold text-[#FF2A85]">
                        [Câu {trap.questionNumber} — Mệnh đề {trap.subKey})]
                      </span>
                      <span className="text-slate-400">
                        Em chọn:{" "}
                        <strong
                          className={
                            trap.userChose === null || trap.userChose === undefined
                              ? "text-amber-400"
                              : trap.userChose
                              ? "text-emerald-400"
                              : "text-rose-400"
                          }
                        >
                          {trap.userChose === null || trap.userChose === undefined
                            ? "CHƯA CHỌN"
                            : trap.userChose
                            ? "ĐÚNG"
                            : "SAI"}
                        </strong>{" "}
                        • Đáp án chuẩn:{" "}
                        <strong className={trap.correctValue ? "text-emerald-400" : "text-rose-400"}>
                          {trap.correctValue ? "ĐÚNG" : "SAI"}
                        </strong>
                      </span>
                    </div>

                    <div className="text-slate-200 italic">
                      <ChemFormula content={trap.statementText} />
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      <span className="text-[10px] text-amber-400 font-mono font-bold">Từ khóa bẫy:</span>
                      {trap.detectedKeywords.map((kw, kIdx) => (
                        <span
                          key={kIdx}
                          className="px-2 py-0.5 rounded-full bg-[#FF2A85]/20 border border-[#FF2A85]/40 text-[#FF2A85] text-[10px] font-mono font-bold"
                        >
                          {kw}
                        </span>
                      ))}
                    </div>

                    <div className="text-[11px] text-slate-300 bg-slate-900/80 p-2 rounded-lg border border-slate-800">
                      <strong className="mr-1">AI Socratic phân tích:</strong>
                      <ChemFormula content={trap.trapExplanation || ""} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* Main Workspace: Left Question Workspace + Right Question Navigator Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT: Current Question Card (8 Cols) */}
        <div className="lg:col-span-8 space-y-4">
          {currentQuestion && (
            <div className="lab-glass-card rounded-3xl p-6 sm:p-7 border border-slate-800 space-y-6">
              {/* Question Header */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
                <div className="flex items-center gap-3">
                  <span className="px-3 py-1 rounded-xl bg-slate-900 border border-slate-700 text-[#00F5D4] font-mono font-black text-sm">
                    CÂU {currentQuestion.orderIndex}
                  </span>
                  <div className="text-xs">
                    <span className="font-bold text-white">
                      {currentQuestion.partNumber === 1 && "Phần I — Trắc nghiệm 4 phương án (0.25đ)"}
                      {currentQuestion.partNumber === 2 && "Phần II — Trắc nghiệm Đúng/Sai chùm 4 mệnh đề (1.00đ)"}
                      {currentQuestion.partNumber === 3 && "Phần III — Trắc nghiệm Trả lời ngắn điền số (0.25đ)"}
                    </span>
                    <span className="text-slate-400 block font-mono text-[11px]">
                      Mức độ: {COGNITIVE_LEVEL_LABELS[currentQuestion.cognitiveLevel] || currentQuestion.cognitiveLevel}
                    </span>
                  </div>
                </div>

                {/* Score badge in review mode */}
                {gradingResult && (
                  <div>
                    {gradingResult.questionResults[currentQuestion.orderIndex]?.isCorrect ? (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-400 text-xs font-mono font-bold">
                        <CheckCircle2 className="w-3.5 h-3.5" /> +
                        {gradingResult.questionResults[currentQuestion.orderIndex]?.score.toFixed(2)}đ
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-400 text-xs font-mono font-bold">
                        <XCircle className="w-3.5 h-3.5" /> +
                        {gradingResult.questionResults[currentQuestion.orderIndex]?.score.toFixed(2)}đ
                      </span>
                    )}
                  </div>
                )}
              </div>

              {/* Question Stem */}
              <div className="text-sm sm:text-base text-slate-100 font-medium leading-relaxed">
                <ChemFormula content={currentQuestion.stem} />
              </div>

              {/* ======================================================== */}
              {/* PHẦN I: 4 OPTIONS (A, B, C, D)                           */}
              {/* ======================================================== */}
              {currentQuestion.partNumber === 1 && currentQuestion.options && (
                <div className="space-y-3 pt-2">
                  {Object.entries(currentQuestion.options).map(([optKey, optText]) => {
                    const isSelected =
                      part1Answers[String(currentQuestion.orderIndex)] === optKey;
                    const isCorrectAnswer =
                      gradingResult?.questionResults[currentQuestion.orderIndex]?.correctAnswer ===
                      optKey;

                    let btnStyle =
                      "bg-slate-950/70 border-slate-800 text-slate-200 hover:border-slate-700 hover:bg-slate-900";
                    if (gradingResult) {
                      if (isCorrectAnswer) {
                        btnStyle =
                          "bg-emerald-500/20 border-emerald-500 text-emerald-200 font-bold";
                      } else if (isSelected && !isCorrectAnswer) {
                        btnStyle = "bg-rose-500/20 border-rose-500 text-rose-200";
                      }
                    } else if (isSelected) {
                      btnStyle =
                        "bg-[#00F5D4]/15 border-[#00F5D4] text-[#00F5D4] font-bold shadow-md shadow-[#00F5D4]/15";
                    }

                    return (
                      <button
                        key={optKey}
                        type="button"
                        onClick={() => handleSelectPart1(currentQuestion.orderIndex, optKey)}
                        disabled={Boolean(gradingResult)}
                        className={`w-full p-4 rounded-2xl border text-left text-xs sm:text-sm transition flex items-start gap-3 cursor-pointer ${btnStyle}`}
                      >
                        <span
                          className={`w-7 h-7 rounded-xl flex items-center justify-center font-mono font-bold text-xs shrink-0 ${
                            isSelected
                              ? "bg-[#00F5D4] text-slate-950"
                              : "bg-slate-900 text-slate-300 border border-slate-700"
                          }`}
                        >
                          {optKey}
                        </span>
                        <div className="flex-1 pt-0.5">
                          <ChemFormula content={optText} />
                        </div>
                        {gradingResult && isCorrectAnswer && (
                          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                        )}
                        {gradingResult && isSelected && !isCorrectAnswer && (
                          <XCircle className="w-5 h-5 text-rose-400 shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>
              )}

              {/* ======================================================== */}
              {/* PHẦN II: 4 SUB-STATEMENTS a, b, c, d (ĐÚNG / SAI)        */}
              {/* ======================================================== */}
              {currentQuestion.partNumber === 2 && currentQuestion.statements && (
                <div className="space-y-3.5 pt-2">
                  {currentQuestion.statements.map((stmt) => {
                    const userVal =
                      part2Answers[String(currentQuestion.orderIndex)]?.[stmt.key];
                    const subResult =
                      gradingResult?.questionResults[currentQuestion.orderIndex]?.subResults?.[
                        stmt.key
                      ];
                    const effectiveChoice = subResult ? subResult.user : userVal;

                    return (
                      <div
                        key={stmt.key}
                        className={`p-4 rounded-2xl border transition-all ${
                          subResult
                            ? subResult.isMatch
                              ? "bg-emerald-950/20 border-emerald-500/40"
                              : subResult.user === null
                              ? "bg-amber-950/20 border-amber-500/40"
                              : "bg-rose-950/25 border-rose-500/40"
                            : "bg-slate-950/70 border-slate-800"
                        }`}
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div className="flex items-start gap-3 flex-1 text-xs sm:text-sm text-slate-200">
                            <span className="w-6 h-6 rounded-lg bg-slate-900 border border-slate-700 font-mono font-bold text-xs flex items-center justify-center text-[#FF2A85] shrink-0">
                              {stmt.key}
                            </span>
                            <div className="flex-1">
                              <ChemFormula content={stmt.text} />
                            </div>
                          </div>

                          {/* Buttons Đúng / Sai & Review Choice Badge */}
                          <div className="flex flex-wrap items-center gap-2 shrink-0 self-end sm:self-center font-mono">
                            {subResult && (
                              <span
                                className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold ${
                                  subResult.user === null
                                    ? "bg-amber-500/15 border-amber-500/40 text-amber-300"
                                    : subResult.user
                                    ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-300"
                                    : "bg-rose-500/15 border-rose-500/40 text-rose-300"
                                }`}
                              >
                                {subResult.user === null
                                  ? "Chưa chọn"
                                  : subResult.user
                                  ? "Em chọn: ĐÚNG"
                                  : "Em chọn: SAI"}
                              </span>
                            )}
                            <button
                              type="button"
                              onClick={() =>
                                handleTogglePart2(currentQuestion.orderIndex, stmt.key, true)
                              }
                              disabled={Boolean(gradingResult)}
                              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                                effectiveChoice === true
                                  ? "bg-emerald-500 text-slate-950 font-black shadow-md shadow-emerald-500/20"
                                  : "bg-slate-900 text-slate-400 hover:text-white border border-slate-800"
                              }`}
                            >
                              <Check className="w-3.5 h-3.5" />
                              <span>ĐÚNG</span>
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                handleTogglePart2(currentQuestion.orderIndex, stmt.key, false)
                              }
                              disabled={Boolean(gradingResult)}
                              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                                effectiveChoice === false
                                  ? "bg-rose-500 text-white font-black shadow-md shadow-rose-500/20"
                                  : "bg-slate-900 text-slate-400 hover:text-white border border-slate-800"
                              }`}
                            >
                              <XCircle className="w-3.5 h-3.5" />
                              <span>SAI</span>
                            </button>
                          </div>
                        </div>

                        {/* Trap explanation in review mode */}
                        {subResult && !subResult.isMatch && (
                          <div
                            className={`mt-2.5 pt-2 border-t text-[11px] flex items-start gap-2 ${
                              subResult.user === null
                                ? "border-amber-900/40 text-amber-200"
                                : "border-rose-900/40 text-rose-300"
                            }`}
                          >
                            <AlertTriangle
                              className={`w-4 h-4 shrink-0 mt-0.5 ${
                                subResult.user === null ? "text-amber-400" : "text-[#FF2A85]"
                              }`}
                            />
                            <div>
                              <strong className="mr-1">
                                {subResult.user === null ? "Chưa chọn — " : ""}Đáp án chuẩn:{" "}
                                {stmt.isTrue ? "ĐÚNG" : "SAI"}.
                              </strong>
                              <ChemFormula
                                content={
                                  stmt.trapExplanation ||
                                  "Em cần xem lại kiến thức ở mệnh đề này."
                                }
                              />
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {/* ======================================================== */}
              {/* PHẦN III: SHORT ANSWER INPUT (TỐI ĐA 4 KÝ TỰ SỐ/DẤU)     */}
              {/* ======================================================== */}
              {currentQuestion.partNumber === 3 && (
                <div className="p-5 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-4 pt-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-mono text-amber-400 font-bold flex items-center gap-1.5">
                      <Zap className="w-3.5 h-3.5" />
                      Ô ĐIỀN ĐÁP ÁN (CHUẨN PHIẾU TRẮC NGHIỆM 2025 - TỐI ĐA 4 KÝ TỰ):
                    </span>
                    <span className="text-slate-400 font-mono text-[11px]">
                      Chỉ cho phép số 0-9, dấu âm &apos;-&apos; và dấu chấm &apos;.&apos; hoặc phẩy &apos;,&apos;
                    </span>
                  </div>

                  <div className="flex items-center gap-3 max-w-sm">
                    <div className="relative flex-1">
                      <input
                        type="text"
                        maxLength={4}
                        placeholder="VD: 12.5"
                        value={part3Answers[String(currentQuestion.orderIndex)] || ""}
                        onChange={(e) =>
                          handleInputPart3(currentQuestion.orderIndex, e.target.value)
                        }
                        disabled={Boolean(gradingResult)}
                        className="w-full px-4 py-3 rounded-xl bg-slate-900 border-2 border-slate-700 focus:border-[#F59E0B] text-white font-mono text-lg font-bold tracking-widest text-center outline-none transition disabled:opacity-60"
                      />
                    </div>
                    {currentQuestion.shortAnswerUnit && (
                      <span className="text-sm font-mono text-slate-300 font-bold">
                        {currentQuestion.shortAnswerUnit}
                      </span>
                    )}
                  </div>

                  {gradingResult && (
                    <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800 text-xs font-mono space-y-1">
                      <div className="text-slate-400">
                        Đáp án của em:{" "}
                        <strong className="text-white">
                          {part3Answers[String(currentQuestion.orderIndex)] || "(Trống)"}
                        </strong>
                      </div>
                      <div className="text-emerald-400 font-bold">
                        Đáp án chuẩn xác:{" "}
                        {gradingResult.questionResults[currentQuestion.orderIndex]?.correctAnswer}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* POST-SUBMISSION DETAILED EXPLANATION */}
              {gradingResult && (
                <div className="p-5 rounded-2xl bg-slate-950 border border-cyan-500/30 space-y-3 pt-4">
                  <div className="text-xs font-bold text-[#00F5D4] flex items-center gap-2">
                    <Sparkles className="w-4 h-4" />
                    LỜI GIẢI CHI TIẾT &amp; PHƯƠNG PHÁP BẢO TOÀN GIẢI NHANH:
                  </div>

                  <div className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                    <ChemFormula
                      content={
                        gradingResult.questionResults[currentQuestion.orderIndex]?.explanation ||
                        currentQuestion.explanation ||
                        ""
                      }
                    />
                  </div>

                  {(gradingResult.questionResults[currentQuestion.orderIndex]?.conservationMethod ||
                    currentQuestion.conservationMethod) && (
                    <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 text-xs text-amber-300 flex items-start gap-2">
                      <Flame className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                      <div>
                        <strong>Phương pháp bảo toàn cốt lõi:</strong>{" "}
                        <ChemFormula
                          content={
                            gradingResult.questionResults[currentQuestion.orderIndex]?.conservationMethod ||
                            currentQuestion.conservationMethod ||
                            ""
                          }
                        />
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Pagination Controls */}
              <div className="flex items-center justify-between pt-4 border-t border-slate-800">
                <button
                  type="button"
                  disabled={activeQuestionNumber <= 1}
                  onClick={() => setActiveQuestionNumber((prev) => Math.max(1, prev - 1))}
                  className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-30 text-slate-300 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" /> Câu Trước
                </button>

                <span className="text-xs font-mono text-slate-400">
                  Câu {activeQuestionNumber} / 28
                </span>

                <button
                  type="button"
                  disabled={activeQuestionNumber >= 28}
                  onClick={() => setActiveQuestionNumber((prev) => Math.min(28, prev + 1))}
                  className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-30 text-slate-300 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
                >
                  Câu Kế Tiếp <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* RIGHT: Question Navigator Matrix Grid (4 Cols) */}
        <div className="lg:col-span-4 space-y-4">
          <div className="lab-glass-card rounded-3xl p-5 border border-slate-800 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300">
                Bảng Câu Hỏi (28 Câu)
              </h3>
              <span className="text-xs font-mono text-[#00F5D4] font-bold">
                {answeredCount}/28 đã làm
              </span>
            </div>

            {/* PHẦN I (1 - 18) */}
            <div className="space-y-2">
              <div className="text-[11px] font-mono text-[#00F5D4] font-bold flex items-center justify-between">
                <span>PHẦN I (CÂU 1 - 18):</span>
                <span className="text-slate-500 font-normal">0.25đ/câu</span>
              </div>
              <div className="grid grid-cols-6 gap-1.5">
                {Array.from({ length: 18 }, (_, i) => i + 1).map((qNum) => {
                  const isCurrent = activeQuestionNumber === qNum;
                  const isAnswered = Boolean(part1Answers[String(qNum)]);
                  const qResult = gradingResult?.questionResults[qNum];

                  let btnColor = "bg-slate-900 text-slate-400 border-slate-800";
                  if (gradingResult) {
                    btnColor = qResult?.isCorrect
                      ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/50 font-bold"
                      : "bg-rose-500/20 text-rose-300 border-rose-500/50";
                  } else if (isCurrent) {
                    btnColor = "bg-[#00F5D4] text-slate-950 border-[#00F5D4] font-black shadow-md";
                  } else if (isAnswered) {
                    btnColor = "bg-slate-800 text-[#00F5D4] border-cyan-500/40 font-bold";
                  }

                  return (
                    <button
                      key={qNum}
                      type="button"
                      onClick={() => setActiveQuestionNumber(qNum)}
                      className={`h-9 rounded-xl border text-xs font-mono transition cursor-pointer flex items-center justify-center ${btnColor}`}
                    >
                      {qNum}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* PHẦN II (19 - 22) */}
            <div className="space-y-2 pt-2 border-t border-slate-800">
              <div className="text-[11px] font-mono text-[#FF2A85] font-bold flex items-center justify-between">
                <span>PHẦN II: ĐÚNG / SAI (19 - 22):</span>
                <span className="text-slate-500 font-normal">Lũy tiến 1.0đ</span>
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {[19, 20, 21, 22].map((qNum) => {
                  const isCurrent = activeQuestionNumber === qNum;
                  const subsCount = Object.keys(part2Answers[String(qNum)] || {}).length;
                  const isFullyAnswered = subsCount === 4;
                  const qResult = gradingResult?.questionResults[qNum];

                  let btnColor = "bg-slate-900 text-slate-400 border-slate-800";
                  if (gradingResult) {
                    btnColor = qResult?.isCorrect
                      ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/50 font-bold"
                      : (qResult?.score || 0) > 0
                      ? "bg-amber-500/20 text-amber-300 border-amber-500/50"
                      : "bg-rose-500/20 text-rose-300 border-rose-500/50";
                  } else if (isCurrent) {
                    btnColor = "bg-[#FF2A85] text-white border-[#FF2A85] font-black shadow-md";
                  } else if (isFullyAnswered) {
                    btnColor = "bg-slate-800 text-[#FF2A85] border-[#FF2A85]/40 font-bold";
                  } else if (subsCount > 0) {
                    btnColor = "bg-slate-900 text-slate-300 border-amber-500/40";
                  }

                  return (
                    <button
                      key={qNum}
                      type="button"
                      onClick={() => setActiveQuestionNumber(qNum)}
                      className={`h-9 rounded-xl border text-xs font-mono transition cursor-pointer flex flex-col items-center justify-center ${btnColor}`}
                    >
                      <span>{qNum}</span>
                      {!gradingResult && (
                        <span className="text-[9px] opacity-70">
                          {subsCount}/4
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* PHẦN III (23 - 28) */}
            <div className="space-y-2 pt-2 border-t border-slate-800">
              <div className="text-[11px] font-mono text-[#F59E0B] font-bold flex items-center justify-between">
                <span>PHẦN III: ĐIỀN SỐ (23 - 28):</span>
                <span className="text-slate-500 font-normal">0.25đ/câu</span>
              </div>
              <div className="grid grid-cols-6 gap-1.5">
                {[23, 24, 25, 26, 27, 28].map((qNum) => {
                  const isCurrent = activeQuestionNumber === qNum;
                  const isAnswered =
                    (part3Answers[String(qNum)] || "").trim().length > 0;
                  const qResult = gradingResult?.questionResults[qNum];

                  let btnColor = "bg-slate-900 text-slate-400 border-slate-800";
                  if (gradingResult) {
                    btnColor = qResult?.isCorrect
                      ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/50 font-bold"
                      : "bg-rose-500/20 text-rose-300 border-rose-500/50";
                  } else if (isCurrent) {
                    btnColor = "bg-[#F59E0B] text-slate-950 border-[#F59E0B] font-black shadow-md";
                  } else if (isAnswered) {
                    btnColor = "bg-slate-800 text-[#F59E0B] border-amber-500/40 font-bold";
                  }

                  return (
                    <button
                      key={qNum}
                      type="button"
                      onClick={() => setActiveQuestionNumber(qNum)}
                      className={`h-9 rounded-xl border text-xs font-mono transition cursor-pointer flex items-center justify-center ${btnColor}`}
                    >
                      {qNum}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Submit Action */}
            {!gradingResult && (
              <button
                type="button"
                onClick={() => setShowConfirmModal(true)}
                disabled={submitting}
                className="w-full mt-4 py-3 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20 cursor-pointer disabled:opacity-50"
              >
                <Send className="w-4 h-4" />
                <span>Nộp Bài &amp; Xem Chấm Điểm AI</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Confirmation Modal */}
      {showConfirmModal && (
        <div className="fixed inset-0 z-[60] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="lab-glass-card max-w-md w-full rounded-3xl p-6 sm:p-7 border border-[#00F5D4]/40 space-y-5 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center gap-3 text-emerald-400">
              <Award className="w-6 h-6" />
              <h3 className="text-lg font-bold text-white">Xác Nhận Nộp Bài Thi</h3>
            </div>

            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Bạn đã hoàn thành <strong className="text-[#00F5D4]">{answeredCount} / 28 câu hỏi</strong>.
              Thời gian làm bài còn lại là <strong>{formatTime(timeLeftSeconds)}</strong>.
              Bạn có chắc chắn muốn nộp bài để hệ thống chấm điểm theo chuẩn Bộ GD&amp;ĐT 2025?
            </p>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowConfirmModal(false)}
                className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 text-xs font-bold transition cursor-pointer"
              >
                Làm Tiếp
              </button>
              <button
                type="button"
                onClick={handleSubmitExam}
                disabled={submitting}
                className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black transition cursor-pointer shadow-lg shadow-emerald-500/25"
              >
                {submitting ? "Đang Chấm..." : "Xác Nhận Nộp Bài"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Live Webcam & Smart Anti-Cheating Guardian */}
      {!gradingResult && exam && (
        <ExamProctorGuard
          examId={exam.id}
          examCode={exam.code}
          classroomId={activeClassroomId}
          studentName={user?.fullName || "Học sinh"}
          studentEmail={user?.email || "student@gmail.com"}
          currentQuestionNumber={activeQuestionNumber}
          totalQuestions={exam.questions?.length || 28}
          timeLeftSeconds={timeLeftSeconds}
          onViolation={(vCount, iScore, log) => {
            setViolationsCount(vCount);
            setIntegrityScore(iScore);
            setProctoringLog(log);
          }}
          onForceSubmit={handleAutoSubmit}
          maxViolationsAllowed={3}
        />
      )}

      {/* Export Modal */}
      {showExportModal && exam && (
        <ExamExportModal
          exam={exam}
          onClose={() => setShowExportModal(false)}
        />
      )}
    </main>
  );
}
