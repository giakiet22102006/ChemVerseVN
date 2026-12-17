"use client";

import React, { useState } from "react";
import { Atom, BookOpen, Eye, FlaskConical, Lightbulb, Loader2, Save, X } from "lucide-react";
import { ChemFormula } from "@/components/chem/ChemFormula";
import { LessonStructuredFields } from "./LessonStructuredFields";
import {
  parseConservationTips,
  parseIupacGlossary,
  parseKeyEquations,
  previewSlugify,
  type LessonFullItem,
  type LessonGlossaryItem,
  type TopicWithLessons,
} from "./types";

interface LessonLivePreviewPaneProps {
  selectedTopic: TopicWithLessons | undefined;
  title: string;
  summary: string;
  contentMarkdown: string;
  equations: string[];
  glossary: Array<{ old: string; iupac: string; pronunciation?: string }>;
  tips: string[];
}

function LessonLivePreviewPane({
  selectedTopic,
  title,
  summary,
  contentMarkdown,
  equations,
  glossary,
  tips,
}: LessonLivePreviewPaneProps) {
  return (
    <div className="p-5 overflow-y-auto bg-canvas/70 space-y-5">
      <div className="flex items-center justify-between gap-2 pb-3 border-b border-line">
        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-accent-soft text-accent-ink text-xs font-semibold">
          <Eye className="w-3.5 h-3.5" />
          <span>Xem trước trực tiếp (KaTeX + mhchem)</span>
        </div>
        {selectedTopic && (
          <span className="text-xs font-code text-ink-muted">
            {selectedTopic.code} · Khối {selectedTopic.grade} · {selectedTopic.textbookSeries}
          </span>
        )}
      </div>

      <div className="space-y-1.5">
        <h3 className="font-display text-xl font-bold text-ink">
          {title.trim() || "Tiêu đề bài giảng sẽ hiển thị tại đây"}
        </h3>
        {summary.trim() && <p className="text-sm text-ink-secondary">{summary}</p>}
      </div>

      {glossary.length > 0 && (
        <div className="space-y-2">
          <div className="text-xs font-semibold text-ink flex items-center gap-1.5">
            <Atom className="w-3.5 h-3.5 text-accent" />
            <span>Bảng đối chiếu IUPAC ({glossary.length})</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {glossary.map((g, i) => (
              <div key={i} className="p-2.5 rounded-xl bg-surface border border-line text-xs">
                <div className="text-ink-muted line-through">{g.old || "—"}</div>
                <div className="font-semibold text-copper-ink">{g.iupac || "—"}</div>
                {g.pronunciation && (
                  <div className="font-code text-ink-secondary">{g.pronunciation}</div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {equations.length > 0 && (
        <div className="space-y-2">
          <div className="text-xs font-semibold text-ink flex items-center gap-1.5">
            <FlaskConical className="w-3.5 h-3.5 text-copper" />
            <span>Phương trình trọng tâm ({equations.length})</span>
          </div>
          <div className="space-y-2">
            {equations.map((eq, i) => (
              <div
                key={i}
                className="p-3 rounded-xl bg-surface border border-line text-sm text-ink overflow-x-auto"
              >
                <ChemFormula content={eq.startsWith("$") ? eq : `$${eq}$`} />
              </div>
            ))}
          </div>
        </div>
      )}

      {tips.length > 0 && (
        <div className="space-y-2">
          <div className="text-xs font-semibold text-ink flex items-center gap-1.5">
            <Lightbulb className="w-3.5 h-3.5 text-warning" />
            <span>Mẹo giải nhanh Bảo toàn ({tips.length})</span>
          </div>
          <div className="space-y-2">
            {tips.map((tip, i) => (
              <div
                key={i}
                className="p-3 rounded-xl bg-warning-soft border border-warning/30 text-sm text-ink leading-relaxed overflow-x-auto"
              >
                <ChemFormula content={tip} />
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="space-y-2">
        <div className="text-xs font-semibold text-ink flex items-center gap-1.5">
          <BookOpen className="w-3.5 h-3.5 text-success" />
          <span>Nội dung lý thuyết chi tiết</span>
        </div>
        <div className="p-4 rounded-2xl bg-surface border border-line text-sm text-ink leading-relaxed overflow-x-auto break-words">
          <ChemFormula content={contentMarkdown || "_Chưa có nội dung._"} />
        </div>
      </div>
    </div>
  );
}

const DEFAULT_LESSON_MARKDOWN =
  "### 1. Trọng tâm kiến thức\nNhập lý thuyết và công thức hóa học như $\\ce{H2SO4}$ hoặc phương trình:\n$$\\ce{Fe + 2HCl -> FeCl2 + H2 ^}$$";

function buildInitialLessonMeta(
  initialLesson: LessonFullItem | null,
  defaultTopicId: string
) {
  return {
    topicId: initialLesson?.topicId ?? defaultTopicId,
    title: initialLesson?.title ?? "",
    slug: initialLesson?.slug ?? "",
    summary: initialLesson?.summary ?? "",
    durationMinutes: initialLesson?.durationMinutes ?? 45,
    orderIndex: initialLesson?.orderIndex ?? 1,
    contentMarkdown: initialLesson?.contentMarkdown ?? DEFAULT_LESSON_MARKDOWN,
  };
}

interface LessonEditorModalProps {
  topics: TopicWithLessons[];
  defaultTopicId: string;
  initialLesson: LessonFullItem | null;
  onClose: () => void;
  onSaved: (lesson: LessonFullItem) => void;
}

export function LessonEditorModal({
  topics,
  defaultTopicId,
  initialLesson,
  onClose,
  onSaved,
}: LessonEditorModalProps) {
  const isEditing = Boolean(initialLesson);
  const [meta, setMeta] = useState(() => buildInitialLessonMeta(initialLesson, defaultTopicId));
  const [keyEquations, setKeyEquations] = useState<string[]>(() =>
    parseKeyEquations(initialLesson?.keyEquationsJson)
  );
  const [iupacGlossary, setIupacGlossary] = useState<LessonGlossaryItem[]>(() =>
    parseIupacGlossary(initialLesson?.iupacGlossaryJson)
  );
  const [conservationTips, setConservationTips] = useState<string[]>(() =>
    parseConservationTips(initialLesson?.conservationTipsJson)
  );
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const selectedTopic = topics.find((t) => t.id === meta.topicId);
  const cleanEquations = keyEquations.map((eq) => eq.trim()).filter(Boolean);
  const cleanGlossary = iupacGlossary
    .map((g) => ({
      old: g.old.trim(),
      iupac: g.iupac.trim(),
      ...(g.pronunciation.trim() ? { pronunciation: g.pronunciation.trim() } : {}),
    }))
    .filter((g) => g.old || g.iupac);
  const cleanTips = conservationTips.map((t) => t.trim()).filter(Boolean);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg(null);

    const payload = {
      topicId: meta.topicId,
      title: meta.title.trim(),
      ...(meta.slug.trim() ? { slug: meta.slug.trim() } : {}),
      summary: meta.summary.trim(),
      durationMinutes: meta.durationMinutes,
      orderIndex: meta.orderIndex,
      contentMarkdown: meta.contentMarkdown.trim(),
      keyEquationsJson: JSON.stringify(cleanEquations),
      iupacGlossaryJson: JSON.stringify(cleanGlossary),
      conservationTipsJson: JSON.stringify(cleanTips),
    };

    try {
      const endpoint = isEditing ? `/api/admin/lessons/${initialLesson!.id}` : "/api/admin/lessons";
      const res = await fetch(endpoint, {
        method: isEditing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setErrorMsg(json.error || "Không thể lưu bài giảng. Vui lòng kiểm tra lại dữ liệu.");
        return;
      }
      onSaved(json.lesson);
    } catch {
      setErrorMsg("Lỗi kết nối máy chủ khi lưu bài giảng.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-ink/40">
      <div
        role="dialog"
        aria-modal="true"
        className="w-full max-w-6xl h-[92dvh] flex flex-col bg-surface border border-line rounded-3xl shadow-sm overflow-hidden"
      >
        <div className="px-6 py-4 border-b border-line flex items-center justify-between gap-3 shrink-0">
          <div>
            <h2 className="font-display text-lg font-bold text-ink">
              {isEditing ? "Biên tập bài giảng (Live KaTeX Preview)" : "Tạo bài giảng Hóa học mới"}
            </h2>
            <p className="text-xs text-ink-muted">
              Cột trái soạn thảo Markdown + danh pháp IUPAC + phương trình; cột phải hiển thị KaTeX
              &amp; <code className="font-code text-accent-ink">\ce{"{...}"}</code> theo thời gian
              thực.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng trình biên tập"
            className="p-2 rounded-xl hover:bg-subtle text-ink-muted hover:text-ink cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {errorMsg && (
          <div className="mx-6 mt-3 p-3 rounded-xl bg-phenol-soft border border-phenol/30 text-xs text-phenol-ink font-medium shrink-0">
            {errorMsg}
          </div>
        )}

        <form
          id="lesson-editor-form"
          onSubmit={handleSubmit}
          className="flex-1 grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-line overflow-hidden"
        >
          <div className="p-5 overflow-y-auto space-y-4 text-sm">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1 sm:col-span-2">
                <label className="text-xs font-semibold text-ink block">Chuyên đề *</label>
                <select
                  required
                  value={meta.topicId}
                  onChange={(e) => setMeta((m) => ({ ...m, topicId: e.target.value }))}
                  className="w-full h-10 px-3 rounded-xl bg-canvas border border-line-strong text-sm text-ink focus:border-accent focus:outline-none"
                >
                  {topics.map((t) => (
                    <option key={t.id} value={t.id}>
                      Lớp {t.grade} · {t.code} — {t.title}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1 sm:col-span-2">
                <label className="text-xs font-semibold text-ink block">Tiêu đề bài giảng *</label>
                <input
                  type="text"
                  required
                  value={meta.title}
                  onChange={(e) => setMeta((m) => ({ ...m, title: e.target.value }))}
                  placeholder="Bài 1: Ester — Danh pháp IUPAC & Phản ứng thủy phân"
                  className="w-full h-10 px-3 rounded-xl bg-canvas border border-line-strong text-sm text-ink focus:border-accent focus:outline-none"
                />
              </div>

              <div className="space-y-1 sm:col-span-2">
                <label className="text-xs font-semibold text-ink block">
                  Slug URL (để trống sẽ tự sinh ASCII kebab-case)
                </label>
                <input
                  type="text"
                  value={meta.slug}
                  onChange={(e) => setMeta((m) => ({ ...m, slug: e.target.value }))}
                  placeholder={previewSlugify(meta.title) || "tu-dong-sinh-tu-tieu-de"}
                  className="w-full h-10 px-3 rounded-xl bg-canvas border border-line-strong text-xs font-code text-ink focus:border-accent focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-ink block">Thời lượng (phút)</label>
                <input
                  type="number"
                  min={1}
                  max={300}
                  value={meta.durationMinutes}
                  onChange={(e) =>
                    setMeta((m) => ({ ...m, durationMinutes: Number(e.target.value) }))
                  }
                  className="w-full h-10 px-3 rounded-xl bg-canvas border border-line-strong text-sm tabular-nums text-ink focus:border-accent focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-ink block">Thứ tự bài</label>
                <input
                  type="number"
                  min={0}
                  max={1000}
                  value={meta.orderIndex}
                  onChange={(e) => setMeta((m) => ({ ...m, orderIndex: Number(e.target.value) }))}
                  className="w-full h-10 px-3 rounded-xl bg-canvas border border-line-strong text-sm tabular-nums text-ink focus:border-accent focus:outline-none"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-ink block">Tóm tắt ngắn</label>
              <input
                type="text"
                value={meta.summary}
                onChange={(e) => setMeta((m) => ({ ...m, summary: e.target.value }))}
                placeholder="Tóm tắt mục tiêu và kiến thức cốt lõi của bài học..."
                className="w-full h-10 px-3 rounded-xl bg-canvas border border-line-strong text-sm text-ink focus:border-accent focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-ink block">
                Nội dung Markdown + KaTeX (
                <code className="font-code text-accent-ink">\ce{"{...}"}</code>) *
              </label>
              <textarea
                required
                rows={10}
                value={meta.contentMarkdown}
                onChange={(e) => setMeta((m) => ({ ...m, contentMarkdown: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl bg-canvas border border-line-strong text-xs font-code text-ink leading-relaxed focus:border-accent focus:outline-none"
              />
            </div>

            <LessonStructuredFields
              keyEquations={keyEquations}
              setKeyEquations={setKeyEquations}
              iupacGlossary={iupacGlossary}
              setIupacGlossary={setIupacGlossary}
              conservationTips={conservationTips}
              setConservationTips={setConservationTips}
            />
          </div>

          <LessonLivePreviewPane
            selectedTopic={selectedTopic}
            title={meta.title}
            summary={meta.summary}
            contentMarkdown={meta.contentMarkdown}
            equations={cleanEquations}
            glossary={cleanGlossary}
            tips={cleanTips}
          />
        </form>

        <div className="px-6 py-3.5 border-t border-line bg-surface flex items-center justify-end gap-2 shrink-0">
          <button type="button" onClick={onClose} className="btn-secondary text-sm">
            Đóng
          </button>
          <button
            type="submit"
            form="lesson-editor-form"
            disabled={submitting || !meta.topicId}
            className="btn-primary text-sm"
          >
            {submitting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            <span>{isEditing ? "Lưu bài giảng" : "Tạo bài giảng"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
