import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import {
  ArrowLeft,
  Atom,
  BookOpen,
  CheckCircle2,
  Clock,
  ExternalLink,
  FlaskConical,
  Lightbulb,
  Pencil,
  Plus,
  Save,
  Sparkles,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getServerActiveSession } from "@/lib/session-guard";
import { getPortalHomeByRole } from "@/lib/auth";
import { resolveThemeAccent } from "@/lib/theme-accents";
import { ChemFormula } from "@/components/chem/ChemFormula";

export const dynamic = "force-dynamic";

interface ParsedIupacItem {
  symbol?: string;
  old?: string;
  oldName?: string;
  iupac?: string;
  iupacName?: string;
  pronunciation?: string;
}

function safeParseArray<T>(raw: string | null | undefined): T[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

interface LessonDetailItem {
  id: string;
  slug: string;
  title: string;
  summary: string;
  durationMinutes: number;
  contentMarkdown: string;
  topicCode: string;
  topicGrade: number;
  topicSeries: string;
}

type ConservationTipItem = string | { title?: string; tip?: string; text?: string };

function LessonDetailPanel({
  selectedLesson,
  canEdit,
  editMode,
  selectedGrade,
  selectedSeries,
  iupacGlossary,
  keyEquations,
  conservationTips,
  editToggleHref,
  updateLessonAction,
}: {
  selectedLesson: LessonDetailItem;
  canEdit: boolean;
  editMode: boolean;
  selectedGrade: number;
  selectedSeries: string;
  iupacGlossary: ParsedIupacItem[];
  keyEquations: string[];
  conservationTips: ConservationTipItem[];
  editToggleHref: string;
  updateLessonAction: (formData: FormData) => Promise<void>;
}) {
  return (
    <div className="surface-card p-6 sm:p-7 space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-line">
        <div className="space-y-1">
          <div className="text-xs font-code text-accent-ink font-semibold tabular-nums">
            {selectedLesson.topicCode} · Khối {selectedLesson.topicGrade} ·{" "}
            {selectedLesson.topicSeries}
          </div>
          <h2 className="font-display text-xl font-bold text-ink">
            {selectedLesson.title}
          </h2>
          <p className="text-sm text-ink-secondary">{selectedLesson.summary}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canEdit && (
            <Link
              href={editToggleHref}
              className={`h-10 px-3.5 rounded-xl text-sm font-semibold inline-flex items-center gap-1.5 border transition-colors ${
                editMode
                  ? "bg-subtle text-ink-secondary border-line-strong hover:text-ink"
                  : "bg-accent-soft text-accent-ink border-accent/30 hover:bg-accent/15"
              }`}
            >
              <Pencil className="w-4 h-4 shrink-0" />
              <span>{editMode ? "Đóng trình sửa" : "Chỉnh sửa bài giảng"}</span>
            </Link>
          )}
          <Link
            href={`/student/learn/${selectedLesson.slug}`}
            target="_blank"
            className="btn-secondary !min-h-10 !py-2 !px-3.5 text-sm"
          >
            <span>Góc học sinh</span>
            <ExternalLink className="w-4 h-4 text-accent shrink-0" />
          </Link>
        </div>
      </div>

      {canEdit && editMode && (
        <form
          action={updateLessonAction}
          className="p-5 rounded-2xl bg-subtle border border-line space-y-4 text-sm"
        >
          <input type="hidden" name="lessonId" value={selectedLesson.id} />
          <input
            type="hidden"
            name="returnGrade"
            value={selectedGrade ? String(selectedGrade) : ""}
          />
          <input type="hidden" name="returnSeries" value={selectedSeries} />

          <div className="font-semibold text-accent-ink flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 shrink-0" />
            <span>Cập nhật nội dung bài giảng</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div className="sm:col-span-3 space-y-1.5">
              <label className="text-ink font-medium block">Tiêu đề bài</label>
              <input
                type="text"
                name="title"
                required
                defaultValue={selectedLesson.title}
                className="w-full h-10 px-3 rounded-xl bg-surface border border-line-strong text-sm text-ink focus:border-accent focus:outline-none transition-colors"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-ink font-medium block">Thời lượng (phút)</label>
              <input
                type="number"
                name="durationMinutes"
                min={5}
                max={240}
                defaultValue={selectedLesson.durationMinutes}
                className="w-full h-10 px-3 rounded-xl bg-surface border border-line-strong text-sm text-ink tabular-nums focus:border-accent focus:outline-none transition-colors"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-ink font-medium block">Tóm tắt</label>
            <input
              type="text"
              name="summary"
              defaultValue={selectedLesson.summary}
              className="w-full h-10 px-3 rounded-xl bg-surface border border-line-strong text-sm text-ink focus:border-accent focus:outline-none transition-colors"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-ink font-medium block">
              Nội dung Markdown + KaTeX (<code className="text-xs text-accent-ink">\ce{"{...}"}</code>)
            </label>
            <textarea
              name="contentMarkdown"
              rows={8}
              defaultValue={selectedLesson.contentMarkdown}
              className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-line-strong text-sm text-ink font-code focus:border-accent focus:outline-none transition-colors"
            />
          </div>

          <div className="flex justify-end">
            <button type="submit" className="btn-primary">
              <Save className="w-4 h-4" />
              <span>Lưu thay đổi</span>
            </button>
          </div>
        </form>
      )}

      {/* 1. IUPAC Glossary Preview */}
      {iupacGlossary.length > 0 && (
        <div className="space-y-3">
          <h3 className="font-display text-base font-bold text-ink flex items-center gap-2">
            <Atom className="w-4 h-4 text-accent shrink-0" />
            <span>Bảng tra cứu danh pháp IUPAC chuẩn 2018</span>
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            {iupacGlossary.map((item, idx) => (
              <div
                key={idx}
                className="p-3.5 rounded-xl bg-subtle/60 border border-line space-y-1"
              >
                <div className="text-ink-muted text-xs">
                  Tên cũ: <span className="line-through">{item.old || item.oldName}</span>
                </div>
                <div className="font-semibold text-copper-ink">
                  IUPAC: {item.iupac || item.iupacName}
                </div>
                {item.pronunciation && (
                  <div className="text-xs font-code text-ink-secondary">
                    Phát âm: {item.pronunciation}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 2. Key Equations Preview */}
      {keyEquations.length > 0 && (
        <div className="space-y-3">
          <h3 className="font-display text-base font-bold text-ink flex items-center gap-2">
            <FlaskConical className="w-4 h-4 text-copper shrink-0" />
            <span>Phương trình hóa học trọng tâm</span>
          </h3>
          <div className="space-y-2">
            {keyEquations.map((eq, idx) => (
              <div
                key={idx}
                className="p-3.5 rounded-xl bg-canvas border border-line text-sm text-ink overflow-x-auto max-w-full break-words"
              >
                <ChemFormula content={eq.startsWith("$") ? eq : `$${eq}$`} />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 3. Conservation Tips Preview */}
      {conservationTips.length > 0 && (
        <div className="space-y-3">
          <h3 className="font-display text-base font-bold text-ink flex items-center gap-2">
            <Lightbulb className="w-4 h-4 text-warning shrink-0" />
            <span>Kỹ thuật giải nhanh theo định luật Bảo toàn</span>
          </h3>
          <div className="space-y-2">
            {conservationTips.map((tip, idx) => {
              const text =
                typeof tip === "string"
                  ? tip
                  : tip.tip || tip.text || tip.title || "";
              return (
                <div
                  key={idx}
                  className="p-3.5 rounded-xl bg-warning-soft border border-warning/30 text-sm text-ink leading-relaxed overflow-x-auto max-w-full break-words"
                >
                  <ChemFormula content={text} />
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 4. Full Lesson Theory Content Preview */}
      <div className="space-y-3 pt-4 border-t border-line">
        <h3 className="font-display text-base font-bold text-ink flex items-center gap-2">
          <BookOpen className="w-4 h-4 text-success shrink-0" />
          <span>Nội dung lý thuyết chi tiết</span>
        </h3>
        <div className="p-5 rounded-2xl bg-canvas border border-line text-sm sm:text-base text-ink leading-relaxed overflow-x-auto max-w-full break-words">
          <ChemFormula content={selectedLesson.contentMarkdown} />
        </div>
      </div>
    </div>
  );
}

function parseLessonFilters(sp: {
  grade?: string;
  series?: string;
  edit?: string;
}) {
  const selectedGrade = ["10", "11", "12"].includes(sp.grade || "")
    ? Number(sp.grade)
    : 0;
  const selectedSeries: "KNTT" | "CTST" | "CD" | "ALL" =
    sp.series === "KNTT" || sp.series === "CTST" || sp.series === "CD"
      ? sp.series
      : "ALL";
  const editMode = sp.edit === "1";
  return { selectedGrade, selectedSeries, editMode };
}

export default async function TeacherLessonsPage({
  searchParams,
}: {
  searchParams: Promise<{
    grade?: string;
    series?: string;
    lessonId?: string;
    edit?: string;
    saved?: string;
  }>;
}) {
  const sessionCheck = await getServerActiveSession();
  if (!sessionCheck.valid) {
    redirect("/auth/login?callbackUrl=/teacher/lessons");
  }
  if (sessionCheck.user.role !== "TEACHER" && sessionCheck.user.role !== "ADMIN") {
    redirect(getPortalHomeByRole(sessionCheck.user.role));
  }

  const sp = await searchParams;
  const canEditLessons = sessionCheck.user.role === "ADMIN";
  const { selectedGrade, selectedSeries, editMode: requestedEditMode } = parseLessonFilters(sp);
  const editMode = canEditLessons && requestedEditMode;

  const topics = await prisma.topic.findMany({
    where: {
      ...(selectedGrade ? { grade: selectedGrade } : {}),
      ...(selectedSeries !== "ALL" ? { textbookSeries: selectedSeries } : {}),
    },
    include: {
      lessons: {
        orderBy: { orderIndex: "asc" },
      },
      _count: {
        select: { questions: true },
      },
    },
    orderBy: [{ grade: "asc" }, { orderIndex: "asc" }],
  });

  const allLessons = topics.flatMap((t) =>
    t.lessons.map((l) => ({ ...l, topicTitle: t.title, topicCode: t.code, topicGrade: t.grade, topicSeries: t.textbookSeries }))
  );

  const selectedLesson =
    (sp.lessonId ? allLessons.find((l) => l.id === sp.lessonId) : null) ||
    allLessons[0] ||
    null;

  async function updateLessonAction(formData: FormData) {
    "use server";
    const auth = await getServerActiveSession();
    if (!auth.valid) {
      redirect("/auth/login");
    }
    // Bảo vệ học liệu toàn cục: chỉ ADMIN mới được sửa nội dung bài giảng chuẩn GDPT 2018
    if (auth.user.role !== "ADMIN") {
      redirect(getPortalHomeByRole(auth.user.role));
    }

    const lessonId = String(formData.get("lessonId") || "").trim();
    const title = String(formData.get("title") || "").trim();
    const summary = String(formData.get("summary") || "").trim();
    const durationMinutes = Number(formData.get("durationMinutes") || 45);
    const contentMarkdown = String(formData.get("contentMarkdown") || "").trim();
    const returnGrade = String(formData.get("returnGrade") || "");
    const returnSeries = String(formData.get("returnSeries") || "");

    if (!lessonId || !title) {
      return;
    }

    await prisma.lesson.update({
      where: { id: lessonId },
      data: {
        title,
        summary,
        durationMinutes:
          Number.isFinite(durationMinutes) && durationMinutes > 0
            ? Math.round(durationMinutes)
            : 45,
        contentMarkdown,
      },
    });

    revalidatePath("/teacher/lessons");
    const params = new URLSearchParams();
    if (returnGrade) params.set("grade", returnGrade);
    if (returnSeries && returnSeries !== "ALL") params.set("series", returnSeries);
    params.set("lessonId", lessonId);
    params.set("saved", "1");
    redirect(`/teacher/lessons?${params.toString()}`);
  }

  const buildFilterHref = (overrides: Record<string, string | null>) => {
    const q = new URLSearchParams();
    if (selectedGrade) q.set("grade", String(selectedGrade));
    if (selectedSeries !== "ALL") q.set("series", selectedSeries);
    if (selectedLesson?.id) q.set("lessonId", selectedLesson.id);
    for (const [k, v] of Object.entries(overrides)) {
      if (v === null || v === "") q.delete(k);
      else q.set(k, v);
    }
    const qs = q.toString();
    return qs ? `/teacher/lessons?${qs}` : "/teacher/lessons";
  };

  const iupacGlossary = selectedLesson
    ? safeParseArray<ParsedIupacItem>(selectedLesson.iupacGlossaryJson)
    : [];
  const conservationTips = selectedLesson
    ? safeParseArray<string | { title?: string; tip?: string; text?: string }>(
        selectedLesson.conservationTipsJson
      )
    : [];
  const keyEquations = selectedLesson
    ? safeParseArray<string>(selectedLesson.keyEquationsJson)
    : [];

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 pb-24 space-y-6 overflow-x-hidden">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/teacher/dashboard"
          className="h-10 px-3.5 rounded-xl bg-surface hover:bg-subtle border border-line-strong inline-flex items-center gap-2 text-sm font-medium text-ink-secondary hover:text-ink transition-colors whitespace-nowrap"
        >
          <ArrowLeft className="w-4 h-4 shrink-0 text-ink-muted" />
          <span>Quay lại bảng điều khiển</span>
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/teacher/exams/create"
            className="h-10 px-3.5 rounded-xl bg-surface hover:bg-accent-soft border border-line-strong hover:border-accent/40 text-ink hover:text-accent-ink text-sm font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4 shrink-0 text-accent" />
            <span>Tạo đề thi mới</span>
          </Link>
          <Link
            href="/teacher/questions"
            className="h-10 px-3.5 rounded-xl bg-surface hover:bg-subtle border border-line-strong text-ink-secondary hover:text-ink text-sm font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <Pencil className="w-4 h-4 shrink-0 text-ink-muted" />
            <span>Biên tập câu hỏi</span>
          </Link>
        </div>
      </div>

      {/* Header Banner */}
      <section className="surface-card p-6 sm:p-8 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2 max-w-3xl">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-copper-soft text-copper-ink border border-copper/30">
              <BookOpen className="w-3.5 h-3.5 shrink-0" />
              <span>Chương trình GDPT 2018 · Danh pháp IUPAC mới</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-ink">
              Quản lý học liệu, bài giảng và phương pháp bảo toàn
            </h1>
            <p className="text-sm text-ink-secondary leading-relaxed">
              Tra cứu toàn bộ chuyên đề Hóa học THPT (Khối 10, 11, 12), bảng đối chiếu danh pháp quốc tế IUPAC, phương trình trọng tâm và mẹo giải nhanh theo 4 định luật Bảo toàn.
            </p>
          </div>
          <div className="px-4 py-3 rounded-2xl bg-subtle border border-line">
            <div className="text-xs text-ink-muted">Tổng dữ liệu hiển thị</div>
            <div className="font-display text-lg font-bold text-ink tabular-nums mt-0.5">
              {topics.length} chuyên đề · {allLessons.length} bài giảng
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-line text-sm">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-ink-secondary font-medium">Khối lớp:</span>
            <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-subtle border border-line">
              {[
                { label: "Tất cả", value: "" },
                { label: "Lớp 10", value: "10" },
                { label: "Lớp 11", value: "11" },
                { label: "Lớp 12", value: "12" },
              ].map((item) => {
                const active =
                  (item.value === "" && selectedGrade === 0) ||
                  Number(item.value) === selectedGrade;
                return (
                  <Link
                    key={item.label}
                    href={buildFilterHref({ grade: item.value || null, lessonId: null })}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                      active
                        ? "bg-accent text-white shadow-sm"
                        : "text-ink-secondary hover:text-ink hover:bg-surface/80"
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-ink-secondary font-medium">Bộ sách:</span>
            <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-subtle border border-line">
              {["ALL", "KNTT", "CTST", "CD"].map((ser) => (
                <Link
                  key={ser}
                  href={buildFilterHref({
                    series: ser === "ALL" ? null : ser,
                    lessonId: null,
                  })}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                    selectedSeries === ser
                      ? "bg-accent text-white shadow-sm"
                      : "text-ink-secondary hover:text-ink hover:bg-surface/80"
                  }`}
                >
                  {ser === "ALL" ? "Tất cả" : ser}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {sp.saved === "1" && (
        <div className="p-3.5 rounded-2xl bg-success-soft border border-success/30 text-sm text-success-ink font-medium flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>Đã lưu cập nhật nội dung bài giảng vào cơ sở dữ liệu thành công.</span>
        </div>
      )}

      {/* Topics Periodic Cards + Lesson Content Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT: TOPICS & LESSONS SIDEBAR (5 COLS) */}
        <section className="lg:col-span-5 min-w-0 space-y-4">
          {topics.length === 0 ? (
            <div className="surface-card p-8 text-center text-sm text-ink-secondary">
              Không tìm thấy chuyên đề phù hợp bộ lọc.
            </div>
          ) : (
            topics.map((topic) => {
              const iupacTerms = safeParseArray<ParsedIupacItem>(topic.iupacTermsJson);
              const accent = resolveThemeAccent(topic.colorAccent);
              return (
                <div
                  key={topic.id}
                  className="surface-card p-5 space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className="w-12 h-12 rounded-xl flex flex-col items-center justify-center font-display font-bold shrink-0 border"
                        style={{
                          backgroundColor: accent.soft,
                          borderColor: `${accent.fill}40`,
                          color: accent.ink,
                        }}
                      >
                        <span className="text-[10px] leading-none tabular-nums opacity-80">
                          {topic.atomicNumber}
                        </span>
                        <span className="text-lg leading-tight">{topic.elementSymbol}</span>
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs text-ink-muted tabular-nums">
                          Lớp {topic.grade} · {topic.textbookSeries} · {topic.atomicMass}
                        </div>
                        <h2 className="text-sm font-semibold text-ink leading-snug">
                          {topic.title}
                        </h2>
                      </div>
                    </div>
                  </div>

                  {iupacTerms.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {iupacTerms.slice(0, 4).map((term, idx) => (
                        <span
                          key={idx}
                          className="px-2.5 py-1 rounded-lg bg-copper-soft border border-copper/30 text-xs text-copper-ink leading-snug break-words"
                        >
                          {term.oldName || term.old} →{" "}
                          <strong className="font-semibold">{term.iupacName || term.iupac}</strong>
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="space-y-1.5 pt-2 border-t border-line">
                    {topic.lessons.map((lesson, idx) => {
                      const isActive = selectedLesson?.id === lesson.id;
                      const cleanLessonTitle = lesson.title
                        .trim()
                        .replace(/^(bài\s*\d+\s*[:.-]\s*)(\1)+/i, "$1");
                      const hasLessonPrefix = /^bài\s*\d+/i.test(cleanLessonTitle);
                      return (
                        <Link
                          key={lesson.id}
                          href={buildFilterHref({ lessonId: lesson.id, edit: null })}
                          className={`block p-2.5 rounded-xl border text-sm transition-colors ${
                            isActive
                              ? "bg-accent-soft border-accent text-accent-ink"
                              : "bg-canvas border-line text-ink hover:border-line-strong hover:bg-subtle"
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2.5">
                            <span className="font-medium min-w-0 break-words">
                              {hasLessonPrefix
                                ? cleanLessonTitle
                                : `Bài ${idx + 1}: ${cleanLessonTitle}`}
                            </span>
                            <span className="text-xs text-ink-muted tabular-nums shrink-0 whitespace-nowrap flex items-center gap-1 mt-0.5">
                              <Clock className="w-3.5 h-3.5 shrink-0" />
                              {lesson.durationMinutes}p
                            </span>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              );
            })
          )}
        </section>

        {/* RIGHT: SELECTED LESSON DETAIL, IUPAC GLOSSARY, CONSERVATION TIPS & EDITOR (7 COLS) */}
        <section className="lg:col-span-7 min-w-0 space-y-5">
          {!selectedLesson ? (
            <div className="surface-card p-12 text-center text-sm text-ink-secondary">
              Chọn một bài giảng ở danh sách bên trái để xem nội dung chi tiết.
            </div>
          ) : (
            <LessonDetailPanel
              selectedLesson={selectedLesson}
              canEdit={canEditLessons}
              editMode={editMode}
              selectedGrade={selectedGrade}
              selectedSeries={selectedSeries}
              iupacGlossary={iupacGlossary}
              keyEquations={keyEquations}
              conservationTips={conservationTips}
              editToggleHref={buildFilterHref({
                lessonId: selectedLesson.id,
                edit: editMode ? null : "1",
              })}
              updateLessonAction={updateLessonAction}
            />
          )}
        </section>
      </div>
    </main>
  );
}
