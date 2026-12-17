"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  Layers,
  Loader2,
  Plus,
  RefreshCw,
  Search,
} from "lucide-react";
import { TopicFormModal } from "./TopicFormModal";
import { LessonEditorModal } from "./LessonEditorModal";
import { TopicListSidebar } from "./TopicListSidebar";
import {
  DeleteConfirmDialog,
  TopicDetailPanel,
  type DeleteTarget,
} from "./TopicDetailPanel";
import type { LessonFullItem, TopicWithLessons } from "./types";

export function CurriculumWorkspace() {
  const [topics, setTopics] = useState<TopicWithLessons[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedTopicId, setSelectedTopicId] = useState<string | null>(null);
  const [gradeFilter, setGradeFilter] = useState("ALL");
  const [seriesFilter, setSeriesFilter] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [banner, setBanner] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

  const [topicModalOpen, setTopicModalOpen] = useState(false);
  const [editingTopic, setEditingTopic] = useState<TopicWithLessons | null>(null);

  const [lessonModalOpen, setLessonModalOpen] = useState(false);
  const [editingLesson, setEditingLesson] = useState<LessonFullItem | null>(null);
  const [loadingLessonId, setLoadingLessonId] = useState<string | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadTopics = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/admin/topics", { cache: "no-store" });
      const json = await res.json();
      if (json.ok && Array.isArray(json.topics)) {
        setTopics(json.topics);
        setSelectedTopicId((prev) =>
          prev && json.topics.some((t: TopicWithLessons) => t.id === prev)
            ? prev
            : json.topics[0]?.id ?? null
        );
      } else {
        setBanner({ kind: "err", text: json.error || "Không thể tải danh mục chuyên đề." });
      }
    } catch {
      setBanner({ kind: "err", text: "Lỗi kết nối máy chủ khi tải dữ liệu học liệu." });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTopics();
  }, [loadTopics]);

  const filteredTopics = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return topics.filter((t) => {
      if (gradeFilter !== "ALL" && String(t.grade) !== gradeFilter) return false;
      if (seriesFilter !== "ALL" && t.textbookSeries !== seriesFilter) return false;
      if (!q) return true;
      return (
        t.title.toLowerCase().includes(q) ||
        t.code.toLowerCase().includes(q) ||
        t.lessons.some((l) => l.title.toLowerCase().includes(q))
      );
    });
  }, [topics, gradeFilter, seriesFilter, searchQuery]);

  const selectedTopic = useMemo(
    () => filteredTopics.find((t) => t.id === selectedTopicId) ?? filteredTopics[0] ?? null,
    [filteredTopics, selectedTopicId]
  );

  const totalLessons = useMemo(
    () => topics.reduce((acc, t) => acc + t.lessons.length, 0),
    [topics]
  );

  const handleOpenEditLesson = async (lessonId: string) => {
    try {
      setLoadingLessonId(lessonId);
      setBanner(null);
      const res = await fetch(`/api/admin/lessons/${lessonId}`, { cache: "no-store" });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setBanner({ kind: "err", text: json.error || "Không thể tải nội dung bài giảng." });
        return;
      }
      setEditingLesson(json.lesson);
      setLessonModalOpen(true);
    } catch {
      setBanner({ kind: "err", text: "Lỗi kết nối khi mở bài giảng." });
    } finally {
      setLoadingLessonId(null);
    }
  };

  const handleRequestDeleteTopic = async (topic: TopicWithLessons) => {
    let lessonCount = topic.lessons.length;
    let questionCount = topic._count.questions;
    try {
      const res = await fetch(`/api/admin/topics/${topic.id}`, { cache: "no-store" });
      const json = await res.json();
      if (json.ok && json.topic?._count) {
        lessonCount = json.topic._count.lessons ?? lessonCount;
        questionCount = json.topic._count.questions ?? questionCount;
      }
    } catch {
      // fallback to local counts
    }
    setDeleteTarget({
      type: "TOPIC",
      id: topic.id,
      title: `${topic.code} — ${topic.title}`,
      lessonCount,
      questionCount,
    });
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setBanner(null);
    try {
      const endpoint =
        deleteTarget.type === "TOPIC"
          ? `/api/admin/topics/${deleteTarget.id}`
          : `/api/admin/lessons/${deleteTarget.id}`;
      const res = await fetch(endpoint, { method: "DELETE" });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setBanner({ kind: "err", text: json.error || "Không thể xóa mục đã chọn." });
      } else {
        setBanner({ kind: "ok", text: json.message || "Đã xóa thành công." });
        setDeleteTarget(null);
        await loadTopics();
      }
    } catch {
      setBanner({ kind: "err", text: "Lỗi kết nối khi thực hiện xóa." });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <section className="surface-card p-6 flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-accent-soft text-accent-ink">
            <Layers className="w-3.5 h-3.5" />
            <span>Admin Curriculum CMS · GDPT 2018</span>
          </div>
          <h1 className="font-display text-2xl font-bold text-ink">
            Quản trị Học liệu, Chuyên đề &amp; Bài giảng
          </h1>
          <p className="text-sm text-ink-secondary">
            Biên tập toàn bộ chuyên đề Hóa học THPT, bảng đối chiếu IUPAC và bài giảng KaTeX/mhchem
            với xem trước thời gian thực.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="px-3.5 py-2 rounded-xl bg-subtle border border-line text-xs tabular-nums">
            <span className="text-ink-muted">Tổng: </span>
            <strong className="text-ink font-semibold">{topics.length} chuyên đề</strong>
            <span className="text-ink-muted"> · </span>
            <strong className="text-ink font-semibold">{totalLessons} bài giảng</strong>
          </div>
          <button
            type="button"
            onClick={() => {
              setEditingTopic(null);
              setTopicModalOpen(true);
            }}
            className="btn-primary text-sm"
          >
            <Plus className="w-4 h-4" />
            <span>Tạo chuyên đề</span>
          </button>
          <button
            type="button"
            disabled={topics.length === 0}
            onClick={() => {
              setEditingLesson(null);
              setLessonModalOpen(true);
            }}
            className="btn-secondary text-sm"
          >
            <BookOpen className="w-4 h-4 text-accent" />
            <span>Tạo bài giảng</span>
          </button>
        </div>
      </section>

      {banner && (
        <div
          className={`p-3.5 rounded-2xl border text-sm font-medium flex items-center justify-between gap-2 ${
            banner.kind === "ok"
              ? "bg-success-soft border-success/30 text-success-ink"
              : "bg-phenol-soft border-phenol/30 text-phenol-ink"
          }`}
        >
          <span>{banner.text}</span>
          <button
            type="button"
            onClick={() => setBanner(null)}
            className="text-xs underline cursor-pointer shrink-0"
          >
            Ẩn
          </button>
        </div>
      )}

      <section className="surface-card p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-subtle border border-line text-xs font-medium">
            {["ALL", "10", "11", "12"].map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setGradeFilter(g)}
                className={`px-2.5 py-1.5 rounded-lg cursor-pointer transition-colors ${
                  gradeFilter === g
                    ? "bg-surface text-accent-ink border border-line shadow-sm font-semibold"
                    : "text-ink-secondary hover:text-ink"
                }`}
              >
                {g === "ALL" ? "Mọi khối" : `Khối ${g}`}
              </button>
            ))}
          </div>

          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-subtle border border-line text-xs font-medium">
            {["ALL", "KNTT", "CTST", "CD"].map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setSeriesFilter(s)}
                className={`px-2.5 py-1.5 rounded-lg cursor-pointer transition-colors ${
                  seriesFilter === s
                    ? "bg-surface text-accent-ink border border-line shadow-sm font-semibold"
                    : "text-ink-secondary hover:text-ink"
                }`}
              >
                {s === "ALL" ? "Mọi bộ sách" : s}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2 flex-1 sm:flex-initial">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm mã, tên chuyên đề, bài giảng..."
              className="w-full h-9 pl-9 pr-3 rounded-xl bg-canvas border border-line-strong text-xs text-ink focus:border-accent focus:outline-none"
            />
          </div>
          <button
            type="button"
            onClick={loadTopics}
            aria-label="Làm mới danh sách"
            className="h-9 px-3 rounded-xl bg-surface hover:bg-subtle border border-line-strong text-ink-secondary hover:text-ink cursor-pointer transition-colors"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>
      </section>

      {loading ? (
        <div className="surface-card p-12 flex items-center justify-center gap-2 text-sm text-ink-secondary">
          <Loader2 className="w-4 h-4 animate-spin text-accent" />
          <span>Đang tải danh mục học liệu...</span>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5">
            <TopicListSidebar
              topics={filteredTopics}
              selectedTopicId={selectedTopic?.id ?? null}
              onSelect={setSelectedTopicId}
              onEdit={(topic) => {
                setEditingTopic(topic);
                setTopicModalOpen(true);
              }}
              onDelete={(topic) => void handleRequestDeleteTopic(topic)}
            />
          </div>

          <div className="lg:col-span-7">
            <TopicDetailPanel
              selectedTopic={selectedTopic}
              loadingLessonId={loadingLessonId}
              onAddLesson={() => {
                setEditingLesson(null);
                setLessonModalOpen(true);
              }}
              onEditLesson={(id) => void handleOpenEditLesson(id)}
              onDeleteLesson={setDeleteTarget}
            />
          </div>
        </div>
      )}

      {topicModalOpen && (
        <TopicFormModal
          initialTopic={editingTopic}
          onClose={() => setTopicModalOpen(false)}
          onSaved={async (saved) => {
            setTopicModalOpen(false);
            setBanner({
              kind: "ok",
              text: editingTopic
                ? `Đã cập nhật chuyên đề ${saved.code}.`
                : `Đã tạo chuyên đề mới ${saved.code}.`,
            });
            await loadTopics();
            setSelectedTopicId(saved.id);
          }}
        />
      )}

      {lessonModalOpen && (
        <LessonEditorModal
          topics={topics}
          defaultTopicId={selectedTopic?.id ?? topics[0]?.id ?? ""}
          initialLesson={editingLesson}
          onClose={() => setLessonModalOpen(false)}
          onSaved={async (saved) => {
            setLessonModalOpen(false);
            setBanner({
              kind: "ok",
              text: editingLesson
                ? `Đã cập nhật bài giảng "${saved.title}".`
                : `Đã tạo bài giảng mới "${saved.title}".`,
            });
            await loadTopics();
            setSelectedTopicId(saved.topicId);
          }}
        />
      )}

      {deleteTarget && (
        <DeleteConfirmDialog
          target={deleteTarget}
          deleting={deleting}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={() => void handleConfirmDelete()}
        />
      )}
    </div>
  );
}
