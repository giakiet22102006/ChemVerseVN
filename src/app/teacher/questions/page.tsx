"use client";

import React, { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ExternalLink,
  Eye,
  FlaskConical,
  Globe,
  Lock,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  Sparkles,
  Trash2,
} from "lucide-react";
import { ChemFormula } from "@/components/chem/ChemFormula";

type QuestionTypeUnion = "MULTIPLE_CHOICE" | "TRUE_FALSE_GROUP" | "SHORT_ANSWER";

interface StatementDraft {
  key: "a" | "b" | "c" | "d";
  text: string;
  isTrue: boolean;
  trapExplanation: string;
}

interface QuestionItem {
  id: string;
  type: QuestionTypeUnion;
  partNumber: number;
  orderIndex: number;
  cognitiveLevel: string;
  stem: string;
  options: { A: string; B: string; C: string; D: string } | null;
  correctOption: string | null;
  statements: StatementDraft[] | null;
  shortAnswerValue: number | null;
  shortAnswerTolerance: number | null;
  shortAnswerUnit: string | null;
  explanation: string;
  conservationMethod: string | null;
  commonMisconception: string | null;
}

interface ExamDetail {
  id: string;
  code: string;
  title: string;
  description: string;
  grade: number;
  textbookSeries: "KNTT" | "CTST" | "CD";
  durationMinutes: number;
  isPublished: boolean;
  questionCount: number;
  questions: QuestionItem[];
}

const DEFAULT_STATEMENTS = (): StatementDraft[] => [
  { key: "a", text: "", isTrue: true, trapExplanation: "" },
  { key: "b", text: "", isTrue: false, trapExplanation: "" },
  { key: "c", text: "", isTrue: true, trapExplanation: "" },
  { key: "d", text: "", isTrue: false, trapExplanation: "" },
];

const CHEM_SNIPPETS = [
  { label: "\\ce{...}", text: "$\\ce{}$" },
  { label: "Nhiệt độ t°", text: " ->[t^\\circ] " },
  { label: "Thuận nghịch ⇌", text: " <=> " },
  { label: "Kết tủa ↓", text: " v " },
  { label: "Bay hơi ↑", text: " ^ " },
];

function TeacherQuestionsEditorContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryExamId = searchParams.get("examId");

  const [examsList, setExamsList] = useState<any[]>([]);
  const [selectedExamId, setSelectedExamId] = useState<string>(queryExamId || "");
  const [exam, setExam] = useState<ExamDetail | null>(null);
  const [loadingExam, setLoadingExam] = useState(false);
  const [partFilter, setPartFilter] = useState<0 | 1 | 2 | 3>(0);

  // Exam metadata state
  const [metaTitle, setMetaTitle] = useState("");
  const [metaGrade, setMetaGrade] = useState<number>(12);
  const [metaSeries, setMetaSeries] = useState<"KNTT" | "CTST" | "CD">("KNTT");
  const [metaDuration, setMetaDuration] = useState<number>(50);
  const [metaDesc, setMetaDesc] = useState("");
  const [savingMeta, setSavingMeta] = useState(false);

  // Banner / Toast
  const [statusMsg, setStatusMsg] = useState<{ type: "success" | "error"; text: string } | null>(
    null
  );

  // Per-question editor form state
  const [editingQuestionId, setEditingQuestionId] = useState<string | null>(null);
  const [qType, setQType] = useState<QuestionTypeUnion>("MULTIPLE_CHOICE");
  const [qOrderIndex, setQOrderIndex] = useState<number>(1);
  const [qCognitiveLevel, setQCognitiveLevel] = useState<string>("THONG_HIEU");
  const [qStem, setQStem] = useState<string>("");
  const [qOptions, setQOptions] = useState<{ A: string; B: string; C: string; D: string }>({
    A: "",
    B: "",
    C: "",
    D: "",
  });
  const [qCorrectOption, setQCorrectOption] = useState<"A" | "B" | "C" | "D">("A");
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

  // Load editable exams for selector
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/teacher/my-exams", { cache: "no-store" });
        const json = await res.json();
        if (cancelled || !json?.ok) return;
        const editable = (json.exams || []).filter((e: any) => e.canEdit || e.isMine);
        setExamsList(editable);
        if (!queryExamId && editable.length > 0 && !selectedExamId) {
          setSelectedExamId(editable[0].id);
        }
      } catch {
        // ignore
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [queryExamId, selectedExamId]);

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
        const json = await res.json();
        if (!res.ok || !json.ok) {
          setStatusMsg({
            type: "error",
            text: json.error || "Không thể tải dữ liệu đề thi.",
          });
          setExam(null);
          return;
        }
        const ex: ExamDetail = json.exam;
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
      } catch (err: any) {
        setStatusMsg({ type: "error", text: "Lỗi kết nối: " + err.message });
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
      const json = await res.json();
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
    } catch (err: any) {
      setStatusMsg({ type: "error", text: "Lỗi kết nối: " + err.message });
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
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setStatusMsg({ type: "error", text: json.error || "Không thể đổi trạng thái xuất bản." });
        return;
      }
      setExam((prev) => (prev ? { ...prev, isPublished: !prev.isPublished } : prev));
      setStatusMsg({ type: "success", text: json.message });
    } catch (err: any) {
      setStatusMsg({ type: "error", text: "Lỗi kết nối: " + err.message });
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
        : "A") as "A" | "B" | "C" | "D"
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

    const payload: Record<string, any> = {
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
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setStatusMsg({ type: "error", text: json.error || "Không thể lưu câu hỏi." });
        return;
      }

      await loadExamDetail(exam.id);
      setStatusMsg({
        type: "success",
        text: json.message || "Đã lưu câu hỏi thành công.",
      });
    } catch (err: any) {
      setStatusMsg({ type: "error", text: "Lỗi kết nối: " + err.message });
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
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setStatusMsg({ type: "error", text: json.error || "Không thể xóa câu hỏi." });
        return;
      }
      await loadExamDetail(exam.id);
      setStatusMsg({ type: "success", text: json.message || "Đã xóa câu hỏi." });
    } catch (err: any) {
      setStatusMsg({ type: "error", text: "Lỗi xóa câu hỏi: " + err.message });
    }
  };

  const filteredQuestions = useMemo(() => {
    if (!exam) return [];
    if (partFilter === 0) return exam.questions;
    return exam.questions.filter((q) => q.partNumber === partFilter);
  }, [exam, partFilter]);

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 pb-24 space-y-6 overflow-x-hidden">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/teacher/dashboard"
          className="h-9 px-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 inline-flex items-center gap-2 text-xs font-bold text-slate-300 hover:text-[#00F5D4] transition whitespace-nowrap"
        >
          <ArrowLeft className="w-4 h-4 shrink-0" />
          <span>Quay lại Bảng Điều Khiển GV</span>
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/teacher/exams/create"
            className="h-9 px-3.5 rounded-xl bg-[#00F5D4]/15 hover:bg-[#00F5D4]/25 border border-[#00F5D4]/40 text-[#00F5D4] text-xs font-bold inline-flex items-center gap-1.5 transition whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5 shrink-0" />
            <span>Tạo Đề Thi Mới</span>
          </Link>
          <Link
            href="/teacher/lessons"
            className="h-9 px-3.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-300 text-xs font-bold inline-flex items-center gap-1.5 transition whitespace-nowrap"
          >
            <BookOpen className="w-3.5 h-3.5 shrink-0" />
            <span>Học Liệu GDPT 2018</span>
          </Link>
        </div>
      </div>

      {/* Exam Selector & Metadata Header */}
      <section className="lab-glass-card rounded-3xl p-6 border border-[#8B5CF6]/40 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#8B5CF6]/20 text-purple-300 border border-[#8B5CF6]/40">
              <FlaskConical className="w-3 h-3 text-[#00F5D4] shrink-0" />
              NGÂN HÀNG &amp; BIÊN TẬP CÂU HỎI KATEX
            </span>
            <h1 className="text-xl sm:text-2xl font-black text-white mt-1">
              Trình Soạn Thảo Từng Câu Hỏi Chuẩn THPT 2025
            </h1>
          </div>

          <div className="w-full sm:w-80">
            <label className="text-[11px] text-slate-400 font-semibold block mb-1">
              Chọn đề thi cần biên tập:
            </label>
            <select
              value={selectedExamId}
              onChange={(e) => handleSelectExamChange(e.target.value)}
              className="w-full h-10 px-3 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white focus:border-[#00F5D4] focus:outline-none"
            >
              <option value="">-- Chọn đề thi --</option>
              {examsList.map((ex) => (
                <option key={ex.id} value={ex.id}>
                  [{ex.code}] {ex.title} ({ex.questionCount} câu)
                </option>
              ))}
            </select>
          </div>
        </div>

        {statusMsg && (
          <div
            className={`p-3.5 rounded-2xl border text-xs font-semibold flex items-center gap-2 ${
              statusMsg.type === "success"
                ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-300"
                : "bg-rose-500/15 border-rose-500/40 text-rose-200"
            }`}
          >
            {statusMsg.type === "success" ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 shrink-0" />
            )}
            <span>{statusMsg.text}</span>
          </div>
        )}

        {exam && (
          <form
            onSubmit={handleSaveExamMeta}
            className="pt-4 border-t border-slate-800/80 space-y-4 text-xs"
          >
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
              <div className="md:col-span-4 space-y-1">
                <label className="text-[11px] font-bold text-slate-400 block">
                  Tiêu đề đề thi ({exam.code})
                </label>
                <input
                  type="text"
                  value={metaTitle}
                  onChange={(e) => setMetaTitle(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl bg-slate-950 border border-slate-800 text-white focus:border-[#00F5D4] focus:outline-none"
                />
              </div>
              <div className="md:col-span-2 space-y-1">
                <label className="text-[11px] font-bold text-slate-400 block">Khối lớp</label>
                <select
                  value={metaGrade}
                  onChange={(e) => setMetaGrade(Number(e.target.value))}
                  className="w-full h-10 px-3 rounded-xl bg-slate-950 border border-slate-800 text-white focus:border-[#00F5D4] focus:outline-none"
                >
                  <option value={12}>Lớp 12</option>
                  <option value={11}>Lớp 11</option>
                  <option value={10}>Lớp 10</option>
                </select>
              </div>
              <div className="md:col-span-2 space-y-1">
                <label className="text-[11px] font-bold text-slate-400 block">Bộ sách</label>
                <select
                  value={metaSeries}
                  onChange={(e) => setMetaSeries(e.target.value as any)}
                  className="w-full h-10 px-3 rounded-xl bg-slate-950 border border-slate-800 text-white focus:border-[#00F5D4] focus:outline-none"
                >
                  <option value="KNTT">KNTT</option>
                  <option value="CTST">CTST</option>
                  <option value="CD">CD</option>
                </select>
              </div>
              <div className="md:col-span-2 space-y-1">
                <label className="text-[11px] font-bold text-slate-400 block">Phút</label>
                <input
                  type="number"
                  min={1}
                  max={300}
                  value={metaDuration}
                  onChange={(e) => setMetaDuration(Number(e.target.value))}
                  className="w-full h-10 px-3 rounded-xl bg-slate-950 border border-slate-800 text-white font-mono focus:border-[#00F5D4] focus:outline-none"
                />
              </div>
              <div className="md:col-span-2 flex items-center gap-2">
                <button
                  type="submit"
                  disabled={savingMeta}
                  className="w-full h-10 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <Save className="w-3.5 h-3.5 text-[#00F5D4] shrink-0" />
                  <span>{savingMeta ? "Đang lưu" : "Lưu Đề"}</span>
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <div className="flex items-center gap-3">
                <span
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold border ${
                    exam.isPublished
                      ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/40"
                      : "bg-amber-500/15 text-amber-300 border-amber-500/40"
                  }`}
                >
                  {exam.isPublished ? (
                    <>
                      <Globe className="w-3.5 h-3.5" />
                      <span>ĐANG CÔNG KHAI</span>
                    </>
                  ) : (
                    <>
                      <Lock className="w-3.5 h-3.5" />
                      <span>BẢN NHÁP (CHƯA CÔNG KHAI)</span>
                    </>
                  )}
                </span>
                <span className="text-slate-400">
                  Tổng số câu hiện tại:{" "}
                  <strong className="text-white">{exam.questions.length}</strong> câu
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleTogglePublish}
                  className={`px-4 py-2 rounded-xl font-black text-xs flex items-center gap-1.5 cursor-pointer transition ${
                    exam.isPublished
                      ? "bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-300"
                      : exam.questions.length === 0
                      ? "bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed"
                      : "bg-[#00F5D4] hover:brightness-110 text-slate-950 shadow-lg shadow-[#00F5D4]/20"
                  }`}
                >
                  {exam.isPublished ? (
                    <>
                      <Lock className="w-3.5 h-3.5" />
                      <span>Thu Hồi Về Nháp</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Xuất Bản Đề Thi</span>
                    </>
                  )}
                </button>

                {exam.isPublished && (
                  <Link
                    href={`/student/exam/${exam.id}`}
                    target="_blank"
                    className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[#00F5D4] font-bold text-xs inline-flex items-center gap-1.5"
                  >
                    <span>Xem Thử Phòng Thi</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </Link>
                )}
              </div>
            </div>
          </form>
        )}
      </section>

      {loadingExam ? (
        <div className="p-12 text-center text-slate-400 text-xs">
          <RefreshCw className="w-8 h-8 mx-auto animate-spin text-[#00F5D4] mb-3" />
          Đang tải danh sách câu hỏi...
        </div>
      ) : !exam ? (
        <div className="p-12 rounded-3xl bg-slate-900/60 border border-slate-800 text-center space-y-3 text-xs text-slate-400">
          <p>Chưa chọn đề thi hoặc đề thi không thuộc quyền quản lý của bạn.</p>
          <Link
            href="/teacher/exams/create"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#00F5D4] text-slate-950 font-black"
          >
            <Plus className="w-4 h-4" />
            <span>Tạo Đề Thi Mới</span>
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT: QUESTION BANK LIST (5 COLS) */}
          <section className="lg:col-span-5 min-w-0 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                {([0, 1, 2, 3] as const).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPartFilter(p)}
                    className={`px-3 py-1.5 rounded-xl font-bold cursor-pointer transition ${
                      partFilter === p
                        ? "bg-[#00F5D4] text-slate-950"
                        : "bg-slate-900 text-slate-300 border border-slate-800 hover:bg-slate-800"
                    }`}
                  >
                    {p === 0 ? `Tất cả (${exam.questions.length})` : `Phần ${p}`}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => {
                  const maxOrder = exam.questions.reduce(
                    (m, q) => (q.orderIndex > m ? q.orderIndex : m),
                    0
                  );
                  resetQuestionForm(maxOrder + 1);
                }}
                className="px-3 py-1.5 rounded-xl bg-[#8B5CF6] hover:brightness-110 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Thêm Câu Mới</span>
              </button>
            </div>

            {filteredQuestions.length === 0 ? (
              <div className="p-8 rounded-2xl bg-slate-900/60 border border-slate-800 text-center text-xs text-slate-400">
                Chưa có câu hỏi nào trong mục này. Hãy dùng trình soạn thảo bên cạnh để thêm câu hỏi đầu tiên!
              </div>
            ) : (
              <div className="space-y-3 max-h-[820px] overflow-y-auto pr-1">
                {filteredQuestions.map((q) => (
                  <div
                    key={q.id}
                    className={`p-4 rounded-2xl border transition space-y-2.5 text-xs ${
                      editingQuestionId === q.id
                        ? "bg-[#8B5CF6]/15 border-[#8B5CF6]"
                        : "bg-slate-900/80 border-slate-800 hover:border-slate-700"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2 min-w-0">
                        <span className="px-2 py-0.5 rounded bg-slate-800 text-[#00F5D4] font-mono font-bold whitespace-nowrap">
                          Câu {q.orderIndex}
                        </span>
                        <span className="text-[11px] text-purple-300 font-semibold">
                          Phần {q.partNumber} •{" "}
                          {q.type === "MULTIPLE_CHOICE"
                            ? "Trắc nghiệm"
                            : q.type === "TRUE_FALSE_GROUP"
                            ? "Đúng/Sai"
                            : "Trả lời ngắn"}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleStartEditQuestion(q)}
                          className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-[#00F5D4] cursor-pointer"
                          title="Chỉnh sửa câu hỏi"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteQuestion(q.id, q.orderIndex)}
                          className="p-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 cursor-pointer"
                          title="Xóa câu hỏi"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="text-slate-200 line-clamp-3 overflow-x-auto max-w-full break-words">
                      <ChemFormula content={q.stem} />
                    </div>

                    {q.type === "MULTIPLE_CHOICE" && (
                      <div className="text-[11px] font-mono text-emerald-400">
                        Đáp án đúng: {q.correctOption}
                      </div>
                    )}
                    {q.type === "TRUE_FALSE_GROUP" && q.statements && (
                      <div className="text-[11px] font-mono text-slate-400">
                        {q.statements
                          .map((s) => `${s.key}:${s.isTrue ? "Đ" : "S"}`)
                          .join(" | ")}
                      </div>
                    )}
                    {q.type === "SHORT_ANSWER" && (
                      <div className="text-[11px] font-mono text-[#00F5D4]">
                        Đáp số: {q.shortAnswerValue} {q.shortAnswerUnit} (±
                        {q.shortAnswerTolerance ?? 0.05})
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* RIGHT: INTERACTIVE PER-QUESTION EDITOR WITH LIVE KATEX PREVIEW (7 COLS) */}
          <section className="lg:col-span-7 min-w-0 lab-glass-card rounded-3xl p-6 border border-[#00F5D4]/30 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800">
              <h2 className="text-base font-black text-white flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#00F5D4]" />
                <span>
                  {editingQuestionId
                    ? `Chỉnh Sửa Câu ${qOrderIndex}`
                    : "Thêm Câu Hỏi Mới Vào Đề Thi"}
                </span>
              </h2>
              {editingQuestionId && (
                <button
                  type="button"
                  onClick={() => {
                    const maxOrder = exam.questions.reduce(
                      (m, q) => (q.orderIndex > m ? q.orderIndex : m),
                      0
                    );
                    resetQuestionForm(maxOrder + 1);
                  }}
                  className="text-xs text-slate-400 hover:text-white underline cursor-pointer"
                >
                  Hủy sửa &amp; chuyển sang Thêm mới
                </button>
              )}
            </div>

            <form onSubmit={handleSaveQuestion} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                <div className="space-y-1">
                  <label className="font-bold text-slate-300 block">Loại câu hỏi</label>
                  <select
                    value={qType}
                    onChange={(e) => setQType(e.target.value as QuestionTypeUnion)}
                    className="w-full h-10 px-3 rounded-xl bg-slate-950 border border-slate-800 text-white focus:border-[#00F5D4] focus:outline-none"
                  >
                    <option value="MULTIPLE_CHOICE">Phần I: Trắc nghiệm A/B/C/D</option>
                    <option value="TRUE_FALSE_GROUP">Phần II: Đúng/Sai a-d</option>
                    <option value="SHORT_ANSWER">Phần III: Trả lời ngắn</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-300 block">Mức độ nhận thức</label>
                  <select
                    value={qCognitiveLevel}
                    onChange={(e) => setQCognitiveLevel(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-slate-950 border border-slate-800 text-white focus:border-[#00F5D4] focus:outline-none"
                  >
                    <option value="NHAN_BIET">Nhận biết</option>
                    <option value="THONG_HIEU">Thông hiểu</option>
                    <option value="VAN_DUNG">Vận dụng</option>
                    <option value="VAN_DUNG_CAO">Vận dụng cao</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-300 block">Thứ tự câu</label>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={qOrderIndex}
                    onChange={(e) => setQOrderIndex(Number(e.target.value))}
                    className="w-full h-10 px-3 rounded-xl bg-slate-950 border border-slate-800 text-white font-mono focus:border-[#00F5D4] focus:outline-none"
                  />
                </div>
              </div>

              {/* Quick KaTeX Insert Bar */}
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="font-bold text-slate-300">
                    Nội dung câu dẫn (Hỗ trợ KaTeX $\ce{"{...}"}$) *
                  </label>
                  <div className="flex flex-wrap gap-1">
                    {CHEM_SNIPPETS.map((sn) => (
                      <button
                        key={sn.label}
                        type="button"
                        onClick={() => setQStem((prev) => prev + sn.text)}
                        className="px-2 py-0.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[10px] font-mono text-[#00F5D4] cursor-pointer"
                      >
                        + {sn.label}
                      </button>
                    ))}
                  </div>
                </div>
                <textarea
                  rows={3}
                  required
                  value={qStem}
                  onChange={(e) => setQStem(e.target.value)}
                  placeholder="VD: Cho phản ứng $\ce{CH3COOC2H5 + NaOH ->[t^\circ] CH3COONa + C2H5OH}$..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white font-mono focus:border-[#00F5D4] focus:outline-none"
                />

                {/* LIVE PREVIEW */}
                <div className="p-3 rounded-xl bg-slate-950/90 border border-slate-800 space-y-1">
                  <div className="text-[10px] font-bold text-[#00F5D4] flex items-center gap-1 uppercase">
                    <Eye className="w-3 h-3" />
                    <span>Live KaTeX Preview:</span>
                  </div>
                  <div className="text-sm text-slate-100 overflow-x-auto max-w-full break-words">
                    {qStem.trim() ? (
                      <ChemFormula content={qStem} />
                    ) : (
                      <span className="text-slate-500 italic text-xs">
                        Nhập công thức hóa học để xem trước trực tiếp...
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* MULTIPLE CHOICE FIELDS */}
              {qType === "MULTIPLE_CHOICE" && (
                <div className="space-y-3 p-4 rounded-2xl bg-slate-950/70 border border-slate-800">
                  <div className="font-bold text-white">4 Phương án lựa chọn &amp; Đáp án đúng</div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {(["A", "B", "C", "D"] as const).map((optKey) => (
                      <div key={optKey} className="space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="font-mono font-bold text-[#00F5D4]">
                            Phương án {optKey}
                          </span>
                          <label className="inline-flex items-center gap-1 cursor-pointer text-[11px]">
                            <input
                              type="radio"
                              name="correctOption"
                              checked={qCorrectOption === optKey}
                              onChange={() => setQCorrectOption(optKey)}
                              className="accent-[#00F5D4]"
                            />
                            <span
                              className={
                                qCorrectOption === optKey
                                  ? "text-emerald-400 font-bold"
                                  : "text-slate-400"
                              }
                            >
                              Đáp án đúng
                            </span>
                          </label>
                        </div>
                        <input
                          type="text"
                          required
                          value={qOptions[optKey]}
                          onChange={(e) =>
                            setQOptions((prev) => ({ ...prev, [optKey]: e.target.value }))
                          }
                          placeholder={`Nội dung đáp án ${optKey}...`}
                          className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white focus:border-[#00F5D4] focus:outline-none"
                        />
                        {qOptions[optKey].trim() && (
                          <div className="px-2 py-1 rounded bg-slate-900/60 text-[11px] text-slate-300 overflow-x-auto max-w-full break-words">
                            <ChemFormula content={qOptions[optKey]} />
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* TRUE / FALSE GROUP FIELDS */}
              {qType === "TRUE_FALSE_GROUP" && (
                <div className="space-y-3 p-4 rounded-2xl bg-slate-950/70 border border-slate-800">
                  <div className="font-bold text-white">
                    4 Mệnh đề Đúng/Sai (a, b, c, d) &amp; Giải thích bẫy lý thuyết
                  </div>
                  <div className="space-y-3">
                    {qStatements.map((st, idx) => (
                      <div
                        key={st.key}
                        className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono font-bold text-purple-300">
                            Mệnh đề {st.key})
                          </span>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                setQStatements((prev) =>
                                  prev.map((item, i) =>
                                    i === idx ? { ...item, isTrue: true } : item
                                  )
                                )
                              }
                              className={`px-2.5 py-1 rounded-lg text-[10px] font-bold cursor-pointer ${
                                st.isTrue
                                  ? "bg-emerald-500 text-slate-950"
                                  : "bg-slate-800 text-slate-400"
                              }`}
                            >
                              ĐÚNG
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setQStatements((prev) =>
                                  prev.map((item, i) =>
                                    i === idx ? { ...item, isTrue: false } : item
                                  )
                                )
                              }
                              className={`px-2.5 py-1 rounded-lg text-[10px] font-bold cursor-pointer ${
                                !st.isTrue
                                  ? "bg-rose-500 text-white"
                                  : "bg-slate-800 text-slate-400"
                              }`}
                            >
                              SAI
                            </button>
                          </div>
                        </div>
                        <input
                          type="text"
                          required
                          value={st.text}
                          onChange={(e) =>
                            setQStatements((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, text: e.target.value } : item
                              )
                            )
                          }
                          placeholder={`Nội dung phát biểu ${st.key})...`}
                          className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white"
                        />
                        {st.text.trim() && (
                          <div className="px-2 py-1 rounded bg-slate-950/60 text-[11px] text-slate-200 overflow-x-auto max-w-full break-words">
                            <ChemFormula content={st.text} />
                          </div>
                        )}
                        <input
                          type="text"
                          value={st.trapExplanation}
                          onChange={(e) =>
                            setQStatements((prev) =>
                              prev.map((item, i) =>
                                i === idx
                                  ? { ...item, trapExplanation: e.target.value }
                                  : item
                              )
                            )
                          }
                          placeholder="Giải thích bẫy lý thuyết / điều kiện phản ứng (tùy chọn)..."
                          className="w-full px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-[11px] text-amber-200"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* SHORT ANSWER FIELDS */}
              {qType === "SHORT_ANSWER" && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 rounded-2xl bg-slate-950/70 border border-slate-800">
                  <div className="space-y-1">
                    <label className="font-bold text-slate-300 block">
                      Đáp số chuẩn (Số thực) *
                    </label>
                    <input
                      type="text"
                      required
                      value={qShortValue}
                      onChange={(e) => setQShortValue(e.target.value)}
                      placeholder="VD: 12.5 hoặc -12.5"
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white font-mono"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="font-bold text-slate-300 block">Dung sai (±)</label>
                    <input
                      type="text"
                      value={qShortTolerance}
                      onChange={(e) => setQShortTolerance(e.target.value)}
                      placeholder="VD: 0.05 hoặc 0"
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white font-mono"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="font-bold text-slate-300 block">Đơn vị</label>
                    <input
                      type="text"
                      value={qShortUnit}
                      onChange={(e) => setQShortUnit(e.target.value)}
                      placeholder="gam, mol, %, mL..."
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white"
                    />
                  </div>
                </div>
              )}

              {/* EXPLANATION & PEDAGOGY */}
              <div className="space-y-2">
                <label className="font-bold text-slate-300 block">
                  Lời giải chi tiết (Hỗ trợ KaTeX)
                </label>
                <textarea
                  rows={2}
                  value={qExplanation}
                  onChange={(e) => setQExplanation(e.target.value)}
                  placeholder="Giải thích các bước tính toán, bảo toàn mol electron..."
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white focus:border-[#00F5D4] focus:outline-none"
                />
                {qExplanation.trim() && (
                  <div className="p-2.5 rounded-xl bg-slate-950/80 border border-slate-800 text-[11px] text-slate-300 overflow-x-auto max-w-full break-words">
                    <ChemFormula content={qExplanation} />
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-bold text-slate-300 block">
                    Phương pháp Bảo toàn
                  </label>
                  <input
                    type="text"
                    value={qConservation}
                    onChange={(e) => setQConservation(e.target.value)}
                    placeholder="VD: Bảo toàn electron & Bảo toàn khối lượng"
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-300 block">
                    Lỗi sai thường gặp
                  </label>
                  <input
                    type="text"
                    value={qMisconception}
                    onChange={(e) => setQMisconception(e.target.value)}
                    placeholder="VD: Quên nhân hiệu suất H% khi tính khối lượng"
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
                  />
                </div>
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="submit"
                  disabled={savingQuestion}
                  className="px-6 py-2.5 rounded-xl bg-[#00F5D4] hover:brightness-110 text-slate-950 font-black text-xs inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <Save className="w-4 h-4" />
                  <span>
                    {savingQuestion
                      ? "Đang lưu câu hỏi..."
                      : editingQuestionId
                      ? "Cập Nhật Câu Hỏi"
                      : "Thêm Câu Hỏi Vào Đề"}
                  </span>
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </main>
  );
}

export default function TeacherQuestionsPage() {
  return (
    <Suspense
      fallback={
        <div className="p-12 text-center text-slate-400">
          Đang khởi động Trình Biên Tập Câu Hỏi...
        </div>
      }
    >
      <TeacherQuestionsEditorContent />
    </Suspense>
  );
}
