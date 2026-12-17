import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuthenticatedApi } from "@/lib/session-guard";
import { apiErrorResponse } from "@/lib/api-error";

export const dynamic = "force-dynamic";

function getPrismaErrorCode(error: unknown): string | null {
  if (error && typeof error === "object" && "code" in error) {
    const code = (error as { code?: unknown }).code;
    return typeof code === "string" ? code : null;
  }
  return null;
}

/**
 * Chuẩn hóa tiêu đề hoặc slug tiếng Việt sang ASCII kebab-case an toàn cho URL.
 */
function normalizeAsciiKebabSlug(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[đĐ]/g, "d")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 140);
}

function validateJsonArrayField(
  raw: unknown,
  fieldName: string,
  fallback = "[]"
): { ok: true; value: string } | { ok: false; error: string } {
  if (raw === undefined || raw === null || raw === "") {
    return { ok: true, value: fallback };
  }
  if (typeof raw !== "string") {
    return { ok: false, error: `Trường ${fieldName} phải là chuỗi JSON hợp lệ.` };
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return { ok: false, error: `Trường ${fieldName} phải là một mảng JSON hợp lệ.` };
    }
    return { ok: true, value: JSON.stringify(parsed) };
  } catch {
    return { ok: false, error: `Trường ${fieldName} chứa chuỗi JSON không hợp lệ.` };
  }
}

interface CreateLessonPayload {
  topicId?: unknown;
  title?: unknown;
  slug?: unknown;
  summary?: unknown;
  contentMarkdown?: unknown;
  keyEquationsJson?: unknown;
  iupacGlossaryJson?: unknown;
  conservationTipsJson?: unknown;
  durationMinutes?: unknown;
  orderIndex?: unknown;
}

function validateLessonCoreText(body: CreateLessonPayload) {
  const topicId = typeof body.topicId === "string" ? body.topicId.trim() : "";
  if (!topicId) {
    return { ok: false as const, error: "Vui lòng chọn chuyên đề (topicId) cho bài giảng." };
  }
  const title = typeof body.title === "string" ? body.title.trim() : "";
  if (title.length < 2 || title.length > 250) {
    return { ok: false as const, error: "Tiêu đề bài giảng phải có độ dài từ 2 đến 250 ký tự." };
  }
  const rawSlug = typeof body.slug === "string" ? body.slug.trim() : "";
  const slug = normalizeAsciiKebabSlug(rawSlug || title);
  if (slug.length < 2) {
    return {
      ok: false as const,
      error: "Đường dẫn bài giảng (slug) không hợp lệ sau khi chuẩn hóa ASCII kebab-case.",
    };
  }
  const summary = typeof body.summary === "string" ? body.summary.trim() : "";
  if (summary.length > 1000) {
    return { ok: false as const, error: "Tóm tắt bài giảng không được vượt quá 1000 ký tự." };
  }
  const contentMarkdown =
    typeof body.contentMarkdown === "string" ? body.contentMarkdown.trim() : "";
  if (contentMarkdown.length < 2) {
    return { ok: false as const, error: "Nội dung bài giảng (contentMarkdown) không được để trống." };
  }
  return {
    ok: true as const,
    data: { topicId, title, slug, summary, contentMarkdown },
  };
}

function validateLessonJsonAndNumbers(body: CreateLessonPayload) {
  const keyEquations = validateJsonArrayField(body.keyEquationsJson, "keyEquationsJson");
  if (!keyEquations.ok) return keyEquations;

  const iupacGlossary = validateJsonArrayField(body.iupacGlossaryJson, "iupacGlossaryJson");
  if (!iupacGlossary.ok) return iupacGlossary;

  const conservationTips = validateJsonArrayField(
    body.conservationTipsJson,
    "conservationTipsJson"
  );
  if (!conservationTips.ok) return conservationTips;

  const durationMinutes = body.durationMinutes === undefined ? 45 : Number(body.durationMinutes);
  if (!Number.isInteger(durationMinutes) || durationMinutes < 1 || durationMinutes > 300) {
    return { ok: false as const, error: "Thời lượng bài giảng phải là số nguyên từ 1 đến 300 phút." };
  }

  const orderIndex = body.orderIndex === undefined ? 1 : Number(body.orderIndex);
  if (!Number.isInteger(orderIndex) || orderIndex < 0 || orderIndex > 1000) {
    return { ok: false as const, error: "Thứ tự bài giảng (orderIndex) phải là số nguyên từ 0 đến 1000." };
  }

  return {
    ok: true as const,
    data: {
      keyEquationsJson: keyEquations.value,
      iupacGlossaryJson: iupacGlossary.value,
      conservationTipsJson: conservationTips.value,
      durationMinutes,
      orderIndex,
    },
  };
}

function validateCreateLessonPayload(body: CreateLessonPayload) {
  const core = validateLessonCoreText(body);
  if (!core.ok) return core;

  const extras = validateLessonJsonAndNumbers(body);
  if (!extras.ok) return extras;

  return { ok: true as const, data: { ...core.data, ...extras.data } };
}

/**
 * GET /api/admin/lessons?topicId=...
 * Lấy danh sách bài giảng đầy đủ cho Admin CMS.
 */
export async function GET(req: NextRequest) {
  const auth = await requireAuthenticatedApi(req, ["ADMIN"]);
  if (!auth.ok) {
    return auth.response;
  }

  const topicId = req.nextUrl.searchParams.get("topicId")?.trim() || undefined;

  try {
    const lessons = await prisma.lesson.findMany({
      where: topicId ? { topicId } : undefined,
      orderBy: [{ orderIndex: "asc" }, { createdAt: "asc" }],
      include: {
        topic: {
          select: {
            id: true,
            code: true,
            title: true,
            grade: true,
            textbookSeries: true,
            elementSymbol: true,
            colorAccent: true,
          },
        },
      },
    });

    return NextResponse.json({
      ok: true,
      lessons,
      total: lessons.length,
    });
  } catch (error) {
    return apiErrorResponse(
      error,
      { route: "GET /api/admin/lessons" },
      "Lỗi máy chủ khi tải danh sách bài giảng."
    );
  }
}

/**
 * POST /api/admin/lessons
 * Tạo bài giảng mới thuộc một chuyên đề đã tồn tại (ADMIN-only).
 */
export async function POST(req: NextRequest) {
  const auth = await requireAuthenticatedApi(req, ["ADMIN"]);
  if (!auth.ok) {
    return auth.response;
  }

  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Payload không phải định dạng JSON hợp lệ." },
      { status: 400 }
    );
  }

  if (!rawBody || typeof rawBody !== "object" || Array.isArray(rawBody)) {
    return NextResponse.json(
      { ok: false, error: "Payload tạo bài giảng không hợp lệ." },
      { status: 400 }
    );
  }

  const validated = validateCreateLessonPayload(rawBody as CreateLessonPayload);
  if (!validated.ok) {
    return NextResponse.json({ ok: false, error: validated.error }, { status: 400 });
  }

  try {
    const topic = await prisma.topic.findUnique({
      where: { id: validated.data.topicId },
      select: { id: true },
    });
    if (!topic) {
      return NextResponse.json(
        { ok: false, error: "Chuyên đề (topicId) không tồn tại trong hệ thống." },
        { status: 404 }
      );
    }

    const lesson = await prisma.lesson.create({
      data: validated.data,
      include: {
        topic: {
          select: {
            id: true,
            code: true,
            title: true,
            grade: true,
            textbookSeries: true,
            elementSymbol: true,
            colorAccent: true,
          },
        },
      },
    });

    return NextResponse.json({ ok: true, lesson }, { status: 201 });
  } catch (error) {
    if (getPrismaErrorCode(error) === "P2002") {
      return NextResponse.json(
        {
          ok: false,
          code: "CONFLICT",
          error: `Đường dẫn bài giảng (slug) "${validated.data.slug}" đã tồn tại.`,
        },
        { status: 409 }
      );
    }

    return apiErrorResponse(
      error,
      { route: "POST /api/admin/lessons" },
      "Lỗi máy chủ khi tạo bài giảng mới."
    );
  }
}
