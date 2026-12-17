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

function validateJsonArrayString(
  raw: unknown,
  fieldName: string
): { ok: true; value: string } | { ok: false; error: string } {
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

interface PatchLessonPayload {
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

interface PatchLessonData {
  topicId?: string;
  title?: string;
  slug?: string;
  summary?: string;
  contentMarkdown?: string;
  keyEquationsJson?: string;
  iupacGlossaryJson?: string;
  conservationTipsJson?: string;
  durationMinutes?: number;
  orderIndex?: number;
}

function applyLessonTextPatch(body: PatchLessonPayload, data: PatchLessonData): string | null {
  if (body.topicId !== undefined) {
    const topicId = typeof body.topicId === "string" ? body.topicId.trim() : "";
    if (!topicId) return "Mã chuyên đề (topicId) không hợp lệ.";
    data.topicId = topicId;
  }
  if (body.title !== undefined) {
    const title = typeof body.title === "string" ? body.title.trim() : "";
    if (title.length < 2 || title.length > 250) {
      return "Tiêu đề bài giảng phải có độ dài từ 2 đến 250 ký tự.";
    }
    data.title = title;
  }
  if (body.slug !== undefined) {
    const rawSlug = typeof body.slug === "string" ? body.slug.trim() : "";
    const slug = normalizeAsciiKebabSlug(rawSlug);
    if (slug.length < 2) return "Đường dẫn bài giảng (slug) không hợp lệ.";
    data.slug = slug;
  }
  if (body.summary !== undefined) {
    const summary = typeof body.summary === "string" ? body.summary.trim() : "";
    if (summary.length > 1000) return "Tóm tắt bài giảng không được vượt quá 1000 ký tự.";
    data.summary = summary;
  }
  if (body.contentMarkdown !== undefined) {
    const contentMarkdown =
      typeof body.contentMarkdown === "string" ? body.contentMarkdown.trim() : "";
    if (contentMarkdown.length < 2) {
      return "Nội dung bài giảng (contentMarkdown) không được để trống.";
    }
    data.contentMarkdown = contentMarkdown;
  }
  return null;
}

function applyLessonJsonAndMetaPatch(
  body: PatchLessonPayload,
  data: PatchLessonData
): string | null {
  const jsonFields = [
    "keyEquationsJson",
    "iupacGlossaryJson",
    "conservationTipsJson",
  ] as const;

  for (const field of jsonFields) {
    if (body[field] !== undefined) {
      const check = validateJsonArrayString(body[field], field);
      if (!check.ok) return check.error;
      data[field] = check.value;
    }
  }

  if (body.durationMinutes !== undefined) {
    const durationMinutes = Number(body.durationMinutes);
    if (!Number.isInteger(durationMinutes) || durationMinutes < 1 || durationMinutes > 300) {
      return "Thời lượng bài giảng phải là số nguyên từ 1 đến 300 phút.";
    }
    data.durationMinutes = durationMinutes;
  }
  if (body.orderIndex !== undefined) {
    const orderIndex = Number(body.orderIndex);
    if (!Number.isInteger(orderIndex) || orderIndex < 0 || orderIndex > 1000) {
      return "Thứ tự bài giảng (orderIndex) phải là số nguyên từ 0 đến 1000.";
    }
    data.orderIndex = orderIndex;
  }
  return null;
}

function validatePatchLessonPayload(
  body: PatchLessonPayload
): { ok: true; data: PatchLessonData } | { ok: false; error: string } {
  const data: PatchLessonData = {};
  const err = applyLessonTextPatch(body, data) ?? applyLessonJsonAndMetaPatch(body, data);
  if (err) {
    return { ok: false, error: err };
  }
  if (Object.keys(data).length === 0) {
    return { ok: false, error: "Không có trường dữ liệu hợp lệ nào để cập nhật." };
  }
  return { ok: true, data };
}

/**
 * GET /api/admin/lessons/[id]
 * Đọc đầy đủ nội dung Markdown + 3 trường JSON của bài giảng.
 */
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuthenticatedApi(req, ["ADMIN"]);
  if (!auth.ok) {
    return auth.response;
  }

  const { id } = await params;

  try {
    const lesson = await prisma.lesson.findUnique({
      where: { id },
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

    if (!lesson) {
      return NextResponse.json(
        { ok: false, error: "Không tìm thấy bài giảng yêu cầu." },
        { status: 404 }
      );
    }

    return NextResponse.json({ ok: true, lesson });
  } catch (error) {
    return apiErrorResponse(
      error,
      { route: "GET /api/admin/lessons/[id]" },
      "Lỗi máy chủ khi tải chi tiết bài giảng."
    );
  }
}

/**
 * PATCH /api/admin/lessons/[id]
 * Cập nhật nội dung bài giảng.
 */
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuthenticatedApi(req, ["ADMIN"]);
  if (!auth.ok) {
    return auth.response;
  }

  const { id } = await params;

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
      { ok: false, error: "Payload cập nhật bài giảng không hợp lệ." },
      { status: 400 }
    );
  }

  const validated = validatePatchLessonPayload(rawBody as PatchLessonPayload);
  if (!validated.ok) {
    return NextResponse.json({ ok: false, error: validated.error }, { status: 400 });
  }

  try {
    const existing = await prisma.lesson.findUnique({ where: { id }, select: { id: true } });
    if (!existing) {
      return NextResponse.json(
        { ok: false, error: "Không tìm thấy bài giảng cần cập nhật." },
        { status: 404 }
      );
    }

    if (validated.data.topicId) {
      const targetTopic = await prisma.topic.findUnique({
        where: { id: validated.data.topicId },
        select: { id: true },
      });
      if (!targetTopic) {
        return NextResponse.json(
          { ok: false, error: "Chuyên đề đích (topicId) không tồn tại." },
          { status: 404 }
        );
      }
    }

    const lesson = await prisma.lesson.update({
      where: { id },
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

    return NextResponse.json({ ok: true, lesson });
  } catch (error) {
    const code = getPrismaErrorCode(error);
    if (code === "P2002") {
      return NextResponse.json(
        {
          ok: false,
          code: "CONFLICT",
          error: "Đường dẫn bài giảng (slug) đã tồn tại trong hệ thống.",
        },
        { status: 409 }
      );
    }
    if (code === "P2025") {
      return NextResponse.json(
        { ok: false, error: "Không tìm thấy bài giảng cần cập nhật." },
        { status: 404 }
      );
    }

    return apiErrorResponse(
      error,
      { route: "PATCH /api/admin/lessons/[id]" },
      "Lỗi máy chủ khi cập nhật bài giảng."
    );
  }
}

/**
 * DELETE /api/admin/lessons/[id]
 * Xóa bài giảng.
 */
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuthenticatedApi(req, ["ADMIN"]);
  if (!auth.ok) {
    return auth.response;
  }

  const { id } = await params;

  try {
    const existing = await prisma.lesson.findUnique({
      where: { id },
      select: { id: true, title: true },
    });
    if (!existing) {
      return NextResponse.json(
        { ok: false, error: "Không tìm thấy bài giảng cần xóa." },
        { status: 404 }
      );
    }

    await prisma.lesson.delete({ where: { id } });

    return NextResponse.json({
      ok: true,
      deletedId: id,
      message: `Đã xóa bài giảng "${existing.title}".`,
    });
  } catch (error) {
    if (getPrismaErrorCode(error) === "P2025") {
      return NextResponse.json(
        { ok: false, error: "Không tìm thấy bài giảng cần xóa." },
        { status: 404 }
      );
    }

    return apiErrorResponse(
      error,
      { route: "DELETE /api/admin/lessons/[id]" },
      "Lỗi máy chủ khi xóa bài giảng."
    );
  }
}
