import { NextRequest, NextResponse } from "next/server";
import { TextbookSeries } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAuthenticatedApi } from "@/lib/session-guard";
import { apiErrorResponse } from "@/lib/api-error";

export const dynamic = "force-dynamic";

const ALLOWED_GRADES = new Set([10, 11, 12]);
const ALLOWED_SERIES = new Set<TextbookSeries>([
  TextbookSeries.KNTT,
  TextbookSeries.CTST,
  TextbookSeries.CD,
]);
const HEX_COLOR_REGEX = /^#[0-9A-Fa-f]{6}$/;

function getPrismaErrorCode(error: unknown): string | null {
  if (error && typeof error === "object" && "code" in error) {
    const code = (error as { code?: unknown }).code;
    return typeof code === "string" ? code : null;
  }
  return null;
}

interface PatchTopicPayload {
  code?: unknown;
  title?: unknown;
  grade?: unknown;
  textbookSeries?: unknown;
  elementSymbol?: unknown;
  atomicNumber?: unknown;
  atomicMass?: unknown;
  colorAccent?: unknown;
  description?: unknown;
  iupacTermsJson?: unknown;
  orderIndex?: unknown;
}

interface PatchTopicData {
  code?: string;
  title?: string;
  grade?: number;
  textbookSeries?: TextbookSeries;
  elementSymbol?: string;
  atomicNumber?: number;
  atomicMass?: string;
  colorAccent?: string;
  description?: string;
  iupacTermsJson?: string;
  orderIndex?: number;
}

function applyIdentityPatch(body: PatchTopicPayload, data: PatchTopicData): string | null {
  if (body.code !== undefined) {
    const code = typeof body.code === "string" ? body.code.trim().toUpperCase() : "";
    if (code.length < 2 || code.length > 64 || !/^[A-Z0-9_-]+$/.test(code)) {
      return "Mã chuyên đề (code) phải từ 2-64 ký tự gồm chữ hoa, số, dấu gạch ngang hoặc gạch dưới.";
    }
    data.code = code;
  }
  if (body.title !== undefined) {
    const title = typeof body.title === "string" ? body.title.trim() : "";
    if (title.length < 2 || title.length > 200) {
      return "Tên chuyên đề phải có độ dài từ 2 đến 200 ký tự.";
    }
    data.title = title;
  }
  if (body.grade !== undefined) {
    const grade = Number(body.grade);
    if (!Number.isInteger(grade) || !ALLOWED_GRADES.has(grade)) {
      return "Khối lớp (grade) chỉ chấp nhận giá trị 10, 11 hoặc 12.";
    }
    data.grade = grade;
  }
  if (body.textbookSeries !== undefined) {
    const rawSeries =
      typeof body.textbookSeries === "string" ? body.textbookSeries.trim().toUpperCase() : "";
    if (!ALLOWED_SERIES.has(rawSeries as TextbookSeries)) {
      return "Bộ sách giáo khoa (textbookSeries) chỉ chấp nhận KNTT, CTST hoặc CD.";
    }
    data.textbookSeries = rawSeries as TextbookSeries;
  }
  return null;
}

function applyCardPatch(body: PatchTopicPayload, data: PatchTopicData): string | null {
  if (body.elementSymbol !== undefined) {
    const elementSymbol = typeof body.elementSymbol === "string" ? body.elementSymbol.trim() : "";
    if (elementSymbol.length < 1 || elementSymbol.length > 6) {
      return "Ký hiệu nguyên tố đại diện phải từ 1 đến 6 ký tự.";
    }
    data.elementSymbol = elementSymbol;
  }
  if (body.atomicNumber !== undefined) {
    const atomicNumber = Number(body.atomicNumber);
    if (!Number.isInteger(atomicNumber) || atomicNumber < 1 || atomicNumber > 200) {
      return "Số hiệu chuyên đề (atomicNumber) phải là số nguyên từ 1 đến 200.";
    }
    data.atomicNumber = atomicNumber;
  }
  if (body.atomicMass !== undefined) {
    const atomicMass = typeof body.atomicMass === "string" ? body.atomicMass.trim() : "";
    if (atomicMass.length < 1 || atomicMass.length > 40) {
      return "Chỉ số khối lượng (atomicMass) phải từ 1 đến 40 ký tự.";
    }
    data.atomicMass = atomicMass;
  }
  if (body.colorAccent !== undefined) {
    const colorAccent =
      typeof body.colorAccent === "string" ? body.colorAccent.trim().toUpperCase() : "";
    if (!HEX_COLOR_REGEX.test(colorAccent)) {
      return "Mã màu nhấn (colorAccent) phải có dạng hex #RRGGBB.";
    }
    data.colorAccent = colorAccent;
  }
  return null;
}

function applyMetaPatch(body: PatchTopicPayload, data: PatchTopicData): string | null {
  if (body.description !== undefined) {
    const description = typeof body.description === "string" ? body.description.trim() : "";
    if (description.length < 2 || description.length > 2000) {
      return "Mô tả chuyên đề phải có độ dài từ 2 đến 2000 ký tự.";
    }
    data.description = description;
  }
  if (body.iupacTermsJson !== undefined) {
    if (typeof body.iupacTermsJson !== "string") {
      return "Trường iupacTermsJson phải là chuỗi JSON hợp lệ.";
    }
    try {
      const parsed: unknown = JSON.parse(body.iupacTermsJson);
      if (!Array.isArray(parsed)) {
        return "Trường iupacTermsJson phải là một mảng JSON hợp lệ.";
      }
      data.iupacTermsJson = JSON.stringify(parsed);
    } catch {
      return "Trường iupacTermsJson chứa chuỗi JSON không hợp lệ.";
    }
  }
  if (body.orderIndex !== undefined) {
    const orderIndex = Number(body.orderIndex);
    if (!Number.isInteger(orderIndex) || orderIndex < 0 || orderIndex > 1000) {
      return "Thứ tự hiển thị (orderIndex) phải là số nguyên từ 0 đến 1000.";
    }
    data.orderIndex = orderIndex;
  }
  return null;
}

function validatePatchTopicPayload(
  body: PatchTopicPayload
): { ok: true; data: PatchTopicData } | { ok: false; error: string } {
  const data: PatchTopicData = {};
  const err =
    applyIdentityPatch(body, data) ??
    applyCardPatch(body, data) ??
    applyMetaPatch(body, data);
  if (err) {
    return { ok: false, error: err };
  }
  if (Object.keys(data).length === 0) {
    return { ok: false, error: "Không có trường dữ liệu hợp lệ nào để cập nhật." };
  }
  return { ok: true, data };
}

/**
 * GET /api/admin/topics/[id]
 * Lấy chi tiết chuyên đề kèm danh sách bài giảng và `_count: { lessons, questions }`.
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
    const topic = await prisma.topic.findUnique({
      where: { id },
      include: {
        lessons: {
          orderBy: { orderIndex: "asc" },
          select: {
            id: true,
            title: true,
            slug: true,
            summary: true,
            durationMinutes: true,
            orderIndex: true,
            createdAt: true,
          },
        },
        _count: {
          select: {
            lessons: true,
            questions: true,
          },
        },
      },
    });

    if (!topic) {
      return NextResponse.json(
        { ok: false, error: "Không tìm thấy chuyên đề yêu cầu." },
        { status: 404 }
      );
    }

    return NextResponse.json({ ok: true, topic });
  } catch (error) {
    return apiErrorResponse(
      error,
      { route: "GET /api/admin/topics/[id]" },
      "Lỗi máy chủ khi tải chi tiết chuyên đề."
    );
  }
}

/**
 * PATCH /api/admin/topics/[id]
 * Cập nhật thông tin chuyên đề.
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
      { ok: false, error: "Payload cập nhật chuyên đề không hợp lệ." },
      { status: 400 }
    );
  }

  const validated = validatePatchTopicPayload(rawBody as PatchTopicPayload);
  if (!validated.ok) {
    return NextResponse.json({ ok: false, error: validated.error }, { status: 400 });
  }

  try {
    const existing = await prisma.topic.findUnique({ where: { id }, select: { id: true } });
    if (!existing) {
      return NextResponse.json(
        { ok: false, error: "Không tìm thấy chuyên đề cần cập nhật." },
        { status: 404 }
      );
    }

    const topic = await prisma.topic.update({
      where: { id },
      data: validated.data,
      include: {
        lessons: {
          orderBy: { orderIndex: "asc" },
          select: {
            id: true,
            title: true,
            slug: true,
            summary: true,
            durationMinutes: true,
            orderIndex: true,
          },
        },
        _count: {
          select: {
            lessons: true,
            questions: true,
          },
        },
      },
    });

    return NextResponse.json({ ok: true, topic });
  } catch (error) {
    const code = getPrismaErrorCode(error);
    if (code === "P2002") {
      return NextResponse.json(
        {
          ok: false,
          code: "CONFLICT",
          error: "Mã chuyên đề (code) đã tồn tại trong hệ thống.",
        },
        { status: 409 }
      );
    }
    if (code === "P2025") {
      return NextResponse.json(
        { ok: false, error: "Không tìm thấy chuyên đề cần cập nhật." },
        { status: 404 }
      );
    }

    return apiErrorResponse(
      error,
      { route: "PATCH /api/admin/topics/[id]" },
      "Lỗi máy chủ khi cập nhật chuyên đề."
    );
  }
}

/**
 * DELETE /api/admin/topics/[id]
 * Xóa chuyên đề (cascade xóa các bài giảng thuộc chuyên đề; câu hỏi ngân hàng giữ nguyên và set topicId = null).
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
    const existing = await prisma.topic.findUnique({
      where: { id },
      select: { id: true, code: true },
    });
    if (!existing) {
      return NextResponse.json(
        { ok: false, error: "Không tìm thấy chuyên đề cần xóa." },
        { status: 404 }
      );
    }

    await prisma.topic.delete({ where: { id } });

    return NextResponse.json({
      ok: true,
      deletedId: id,
      message: `Đã xóa chuyên đề ${existing.code}.`,
    });
  } catch (error) {
    if (getPrismaErrorCode(error) === "P2025") {
      return NextResponse.json(
        { ok: false, error: "Không tìm thấy chuyên đề cần xóa." },
        { status: 404 }
      );
    }

    return apiErrorResponse(
      error,
      { route: "DELETE /api/admin/topics/[id]" },
      "Lỗi máy chủ khi xóa chuyên đề."
    );
  }
}
