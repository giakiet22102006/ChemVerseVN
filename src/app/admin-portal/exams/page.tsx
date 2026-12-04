"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, BookOpen, Edit, FileCheck2, Plus, RefreshCw } from "lucide-react";
import type { CreateExamFormState, ExamDetailData, ExamItem, TopicItem } from "./_components/types";
import { ExamsTableSection } from "./_components/ExamsTableSection";
import { TopicsGridSection } from "./_components/TopicsGridSection";
import { ExamDetailModal } from "./_components/ExamDetailModal";
import { CreateExamModal } from "./_components/CreateExamModal";

const INITIAL_CREATE_FORM: CreateExamFormState = {
  code: "",
  title: "",
  description: "",
  grade: 12,
  textbookSeries: "KNTT",
  durationMinutes: 50,
  isPublished: false,
};

function ExamsManagementContent() {
  const [activeMainTab, setActiveMainTab] = useState<"EXAMS" | "TOPICS">("EXAMS");

  const [exams, setExams] = useState<ExamItem[]>([]);
  const [loadingExams, setLoadingExams] = useState(true);
  const [gradeFilter, setGradeFilter] = useState("ALL");
  const [publishedFilter, setPublishedFilter] = useState("ALL");
  const [examSearch, setExamSearch] = useState("");
  const [actionBanner, setActionBanner] = useState<string | null>(null);
  const [createdDraftExamId, setCreatedDraftExamId] = useState<string | null>(null);

  const [selectedExamId, setSelectedExamId] = useState<string | null>(null);
  const [examDetail, setExamDetail] = useState<ExamDetailData | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailSubTab, setDetailSubTab] = useState<"QUESTIONS" | "SUBMISSIONS">("QUESTIONS");

  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [createForm, setCreateForm] = useState<CreateExamFormState>(INITIAL_CREATE_FORM);

  const [topics, setTopics] = useState<TopicItem[]>([]);
  const [loadingTopics, setLoadingTopics] = useState(false);
  const [topicGradeFilter, setTopicGradeFilter] = useState("ALL");
  const [selectedTopic, setSelectedTopic] = useState<TopicItem | null>(null);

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

  const loadTopics = useCallback(async () => {
    try {
      setLoadingTopics(true);
      const res = await fetch("/api/admin/topics", { cache: "no-store" });
      const json = await res.json();
      if (json.ok) {
        setTopics(json.topics || []);
      }
    } catch {
      setActionBanner("Lỗi kết nối khi tải danh mục chuyên đề.");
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
      setActionBanner("Không thể tải chi tiết đề thi.");
    } finally {
      setDetailLoading(false);
    }
  };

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
        setCreateForm(INITIAL_CREATE_FORM);
        loadExams();
      } else {
        setActionBanner(json.error || "Không thể khởi tạo đề thi.");
      }
    } catch {
      setActionBanner("Lỗi khi khởi tạo đề thi.");
    }
  };

  const filteredTopics =
    topicGradeFilter === "ALL"
      ? topics
      : topics.filter((t) => t.grade === parseInt(topicGradeFilter, 10));

  return (
    <div className="space-y-6 min-w-0">
      <section className="p-6 rounded-3xl bg-[#0B1120]/90 border border-slate-800 flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#8B5CF6]/20 text-[#8B5CF6] border border-[#8B5CF6]/40 whitespace-nowrap">
              HỌC LIỆU &amp; KHẢO THÍ
            </span>
            <span className="text-xs text-slate-400">NGÂN HÀNG ĐỀ THI CHUẨN GDPT 2018</span>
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

      {activeMainTab === "EXAMS" && (
        <ExamsTableSection
          exams={exams}
          loadingExams={loadingExams}
          gradeFilter={gradeFilter}
          setGradeFilter={setGradeFilter}
          publishedFilter={publishedFilter}
          setPublishedFilter={setPublishedFilter}
          examSearch={examSearch}
          setExamSearch={setExamSearch}
          onOpenDetail={handleOpenExamDetail}
          onTogglePublish={handleTogglePublish}
          onDeleteExam={handleDeleteExam}
        />
      )}

      {activeMainTab === "TOPICS" && (
        <TopicsGridSection
          filteredTopics={filteredTopics}
          topicGradeFilter={topicGradeFilter}
          setTopicGradeFilter={setTopicGradeFilter}
          selectedTopic={selectedTopic}
          setSelectedTopic={setSelectedTopic}
        />
      )}

      {selectedExamId && (
        <ExamDetailModal
          examDetail={examDetail}
          detailLoading={detailLoading}
          detailSubTab={detailSubTab}
          setDetailSubTab={setDetailSubTab}
          onTogglePublish={handleTogglePublish}
          onClose={() => setSelectedExamId(null)}
        />
      )}

      {isCreateModalOpen && (
        <CreateExamModal
          createForm={createForm}
          setCreateForm={setCreateForm}
          onSubmit={handleCreateExamSubmit}
          onClose={() => setIsCreateModalOpen(false)}
        />
      )}
    </div>
  );
}

export default function ExamsManagementPage() {
  return (
    <Suspense
      fallback={
        <div className="py-20 text-center text-slate-400 font-mono">
          Đang tải đề thi &amp; học liệu...
        </div>
      }
    >
      <ExamsManagementContent />
    </Suspense>
  );
}
