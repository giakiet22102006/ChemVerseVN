"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { clearExamDraftStorage, type ExamData } from "../_data/types";

export interface ExamAnswerMaps {
  part1: Record<string, string>;
  part2: Record<string, Record<string, boolean>>;
  part3: Record<string, string>;
}

interface ParsedExamDraft extends ExamAnswerMaps {
  activeQuestionNumber: number;
  savedAt: string | null;
  hasContent: boolean;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function parseStoredExamDraft(raw: string, exam: ExamData): ParsedExamDraft | null {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed)) return null;

    const part1 = isRecord(parsed.part1Answers)
      ? (parsed.part1Answers as Record<string, string>)
      : {};
    const part2 = isRecord(parsed.part2Answers)
      ? (parsed.part2Answers as Record<string, Record<string, boolean>>)
      : {};
    const part3 = isRecord(parsed.part3Answers)
      ? (parsed.part3Answers as Record<string, string>)
      : {};

    const validQuestionNumbers = new Set((exam.questions || []).map((q) => q.orderIndex));
    const defaultFirst = exam.questions?.[0]?.orderIndex ?? 1;
    const activeQuestionNumber =
      typeof parsed.activeQuestionNumber === "number" &&
      validQuestionNumbers.has(parsed.activeQuestionNumber)
        ? parsed.activeQuestionNumber
        : defaultFirst;

    const hasAnyAnswer =
      Object.keys(part1).length > 0 ||
      Object.keys(part2).length > 0 ||
      Object.keys(part3).length > 0;

    return {
      part1,
      part2,
      part3,
      activeQuestionNumber,
      savedAt: typeof parsed.savedAt === "string" ? parsed.savedAt : null,
      hasContent: hasAnyAnswer || activeQuestionNumber !== defaultFirst,
    };
  } catch {
    return null;
  }
}

interface UseExamDraftStorageOptions {
  examId: string;
  userId?: string | null;
  assignmentId?: string | null;
  exam: ExamData | null;
  loading: boolean;
  hasGradingResult: boolean;
  part1Answers: Record<string, string>;
  part2Answers: Record<string, Record<string, boolean>>;
  part3Answers: Record<string, string>;
  activeQuestionNumber: number;
  onHydrate: (draft: ParsedExamDraft) => void;
}

export function buildExamDraftStorageKey(params: {
  userId?: string | null;
  examId: string;
  assignmentId?: string | null;
}): string {
  const safeUser = params.userId?.trim() || "anon";
  const safeAssignment = params.assignmentId?.trim() || "practice";
  return `chemverse_exam_draft_${safeUser}_${params.examId}_${safeAssignment}`;
}

export function useExamDraftStorage({
  examId,
  userId,
  assignmentId,
  exam,
  loading,
  hasGradingResult,
  part1Answers,
  part2Answers,
  part3Answers,
  activeQuestionNumber,
  onHydrate,
}: UseExamDraftStorageOptions) {
  const draftKey = buildExamDraftStorageKey({ userId, examId, assignmentId });
  const draftHydratedRef = useRef<boolean>(false);
  const onHydrateRef = useRef(onHydrate);
  onHydrateRef.current = onHydrate;

  const [hasRestoredDraft, setHasRestoredDraft] = useState<boolean>(false);
  const [lastDraftSavedAt, setLastDraftSavedAt] = useState<string | null>(null);

  useEffect(() => {
    draftHydratedRef.current = false;
    setHasRestoredDraft(false);
    setLastDraftSavedAt(null);
  }, [draftKey]);

  const markDraftHydrated = useCallback(() => {
    draftHydratedRef.current = true;
  }, []);

  const clearDraft = useCallback(() => {
    clearExamDraftStorage(draftKey);
    draftHydratedRef.current = false;
    setHasRestoredDraft(false);
    setLastDraftSavedAt(null);
  }, [draftKey]);

  // Hydrate exam draft from localStorage once active exam is loaded
  useEffect(() => {
    if (loading || !exam || hasGradingResult || draftHydratedRef.current) return;
    draftHydratedRef.current = true;
    if (typeof window === "undefined") return;

    const raw = localStorage.getItem(draftKey);
    if (!raw) return;

    const parsed = parseStoredExamDraft(raw, exam);
    if (!parsed) {
      setHasRestoredDraft(false);
      return;
    }

    if (parsed.hasContent) {
      onHydrateRef.current(parsed);
      setHasRestoredDraft(true);
      if (parsed.savedAt) {
        setLastDraftSavedAt(parsed.savedAt);
      }
    }
  }, [loading, exam, hasGradingResult, draftKey]);

  // Debounced persist exam draft to localStorage while taking exam
  useEffect(() => {
    if (!draftHydratedRef.current || loading || !exam || hasGradingResult) return;
    if (typeof window === "undefined") return;

    const firstQ = exam.questions?.[0]?.orderIndex ?? 1;
    const hasAnyData =
      Object.keys(part1Answers).length > 0 ||
      Object.keys(part2Answers).length > 0 ||
      Object.keys(part3Answers).length > 0 ||
      activeQuestionNumber !== firstQ;

    const timer = setTimeout(() => {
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
    }, 250);

    return () => clearTimeout(timer);
  }, [
    part1Answers,
    part2Answers,
    part3Answers,
    activeQuestionNumber,
    loading,
    exam,
    hasGradingResult,
    draftKey,
  ]);

  return {
    draftKey,
    hasRestoredDraft,
    setHasRestoredDraft,
    lastDraftSavedAt,
    markDraftHydrated,
    clearDraft,
  };
}
