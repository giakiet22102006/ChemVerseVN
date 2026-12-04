"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  DEFAULT_STATEMENTS,
  getErrorMessage,
  type ExamDetail,
  type ExamSummary,
  type OptionKey,
  type PartFilter,
  type QuestionItem,
  type QuestionOptions,
  type QuestionSavePayload,
  type QuestionTypeUnion,
  type StatementDraft,
  type StatusMessage,
  type TextbookSeries,
} from "./types";

export function useTeacherQuestionsEditor() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryExamId = searchParams.get("examId");

  const [examsList, setExamsList] = useState<ExamSummary[]>([]);
  const [selectedExamId, setSelectedExamId] = useState<string>(queryExamId || "");
  const [exam, setExam] = useState<ExamDetail | null>(null);
  const [loadingExam, setLoadingExam] = useState(false);
  const [partFilter, setPartFilter] = useState<PartFilter>(0);

  // Exam metadata state
  const [metaTitle, setMetaTitle] = useState("");
  const [metaGrade, setMetaGrade] = useState<number>(12);
  const [metaSeries, setMetaSeries] = useState<TextbookSeries>("KNTT");
  const [metaDuration, setMetaDuration] = useState<number>(50);
  const [metaDesc, setMetaDesc] = useState("");
  const [savingMeta, setSavingMeta] = useState(false);

  // Banner / Toast
  const [statusMsg, setStatusMsg] = useState<StatusMessage | null>(null);

  // Per-question editor form state
  const [editingQuestionId, setEditingQuestionId] = useState<string | null>(null);
  const [qType, setQType] = useState<QuestionTypeUnion>("MULTIPLE_CHOICE");
  const [qOrderIndex, setQOrderIndex] = useState<number>(1);
  const [qCognitiveLevel, setQCognitiveLevel] = useState<string>("THONG_HIEU");
  const [qStem, setQStem] = useState<string>("");
  const [qOptions, setQOptions] = useState<QuestionOptions>({
    A: "",
    B: "",
    C: "",
    D: "",
  });
  const [qCorrectOption, setQCorrectOption] = useState<OptionKey>("A");
  const [qStatements, setQStatements] = useState<StatementDraft[]>(DEFAULT_STATEMENTS());
  const [qShortValue, setQShortValue] = useState<string>("0");
  const [qShortTolerance, setQShortTolerance] = useState<string>("0.05");
  const [qShortUnit, setQShortUnit] = useState<string>("gam");
  const [qExplanation, setQExplanation] = useState<string>("");
  const [qConservation, setQConservation] = useState<string>("");
  const [qMisconception, setQMisconception] = useState<string>("");
  const [savingQuestion, setSavingQuestion] = useState(false);

  const resetQuestionForm = useCallback(
    (nextOrder: number, nextType: QuestionTypeUnion = "MULTIPLE_CHOICE") => {
      setEditingQuestionId(null);
      setQType(nextType);
      setQOrderIndex(nextOrder);
      setQCognitiveLevel("THONG_HIEU");
      setQStem("");
      setQOptions({ A: "", B: "", C: "", D: "" });
      setQCorrectOption("A");
      setQStatements(DEFAULT_STATEMENTS());
      setQShortValue("0");
      setQShortTolerance("0.05");
      setQShortUnit("gam");
      setQExplanation("");
      setQConservation("");
      setQMisconception("");
    },
    []
  );

  const resetToNextQuestion = useCallback(() => {
    if (!exam) return;
    const maxOrder = exam.questions.reduce(
      (m, q) => (q.orderIndex > m ? q.orderIndex : m),
      0
    );
    resetQuestionForm(maxOrder + 1);
  }, [exam, resetQuestionForm]);

  // Load editable exams for selector
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/teacher/my-exams", { cache: "no-store" });
        const json = (await res.json()) as {
          ok?: boolean;
          error?: string;
          exams?: ExamSummary[];
        };
        if (cancelled) return;
        if (!res.ok || !json?.ok) {
          setStatusMsg({
            type: "error",
            text: json?.error || "Không thể tải danh sách đề thi.",
          });
          return;
        }
        const editable = (json.exams || []).filter((e) => e.canEdit || e.isMine);
        setExamsList(editable);
        if (!queryExamId && editable.length > 0) {
          setSelectedExamId((prev) => prev || editable[0].id);
        }
      } catch (err: unknown) {
        if (!cancelled) {
          setStatusMsg({
            type: "error",
            text: "Lỗi tải danh sách đề thi: " + getErrorMessage(err),
          });
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [queryExamId]);

  useEffect(() => {
    if (queryExamId) {
      setSelectedExamId(queryExamId);
    }
  }, [queryExamId]);

  const loadExamDetail = useCallback(
    async (examId: string) => {
      if (!examId) return;
      setLoadingExam(true);
      setStatusMsg(null);
      try {
        const res = await fetch(`/api/teacher/exams/${examId}`, { cache: "no-store" });
        const json = (await res.json()) as {
          ok?: boolean;
          error?: string;
          exam?: ExamDetail;
        };
        if (!res.ok || !json.ok || !json.exam) {
          setStatusMsg({
            type: "error",
            text: json.error || "Không thể tải dữ liệu đề thi.",
          });
          setExam(null);
          return;
        }
        const ex = json.exam;
        setExam(ex);
        setMetaTitle(ex.title);
        setMetaGrade(ex.grade);
        setMetaSeries(ex.textbookSeries);
        setMetaDuration(ex.durationMinutes);
        setMetaDesc(ex.description || "");
        const maxOrder = ex.questions.reduce(
          (m, q) => (q.orderIndex > m ? q.orderIndex : m),
          0
        );
        resetQuestionForm(maxOrder + 1);
      } catch (err: unknown) {
        setStatusMsg({ type: "error", text: "Lỗi kết nối: " + getErrorMessage(err) });
      } finally {
        setLoadingExam(false);
      }
    },
    [resetQuestionForm]
  );

  useEffect(() => {
    if (selectedExamId) {
      loadExamDetail(selectedExamId);
    }
  }, [selectedExamId, loadExamDetail]);

  const handleSelectExamChange = (newId: string) => {
    setSelectedExamId(newId);
    router.replace(`/teacher/questions?examId=${encodeURIComponent(newId)}`);
  };

  const handleSaveExamMeta = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!exam) return;
    setSavingMeta(true);
    setStatusMsg(null);
    try {
      const res = await fetch(`/api/teacher/exams/${exam.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: metaTitle.trim(),
          grade: metaGrade,
          textbookSeries: metaSeries,
          durationMinutes: metaDuration,
          description: metaDesc.trim(),
        }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string; message?: string };
      if (!res.ok || !json.ok) {
        setStatusMsg({ type: "error", text: json.error || "Không thể lưu thông tin đề." });
        return;
      }
      setExam((prev) =>
        prev
          ? {
              ...prev,
              title: metaTitle.trim(),
              grade: metaGrade,
              textbookSeries: metaSeries,
              durationMinutes: metaDuration,
              description: metaDesc.trim(),
            }
          : prev
      );
      setStatusMsg({ type: "success", text: json.message || "Đã lưu thông tin đề thi." });
    } catch (err: unknown) {
      setStatusMsg({ type: "error", text: "Lỗi kết nối: " + getErrorMessage(err) });
    } finally {
      setSavingMeta(false);
    }
  };

  const handleTogglePublish = async () => {
    if (!exam) return;
    if (!exam.isPublished && exam.questions.length === 0) {
      setStatusMsg({
        type: "error",
        text: "Không thể xuất bản đề thi khi chưa có câu hỏi nào. Hãy thêm ít nhất 1 câu hỏi.",
      });
      return;
    }
    setStatusMsg(null);
    try {
      const res = await fetch(`/api/teacher/exams/${exam.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isPublished: !exam.isPublished }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string; message?: string };
      if (!res.ok || !json.ok) {
        setStatusMsg({
          type: "error",
          text: json.error || "Không thể đổi trạng thái xuất bản.",
        });
        return;
      }
      setExam((prev) => (prev ? { ...prev, isPublished: !prev.isPublished } : prev));
      setStatusMsg({
        type: "success",
        text: json.message || "Đã cập nhật trạng thái xuất bản.",
      });
    } catch (err: unknown) {
      setStatusMsg({ type: "error", text: "Lỗi kết nối: " + getErrorMessage(err) });
    }
  };

  const handleStartEditQuestion = (q: QuestionItem) => {
    setEditingQuestionId(q.id);
    setQType(q.type);
    setQOrderIndex(q.orderIndex);
    setQCognitiveLevel(q.cognitiveLevel || "THONG_HIEU");
    setQStem(q.stem || "");
    setQOptions(q.options || { A: "", B: "", C: "", D: "" });
    setQCorrectOption(
      (["A", "B", "C", "D"].includes(String(q.correctOption))
        ? q.correctOption
        : "A") as OptionKey
    );
    setQStatements(
      q.statements && q.statements.length === 4
        ? q.statements.map((s) => ({
            key: s.key,
            text: s.text || "",
            isTrue: Boolean(s.isTrue),
            trapExplanation: s.trapExplanation || "",
          }))
        : DEFAULT_STATEMENTS()
    );
    setQShortValue(
      q.shortAnswerValue !== null && q.shortAnswerValue !== undefined
        ? String(q.shortAnswerValue)
        : "0"
    );
    setQShortTolerance(
      q.shortAnswerTolerance !== null && q.shortAnswerTolerance !== undefined
        ? String(q.shortAnswerTolerance)
        : "0.05"
    );
    setQShortUnit(q.shortAnswerUnit || "");
    setQExplanation(q.explanation || "");
    setQConservation(q.conservationMethod || "");
    setQMisconception(q.commonMisconception || "");
  };

  const handleSaveQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!exam) return;
    setSavingQuestion(true);
    setStatusMsg(null);

    const payload: QuestionSavePayload = {
      type: qType,
      partNumber: qType === "MULTIPLE_CHOICE" ? 1 : qType === "TRUE_FALSE_GROUP" ? 2 : 3,
      orderIndex: qOrderIndex,
      cognitiveLevel: qCognitiveLevel,
      stem: qStem.trim(),
      explanation: qExplanation.trim(),
      conservationMethod: qConservation.trim() || null,
      commonMisconception: qMisconception.trim() || null,
    };

    if (qType === "MULTIPLE_CHOICE") {
      payload.options = qOptions;
      payload.correctOption = qCorrectOption;
    } else if (qType === "TRUE_FALSE_GROUP") {
      payload.statements = qStatements;
    } else {
      payload.shortAnswerValue = qShortValue;
      payload.shortAnswerTolerance = qShortTolerance;
      payload.shortAnswerUnit = qShortUnit.trim();
    }

    try {
      const isUpdating = Boolean(editingQuestionId);
      const res = await fetch(`/api/teacher/exams/${exam.id}`, {
        method: isUpdating ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          isUpdating
            ? { action: "UPDATE_QUESTION", questionId: editingQuestionId, ...payload }
            : payload
        ),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string; message?: string };
      if (!res.ok || !json.ok) {
        setStatusMsg({ type: "error", text: json.error || "Không thể lưu câu hỏi." });
        return;
      }

      await loadExamDetail(exam.id);
      setStatusMsg({
        type: "success",
        text: json.message || "Đã lưu câu hỏi thành công.",
      });
    } catch (err: unknown) {
      setStatusMsg({ type: "error", text: "Lỗi kết nối: " + getErrorMessage(err) });
    } finally {
      setSavingQuestion(false);
    }
  };

  const handleDeleteQuestion = async (questionId: string, orderIndex: number) => {
    if (!exam) return;
    if (!confirm(`Xóa Câu ${orderIndex} khỏi đề thi này?`)) return;
    setStatusMsg(null);
    try {
      const res = await fetch(
        `/api/teacher/exams/${exam.id}?questionId=${encodeURIComponent(questionId)}`,
        { method: "DELETE" }
      );
      const json = (await res.json()) as { ok?: boolean; error?: string; message?: string };
      if (!res.ok || !json.ok) {
        setStatusMsg({ type: "error", text: json.error || "Không thể xóa câu hỏi." });
        return;
      }
      await loadExamDetail(exam.id);
      setStatusMsg({ type: "success", text: json.message || "Đã xóa câu hỏi." });
    } catch (err: unknown) {
      setStatusMsg({ type: "error", text: "Lỗi xóa câu hỏi: " + getErrorMessage(err) });
    }
  };

  const handleOptionChange = (key: OptionKey, value: string) => {
    setQOptions((prev) => ({ ...prev, [key]: value }));
  };

  const handleStatementChange = (idx: number, patch: Partial<StatementDraft>) => {
    setQStatements((prev) =>
      prev.map((item, i) => (i === idx ? { ...item, ...patch } : item))
    );
  };

  const handleAppendSnippet = (snippet: string) => {
    setQStem((prev) => prev + snippet);
  };

  const filteredQuestions = useMemo(() => {
    if (!exam) return [];
    if (partFilter === 0) return exam.questions;
    return exam.questions.filter((q) => q.partNumber === partFilter);
  }, [exam, partFilter]);

  return {
    examsList,
    selectedExamId,
    exam,
    loadingExam,
    partFilter,
    setPartFilter,
    metaTitle,
    setMetaTitle,
    metaGrade,
    setMetaGrade,
    metaSeries,
    setMetaSeries,
    metaDuration,
    setMetaDuration,
    savingMeta,
    statusMsg,
    editingQuestionId,
    qType,
    setQType,
    qOrderIndex,
    setQOrderIndex,
    qCognitiveLevel,
    setQCognitiveLevel,
    qStem,
    setQStem,
    qOptions,
    qCorrectOption,
    setQCorrectOption,
    qStatements,
    qShortValue,
    setQShortValue,
    qShortTolerance,
    setQShortTolerance,
    qShortUnit,
    setQShortUnit,
    qExplanation,
    setQExplanation,
    qConservation,
    setQConservation,
    qMisconception,
    setQMisconception,
    savingQuestion,
    filteredQuestions,
    resetToNextQuestion,
    handleSelectExamChange,
    handleSaveExamMeta,
    handleTogglePublish,
    handleStartEditQuestion,
    handleSaveQuestion,
    handleDeleteQuestion,
    handleOptionChange,
    handleStatementChange,
    handleAppendSnippet,
  };
}
