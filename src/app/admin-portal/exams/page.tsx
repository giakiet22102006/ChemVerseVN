"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Atom,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Edit,
  Eye,
  FileCheck,
  FileCheck2,
  FileText,
  Filter,
  Flame,
  GraduationCap,
  Layers,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  ToggleLeft,
  ToggleRight,
  Trash2,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import { ChemFormula } from "@/components/chem/ChemFormula";

const COGNITIVE_LEVEL_LABELS: Record<string, string> = {
  NHAN_BIET: "Nhận biết",
  THONG_HIEU: "Thông hiểu",
  VAN_DUNG: "Vận dụng",
  VAN_DUNG_CAO: "Vận dụng cao",
};

interface ExamItem {
  id: string;
  code: string;
  title: string;
  description: string;
  grade: number;
  textbookSeries: string;
  durationMinutes: number;
  totalScore: number;
  isPublished: boolean;
  isAiGenerated: boolean;
  createdAt: string;
  createdBy: {
    id: string;
    fullName: string;
    email: string;
    role: string;
  } | null;
  questionCount: number;
  submissionCount: number;
  avgScore: number;
}

interface QuestionItem {
  id: string;
  type: "MULTIPLE_CHOICE" | "TRUE_FALSE_GROUP" | "SHORT_ANSWER";
  partNumber: number;
  orderIndex: number;
  cognitiveLevel: string;
  stem: string;
  optionsJson: string | null;
  correctOption: string | null;
  statementsJson: string | null;
  shortAnswerValue: number | null;
  shortAnswerTolerance: number | null;
  shortAnswerUnit: string | null;
  explanation: string;
  conservationMethod: string | null;
  commonMisconception: string | null;
  topic?: {
    id: string;
    title: string;
    elementSymbol: string;
  } | null;
}

interface ExamDetailData {
  exam: ExamItem & {
    questions: QuestionItem[];
    submissions: Array<{
      id: string;
      totalScore: number;
      part1Score: number;
      part2Score: number;
      part3Score: number;
      submittedAt: string;
      user: {
        fullName: string;
        email: string;
        grade: number;
      };
    }>;
  };
}

interface TopicItem {
  id: string;
  code: string;
  elementSymbol: string;
  atomicNumber: number;
  atomicMass: string;
  title: string;
  grade: number;
  textbookSeries: string;
  colorAccent: string;
  description: string;
  lessons: Array<{
    id: string;
    title: string;
    slug: string;
    summary: string;
    durationMinutes: number;
  }>;
  _count: {
    questions: number;
  };
}

function ExamsManagementContent() {
  const [activeMainTab, setActiveMainTab] = useState<"EXAMS" | "TOPICS">("EXAMS");

  // Exams State
  const [exams, setExams] = useState<ExamItem[]>([]);
  const [loadingExams, setLoadingExams] = useState(true);
  const [gradeFilter, setGradeFilter] = useState("ALL");
  const [publishedFilter, setPublishedFilter] = useState("ALL");
  const [examSearch, setExamSearch] = useState("");
  const [actionBanner, setActionBanner] = useState<string | null>(null);
  const [createdDraftExamId, setCreatedDraftExamId] = useState<string | null>(null);

  // Exam Detail Modal
  const [selectedExamId, setSelectedExamId] = useState<string | null>(null);
  const [examDetail, setExamDetail] = useState<ExamDetailData | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailSubTab, setDetailSubTab] = useState<"QUESTIONS" | "SUBMISSIONS">("QUESTIONS");

  // Create Exam Modal (Khởi tạo dưới dạng bản nháp isPublished: false)
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [createForm, setCreateForm] = useState({
    code: "",
    title: "",
    description: "",
    grade: 12,
    textbookSeries: "KNTT",
    durationMinutes: 50,
    isPublished: false,
  });

  // Topics State
  const [topics, setTopics] = useState<TopicItem[]>([]);
  const [loadingTopics, setLoadingTopics] = useState(false);
  const [topicGradeFilter, setTopicGradeFilter] = useState("ALL");
  const [selectedTopic, setSelectedTopic] = useState<TopicItem | null>(null);

  // Load Exams
  const loadExams = useCallback(async () => {
    try {
      setLoadingExams(true);
      const query = new URLSearchParams();
      if (gradeFilter !== "ALL") query.set("grade", gradeFilter);
      if (publishedFilter !== "ALL") query.set("published", publishedFilter);
      if (examSearch) query.set("search", examSearch);

      const res = await fetch(`/api/admin/exams?${query.toString()}`, { cache: "no-store" });
      const json = await res.json();
      if (json.ok) {
        setExams(json.exams || []);
      }
    } catch {
      setActionBanner("Lỗi kết nối khi tải danh sách đề thi.");
    } finally {
      setLoadingExams(false);
    }
  }, [gradeFilter, publishedFilter, examSearch]);

  // Load Topics
  const loadTopics = useCallback(async () => {
    try {
      setLoadingTopics(true);
      const res = await fetch("/api/admin/topics", { cache: "no-store" });
      const json = await res.json();
      if (json.ok) {
        setTopics(json.topics || []);
      }
    } catch {
      console.error("Lỗi tải chuyên đề");
    } finally {
      setLoadingTopics(false);
    }
  }, []);

  useEffect(() => {
    if (activeMainTab === "EXAMS") {
      loadExams();
    } else {
      loadTopics();
    }
  }, [activeMainTab, loadExams, loadTopics]);

  // Toggle Publish (chặn công khai đề 0 câu hỏi)
  const handleTogglePublish = async (
    examId: string,
    currentStatus: boolean,
    questionCount?: number
  ) => {
    if (!currentStatus && questionCount === 0) {
      setCreatedDraftExamId(examId);
      setActionBanner(
        "Không thể công khai đề thi khi chưa có câu hỏi nào (0 câu). Hãy mở trình soạn câu hỏi để bổ sung trước."
      );
      return;
    }

    try {
      setActionBanner(null);
      setCreatedDraftExamId(null);
      const res = await fetch(`/api/admin/exams/${examId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isPublished: !currentStatus }),
      });
      const json = await res.json();
      if (json.ok) {
        setActionBanner(json.message);
        loadExams();
        if (examDetail && examDetail.exam.id === examId) {
          setExamDetail({
            ...examDetail,
            exam: { ...examDetail.exam, isPublished: !currentStatus },
          });
        }
      } else {
        setActionBanner(json.error || "Không thể cập nhật trạng thái đề thi.");
      }
    } catch {
      setActionBanner("Lỗi máy chủ khi cập nhật trạng thái đề thi.");
    }
  };

  // Delete Exam
  const handleDeleteExam = async (examId: string, title: string) => {
    if (!confirm(`Bạn có chắc chắn muốn xóa đề thi "${title}"?`)) return;
    try {
      setActionBanner(null);
      const res = await fetch(`/api/admin/exams/${examId}`, { method: "DELETE" });
      const json = await res.json();
      if (json.ok) {
        setActionBanner(json.message);
        loadExams();
      }
    } catch {
      setActionBanner("Lỗi máy chủ khi xóa đề thi.");
    }
  };

  // Open Exam Detail
  const handleOpenExamDetail = async (examId: string) => {
    setSelectedExamId(examId);
    setDetailLoading(true);
    setDetailSubTab("QUESTIONS");
    try {
      const res = await fetch(`/api/admin/exams/${examId}`, { cache: "no-store" });
      const json = await res.json();
      if (json.ok) {
        setExamDetail(json);
      }
    } catch {
      // ignore
    } finally {
      setDetailLoading(false);
    }
  };

  // Create Exam (tạo dưới dạng bản nháp isPublished: false, dẫn sang /teacher/questions?examId=...)
  const handleCreateExamSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setActionBanner(null);
      setCreatedDraftExamId(null);
      const res = await fetch("/api/admin/exams", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...createForm, isPublished: false }),
      });
      const json = await res.json();
      if (json.ok) {
        setActionBanner(json.message);
        if (json.exam?.id) {
          setCreatedDraftExamId(json.exam.id);
        }
        setIsCreateModalOpen(false);
        setCreateForm({
          code: "",
          title: "",
          description: "",
          grade: 12,
          textbookSeries: "KNTT",
          durationMinutes: 50,
          isPublished: false,
        });
        loadExams();
      } else {
        setActionBanner(json.error || "Không thể khởi tạo đề thi.");
      }
    } catch {
      setActionBanner("Lỗi khi khởi tạo đề thi.");
    }
  };

  const filteredTopics = topicGradeFilter === "ALL"
    ? topics
    : topics.filter((t) => t.grade === parseInt(topicGradeFilter, 10));

  return (
    <div className="space-y-6 min-w-0">
      {/* 1. HEADER CHỦ ĐẠO */}
      <section className="p-6 rounded-3xl bg-[#0B1120]/90 border border-slate-800 flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#8B5CF6]/20 text-[#8B5CF6] border border-[#8B5CF6]/40 whitespace-nowrap">
              HỌC LIỆU &amp; KHẢO THÍ
            </span>
            <span className="text-xs text-slate-400">
              NGÂN HÀNG ĐỀ THI CHUẨN GDPT 2018
            </span>
          </div>
          <h1 className="text-2xl font-black text-white mt-1">
            Quản Trị Ngân Hàng Đề Thi &amp; Học Liệu Hóa Học
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Kiểm duyệt đề thi do Giáo viên / AI tạo chuẩn cấu trúc THPT 2025 và quản lý 13 chuyên đề GDPT 2018 theo IUPAC mới.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {activeMainTab === "EXAMS" && (
            <button
              type="button"
              onClick={() => setIsCreateModalOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#00F5D4] hover:brightness-110 text-xs font-black text-slate-950 shadow-lg shadow-[#00F5D4]/20 whitespace-nowrap shrink-0 transition cursor-pointer"
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span>Khởi Tạo Đề Thi Mới</span>
            </button>
          )}

          <button
            type="button"
            onClick={activeMainTab === "EXAMS" ? loadExams : loadTopics}
            className="p-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 shrink-0 transition cursor-pointer"
            title="Làm mới"
          >
            <RefreshCw
              className={`w-4 h-4 text-[#00F5D4] ${
                loadingExams || loadingTopics ? "animate-spin" : ""
              }`}
            />
          </button>
        </div>
      </section>

      {/* ACTION BANNER */}
      {actionBanner && (
        <div className="p-3.5 rounded-2xl bg-[#00F5D4]/15 border border-[#00F5D4]/40 text-xs text-[#00F5D4] font-semibold flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <span>⚡ {actionBanner}</span>
            {createdDraftExamId && (
              <Link
                href={`/teacher/questions?examId=${createdDraftExamId}`}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-[#00F5D4] text-slate-950 font-black text-[11px] whitespace-nowrap hover:brightness-110 transition"
              >
                <Edit className="w-3 h-3 shrink-0" />
                <span>Soạn Câu Hỏi Ngay</span>
                <ArrowRight className="w-3 h-3 shrink-0" />
              </Link>
            )}
          </div>
          <button
            type="button"
            onClick={() => {
              setActionBanner(null);
              setCreatedDraftExamId(null);
            }}
            className="text-slate-400 hover:text-white font-mono ml-3 shrink-0"
          >
            ✕
          </button>
        </div>
      )}

      {/* 2. CHỌN TAB CHÍNH: NGÂN HÀNG ĐỀ THI (EXAMS) HOẶC CHUYÊN ĐỀ HỌC LIỆU (TOPICS) */}
      <div className="grid grid-cols-1 sm:inline-flex w-full sm:w-auto gap-1.5 p-1 rounded-2xl bg-slate-950/80 border border-slate-800 text-xs font-bold">
        <button
          type="button"
          onClick={() => setActiveMainTab("EXAMS")}
          className={`h-10 flex items-center justify-center sm:justify-start gap-2 px-4 rounded-xl transition min-w-0 ${
            activeMainTab === "EXAMS"
              ? "bg-slate-800 text-white shadow-md"
              : "text-slate-400 hover:text-white"
          }`}
        >
          <FileCheck2 className="w-4 h-4 text-[#F59E0B] shrink-0" />
          <span className="truncate">Ngân Hàng Đề Thi THPT 2025 ({exams.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveMainTab("TOPICS")}
          className={`h-10 flex items-center justify-center sm:justify-start gap-2 px-4 rounded-xl transition min-w-0 ${
            activeMainTab === "TOPICS"
              ? "bg-[#8B5CF6]/20 text-[#8B5CF6] border border-[#8B5CF6]/40 shadow-md"
              : "text-slate-400 hover:text-white"
          }`}
        >
          <BookOpen className="w-4 h-4 text-[#8B5CF6] shrink-0" />
          <span className="truncate">Chương Trình &amp; Chuyên Đề GDPT 2018 ({topics.length})</span>
        </button>
      </div>

      {/* ==================================================================== */}
      {/* TAB 1: DANH SÁCH & KIỂM DUYỆT ĐỀ THI                                  */}
      {/* ==================================================================== */}
      {activeMainTab === "EXAMS" && (
        <div className="space-y-4">
          {/* Bộ lọc đề thi */}
          <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-slate-950/80 border border-slate-800 text-xs">
            <div className="flex flex-wrap items-center gap-3">
              {/* Lọc Khối */}
              <div className="flex items-center gap-1.5 font-mono">
                <span className="text-slate-400 whitespace-nowrap">Khối:</span>
                <select
                  value={gradeFilter}
                  onChange={(e) => setGradeFilter(e.target.value)}
                  className="h-9 px-3 rounded-lg bg-slate-900 border border-slate-700 text-slate-200 focus:outline-none focus:border-[#00F5D4]"
                >
                  <option value="ALL">Tất cả (10, 11, 12)</option>
                  <option value="10">Lớp 10</option>
                  <option value="11">Lớp 11</option>
                  <option value="12">Lớp 12 (Đề tốt nghiệp)</option>
                </select>
              </div>

              {/* Lọc Trạng thái duyệt */}
              <div className="flex items-center gap-1.5 font-mono">
                <span className="text-slate-400 whitespace-nowrap">Trạng thái:</span>
                <select
                  value={publishedFilter}
                  onChange={(e) => setPublishedFilter(e.target.value)}
                  className="h-9 px-3 rounded-lg bg-slate-900 border border-slate-700 text-slate-200 focus:outline-none focus:border-[#00F5D4]"
                >
                  <option value="ALL">Tất cả trạng thái</option>
                  <option value="TRUE">Đã Duyệt / Công Khai</option>
                  <option value="FALSE">Tạm Khóa / Chờ Duyệt</option>
                </select>
              </div>
            </div>

            {/* Search */}
            <div className="relative w-full sm:w-56">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                placeholder="Tìm mã đề, tiêu đề..."
                value={examSearch}
                onChange={(e) => setExamSearch(e.target.value)}
                className="h-9 w-full pl-8 pr-3 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-[#00F5D4]"
              />
            </div>
          </div>

          {/* Bảng Danh sách đề thi */}
          <div className="rounded-3xl bg-[#0B1120]/90 border border-slate-800 overflow-hidden shadow-2xl">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[920px] text-left text-xs">
                <thead className="bg-slate-950/80 text-slate-400 font-mono border-b border-slate-800">
                  <tr>
                    <th className="py-3 px-4 whitespace-nowrap">Mã Đề &amp; Tiêu Đề</th>
                    <th className="py-3 px-3 whitespace-nowrap">Khối / Sách</th>
                    <th className="py-3 px-3 whitespace-nowrap">Thời lượng</th>
                    <th className="py-3 px-3 whitespace-nowrap">Tác giả</th>
                    <th className="py-3 px-3 whitespace-nowrap">Số câu &amp; Lượt làm</th>
                    <th className="py-3 px-3 whitespace-nowrap">Điểm TB</th>
                    <th className="py-3 px-3 whitespace-nowrap">Kiểm Duyệt</th>
                    <th className="py-3 px-4 text-right whitespace-nowrap">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 font-sans">
                  {exams.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-12 text-center text-slate-500 font-mono">
                        {loadingExams ? "Đang tải đề thi..." : "Không tìm thấy đề thi nào."}
                      </td>
                    </tr>
                  ) : (
                    exams.map((ex) => (
                      <tr key={ex.id} className="hover:bg-slate-900/40 transition-colors">
                        {/* Title & Code */}
                        <td className="py-3.5 px-4 max-w-sm">
                          <div className="font-bold text-white text-[13px] hover:text-[#00F5D4] cursor-pointer" onClick={() => handleOpenExamDetail(ex.id)}>
                            {ex.title}
                          </div>
                          <div className="flex flex-wrap items-center gap-2 mt-0.5 font-mono text-[11px]">
                            <span className="text-[#00F5D4] font-bold whitespace-nowrap">{ex.code}</span>
                            {ex.isAiGenerated && (
                              <span className="px-1.5 py-0.5 whitespace-nowrap shrink-0 rounded bg-purple-500/20 text-purple-300 border border-purple-500/30 text-[9px] flex items-center gap-1">
                                <Sparkles className="w-2.5 h-2.5 shrink-0" /> AI Socratic
                              </span>
                            )}
                          </div>
                        </td>

                        {/* Grade & Series */}
                        <td className="py-3.5 px-3 font-mono text-[11px] whitespace-nowrap">
                          <div className="font-bold text-slate-200">Khối {ex.grade}</div>
                          <div className="text-slate-400 text-[10px]">{ex.textbookSeries}</div>
                        </td>

                        {/* Duration */}
                        <td className="py-3.5 px-3 font-mono text-[11px] text-slate-300 whitespace-nowrap">
                          {ex.durationMinutes} phút
                        </td>

                        {/* Author */}
                        <td className="py-3.5 px-3 text-[11px]">
                          {ex.createdBy ? (
                            <div>
                              <div className="font-semibold text-slate-200 truncate max-w-[140px]">
                                {ex.createdBy.fullName}
                              </div>
                              <div className="text-slate-400 font-mono text-[10px] whitespace-nowrap">
                                {ex.createdBy.role}
                              </div>
                            </div>
                          ) : (
                            <span className="text-slate-500 font-mono whitespace-nowrap">Hệ thống</span>
                          )}
                        </td>

                        {/* Questions & Submissions */}
                        <td className="py-3.5 px-3 font-mono text-[11px] whitespace-nowrap">
                          <div className="text-white font-semibold">
                            {ex.questionCount} câu hỏi
                          </div>
                          <div className="text-[#00F5D4] text-[10px]">
                            {ex.submissionCount} bài nộp
                          </div>
                        </td>

                        {/* Avg Score */}
                        <td className="py-3.5 px-3 font-mono text-[12px] font-bold text-[#F59E0B] whitespace-nowrap">
                          {ex.avgScore > 0 ? `${ex.avgScore}đ` : "—"}
                        </td>

                        {/* Status (isPublished toggle) */}
                        <td className="py-3.5 px-3 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() =>
                              handleTogglePublish(ex.id, ex.isPublished, ex.questionCount)
                            }
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-mono font-bold whitespace-nowrap shrink-0 cursor-pointer transition ${
                              ex.isPublished
                                ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/40 hover:bg-emerald-500/25"
                                : "bg-amber-500/15 text-amber-400 border border-amber-500/40 hover:bg-amber-500/25"
                            }`}
                          >
                            {ex.isPublished ? (
                              <>
                                <CheckCircle2 className="w-3 h-3 shrink-0" />
                                <span>CÔNG KHAI</span>
                              </>
                            ) : (
                              <>
                                <Clock className="w-3 h-3 shrink-0" />
                                <span>{ex.questionCount === 0 ? "NHÁP (0 CÂU)" : "CHỜ DUYỆT"}</span>
                              </>
                            )}
                          </button>
                        </td>

                        {/* Actions */}
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <Link
                              href={`/teacher/questions?examId=${ex.id}`}
                              className="p-1.5 rounded-lg bg-[#8B5CF6]/15 hover:bg-[#8B5CF6]/25 border border-[#8B5CF6]/40 text-purple-300 transition"
                              title="Biên tập câu hỏi đề thi"
                            >
                              <Edit className="w-3.5 h-3.5" />
                            </Link>

                            <button
                              type="button"
                              onClick={() => handleOpenExamDetail(ex.id)}
                              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition cursor-pointer"
                              title="Xem chi tiết câu hỏi & bài nộp"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>

                            <button
                              type="button"
                              onClick={() => handleDeleteExam(ex.id, ex.title)}
                              className="p-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/40 text-rose-300 transition cursor-pointer"
                              title="Xóa đề thi"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* TAB 2: DANH MỤC CHUYÊN ĐỀ & BÀI GIẢNG GDPT 2018                      */}
      {/* ==================================================================== */}
      {activeMainTab === "TOPICS" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-slate-950/80 border border-slate-800 text-xs">
            <div className="flex flex-wrap items-center gap-2 font-mono">
              <span className="text-slate-400 whitespace-nowrap shrink-0">Lọc theo Khối Lớp:</span>
              <div className="flex flex-wrap items-center gap-1.5">
                {["ALL", "10", "11", "12"].map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setTopicGradeFilter(g)}
                    className={`px-3 py-1.5 rounded-lg font-bold transition whitespace-nowrap shrink-0 cursor-pointer ${
                      topicGradeFilter === g
                        ? "bg-[#8B5CF6] text-white"
                        : "bg-slate-900 text-slate-400 hover:text-white"
                    }`}
                  >
                    {g === "ALL" ? "Tất Cả" : `Khối ${g}`}
                  </button>
                ))}
              </div>
            </div>

            <span className="text-slate-400 font-mono text-[11px] whitespace-nowrap shrink-0">
              Hiển thị: <strong>{filteredTopics.length}</strong> chuyên đề
            </span>
          </div>

          {/* Grid Chuyên đề dạng Thẻ Nguyên Tố Bảng Tuần Hoàn */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {filteredTopics.map((topic) => (
              <div
                key={topic.id}
                onClick={() => setSelectedTopic(topic)}
                className="p-5 rounded-3xl bg-[#0B1120]/90 border border-slate-800 hover:border-[#00F5D4]/50 transition-all cursor-pointer space-y-3 group shadow-xl relative overflow-hidden"
              >
                {/* Element Symbol Header */}
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono text-slate-400 font-bold">
                    No. {topic.atomicNumber}
                  </span>
                  <span className="text-[10px] font-mono text-[#00F5D4] font-bold">
                    {topic.atomicMass}
                  </span>
                </div>

                <div className="text-center py-2">
                  <div
                    className="text-4xl font-black font-mono tracking-tight group-hover:scale-110 transition-transform"
                    style={{ color: topic.colorAccent || "#00F5D4" }}
                  >
                    {topic.elementSymbol}
                  </div>
                  <div className="text-[10px] font-mono text-slate-400 mt-1 uppercase">
                    Khối {topic.grade} • {topic.textbookSeries}
                  </div>
                </div>

                <div>
                  <h3 className="text-xs font-bold text-white line-clamp-2 leading-tight">
                    {topic.title}
                  </h3>
                  <p className="text-[11px] text-slate-400 line-clamp-2 mt-1">
                    {topic.description}
                  </p>
                </div>

                <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-[10px] font-mono text-slate-400">
                  <span>{topic.lessons.length} bài giảng</span>
                  <span className="text-[#00F5D4] group-hover:underline flex items-center gap-0.5">
                    Xem bài học <ChevronRight className="w-3 h-3" />
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* MODAL XEM CHI TIẾT ĐỀ THI (3 PHẦN THPT 2025 & DANH SÁCH BÀI NỘP)    */}
      {/* ==================================================================== */}
      {selectedExamId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in">
          <div className="max-w-4xl w-full max-h-[90dvh] bg-[#0D1322] border border-slate-700 rounded-3xl flex flex-col shadow-2xl overflow-hidden">
            {/* Modal Header */}
            <div className="p-6 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3 bg-slate-950/60">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-[#00F5D4]/20 text-[#00F5D4] border border-[#00F5D4]/40 whitespace-nowrap">
                    {examDetail?.exam.code}
                  </span>
                  <span className="text-xs font-mono text-slate-400 whitespace-nowrap">
                    Khối {examDetail?.exam.grade} • {examDetail?.exam.durationMinutes} phút
                  </span>
                </div>
                <h3 className="text-lg font-black text-white mt-1">
                  {examDetail?.exam.title || "Chi tiết đề thi"}
                </h3>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {examDetail && (
                  <Link
                    href={`/teacher/questions?examId=${examDetail.exam.id}`}
                    className="px-3 py-1.5 rounded-xl bg-[#8B5CF6]/20 hover:bg-[#8B5CF6]/30 border border-[#8B5CF6]/40 text-purple-200 text-xs font-bold inline-flex items-center gap-1.5 shrink-0 whitespace-nowrap"
                  >
                    <Edit className="w-3.5 h-3.5 shrink-0" />
                    <span>Biên tập câu hỏi</span>
                  </Link>
                )}

                <button
                  type="button"
                  onClick={() =>
                    examDetail &&
                    handleTogglePublish(
                      examDetail.exam.id,
                      examDetail.exam.isPublished,
                      examDetail.exam.questions.length
                    )
                  }
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold font-mono shrink-0 whitespace-nowrap cursor-pointer transition ${
                    examDetail?.exam.isPublished
                      ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/40"
                      : "bg-amber-500/20 text-amber-400 border border-amber-500/40"
                  }`}
                >
                  {examDetail?.exam.isPublished ? "ĐÃ PHÊ DUYỆT" : "CHỜ KIỂM DUYỆT"}
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedExamId(null)}
                  className="p-1.5 rounded-xl hover:bg-slate-800 text-slate-400 hover:text-white shrink-0"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Sub-Tabs: Questions vs Submissions */}
            <div className="flex flex-wrap items-center gap-2 px-6 py-2.5 border-b border-slate-800 bg-[#090E1A] text-xs font-bold">
              <button
                type="button"
                onClick={() => setDetailSubTab("QUESTIONS")}
                className={`px-3.5 py-1.5 rounded-xl transition whitespace-nowrap ${
                  detailSubTab === "QUESTIONS"
                    ? "bg-slate-800 text-[#00F5D4] border border-slate-700"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                Cấu Trúc 3 Phần Đề Thi ({examDetail?.exam.questions.length || 0} câu)
              </button>

              <button
                type="button"
                onClick={() => setDetailSubTab("SUBMISSIONS")}
                className={`px-3.5 py-1.5 rounded-xl transition whitespace-nowrap ${
                  detailSubTab === "SUBMISSIONS"
                    ? "bg-slate-800 text-[#00F5D4] border border-slate-700"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                Danh Sách Bài Nộp Của Học Sinh ({examDetail?.exam.submissions.length || 0})
              </button>
            </div>

            {/* Modal Content Scroll Area */}
            <div className="p-6 overflow-y-auto flex-1 space-y-6">
              {detailLoading ? (
                <div className="py-16 text-center text-slate-400 font-mono text-xs">
                  Đang tải dữ liệu câu hỏi và bài làm...
                </div>
              ) : detailSubTab === "QUESTIONS" ? (
                <div className="space-y-6">
                  {/* Giải thích ma trận THPT 2025 */}
                  <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 text-xs font-mono text-slate-400 flex flex-wrap items-center justify-between gap-2">
                    <span>
                      🎯 Cấu trúc đề chuẩn 2025: Phần I (18 câu trắc nghiệm), Phần II (4 câu Đúng/Sai lũy tiến), Phần III (6 câu trả lời ngắn).
                    </span>
                    <span className="text-[#00F5D4] font-bold shrink-0 whitespace-nowrap">Thang điểm 10.0</span>
                  </div>

                  {examDetail?.exam.questions.map((q) => {
                    const options = q.optionsJson ? JSON.parse(q.optionsJson) : null;
                    const statements = q.statementsJson ? JSON.parse(q.statementsJson) : null;

                    return (
                      <div
                        key={q.id}
                        className="p-5 rounded-2xl bg-slate-950 border border-slate-800 space-y-3 text-xs"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
                          <span className="font-bold text-[#00F5D4]">
                            CÂU {q.orderIndex} — PHẦN {q.partNumber} ({q.type})
                          </span>
                          <span className="text-slate-400 whitespace-nowrap">
                            {COGNITIVE_LEVEL_LABELS[q.cognitiveLevel] || q.cognitiveLevel}
                          </span>
                        </div>

                        {/* Stem */}
                        <div className="text-slate-200 text-sm leading-relaxed font-sans">
                          <ChemFormula content={q.stem} />
                        </div>

                        {/* Multiple Choice Options */}
                        {options && (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 font-mono">
                            {Object.entries(options).map(([optKey, optText]) => (
                              <div
                                key={optKey}
                                className={`p-2.5 rounded-xl border flex items-baseline gap-2 ${
                                  q.correctOption === optKey
                                    ? "bg-emerald-500/15 border-emerald-500/50 text-emerald-300 font-bold"
                                    : "bg-slate-900 border-slate-800 text-slate-300"
                                }`}
                              >
                                <span className="font-bold shrink-0">{optKey}.</span>
                                <div className="min-w-0 flex-1">
                                  <ChemFormula content={String(optText)} />
                                </div>
                              </div>
                            ))}
                          </div>
                        )}

                        {/* True / False Group */}
                        {statements && (
                          <div className="space-y-1.5 pt-1 font-mono">
                            {statements.map((st: { key: string; text: string; isTrue: boolean }) => (
                              <div
                                key={st.key}
                                className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between gap-3"
                              >
                                <div className="min-w-0">
                                  <strong className="text-slate-400 mr-2">{st.key})</strong>
                                  <ChemFormula content={st.text} />
                                </div>
                                <span
                                  className={`px-2 py-0.5 rounded text-[10px] font-bold shrink-0 whitespace-nowrap ${
                                    st.isTrue
                                      ? "bg-emerald-500/20 text-emerald-400"
                                      : "bg-rose-500/20 text-rose-400"
                                  }`}
                                >
                                  {st.isTrue ? "ĐÚNG" : "SAI"}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}

                        {/* Short Answer */}
                        {q.shortAnswerValue !== null && (
                          <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 font-mono text-xs flex flex-wrap items-center gap-3">
                            <span className="text-slate-400">Đáp án chuẩn:</span>
                            <span className="font-bold text-[#F59E0B] text-sm whitespace-nowrap">
                              {q.shortAnswerValue} {q.shortAnswerUnit || ""}
                            </span>
                            <span className="text-slate-500 text-[11px] whitespace-nowrap">
                              (Dung sai: ±{q.shortAnswerTolerance})
                            </span>
                          </div>
                        )}

                        {/* Explanation & Conservation */}
                        {q.explanation && (
                          <div className="pt-2 border-t border-slate-800/80 text-[11px] text-slate-400">
                            <strong className="text-slate-300">Lời giải chi tiết: </strong>
                            <ChemFormula content={q.explanation} />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                /* Submissions Tab */
                <div className="space-y-3">
                  {examDetail?.exam.submissions.length === 0 ? (
                    <p className="text-xs text-slate-500 text-center py-12 font-mono">
                      Chưa có học sinh nào nộp bài cho đề thi này.
                    </p>
                  ) : (
                    <div className="rounded-2xl border border-slate-800 overflow-x-auto">
                      <table className="w-full min-w-[680px] text-left text-xs font-mono">
                        <thead className="bg-slate-950 text-slate-400 border-b border-slate-800">
                          <tr>
                            <th className="py-2.5 px-3 whitespace-nowrap">Học sinh</th>
                            <th className="py-2.5 px-3 whitespace-nowrap">Khối</th>
                            <th className="py-2.5 px-3 whitespace-nowrap">Điểm Phần I</th>
                            <th className="py-2.5 px-3 whitespace-nowrap">Điểm Phần II</th>
                            <th className="py-2.5 px-3 whitespace-nowrap">Điểm Phần III</th>
                            <th className="py-2.5 px-3 font-bold text-white whitespace-nowrap">Tổng Điểm</th>
                            <th className="py-2.5 px-3 text-right whitespace-nowrap">Thời gian nộp</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800/60 font-sans">
                          {examDetail?.exam.submissions.map((sub) => (
                            <tr key={sub.id} className="hover:bg-slate-900/40">
                              <td className="py-3 px-3">
                                <div className="font-bold text-white text-[12px]">
                                  {sub.user.fullName}
                                </div>
                                <div className="text-[10px] text-slate-400 font-mono">
                                  {sub.user.email}
                                </div>
                              </td>
                              <td className="py-3 px-3 font-mono text-[11px] whitespace-nowrap">
                                Khối {sub.user.grade}
                              </td>
                              <td className="py-3 px-3 font-mono text-slate-300 whitespace-nowrap">
                                {sub.part1Score} / 4.5
                              </td>
                              <td className="py-3 px-3 font-mono text-slate-300 whitespace-nowrap">
                                {sub.part2Score} / 4.0
                              </td>
                              <td className="py-3 px-3 font-mono text-slate-300 whitespace-nowrap">
                                {sub.part3Score} / 1.5
                              </td>
                              <td className="py-3 px-3 font-mono text-sm font-black text-[#00F5D4] whitespace-nowrap">
                                {sub.totalScore} đ
                              </td>
                              <td className="py-3 px-3 text-right text-[11px] text-slate-400 font-mono whitespace-nowrap">
                                {new Date(sub.submittedAt).toLocaleString("vi-VN")}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* MODAL TẠO MỚI ĐỀ THI TỪ ADMIN                                        */}
      {/* ==================================================================== */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in">
          <div className="max-w-md w-full max-h-[90dvh] overflow-y-auto bg-[#0D1322] border border-slate-700 rounded-3xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between gap-3 border-b border-slate-800 pb-3">
              <h3 className="text-base font-black text-white">Khởi Tạo Đề Thi Mới</h3>
              <button
                type="button"
                onClick={() => setIsCreateModalOpen(false)}
                className="p-1.5 rounded-xl hover:bg-slate-800 text-slate-400 hover:text-white shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateExamSubmit} className="space-y-3.5 text-xs">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Mã đề thi:</label>
                <input
                  type="text"
                  placeholder="VD: THPT2025-HOA-003"
                  value={createForm.code}
                  onChange={(e) => setCreateForm({ ...createForm, code: e.target.value })}
                  className="h-10 w-full px-3 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono focus:outline-none focus:border-[#00F5D4]"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Tiêu đề đề thi:</label>
                <input
                  type="text"
                  required
                  placeholder="VD: Đề thi Khảo sát Hóa học THPT Quốc gia 2025"
                  value={createForm.title}
                  onChange={(e) => setCreateForm({ ...createForm, title: e.target.value })}
                  className="h-10 w-full px-3 rounded-xl bg-slate-950 border border-slate-700 text-white focus:outline-none focus:border-[#00F5D4]"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Mô tả cấu trúc:</label>
                <textarea
                  rows={2}
                  placeholder="Mô tả ma trận đề thi..."
                  value={createForm.description}
                  onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white focus:outline-none focus:border-[#00F5D4]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Khối lớp:</label>
                  <select
                    value={createForm.grade}
                    onChange={(e) => setCreateForm({ ...createForm, grade: Number(e.target.value) })}
                    className="h-10 w-full px-3 rounded-xl bg-slate-950 border border-slate-700 text-white focus:outline-none focus:border-[#00F5D4]"
                  >
                    <option value={10}>Lớp 10</option>
                    <option value={11}>Lớp 11</option>
                    <option value={12}>Lớp 12</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Thời gian (phút):</label>
                  <input
                    type="number"
                    value={createForm.durationMinutes}
                    onChange={(e) => setCreateForm({ ...createForm, durationMinutes: Number(e.target.value) })}
                    className="h-10 w-full px-3 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono focus:outline-none focus:border-[#00F5D4]"
                  />
                </div>
              </div>

              <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-[11px] text-amber-200 leading-relaxed">
                Đề thi mới sẽ được tạo ở trạng thái <strong>Bản nháp (Chờ duyệt)</strong>. Sau khi tạo, bấm <strong>&quot;Soạn Câu Hỏi Ngay&quot;</strong> để thêm câu hỏi trước khi công khai cho học sinh.
              </div>

              <div className="pt-2 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#00F5D4] hover:brightness-110 text-slate-950 font-black shadow-lg shadow-[#00F5D4]/20 cursor-pointer"
                >
                  Tạo Đề Thi
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* MODAL XEM CHI TIẾT CHUYÊN ĐỀ & BÀI HỌC                              */}
      {/* ==================================================================== */}
      {selectedTopic && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in">
          <div className="max-w-lg w-full max-h-[90dvh] overflow-y-auto bg-[#0D1322] border border-slate-700 rounded-3xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between gap-3 border-b border-slate-800 pb-3">
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className="w-10 h-10 shrink-0 rounded-2xl flex items-center justify-center font-mono font-black text-lg"
                  style={{
                    backgroundColor: `${selectedTopic.colorAccent}20`,
                    color: selectedTopic.colorAccent,
                    border: `1px solid ${selectedTopic.colorAccent}50`,
                  }}
                >
                  {selectedTopic.elementSymbol}
                </div>
                <div className="min-w-0">
                  <h3 className="text-base font-black text-white">{selectedTopic.title}</h3>
                  <p className="text-[11px] font-mono text-slate-400">
                    Khối {selectedTopic.grade} • {selectedTopic.textbookSeries} • {selectedTopic.atomicMass}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedTopic(null)}
                className="p-1.5 rounded-xl hover:bg-slate-800 text-slate-400 hover:text-white shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              {selectedTopic.description}
            </p>

            <div className="space-y-2">
              <div className="text-xs font-mono font-bold text-slate-400 uppercase">
                Danh sách bài giảng ({selectedTopic.lessons.length} bài):
              </div>
              <div className="space-y-2 max-h-60 overflow-y-auto">
                {selectedTopic.lessons.map((lesson, idx) => (
                  <div
                    key={lesson.id}
                    className="p-3 rounded-2xl bg-slate-950 border border-slate-800 text-xs flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-white">
                        Bài {idx + 1}: {lesson.title}
                      </div>
                      <div className="text-[10px] text-slate-400 mt-0.5">
                        {lesson.summary}
                      </div>
                    </div>
                    <span className="text-[10px] font-mono text-slate-500 shrink-0 whitespace-nowrap">
                      {lesson.durationMinutes}p
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-2 border-t border-slate-800 text-right">
              <button
                type="button"
                onClick={() => setSelectedTopic(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-300"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function ExamsManagementPage() {
  return (
    <Suspense fallback={<div className="py-20 text-center text-slate-400 font-mono">Đang tải đề thi &amp; học liệu...</div>}>
      <ExamsManagementContent />
    </Suspense>
  );
}
