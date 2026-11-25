"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { useSessionGuard } from "@/components/security/SessionGuardProvider";
import { ExamProctorGuard } from "@/components/security/ExamProctorGuard";
import {
  Clock,
  AlertTriangle,
  CheckCircle2,
  XCircle,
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
  Lock,
} from "lucide-react";
import { TitrationBuretteProgressBar } from "@/components/chem/TitrationBuretteProgressBar";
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
  correctOption?: string | null;
  statements?: Array<{
    key: "a" | "b" | "c" | "d";
    text: string;
    isTrue?: boolean;
    trapExplanation?: string;
  }> | null;
  shortAnswerValue?: number | null;
  shortAnswerUnit?: string | null;
  explanation: string;
  conservationMethod?: string | null;
  commonMisconception?: string | null;
}

interface LatestSubmissionPayload {
  id: string;
  submittedAt: string;
  timeSpentSeconds: number;
  violationsCount: number;
  integrityScore: number;
  answers: {
    part1?: Record<string, string>;
    part2?: Record<string, Record<string, boolean>>;
    part3?: Record<string, string | number>;
  };
  gradingResult: FullGradingResult;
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
  canViewAnswers?: boolean;
  showAnswerAfterSubmit?: boolean;
  isOverdueLocked?: boolean;
  latestSubmission?: LatestSubmissionPayload | null;
  submissions?: any[];
}

export default function ExamTakingPage() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const modeParam = searchParams.get("mode");
  const queryClassroomId = searchParams.get("classroomId") || searchParams.get("class");
  const queryAssignmentId = searchParams.get("assignmentId");

  const [activeClassroomId, setActiveClassroomId] = useState<string | null>(queryClassroomId);
  const { user } = useSessionGuard();
  const examId = params.id as string;

  const [exam, setExam] = useState<ExamData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  // Anti-cheat & Proctoring state
  const [violationsCount, setViolationsCount] = useState<number>(0);
  const [integrityScore, setIntegrityScore] = useState<number>(100);
  const [proctoringLog, setProctoringLog] = useState<any[]>([]);

  // Active question orderIndex
  const [activeQuestionNumber, setActiveQuestionNumber] = useState<number>(1);

  // Answers state
  const [part1Answers, setPart1Answers] = useState<Record<string, string>>({});
  const [part2Answers, setPart2Answers] = useState<
    Record<string, Record<string, boolean>>
  >({});
  const [part3Answers, setPart3Answers] = useState<Record<string, string>>({});

  // Countdown Timer
  const [timeLeftSeconds, setTimeLeftSeconds] = useState<number>(50 * 60);
  const [timerRunning, setTimerRunning] = useState<boolean>(false);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Submission state
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);
  const [gradingResult, setGradingResult] = useState<FullGradingResult | null>(null);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [showExportModal, setShowExportModal] = useState(false);

  // LocalStorage draft persistence state + hydration guard
  const draftKey = `chemverse_exam_draft_${examId}`;
  const draftHydratedRef = useRef<boolean>(false);
  const skipNextParamLoadRef = useRef<boolean>(false);
  const [hasRestoredDraft, setHasRestoredDraft] = useState<boolean>(false);
  const [lastDraftSavedAt, setLastDraftSavedAt] = useState<string | null>(null);

  // Active exam room state (Shared Contract cho FloatingChemCopilot, Footer & StudentLayout)
  const inActiveExam = !loading && Boolean(exam) && !gradingResult;

  useEffect(() => {
    if (typeof document === "undefined" || typeof window === "undefined") return;
    document.body.dataset.inActiveExam = inActiveExam ? "true" : "false";
    window.dispatchEvent(
      new CustomEvent("chemverse:exam-state", {
        detail: { inActiveExam, examId },
      })
    );
  }, [inActiveExam, examId]);

  useEffect(() => {
    return () => {
      if (typeof document !== "undefined") {
        delete document.body.dataset.inActiveExam;
      }
      if (typeof window !== "undefined") {
        window.dispatchEvent(
          new CustomEvent("chemverse:exam-state", {
            detail: { inActiveExam: false, examId },
          })
        );
      }
    };
  }, [examId]);

  // Cảnh báo trình duyệt trước khi đóng/rời tab khi đang thi thật
  useEffect(() => {
    if (!inActiveExam) return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, [inActiveExam]);

  useEffect(() => {
    draftHydratedRef.current = false;
    setHasRestoredDraft(false);
    setLastDraftSavedAt(null);
  }, [examId]);

  const buildExamApiUrl = useCallback(
    (overrideMode?: string | null) => {
      const qs = new URLSearchParams();
      const effectiveMode = overrideMode !== undefined ? overrideMode : modeParam;
      if (effectiveMode) qs.set("mode", effectiveMode);
      if (queryClassroomId) qs.set("classroomId", queryClassroomId);
      if (queryAssignmentId) qs.set("assignmentId", queryAssignmentId);
      const qStr = qs.toString();
      return `/api/student/exams/${examId}${qStr ? `?${qStr}` : ""}`;
    },
    [examId, modeParam, queryClassroomId, queryAssignmentId]
  );

  const loadExamData = useCallback(
    async (overrideMode?: string | null) => {
      setLoading(true);
      setError(null);
      setSubmitError(null);
      try {
        const res = await fetch(buildExamApiUrl(overrideMode), { cache: "no-store" });
        const json = await res.json();
        if (!res.ok || !json.ok) {
          setError(json.error || "Không tìm thấy đề thi.");
          setExam(null);
          setTimerRunning(false);
          return;
        }

        const loadedExam: ExamData = json.exam;
        const effectiveMode = overrideMode !== undefined ? overrideMode : modeParam;

        if (effectiveMode === "retake" && loadedExam.canRetake === false) {
          setError(
            loadedExam.isOverdueLocked
              ? "Bài kiểm tra đã quá hạn nộp và không cho phép làm lại."
              : `Bạn đã dùng hết số lần làm bài cho phép (${loadedExam.maxAttempts} lần).`
          );
          setExam(loadedExam);
          setTimerRunning(false);
          return;
        }

        setExam(loadedExam);
        if (!queryClassroomId && loadedExam.assignedClassroomId) {
          setActiveClassroomId(loadedExam.assignedClassroomId);
        }

        const sorted = [...(loadedExam.questions || [])].sort(
          (a, b) => a.orderIndex - b.orderIndex
        );
        const firstOrderIdx = sorted[0]?.orderIndex ?? 1;

        if (loadedExam.latestSubmission && effectiveMode !== "retake") {
          const sub = loadedExam.latestSubmission;
          const p1 = sub.answers?.part1 && typeof sub.answers.part1 === "object" ? sub.answers.part1 : {};
          const p2 = sub.answers?.part2 && typeof sub.answers.part2 === "object" ? sub.answers.part2 : {};
          const rawP3 = sub.answers?.part3 && typeof sub.answers.part3 === "object" ? sub.answers.part3 : {};
          const p3: Record<string, string> = {};
          for (const [k, v] of Object.entries(rawP3)) {
            p3[k] = v !== undefined && v !== null ? String(v) : "";
          }

          setPart1Answers(p1);
          setPart2Answers(p2);
          setPart3Answers(p3);
          setGradingResult(sub.gradingResult);
          setViolationsCount(sub.violationsCount ?? 0);
          setIntegrityScore(sub.integrityScore ?? 100);
          setTimerRunning(false);
          setTimeLeftSeconds(0);
          setActiveQuestionNumber(firstOrderIdx);
          draftHydratedRef.current = true;
        } else {
          setGradingResult(null);
          setPart1Answers({});
          setPart2Answers({});
          setPart3Answers({});
          setViolationsCount(0);
          setIntegrityScore(100);
          setProctoringLog([]);
          setTimeLeftSeconds((loadedExam.durationMinutes || 50) * 60);
          setTimerRunning(true);
          setActiveQuestionNumber(firstOrderIdx);
        }
      } catch {
        setError("Lỗi kết nối khi tải đề thi.");
        setTimerRunning(false);
      } finally {
        setLoading(false);
      }
    },
    [buildExamApiUrl, modeParam, queryClassroomId]
  );

  // Load Exam on mount / URL param change
  useEffect(() => {
    if (skipNextParamLoadRef.current) {
      skipNextParamLoadRef.current = false;
      return;
    }
    void loadExamData();
  }, [loadExamData]);

  // Hydrate exam draft from localStorage once active exam is loaded (KHÔNG ghi đè khi đang ở chế độ review)
  useEffect(() => {
    if (loading || !exam || gradingResult || draftHydratedRef.current) return;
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
      const validQuestionNumbers = new Set((exam.questions || []).map((q) => q.orderIndex));
      const defaultFirst = exam.questions?.[0]?.orderIndex ?? 1;
      const qNum =
        typeof parsed.activeQuestionNumber === "number" &&
        validQuestionNumbers.has(parsed.activeQuestionNumber)
          ? parsed.activeQuestionNumber
          : defaultFirst;

      const hasAnyAnswer =
        Object.keys(p1).length > 0 ||
        Object.keys(p2).length > 0 ||
        Object.keys(p3).length > 0;

      if (hasAnyAnswer || qNum !== defaultFirst) {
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
  }, [loading, exam, gradingResult, draftKey]);

  // Persist exam draft to localStorage while taking exam
  useEffect(() => {
    if (!draftHydratedRef.current || loading || !exam || gradingResult) return;
    if (typeof window === "undefined") return;

    const firstQ = exam.questions?.[0]?.orderIndex ?? 1;
    const hasAnyData =
      Object.keys(part1Answers).length > 0 ||
      Object.keys(part2Answers).length > 0 ||
      Object.keys(part3Answers).length > 0 ||
      activeQuestionNumber !== firstQ;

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

  // Ref đồng bộ toàn bộ trạng thái làm bài mới nhất — khắc phục triệt để Stale Closure khi hết giờ / auto-submit
  const latestExamStateRef = useRef({
    exam,
    examId,
    part1Answers,
    part2Answers,
    part3Answers,
    timeLeftSeconds,
    proctoringLog,
    integrityScore,
    violationsCount,
    activeClassroomId,
    assignmentId: queryAssignmentId,
    gradingResult,
  });
  latestExamStateRef.current = {
    exam,
    examId,
    part1Answers,
    part2Answers,
    part3Answers,
    timeLeftSeconds,
    proctoringLog,
    integrityScore,
    violationsCount,
    activeClassroomId,
    assignmentId: queryAssignmentId,
    gradingResult,
  };

  // Submit Handler (đọc từ latestExamStateRef để luôn gửi đáp án mới nhất)
  const handleSubmitExam = useCallback(
    async (isAuto: boolean = false) => {
      const state = latestExamStateRef.current;
      if (submittingRef.current || state.gradingResult || !state.exam) return;

      submittingRef.current = true;
      setSubmitting(true);
      setShowConfirmModal(false);
      setSubmitError(null);

      try {
        const durationSeconds = (state.exam.durationMinutes || 50) * 60;
        const timeSpent = Math.max(0, durationSeconds - state.timeLeftSeconds);

        const res = await fetch(`/api/student/exams/${state.exam.id || state.examId}/submit`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            answers: {
              part1: state.part1Answers,
              part2: state.part2Answers,
              part3: state.part3Answers,
            },
            timeSpentSeconds: timeSpent,
            violationsCount: state.violationsCount,
            integrityScore: state.integrityScore,
            proctoringLog: state.proctoringLog,
            classroomId: state.activeClassroomId,
            assignmentId: state.assignmentId,
          }),
        });

        const json = await res.json();
        if (res.ok && json.ok) {
          setGradingResult(json.gradingResult);
          setTimerRunning(false);
          // CHỈ xóa draft sau khi server đã xác nhận lưu bài thành công (200 OK & json.ok)
          try {
            localStorage.removeItem(draftKey);
          } catch {}
          setHasRestoredDraft(false);
          setLastDraftSavedAt(null);

          setExam((prev) =>
            prev
              ? {
                  ...prev,
                  attemptsCount: json.attemptsCount ?? (prev.attemptsCount ?? 0) + 1,
                  maxAttempts: json.maxAttempts ?? prev.maxAttempts,
                  canRetake: json.canRetake ?? prev.canRetake,
                  remainingAttempts: json.remainingAttempts ?? prev.remainingAttempts,
                  canViewAnswers: json.canViewAnswers ?? prev.canViewAnswers,
                  showAnswerAfterSubmit: json.showAnswerAfterSubmit ?? prev.showAnswerAfterSubmit,
                }
              : prev
          );

          // Nếu được phép xem đáp án sau khi nộp, làm mới exam payload để mở khóa lời giải & ExportModal
          if (json.canViewAnswers) {
            fetch(buildExamApiUrl(null), { cache: "no-store" })
              .then((r) => r.json())
              .then((refreshed) => {
                if (refreshed?.ok && refreshed.exam) {
                  setExam(refreshed.exam);
                }
              })
              .catch(() => {});
          }

          if (modeParam === "retake") {
            const nextQs = new URLSearchParams();
            if (queryClassroomId) nextQs.set("classroomId", queryClassroomId);
            if (queryAssignmentId) nextQs.set("assignmentId", queryAssignmentId);
            const qsStr = nextQs.toString();
            skipNextParamLoadRef.current = true;
            router.replace(`/student/exam/${examId}${qsStr ? `?${qsStr}` : ""}`);
          }
        } else {
          const msg = json.error || "Không thể nộp bài thi. Vui lòng thử lại.";
          setSubmitError(msg);
          if (!isAuto) {
            alert("Lỗi khi nộp bài: " + msg);
          }
        }
      } catch {
        const msg = "Lỗi kết nối khi nộp bài thi. Nháp bài làm của em vẫn được giữ nguyên.";
        setSubmitError(msg);
        if (!isAuto) {
          alert(msg);
        }
      } finally {
        submittingRef.current = false;
        setSubmitting(false);
      }
    },
    [buildExamApiUrl, draftKey, examId, modeParam, queryAssignmentId, queryClassroomId, router]
  );

  const handleAutoSubmitRef = useRef<() => void>(() => {});
  handleAutoSubmitRef.current = () => {
    void handleSubmitExam(true);
  };

  // Timer Tick (gọi handleAutoSubmitRef.current() khi hết giờ -> luôn lấy live answers!)
  useEffect(() => {
    if (!inActiveExam || !timerRunning) return;

    timerRef.current = setInterval(() => {
      const currentLeft = latestExamStateRef.current.timeLeftSeconds;
      if (currentLeft <= 1) {
        if (timerRef.current) clearInterval(timerRef.current);
        setTimeLeftSeconds(0);
        setTimerRunning(false);
        handleAutoSubmitRef.current();
        return;
      }
      setTimeLeftSeconds(currentLeft - 1);
    }, 1000);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [inActiveExam, timerRunning]);

  // Format Time: mm:ss
  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  };

  // Dynamic sorted question lists
  const sortedQuestions = useMemo(
    () => [...(exam?.questions || [])].sort((a, b) => a.orderIndex - b.orderIndex),
    [exam?.questions]
  );
  const part1Questions = useMemo(
    () => sortedQuestions.filter((q) => q.partNumber === 1),
    [sortedQuestions]
  );
  const part2Questions = useMemo(
    () => sortedQuestions.filter((q) => q.partNumber === 2),
    [sortedQuestions]
  );
  const part3Questions = useMemo(
    () => sortedQuestions.filter((q) => q.partNumber === 3),
    [sortedQuestions]
  );
  const totalQuestions = sortedQuestions.length || 28;

  const part2TotalStatements = useMemo(
    () => part2Questions.reduce((sum, q) => sum + (q.statements?.length || 4), 0),
    [part2Questions]
  );

  // Compute total answered questions dynamically
  const answeredCount = useMemo(() => {
    let count = 0;
    for (const q of part1Questions) {
      if (part1Answers[String(q.orderIndex)]) count++;
    }
    for (const q of part2Questions) {
      const requiredSubs = q.statements?.length || 4;
      const qAns = part2Answers[String(q.orderIndex)];
      if (qAns && Object.keys(qAns).length >= requiredSubs && requiredSubs > 0) {
        count++;
      }
    }
    for (const q of part3Questions) {
      const val = part3Answers[String(q.orderIndex)];
      if (val !== undefined && val.trim() !== "") {
        count++;
      }
    }
    return count;
  }, [part1Questions, part2Questions, part3Questions, part1Answers, part2Answers, part3Answers]);

  // Active question & index
  const currentQuestionIndex = useMemo(() => {
    const idx = sortedQuestions.findIndex((q) => q.orderIndex === activeQuestionNumber);
    return idx >= 0 ? idx : 0;
  }, [sortedQuestions, activeQuestionNumber]);

  const currentQuestion = sortedQuestions[currentQuestionIndex] || null;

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
   * Chỉ cho phép số (0-9), dấu âm '-', và dấu chấm/phẩy thập phân ('.' hoặc ',').
   * Nâng giới hạn lên tối đa 8 ký tự để nhập được các số như 10.25 hay -12.5.
   */
  const handleInputPart3 = (qNum: number, rawValue: string) => {
    if (gradingResult) return;
    setHasRestoredDraft(false);

    const filtered = rawValue.replace(/[^0-9\-.,]/g, "");
    const truncated = filtered.slice(0, 8);

    setPart3Answers((prev) => ({
      ...prev,
      [String(qNum)]: truncated,
    }));
  };

  const handleRetakeExam = async () => {
    if (exam?.canRetake === false) {
      alert(
        `Bài kiểm tra này chỉ cho phép làm tối đa ${exam?.maxAttempts} lần. Bạn đã dùng hết số lượt quy định.`
      );
      return;
    }

    try {
      localStorage.removeItem(draftKey);
    } catch {}
    draftHydratedRef.current = false;
    setHasRestoredDraft(false);
    setLastDraftSavedAt(null);

    const nextQs = new URLSearchParams();
    nextQs.set("mode", "retake");
    if (queryClassroomId) nextQs.set("classroomId", queryClassroomId);
    if (queryAssignmentId) nextQs.set("assignmentId", queryAssignmentId);

    if (modeParam !== "retake") {
      skipNextParamLoadRef.current = true;
      router.replace(`/student/exam/${examId}?${nextQs.toString()}`);
    }
    await loadExamData("retake");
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
        <div className="flex flex-wrap items-center justify-center gap-4">
          {modeParam === "retake" && exam && (exam.attemptsCount || 0) > 0 && (
            <Link
              href={`/student/exam/${examId}${
                queryClassroomId ? `?classroomId=${queryClassroomId}` : ""
              }`}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white font-bold"
            >
              Xem Lại Bài Đã Nộp
            </Link>
          )}
          <Link
            href="/student/exams"
            className="inline-flex items-center gap-2 text-xs text-[#00F5D4] font-bold"
          >
            <ArrowLeft className="w-4 h-4" /> Quay lại danh sách đề thi
          </Link>
        </div>
      </div>
    );
  }

  const isLowTime = timeLeftSeconds < 5 * 60;
  const answersHidden = Boolean(
    gradingResult?.answersHidden || exam.canViewAnswers === false
  );

  const part1MaxScore = gradingResult?.maxScores?.part1 ?? part1Questions.length * 0.25;
  const part2MaxScore = gradingResult?.maxScores?.part2 ?? part2Questions.length * 1.0;
  const part3MaxScore = gradingResult?.maxScores?.part3 ?? part3Questions.length * 0.25;
  const totalMaxScore = gradingResult?.maxScores?.total || exam.totalScore || 10.0;

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 pb-24 space-y-6">
      {/* Top Header & Sticky Control Bar */}
      <section
        className={`lab-glass-card rounded-2xl p-4 sm:p-5 border border-slate-800 flex flex-wrap items-center justify-between gap-4 relative sm:sticky ${
          inActiveExam ? "sm:top-16" : "sm:top-28"
        } z-30 shadow-xl`}
      >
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
                {totalQuestions} CÂU • {exam.durationMinutes || 50} PHÚT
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
        <div className="flex items-center gap-3 flex-wrap">
          {!gradingResult ? (
            <>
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

              <button
                type="button"
                onClick={() => setShowConfirmModal(true)}
                disabled={submitting}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 shadow-lg shadow-emerald-500/20 cursor-pointer disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Nộp Bài Thi</span>
              </button>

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
            <div className="flex flex-wrap items-center gap-2">
              <div className="px-3.5 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 font-mono font-bold text-sm">
                ĐIỂM: {gradingResult.totalScore.toFixed(2)} / {totalMaxScore.toFixed(1)}
              </div>
              <button
                type="button"
                onClick={() => setShowExportModal(true)}
                className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-amber-400 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                title="In Đề Thi"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>{answersHidden ? "Xuất Đề Thi" : "Xuất Đề & Lời Giải"}</span>
              </button>
              {exam?.canRetake === false ? (
                <span className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-400 text-xs font-semibold">
                  {exam.isOverdueLocked
                    ? "Đã quá hạn nộp bài"
                    : `Đã hết lượt thi (${exam.attemptsCount ?? exam.maxAttempts}/${exam.maxAttempts} lần)`}
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => void handleRetakeExam()}
                  className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-cyan-500/20 to-teal-500/20 hover:from-cyan-500/30 hover:to-teal-500/30 border border-cyan-500/40 text-cyan-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-[#00F5D4]" />
                  <span>
                    Làm Lại Đề Này
                    {exam?.remainingAttempts !== null && exam?.remainingAttempts !== undefined
                      ? ` (Còn ${exam.remainingAttempts} lượt)`
                      : ""}
                  </span>
                </button>
              )}
            </div>
          )}
        </div>
      </section>

      {submitError && (
        <div className="p-4 rounded-2xl bg-rose-500/15 border border-rose-500/40 text-rose-200 text-xs flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
          <span>{submitError}</span>
        </div>
      )}

      {/* Banner thông báo khi giáo viên ẩn đáp án sau khi nộp */}
      {gradingResult && answersHidden && (
        <div className="p-4 rounded-2xl bg-amber-500/15 border border-amber-500/35 text-amber-200 text-xs flex items-center gap-2.5">
          <Lock className="w-4 h-4 text-amber-400 shrink-0" />
          <span>
            Giáo viên đã cấu hình ẩn đáp án chi tiết và lời giải cho bài kiểm tra này. Em vẫn có thể xem điểm số và phần bài làm đã nộp của mình.
          </span>
        </div>
      )}

      {/* Titration Burette Progress Bar */}
      <TitrationBuretteProgressBar
        answeredCount={answeredCount}
        totalQuestions={totalQuestions}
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
                / {totalMaxScore.toFixed(2)} điểm
              </h2>
            </div>

            {/* Score pill per part */}
            <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
              {part1Questions.length > 0 && (
                <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800 text-center min-w-[100px]">
                  <div className="text-slate-400 text-[10px]">Phần I (MCQ)</div>
                  <div className="text-sm font-bold text-[#00F5D4]">
                    {gradingResult.part1Score.toFixed(2)} / {part1MaxScore.toFixed(2)}đ
                  </div>
                  <div className="text-[10px] text-slate-500">
                    {gradingResult.correctCountPart1}/{part1Questions.length} câu
                  </div>
                </div>
              )}
              {part2Questions.length > 0 && (
                <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800 text-center min-w-[100px]">
                  <div className="text-slate-400 text-[10px]">Phần II (Đúng/Sai)</div>
                  <div className="text-sm font-bold text-[#FF2A85]">
                    {gradingResult.part2Score.toFixed(2)} / {part2MaxScore.toFixed(2)}đ
                  </div>
                  <div className="text-[10px] text-slate-500">
                    {gradingResult.correctStatementsPart2}/{part2TotalStatements} ý
                  </div>
                </div>
              )}
              {part3Questions.length > 0 && (
                <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800 text-center min-w-[100px]">
                  <div className="text-slate-400 text-[10px]">Phần III (Điền số)</div>
                  <div className="text-sm font-bold text-[#F59E0B]">
                    {gradingResult.part3Score.toFixed(2)} / {part3MaxScore.toFixed(2)}đ
                  </div>
                  <div className="text-[10px] text-slate-500">
                    {gradingResult.correctCountPart3}/{part3Questions.length} câu
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* AI TRAP DETECTOR CALLOUT */}
          {!answersHidden && gradingResult.trapsDetected.length > 0 && (
            <div className="p-5 rounded-2xl bg-rose-950/30 border border-[#FF2A85]/50 space-y-3">
              <div className="flex items-center gap-2 text-sm font-bold text-[#FF2A85]">
                <ShieldAlert className="w-5 h-5 text-[#FF2A85]" />
                <span>
                  AI Trap Detector — Cảnh Báo {gradingResult.trapsDetected.length} Bẫy Mệnh Đề Đúng/Sai Vừa Mắc Phải:
                </span>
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

      {/* Main Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT: Current Question Card */}
        <div className="lg:col-span-8 space-y-4">
          {currentQuestion && (
            <div className="lab-glass-card rounded-3xl p-6 sm:p-7 border border-slate-800 space-y-6">
              {/* Question Header */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="px-3 py-1 rounded-xl bg-slate-900 border border-slate-700 text-[#00F5D4] font-mono font-black text-sm whitespace-nowrap shrink-0">
                    CÂU {currentQuestion.orderIndex}
                  </span>
                  <div className="text-xs min-w-0">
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
                {gradingResult && !answersHidden && (
                  <div>
                    {gradingResult.questionResults[currentQuestion.orderIndex]?.isCorrect ? (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-400 text-xs font-mono font-bold">
                        <CheckCircle2 className="w-3.5 h-3.5" /> +
                        {gradingResult.questionResults[currentQuestion.orderIndex]?.score.toFixed(2)}đ
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-400 text-xs font-mono font-bold">
                        <XCircle className="w-3.5 h-3.5" /> +
                        {(gradingResult.questionResults[currentQuestion.orderIndex]?.score ?? 0).toFixed(2)}đ
                      </span>
                    )}
                  </div>
                )}
              </div>

              {/* Question Stem */}
              <div className="text-sm sm:text-base text-slate-100 font-medium leading-relaxed">
                <ChemFormula content={currentQuestion.stem} />
              </div>

              {/* PHẦN I: 4 OPTIONS */}
              {currentQuestion.partNumber === 1 && currentQuestion.options && (
                <div className="space-y-3 pt-2">
                  {Object.entries(currentQuestion.options).map(([optKey, optText]) => {
                    const isSelected =
                      part1Answers[String(currentQuestion.orderIndex)] === optKey;
                    const isCorrectAnswer =
                      !answersHidden &&
                      gradingResult?.questionResults[currentQuestion.orderIndex]?.correctAnswer ===
                        optKey;

                    let btnStyle =
                      "bg-slate-950/70 border-slate-800 text-slate-200 hover:border-slate-700 hover:bg-slate-900";
                    if (gradingResult && !answersHidden) {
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
                        {gradingResult && !answersHidden && isCorrectAnswer && (
                          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                        )}
                        {gradingResult && !answersHidden && isSelected && !isCorrectAnswer && (
                          <XCircle className="w-5 h-5 text-rose-400 shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>
              )}

              {/* PHẦN II: 4 SUB-STATEMENTS */}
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
                          subResult && !answersHidden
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

                        {/* Trap explanation in review mode (chỉ hiện khi được phép xem đáp án) */}
                        {!answersHidden && subResult && !subResult.isMatch && (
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

              {/* PHẦN III: SHORT ANSWER INPUT (TỐI ĐA 8 KÝ TỰ) */}
              {currentQuestion.partNumber === 3 && (
                <div className="p-5 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-4 pt-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-mono text-amber-400 font-bold flex items-center gap-1.5">
                      <Zap className="w-3.5 h-3.5" />
                      Ô ĐIỀN ĐÁP ÁN (TỐI ĐA 8 KÝ TỰ SỐ/DẤU):
                    </span>
                    <span className="text-slate-400 font-mono text-[11px]">
                      Chỉ cho phép số 0-9, dấu âm &apos;-&apos; và dấu chấm &apos;.&apos; hoặc phẩy &apos;,&apos;
                    </span>
                  </div>

                  <div className="flex items-center gap-3 max-w-sm">
                    <div className="relative flex-1">
                      <input
                        type="text"
                        maxLength={8}
                        placeholder="VD: 10.25"
                        value={part3Answers[String(currentQuestion.orderIndex)] ?? ""}
                        onChange={(e) =>
                          handleInputPart3(currentQuestion.orderIndex, e.target.value)
                        }
                        disabled={Boolean(gradingResult)}
                        className="w-full px-4 py-3 rounded-xl bg-slate-900 border-2 border-slate-700 focus:border-[#F59E0B] text-white font-mono text-lg font-bold tracking-widest text-center outline-none transition disabled:opacity-60"
                      />
                    </div>
                    {currentQuestion.shortAnswerUnit && (
                      <span className="text-sm font-mono text-slate-300 font-bold whitespace-nowrap shrink-0">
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
                      {!answersHidden && (
                        <div className="text-emerald-400 font-bold">
                          Đáp án chuẩn xác:{" "}
                          {gradingResult.questionResults[currentQuestion.orderIndex]?.correctAnswer}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* POST-SUBMISSION DETAILED EXPLANATION */}
              {gradingResult && !answersHidden && (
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
              <div className="flex items-center justify-between gap-2 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  disabled={currentQuestionIndex <= 0}
                  onClick={() => {
                    const prevQ = sortedQuestions[currentQuestionIndex - 1];
                    if (prevQ) setActiveQuestionNumber(prevQ.orderIndex);
                  }}
                  className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-30 text-slate-300 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <ChevronLeft className="w-4 h-4 shrink-0" /> Câu Trước
                </button>

                <span className="text-xs font-mono text-slate-400 text-center">
                  Câu {currentQuestion.orderIndex} ({currentQuestionIndex + 1} / {totalQuestions})
                </span>

                <button
                  type="button"
                  disabled={currentQuestionIndex >= sortedQuestions.length - 1}
                  onClick={() => {
                    const nextQ = sortedQuestions[currentQuestionIndex + 1];
                    if (nextQ) setActiveQuestionNumber(nextQ.orderIndex);
                  }}
                  className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-30 text-slate-300 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                >
                  Câu Kế Tiếp <ChevronRight className="w-4 h-4 shrink-0" />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* RIGHT: Dynamic Question Navigator Matrix Grid */}
        <div className="lg:col-span-4 space-y-4">
          <div className="lab-glass-card rounded-3xl p-5 border border-slate-800 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300">
                Bảng Câu Hỏi ({totalQuestions} Câu)
              </h3>
              <span className="text-xs font-mono text-[#00F5D4] font-bold whitespace-nowrap shrink-0">
                {answeredCount}/{totalQuestions} đã làm
              </span>
            </div>

            {/* PHẦN I */}
            {part1Questions.length > 0 && (
              <div className="space-y-2">
                <div className="text-[11px] font-mono text-[#00F5D4] font-bold flex flex-wrap items-center justify-between gap-2">
                  <span>
                    PHẦN I (CÂU {part1Questions[0].orderIndex} - {part1Questions[part1Questions.length - 1].orderIndex}):
                  </span>
                  <span className="text-slate-500 font-normal whitespace-nowrap">0.25đ/câu</span>
                </div>
                <div className="grid grid-cols-6 gap-1.5">
                  {part1Questions.map((q) => {
                    const qNum = q.orderIndex;
                    const isCurrent = activeQuestionNumber === qNum;
                    const isAnswered = Boolean(part1Answers[String(qNum)]);
                    const qResult = gradingResult?.questionResults[qNum];

                    let btnColor = "bg-slate-900 text-slate-400 border-slate-800";
                    if (gradingResult && !answersHidden) {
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
                        key={q.id}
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
            )}

            {/* PHẦN II */}
            {part2Questions.length > 0 && (
              <div className="space-y-2 pt-2 border-t border-slate-800">
                <div className="text-[11px] font-mono text-[#FF2A85] font-bold flex flex-wrap items-center justify-between gap-2">
                  <span>
                    PHẦN II: ĐÚNG / SAI ({part2Questions[0].orderIndex} - {part2Questions[part2Questions.length - 1].orderIndex}):
                  </span>
                  <span className="text-slate-500 font-normal whitespace-nowrap">Lũy tiến 1.0đ</span>
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  {part2Questions.map((q) => {
                    const qNum = q.orderIndex;
                    const isCurrent = activeQuestionNumber === qNum;
                    const requiredSubs = q.statements?.length || 4;
                    const subsCount = Object.keys(part2Answers[String(qNum)] || {}).length;
                    const isFullyAnswered = subsCount >= requiredSubs && requiredSubs > 0;
                    const qResult = gradingResult?.questionResults[qNum];

                    let btnColor = "bg-slate-900 text-slate-400 border-slate-800";
                    if (gradingResult && !answersHidden) {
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
                        key={q.id}
                        type="button"
                        onClick={() => setActiveQuestionNumber(qNum)}
                        className={`h-9 rounded-xl border text-xs font-mono transition cursor-pointer flex flex-col items-center justify-center ${btnColor}`}
                      >
                        <span>{qNum}</span>
                        {!gradingResult && (
                          <span className="text-[9px] opacity-70">
                            {subsCount}/{requiredSubs}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* PHẦN III */}
            {part3Questions.length > 0 && (
              <div className="space-y-2 pt-2 border-t border-slate-800">
                <div className="text-[11px] font-mono text-[#F59E0B] font-bold flex flex-wrap items-center justify-between gap-2">
                  <span>
                    PHẦN III: ĐIỀN SỐ ({part3Questions[0].orderIndex} - {part3Questions[part3Questions.length - 1].orderIndex}):
                  </span>
                  <span className="text-slate-500 font-normal whitespace-nowrap">0.25đ/câu</span>
                </div>
                <div className="grid grid-cols-6 gap-1.5">
                  {part3Questions.map((q) => {
                    const qNum = q.orderIndex;
                    const isCurrent = activeQuestionNumber === qNum;
                    const isAnswered = (part3Answers[String(qNum)] || "").trim().length > 0;
                    const qResult = gradingResult?.questionResults[qNum];

                    let btnColor = "bg-slate-900 text-slate-400 border-slate-800";
                    if (gradingResult && !answersHidden) {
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
                        key={q.id}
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
            )}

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
              Bạn đã hoàn thành <strong className="text-[#00F5D4]">{answeredCount} / {totalQuestions} câu hỏi</strong>.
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
                onClick={() => void handleSubmitExam(false)}
                disabled={submitting}
                className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black transition cursor-pointer shadow-lg shadow-emerald-500/25"
              >
                {submitting ? "Đang Chấm..." : "Xác Nhận Nộp Bài"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Live Webcam & Smart Anti-Cheating Guardian (CHỈ mount khi đang làm bài) */}
      {inActiveExam && exam && (
        <ExamProctorGuard
          examId={exam.id}
          examCode={exam.code}
          classroomId={activeClassroomId}
          assignmentId={queryAssignmentId}
          studentName={user?.fullName || "Học sinh"}
          studentEmail={user?.email || "student@gmail.com"}
          currentQuestionNumber={activeQuestionNumber}
          totalQuestions={totalQuestions}
          timeLeftSeconds={timeLeftSeconds}
          onViolation={(vCount, iScore, log) => {
            setViolationsCount(vCount);
            setIntegrityScore(iScore);
            setProctoringLog(log);
          }}
          onForceSubmit={() => handleAutoSubmitRef.current()}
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
