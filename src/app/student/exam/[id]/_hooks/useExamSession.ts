"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { type FullGradingResult } from "@/lib/exam-grading";
import { clearExamDraftStorage, type ExamData, type ProctoringLogEntry } from "../_data/types";

interface UseExamSessionOptions {
  examId: string;
  modeParam: string | null;
  queryClassroomId: string | null;
  queryAssignmentId: string | null;
}

export function useExamSession({
  examId,
  modeParam,
  queryClassroomId,
  queryAssignmentId,
}: UseExamSessionOptions) {
  const router = useRouter();
  const [activeClassroomId, setActiveClassroomId] = useState<string | null>(queryClassroomId);

  const [exam, setExam] = useState<ExamData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const [violationsCount, setViolationsCount] = useState<number>(0);
  const [integrityScore, setIntegrityScore] = useState<number>(100);
  const [proctoringLog, setProctoringLog] = useState<ProctoringLogEntry[]>([]);

  const [activeQuestionNumber, setActiveQuestionNumber] = useState<number>(1);
  const [part1Answers, setPart1Answers] = useState<Record<string, string>>({});
  const [part2Answers, setPart2Answers] = useState<Record<string, Record<string, boolean>>>({});
  const [part3Answers, setPart3Answers] = useState<Record<string, string>>({});

  const [timeLeftSeconds, setTimeLeftSeconds] = useState<number>(50 * 60);
  const [timerRunning, setTimerRunning] = useState<boolean>(false);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);
  const [gradingResult, setGradingResult] = useState<FullGradingResult | null>(null);
  const [showConfirmModal, setShowConfirmModal] = useState(false);

  const draftKey = `chemverse_exam_draft_${examId}`;
  const draftHydratedRef = useRef<boolean>(false);
  const skipNextParamLoadRef = useRef<boolean>(false);
  const [hasRestoredDraft, setHasRestoredDraft] = useState<boolean>(false);
  const [lastDraftSavedAt, setLastDraftSavedAt] = useState<string | null>(null);

  const inActiveExam = !loading && Boolean(exam) && !gradingResult;

  // Broadcast active exam state for FloatingChemCopilot, Footer & StudentLayout
  useEffect(() => {
    if (typeof document === "undefined" || typeof window === "undefined") return;
    document.body.dataset.inActiveExam = inActiveExam ? "true" : "false";
    window.dispatchEvent(
      new CustomEvent("chemverse:exam-state", { detail: { inActiveExam, examId } })
    );
  }, [inActiveExam, examId]);

  useEffect(() => {
    return () => {
      if (typeof document !== "undefined") {
        delete document.body.dataset.inActiveExam;
      }
      if (typeof window !== "undefined") {
        window.dispatchEvent(
          new CustomEvent("chemverse:exam-state", { detail: { inActiveExam: false, examId } })
        );
      }
    };
  }, [examId]);

  useEffect(() => {
    if (!inActiveExam) return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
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
          const p1 =
            sub.answers?.part1 && typeof sub.answers.part1 === "object" ? sub.answers.part1 : {};
          const p2 =
            sub.answers?.part2 && typeof sub.answers.part2 === "object" ? sub.answers.part2 : {};
          const rawP3 =
            sub.answers?.part3 && typeof sub.answers.part3 === "object" ? sub.answers.part3 : {};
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

  useEffect(() => {
    if (skipNextParamLoadRef.current) {
      skipNextParamLoadRef.current = false;
      return;
    }
    void loadExamData();
  }, [loadExamData]);

  // Hydrate exam draft from localStorage once active exam is loaded
  useEffect(() => {
    if (loading || !exam || gradingResult || draftHydratedRef.current) return;
    draftHydratedRef.current = true;
    if (typeof window === "undefined") return;

    try {
      const raw = localStorage.getItem(draftKey);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object") return;

      const p1 =
        parsed.part1Answers && typeof parsed.part1Answers === "object" ? parsed.part1Answers : {};
      const p2 =
        parsed.part2Answers && typeof parsed.part2Answers === "object" ? parsed.part2Answers : {};
      const p3 =
        parsed.part3Answers && typeof parsed.part3Answers === "object" ? parsed.part3Answers : {};
      const validQuestionNumbers = new Set((exam.questions || []).map((q) => q.orderIndex));
      const defaultFirst = exam.questions?.[0]?.orderIndex ?? 1;
      const qNum =
        typeof parsed.activeQuestionNumber === "number" &&
        validQuestionNumbers.has(parsed.activeQuestionNumber)
          ? parsed.activeQuestionNumber
          : defaultFirst;

      const hasAnyAnswer =
        Object.keys(p1).length > 0 || Object.keys(p2).length > 0 || Object.keys(p3).length > 0;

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
      setHasRestoredDraft(false);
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
      setLastDraftSavedAt(null);
    }
  }, [
    part1Answers,
    part2Answers,
    part3Answers,
    activeQuestionNumber,
    loading,
    exam,
    gradingResult,
    draftKey,
  ]);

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
          clearExamDraftStorage(draftKey);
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

          if (json.canViewAnswers) {
            fetch(buildExamApiUrl(null), { cache: "no-store" })
              .then((r) => r.json())
              .then((refreshed) => {
                if (refreshed?.ok && refreshed.exam) {
                  setExam(refreshed.exam);
                }
              })
              .catch(() => {
                setSubmitError((prev) => prev);
              });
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
          if (!isAuto) alert("Lỗi khi nộp bài: " + msg);
        }
      } catch {
        const msg = "Lỗi kết nối khi nộp bài thi. Nháp bài làm của em vẫn được giữ nguyên.";
        setSubmitError(msg);
        if (!isAuto) alert(msg);
      } finally {
        submittingRef.current = false;
        setSubmitting(false);
      }
    },
    [buildExamApiUrl, draftKey, examId, modeParam, queryAssignmentId, queryClassroomId, router]
  );

  const handleAutoSubmitRef = useRef<() => void>(() => undefined);
  handleAutoSubmitRef.current = () => {
    void handleSubmitExam(true);
  };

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

  const answeredCount = useMemo(() => {
    let count = 0;
    for (const q of part1Questions) {
      if (part1Answers[String(q.orderIndex)]) count++;
    }
    for (const q of part2Questions) {
      const requiredSubs = q.statements?.length || 4;
      const qAns = part2Answers[String(q.orderIndex)];
      if (qAns && Object.keys(qAns).length >= requiredSubs && requiredSubs > 0) count++;
    }
    for (const q of part3Questions) {
      const val = part3Answers[String(q.orderIndex)];
      if (val !== undefined && val.trim() !== "") count++;
    }
    return count;
  }, [part1Questions, part2Questions, part3Questions, part1Answers, part2Answers, part3Answers]);

  const currentQuestionIndex = useMemo(() => {
    const idx = sortedQuestions.findIndex((q) => q.orderIndex === activeQuestionNumber);
    return idx >= 0 ? idx : 0;
  }, [sortedQuestions, activeQuestionNumber]);

  const currentQuestion = sortedQuestions[currentQuestionIndex] || null;

  const handleSelectPart1 = (qNum: number, optKey: string) => {
    if (gradingResult) return;
    setHasRestoredDraft(false);
    setPart1Answers((prev) => ({ ...prev, [String(qNum)]: optKey }));
  };

  const handleTogglePart2 = (qNum: number, subKey: "a" | "b" | "c" | "d", value: boolean) => {
    if (gradingResult) return;
    setHasRestoredDraft(false);
    setPart2Answers((prev) => ({
      ...prev,
      [String(qNum)]: { ...(prev[String(qNum)] || {}), [subKey]: value },
    }));
  };

  const handleInputPart3 = (qNum: number, rawValue: string) => {
    if (gradingResult) return;
    setHasRestoredDraft(false);
    const filtered = rawValue.replace(/[^0-9\-.,]/g, "").slice(0, 8);
    setPart3Answers((prev) => ({ ...prev, [String(qNum)]: filtered }));
  };

  const handleRetakeExam = async () => {
    if (exam?.canRetake === false) {
      alert(
        `Bài kiểm tra này chỉ cho phép làm tối đa ${exam?.maxAttempts} lần. Bạn đã dùng hết số lượt quy định.`
      );
      return;
    }

    clearExamDraftStorage(draftKey);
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

  const handleViolation = (vCount: number, iScore: number, log: ProctoringLogEntry[]) => {
    setViolationsCount(vCount);
    setIntegrityScore(iScore);
    setProctoringLog(log);
  };

  return {
    exam,
    loading,
    error,
    submitError,
    activeClassroomId,
    inActiveExam,
    violationsCount,
    integrityScore,
    activeQuestionNumber,
    setActiveQuestionNumber,
    part1Answers,
    part2Answers,
    part3Answers,
    timeLeftSeconds,
    submitting,
    gradingResult,
    showConfirmModal,
    setShowConfirmModal,
    hasRestoredDraft,
    lastDraftSavedAt,
    sortedQuestions,
    part1Questions,
    part2Questions,
    part3Questions,
    totalQuestions,
    part2TotalStatements,
    answeredCount,
    currentQuestionIndex,
    currentQuestion,
    handleSelectPart1,
    handleTogglePart2,
    handleInputPart3,
    handleSubmitExam,
    handleRetakeExam,
    handleViolation,
    triggerAutoSubmit: () => handleAutoSubmitRef.current(),
  };
}
