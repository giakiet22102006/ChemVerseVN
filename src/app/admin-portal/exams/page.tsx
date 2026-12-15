"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, BookOpen, Edit, FileCheck2, Info, Plus, RefreshCw, X } from "lucide-react";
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
      <section className="surface-card rounded-3xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0 space-y-1">
          <h1 className="font-display text-2xl font-bold text-ink">
            Quản trị ngân hàng đề thi và học liệu Hóa học
          </h1>
          <p className="text-sm text-ink-secondary">
            Kiểm duyệt đề thi chuẩn cấu trúc THPT 2025 và quản lý danh mục chuyên đề GDPT 2018
            theo danh pháp IUPAC.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {activeMainTab === "EXAMS" && (
            <button
              type="button"
              onClick={() => setIsCreateModalOpen(true)}
              className="btn-primary text-sm"
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span>Khởi tạo đề thi mới</span>
            </button>
          )}

          <button
            type="button"
            onClick={activeMainTab === "EXAMS" ? loadExams : loadTopics}
            className="btn-secondary text-sm shrink-0"
            title="Làm mới"
          >
            <RefreshCw
              className={`w-4 h-4 text-accent ${
                loadingExams || loadingTopics ? "animate-spin" : ""
              }`}
            />
            <span>Làm mới</span>
          </button>
        </div>
      </section>

      {actionBanner && (
        <div
          role="status"
          className="p-3.5 rounded-xl bg-accent-soft border border-accent/25 text-sm text-accent-ink font-medium flex flex-wrap items-center justify-between gap-3"
        >
          <div className="flex flex-wrap items-center gap-2.5">
            <Info className="w-4 h-4 shrink-0" />
            <span>{actionBanner}</span>
            {createdDraftExamId && (
              <Link
                href={`/teacher/questions?examId=${createdDraftExamId}`}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-accent text-white font-semibold text-xs whitespace-nowrap hover:bg-accent-hover transition-colors"
              >
                <Edit className="w-3.5 h-3.5 shrink-0" />
                <span>Soạn câu hỏi ngay</span>
                <ArrowRight className="w-3.5 h-3.5 shrink-0" />
              </Link>
            )}
          </div>
          <button
            type="button"
            onClick={() => {
              setActionBanner(null);
              setCreatedDraftExamId(null);
            }}
            aria-label="Đóng thông báo"
            className="p-1 rounded-lg hover:bg-surface/60 shrink-0 cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <div
        role="tablist"
        aria-label="Chuyển đổi mục quản trị đề thi và chuyên đề"
        className="grid grid-cols-1 sm:inline-flex w-full sm:w-auto gap-1 p-1 rounded-xl bg-subtle border border-line text-sm font-medium"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeMainTab === "EXAMS"}
          onClick={() => setActiveMainTab("EXAMS")}
          className={`h-10 flex items-center justify-center sm:justify-start gap-2 px-4 rounded-lg transition-colors min-w-0 cursor-pointer tabular-nums ${
            activeMainTab === "EXAMS"
              ? "bg-surface text-accent-ink border border-line shadow-sm font-semibold"
              : "text-ink-secondary hover:text-ink"
          }`}
        >
          <FileCheck2 className="w-4 h-4 shrink-0" />
          <span className="truncate">Ngân hàng đề thi THPT 2025 ({exams.length})</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeMainTab === "TOPICS"}
          onClick={() => setActiveMainTab("TOPICS")}
          className={`h-10 flex items-center justify-center sm:justify-start gap-2 px-4 rounded-lg transition-colors min-w-0 cursor-pointer tabular-nums ${
            activeMainTab === "TOPICS"
              ? "bg-surface text-accent-ink border border-line shadow-sm font-semibold"
              : "text-ink-secondary hover:text-ink"
          }`}
        >
          <BookOpen className="w-4 h-4 shrink-0" />
          <span className="truncate">Chương trình &amp; chuyên đề GDPT 2018 ({topics.length})</span>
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
        <div className="py-20 text-center text-sm text-ink-muted">
          Đang tải đề thi và học liệu...
        </div>
      }
    >
      <ExamsManagementContent />
    </Suspense>
  );
}
