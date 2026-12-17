"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { apiFetch } from "@/lib/api-client";
import { type FullGradingResult } from "@/lib/exam-grading";
import { useSessionGuard } from "@/components/security/SessionGuardProvider";
import { type ExamData, type ProctoringLogEntry } from "../_data/types";
import { useExamDraftStorage, type ExamAnswerMaps } from "./useExamDraftStorage";
import { useExamTimerAndBroadcast } from "./useExamTimerAndBroadcast";

interface ExamAttemptMeta {
  id: string;
  startedAt: string;
  expiresAt: string;
  remainingSeconds: number;
  serverNow: string;
}

type ExamDataWithAttempt = ExamData & {
  attempt?: ExamAttemptMeta | null;
};

interface UseExamSessionOptions {
  examId: string;
  modeParam: string | null;
  queryClassroomId: string | null;
  queryAssignmentId: string | null;
}

interface ExamSubmitResponse {
  ok?: boolean;
  error?: string;
  gradingResult?: FullGradingResult;
  attemptsCount?: number;
  maxAttempts?: number;
  canRetake?: boolean;
  remainingAttempts?: number;
  canViewAnswers?: boolean;
  showAnswerAfterSubmit?: boolean;
}

function normalizeSubmissionAnswers(
  sub: NonNullable<ExamData["latestSubmission"]>
): ExamAnswerMaps {
  const part1 =
    sub.answers?.part1 && typeof sub.answers.part1 === "object" ? sub.answers.part1 : {};
  const part2 =
    sub.answers?.part2 && typeof sub.answers.part2 === "object" ? sub.answers.part2 : {};
  const rawP3 =
    sub.answers?.part3 && typeof sub.answers.part3 === "object" ? sub.answers.part3 : {};
  const part3: Record<string, string> = {};
  for (const [k, v] of Object.entries(rawP3)) {
    part3[k] = v !== undefined && v !== null ? String(v) : "";
  }
  return { part1, part2, part3 };
}

function mergeSubmittedExamMeta(
  prev: ExamData | null,
  json: ExamSubmitResponse
): ExamData | null {
  if (!prev) return prev;
  return {
    ...prev,
    attemptsCount: json.attemptsCount ?? (prev.attemptsCount ?? 0) + 1,
    maxAttempts: json.maxAttempts ?? prev.maxAttempts,
    canRetake: json.canRetake ?? prev.canRetake,
    remainingAttempts: json.remainingAttempts ?? prev.remainingAttempts,
    canViewAnswers: json.canViewAnswers ?? prev.canViewAnswers,
    showAnswerAfterSubmit: json.showAnswerAfterSubmit ?? prev.showAnswerAfterSubmit,
  };
}

function getRetakeDeniedMessage(loadedExam: ExamData): string {
  return loadedExam.isOverdueLocked
    ? "Bài kiểm tra đã quá hạn nộp và không cho phép làm lại."
    : `Bạn đã dùng hết số lần làm bài cho phép (${loadedExam.maxAttempts} lần).`;
}

export function useExamSession({
  examId,
  modeParam,
  queryClassroomId,
  queryAssignmentId,
}: UseExamSessionOptions) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user } = useSessionGuard();
  const effectiveAssignmentId = queryAssignmentId ?? searchParams.get("assignmentId");
  const [activeClassroomId, setActiveClassroomId] = useState<string | null>(queryClassroomId);
  const [activeAttemptId, setActiveAttemptId] = useState<string | null>(null);

  const [exam, setExam] = useState<ExamDataWithAttempt | null>(null);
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

  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);
  const [gradingResult, setGradingResult] = useState<FullGradingResult | null>(null);
  const [showConfirmModal, setShowConfirmModal] = useState(false);

  const skipNextParamLoadRef = useRef<boolean>(false);
  const loadAbortRef = useRef<AbortController | null>(null);
  const refreshAbortRef = useRef<AbortController | null>(null);

  const inActiveExam = !loading && Boolean(exam) && !gradingResult;

  const {
    hasRestoredDraft,
    setHasRestoredDraft,
    lastDraftSavedAt,
    markDraftHydrated,
    clearDraft,
  } = useExamDraftStorage({
    examId,
    userId: user?.id ?? null,
    assignmentId: effectiveAssignmentId,
    exam,
    loading,
    hasGradingResult: Boolean(gradingResult),
    part1Answers,
    part2Answers,
    part3Answers,
    activeQuestionNumber,
    onHydrate: (draft) => {
      setPart1Answers(draft.part1);
      setPart2Answers(draft.part2);
      setPart3Answers(draft.part3);
      setActiveQuestionNumber(draft.activeQuestionNumber);
    },
  });

  useEffect(() => {
    return () => {
      loadAbortRef.current?.abort();
      refreshAbortRef.current?.abort();
    };
  }, []);

  const buildExamApiUrl = useCallback(
    (overrideMode?: string | null) => {
      const qs = new URLSearchParams();
      const effectiveMode = overrideMode !== undefined ? overrideMode : modeParam;
      if (effectiveMode) qs.set("mode", effectiveMode);
      if (queryClassroomId) qs.set("classroomId", queryClassroomId);
      if (effectiveAssignmentId) qs.set("assignmentId", effectiveAssignmentId);
      const qStr = qs.toString();
      return `/api/student/exams/${examId}${qStr ? `?${qStr}` : ""}`;
    },
    [examId, modeParam, queryClassroomId, effectiveAssignmentId]
  );

  const applyLoadedExam = useCallback(
    (loadedExam: ExamDataWithAttempt, effectiveMode: string | null) => {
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
        const normalized = normalizeSubmissionAnswers(sub);
        setPart1Answers(normalized.part1);
        setPart2Answers(normalized.part2);
        setPart3Answers(normalized.part3);
        setGradingResult(sub.gradingResult);
        setViolationsCount(sub.violationsCount ?? 0);
        setIntegrityScore(sub.integrityScore ?? 100);
        setActiveAttemptId(null);
        setTimerRunning(false);
        setTimeLeftSeconds(0);
        setActiveQuestionNumber(firstOrderIdx);
        markDraftHydrated();
        return;
      }

      setGradingResult(null);
      setPart1Answers({});
      setPart2Answers({});
      setPart3Answers({});
      setViolationsCount(0);
      setIntegrityScore(100);
      setProctoringLog([]);
      setActiveAttemptId(loadedExam.attempt?.id ?? null);
      const initialRemaining =
        typeof loadedExam.attempt?.remainingSeconds === "number" &&
        Number.isFinite(loadedExam.attempt.remainingSeconds)
          ? Math.max(0, Math.round(loadedExam.attempt.remainingSeconds))
          : (loadedExam.durationMinutes || 50) * 60;
      setTimeLeftSeconds(initialRemaining);
      setTimerRunning(true);
      setActiveQuestionNumber(firstOrderIdx);
    },
    [markDraftHydrated, queryClassroomId]
  );

  const loadExamData = useCallback(
    async (overrideMode?: string | null) => {
      loadAbortRef.current?.abort();
      const controller = new AbortController();
      loadAbortRef.current = controller;

      setLoading(true);
      setError(null);
      setSubmitError(null);

      const res = await apiFetch<{ ok?: boolean; error?: string; exam?: ExamDataWithAttempt }>(
        buildExamApiUrl(overrideMode),
        { signal: controller.signal }
      );
      if (res.aborted) return;

      if (!res.ok || !res.data?.ok || !res.data.exam) {
        setError(res.error || res.data?.error || "Không tìm thấy đề thi.");
        setExam(null);
        setTimerRunning(false);
        setLoading(false);
        return;
      }

      const loadedExam = res.data.exam;
      const effectiveMode = overrideMode !== undefined ? overrideMode : modeParam;
      if (effectiveMode === "retake" && loadedExam.canRetake === false) {
        setError(getRetakeDeniedMessage(loadedExam));
        setExam(loadedExam);
        setTimerRunning(false);
        setLoading(false);
        return;
      }

      applyLoadedExam(loadedExam, effectiveMode);
      setLoading(false);
    },
    [applyLoadedExam, buildExamApiUrl, modeParam]
  );

  useEffect(() => {
    if (skipNextParamLoadRef.current) {
      skipNextParamLoadRef.current = false;
      return;
    }
    void loadExamData();
  }, [loadExamData]);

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
    assignmentId: effectiveAssignmentId,
    attemptId: activeAttemptId,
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
    assignmentId: effectiveAssignmentId,
    attemptId: activeAttemptId,
    gradingResult,
  };

  const refreshExamAnswersIfAllowed = useCallback(() => {
    refreshAbortRef.current?.abort();
    const refreshController = new AbortController();
    refreshAbortRef.current = refreshController;
    void apiFetch<{ ok?: boolean; exam?: ExamData }>(buildExamApiUrl(null), {
      signal: refreshController.signal,
    }).then((refreshed) => {
      if (!refreshed.aborted && refreshed.ok && refreshed.data?.ok && refreshed.data.exam) {
        setExam(refreshed.data.exam);
      }
    });
  }, [buildExamApiUrl]);

  const clearRetakeQueryParam = useCallback(() => {
    if (modeParam !== "retake") return;
    const nextQs = new URLSearchParams();
    if (queryClassroomId) nextQs.set("classroomId", queryClassroomId);
    if (effectiveAssignmentId) nextQs.set("assignmentId", effectiveAssignmentId);
    const qsStr = nextQs.toString();
    skipNextParamLoadRef.current = true;
    router.replace(`/student/exam/${examId}${qsStr ? `?${qsStr}` : ""}`);
  }, [examId, modeParam, effectiveAssignmentId, queryClassroomId, router]);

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

        const res = await apiFetch<ExamSubmitResponse>(
          `/api/student/exams/${state.exam.id || state.examId}/submit`,
          {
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
              attemptId: state.attemptId,
            }),
          }
        );

        const json = res.data;
        if (res.ok && json?.ok && json.gradingResult) {
          setGradingResult(json.gradingResult);
          setTimerRunning(false);
          clearDraft();
          setExam((prev) => mergeSubmittedExamMeta(prev, json));
          if (json.canViewAnswers) refreshExamAnswersIfAllowed();
          clearRetakeQueryParam();
        } else {
          const msg = res.error || json?.error || "Không thể nộp bài thi. Vui lòng thử lại.";
          setSubmitError(msg);
          if (!isAuto) alert("Lỗi khi nộp bài: " + msg);
        }
      } finally {
        submittingRef.current = false;
        setSubmitting(false);
      }
    },
    [clearDraft, clearRetakeQueryParam, refreshExamAnswersIfAllowed]
  );

  const handleAutoSubmitRef = useRef<() => void>(() => undefined);
  handleAutoSubmitRef.current = () => {
    void handleSubmitExam(true);
  };

  useExamTimerAndBroadcast({
    examId,
    inActiveExam,
    timerRunning,
    timeLeftSeconds,
    setTimeLeftSeconds,
    setTimerRunning,
    onTimeExpired: () => handleAutoSubmitRef.current(),
  });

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

    clearDraft();

    const nextQs = new URLSearchParams();
    nextQs.set("mode", "retake");
    if (queryClassroomId) nextQs.set("classroomId", queryClassroomId);
    if (effectiveAssignmentId) nextQs.set("assignmentId", effectiveAssignmentId);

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
