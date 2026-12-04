import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import {
  ArrowLeft,
  Atom,
  BookOpen,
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
  const selectedGrade = ["10", "11", "12"].includes(sp.grade || "")
    ? Number(sp.grade)
    : 0;
  const selectedSeries: "KNTT" | "CTST" | "CD" | "ALL" =
    sp.series === "KNTT" || sp.series === "CTST" || sp.series === "CD"
      ? sp.series
      : "ALL";
  const editMode = sp.edit === "1";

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
    if (!auth.valid || (auth.user.role !== "TEACHER" && auth.user.role !== "ADMIN")) {
      redirect("/auth/login");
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
            href="/teacher/questions"
            className="h-9 px-3.5 rounded-xl bg-[#8B5CF6]/15 hover:bg-[#8B5CF6]/25 border border-[#8B5CF6]/40 text-purple-300 text-xs font-bold inline-flex items-center gap-1.5 transition whitespace-nowrap"
          >
            <Pencil className="w-3.5 h-3.5 shrink-0" />
            <span>Biên Tập Câu Hỏi</span>
          </Link>
        </div>
      </div>

      {/* Header Banner */}
      <section className="lab-glass-card rounded-3xl p-6 sm:p-8 border border-[#00F5D4]/35 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2 max-w-3xl">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40">
              <BookOpen className="w-3.5 h-3.5" />
              CHƯƠNG TRÌNH GDPT 2018 • DANH PHÁP IUPAC MỚI
            </span>
            <h1 className="text-2xl sm:text-3xl font-black text-white">
              Quản Lý Học Liệu, Bài Giảng &amp; Phương Pháp Bảo Toàn
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Tra cứu toàn bộ chuyên đề Hóa học THPT (Khối 10, 11, 12), bảng đối chiếu danh pháp quốc tế IUPAC, phương trình trọng tâm và mẹo giải nhanh theo 4 định luật Bảo toàn.
            </p>
          </div>
          <div className="px-4 py-3 rounded-2xl bg-slate-950/80 border border-slate-800 text-xs font-mono">
            <div className="text-slate-400">Tổng dữ liệu hiển thị</div>
            <div className="text-lg font-black text-[#00F5D4]">
              {topics.length} chuyên đề • {allLessons.length} bài giảng
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-800/80 text-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-slate-400 font-semibold mr-1">Khối lớp:</span>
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
                  className={`px-3 py-1.5 rounded-xl font-bold transition ${
                    active
                      ? "bg-[#00F5D4] text-slate-950"
                      : "bg-slate-900 text-slate-300 border border-slate-800 hover:bg-slate-800"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-slate-400 font-semibold mr-1">Bộ sách:</span>
            {["ALL", "KNTT", "CTST", "CD"].map((ser) => (
              <Link
                key={ser}
                href={buildFilterHref({
                  series: ser === "ALL" ? null : ser,
                  lessonId: null,
                })}
                className={`px-3 py-1.5 rounded-xl font-bold transition ${
                  selectedSeries === ser
                    ? "bg-[#8B5CF6] text-white"
                    : "bg-slate-900 text-slate-300 border border-slate-800 hover:bg-slate-800"
                }`}
              >
                {ser === "ALL" ? "Tất cả" : ser}
              </Link>
            ))}
          </div>
        </div>
      </section>

      {sp.saved === "1" && (
        <div className="p-3.5 rounded-2xl bg-emerald-500/15 border border-emerald-500/40 text-xs text-emerald-300 font-bold">
          ✓ Đã lưu cập nhật nội dung bài giảng vào cơ sở dữ liệu thành công!
        </div>
      )}

      {/* Topics Periodic Cards + Lesson Content Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT: TOPICS & LESSONS SIDEBAR (5 COLS) */}
        <section className="lg:col-span-5 min-w-0 space-y-4">
          {topics.length === 0 ? (
            <div className="p-8 rounded-2xl bg-slate-900/60 border border-slate-800 text-center text-xs text-slate-400">
              Không tìm thấy chuyên đề phù hợp bộ lọc.
            </div>
          ) : (
            topics.map((topic) => {
              const iupacTerms = safeParseArray<ParsedIupacItem>(topic.iupacTermsJson);
              return (
                <div
                  key={topic.id}
                  className="p-5 rounded-3xl bg-slate-900/85 border border-slate-800 space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className="w-12 h-12 rounded-2xl flex flex-col items-center justify-center font-mono font-black shrink-0 border"
                        style={{
                          backgroundColor: `${topic.colorAccent || "#00F5D4"}20`,
                          borderColor: `${topic.colorAccent || "#00F5D4"}50`,
                          color: topic.colorAccent || "#00F5D4",
                        }}
                      >
                        <span className="text-[9px] leading-none opacity-80">
                          {topic.atomicNumber}
                        </span>
                        <span className="text-lg leading-tight">{topic.elementSymbol}</span>
                      </div>
                      <div className="min-w-0">
                        <div className="text-[10px] font-mono text-slate-400">
                          Lớp {topic.grade} • {topic.textbookSeries} • {topic.atomicMass}
                        </div>
                        <h2 className="text-sm font-bold text-white leading-snug">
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
                          className="px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-800 text-[10px] text-cyan-300 leading-snug break-words"
                        >
                          {term.oldName || term.old} →{" "}
                          <strong>{term.iupacName || term.iupac}</strong>
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="space-y-1.5 pt-1 border-t border-slate-800/80">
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
                          className={`block p-2.5 rounded-xl border text-xs transition ${
                            isActive
                              ? "bg-[#00F5D4]/15 border-[#00F5D4] text-white"
                              : "bg-slate-950/70 border-slate-800 text-slate-300 hover:border-slate-700"
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2.5">
                            <span className="font-bold min-w-0 break-words">
                              {hasLessonPrefix
                                ? cleanLessonTitle
                                : `Bài ${idx + 1}: ${cleanLessonTitle}`}
                            </span>
                            <span className="text-[10px] font-mono text-slate-400 shrink-0 whitespace-nowrap flex items-center gap-1 mt-0.5">
                              <Clock className="w-3 h-3 shrink-0" />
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
            <div className="p-12 rounded-3xl bg-slate-900/60 border border-slate-800 text-center text-xs text-slate-400">
              Chọn một bài giảng ở danh sách bên trái để xem nội dung chi tiết.
            </div>
          ) : (
            <div className="lab-glass-card rounded-3xl p-6 sm:p-7 border border-slate-800 space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-slate-800">
                <div className="space-y-1">
                  <div className="text-[11px] font-mono text-[#00F5D4] font-bold">
                    {selectedLesson.topicCode} • Khối {selectedLesson.topicGrade} •{" "}
                    {selectedLesson.topicSeries}
                  </div>
                  <h2 className="text-xl font-black text-white">{selectedLesson.title}</h2>
                  <p className="text-xs text-slate-300">{selectedLesson.summary}</p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href={buildFilterHref({
                      lessonId: selectedLesson.id,
                      edit: editMode ? null : "1",
                    })}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 border ${
                      editMode
                        ? "bg-slate-800 text-slate-300 border-slate-700"
                        : "bg-[#8B5CF6]/20 text-purple-200 border-[#8B5CF6]/40 hover:bg-[#8B5CF6]/30"
                    }`}
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    <span>{editMode ? "Đóng Trình Sửa" : "Chỉnh Sửa Bài Giảng"}</span>
                  </Link>
                  <Link
                    href={`/student/learn/${selectedLesson.slug}`}
                    target="_blank"
                    className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[#00F5D4] text-xs font-bold inline-flex items-center gap-1.5"
                  >
                    <span>Góc Học Sinh</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>

              {editMode && (
                <form
                  action={updateLessonAction}
                  className="p-4 rounded-2xl bg-slate-950/90 border border-[#8B5CF6]/40 space-y-3 text-xs"
                >
                  <input type="hidden" name="lessonId" value={selectedLesson.id} />
                  <input
                    type="hidden"
                    name="returnGrade"
                    value={selectedGrade ? String(selectedGrade) : ""}
                  />
                  <input type="hidden" name="returnSeries" value={selectedSeries} />

                  <div className="font-bold text-purple-300 flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4" />
                    <span>Cập Nhật Nội Dung Bài Giảng</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                    <div className="sm:col-span-3 space-y-1">
                      <label className="text-slate-300 font-semibold block">Tiêu đề bài</label>
                      <input
                        type="text"
                        name="title"
                        required
                        defaultValue={selectedLesson.title}
                        className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-slate-300 font-semibold block">Thời lượng (p)</label>
                      <input
                        type="number"
                        name="durationMinutes"
                        min={5}
                        max={240}
                        defaultValue={selectedLesson.durationMinutes}
                        className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white font-mono"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-slate-300 font-semibold block">Tóm tắt</label>
                    <input
                      type="text"
                      name="summary"
                      defaultValue={selectedLesson.summary}
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-slate-300 font-semibold block">
                      Nội dung Markdown + KaTeX (\ce{"{...}"})
                    </label>
                    <textarea
                      name="contentMarkdown"
                      rows={8}
                      defaultValue={selectedLesson.contentMarkdown}
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white font-mono"
                    />
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="submit"
                      className="px-5 py-2 rounded-xl bg-[#00F5D4] hover:brightness-110 text-slate-950 font-black inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Save className="w-4 h-4" />
                      <span>Lưu Thay Đổi</span>
                    </button>
                  </div>
                </form>
              )}

              {/* 1. IUPAC Glossary Preview */}
              {iupacGlossary.length > 0 && (
                <div className="space-y-2.5">
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <Atom className="w-4 h-4 text-[#00F5D4]" />
                    <span>Bảng Tra Cứu Danh Pháp IUPAC Chuẩn 2018</span>
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                    {iupacGlossary.map((item, idx) => (
                      <div
                        key={idx}
                        className="p-3 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-1"
                      >
                        <div className="text-slate-400 text-[11px]">
                          Tên cũ: <span className="line-through">{item.old || item.oldName}</span>
                        </div>
                        <div className="font-bold text-[#00F5D4]">
                          IUPAC: {item.iupac || item.iupacName}
                        </div>
                        {item.pronunciation && (
                          <div className="text-[10px] font-mono text-slate-400">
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
                <div className="space-y-2.5">
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <FlaskConical className="w-4 h-4 text-purple-400" />
                    <span>Phương Trình Hóa Học Trọng Tâm</span>
                  </h3>
                  <div className="space-y-2">
                    {keyEquations.map((eq, idx) => (
                      <div
                        key={idx}
                        className="p-3 rounded-2xl bg-slate-950/90 border border-slate-800 text-xs text-cyan-100 overflow-x-auto max-w-full break-words"
                      >
                        <ChemFormula content={eq.startsWith("$") ? eq : `$${eq}$`} />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 3. Conservation Tips Preview */}
              {conservationTips.length > 0 && (
                <div className="space-y-2.5">
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <Lightbulb className="w-4 h-4 text-amber-400" />
                    <span>Kỹ Thuật Giải Nhanh Theo Định Luật Bảo Toàn</span>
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
                          className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-100 leading-relaxed overflow-x-auto max-w-full break-words"
                        >
                          <ChemFormula content={text} />
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* 4. Full Lesson Theory Content Preview */}
              <div className="space-y-2.5 pt-2 border-t border-slate-800">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-emerald-400" />
                  <span>Nội Dung Lý Thuyết Chi Tiết</span>
                </h3>
                <div className="p-4 rounded-2xl bg-slate-950/75 border border-slate-800 text-xs sm:text-sm text-slate-200 leading-relaxed overflow-x-auto max-w-full break-words">
                  <ChemFormula content={selectedLesson.contentMarkdown} />
                </div>
              </div>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
