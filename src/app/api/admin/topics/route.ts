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

function validateJsonArrayString(
  raw: unknown,
  fieldName: string,
  defaultValue?: string
): { ok: true; value: string } | { ok: false; error: string } {
  if (raw === undefined || raw === null || raw === "") {
    return defaultValue !== undefined
      ? { ok: true, value: defaultValue }
      : { ok: false, error: `Trường ${fieldName} không được để trống.` };
  }
  if (typeof raw !== "string") {
    return { ok: false, error: `Trường ${fieldName} phải là chuỗi JSON hợp lệ.` };
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return {
        ok: false,
        error: `Trường ${fieldName} phải là một mảng JSON hợp lệ (ví dụ: [...]).`,
      };
    }
    return { ok: true, value: JSON.stringify(parsed) };
  } catch {
    return { ok: false, error: `Trường ${fieldName} chứa chuỗi JSON không hợp lệ.` };
  }
}

interface CreateTopicPayload {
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

function validateTopicIdentity(body: CreateTopicPayload) {
  const code = typeof body.code === "string" ? body.code.trim().toUpperCase() : "";
  if (code.length < 2 || code.length > 64 || !/^[A-Z0-9_-]+$/.test(code)) {
    return {
      ok: false as const,
      error: "Mã chuyên đề (code) phải từ 2-64 ký tự gồm chữ hoa, số, dấu gạch ngang hoặc gạch dưới.",
    };
  }
  const title = typeof body.title === "string" ? body.title.trim() : "";
  if (title.length < 2 || title.length > 200) {
    return { ok: false as const, error: "Tên chuyên đề phải có độ dài từ 2 đến 200 ký tự." };
  }
  const grade = Number(body.grade);
  if (!Number.isInteger(grade) || !ALLOWED_GRADES.has(grade)) {
    return { ok: false as const, error: "Khối lớp (grade) chỉ chấp nhận giá trị 10, 11 hoặc 12." };
  }
  const rawSeries =
    typeof body.textbookSeries === "string" ? body.textbookSeries.trim().toUpperCase() : "";
  if (!ALLOWED_SERIES.has(rawSeries as TextbookSeries)) {
    return {
      ok: false as const,
      error: "Bộ sách giáo khoa (textbookSeries) chỉ chấp nhận KNTT, CTST hoặc CD.",
    };
  }
  return {
    ok: true as const,
    data: { code, title, grade, textbookSeries: rawSeries as TextbookSeries },
  };
}

function validateTopicCardFields(body: CreateTopicPayload) {
  const elementSymbol = typeof body.elementSymbol === "string" ? body.elementSymbol.trim() : "";
  if (elementSymbol.length < 1 || elementSymbol.length > 6) {
    return { ok: false as const, error: "Ký hiệu nguyên tố đại diện phải từ 1 đến 6 ký tự." };
  }
  const atomicNumber = Number(body.atomicNumber);
  if (!Number.isInteger(atomicNumber) || atomicNumber < 1 || atomicNumber > 200) {
    return {
      ok: false as const,
      error: "Số hiệu chuyên đề (atomicNumber) phải là số nguyên từ 1 đến 200.",
    };
  }
  const atomicMass = typeof body.atomicMass === "string" ? body.atomicMass.trim() : "";
  if (atomicMass.length < 1 || atomicMass.length > 40) {
    return { ok: false as const, error: "Chỉ số khối lượng (atomicMass) phải từ 1 đến 40 ký tự." };
  }
  const rawAccent = typeof body.colorAccent === "string" ? body.colorAccent.trim() : "";
  const colorAccent = rawAccent ? rawAccent.toUpperCase() : "#2563EB";
  if (!HEX_COLOR_REGEX.test(colorAccent)) {
    return { ok: false as const, error: "Mã màu nhấn (colorAccent) phải có dạng hex #RRGGBB." };
  }
  return {
    ok: true as const,
    data: { elementSymbol, atomicNumber, atomicMass, colorAccent },
  };
}

function validateCreateTopicPayload(body: CreateTopicPayload) {
  const identity = validateTopicIdentity(body);
  if (!identity.ok) return identity;

  const card = validateTopicCardFields(body);
  if (!card.ok) return card;

  const description = typeof body.description === "string" ? body.description.trim() : "";
  if (description.length < 2 || description.length > 2000) {
    return { ok: false as const, error: "Mô tả chuyên đề phải có độ dài từ 2 đến 2000 ký tự." };
  }

  const iupacCheck = validateJsonArrayString(body.iupacTermsJson, "iupacTermsJson", "[]");
  if (!iupacCheck.ok) return iupacCheck;

  const orderIndex = body.orderIndex === undefined ? 1 : Number(body.orderIndex);
  if (!Number.isInteger(orderIndex) || orderIndex < 0 || orderIndex > 1000) {
    return {
      ok: false as const,
      error: "Thứ tự hiển thị (orderIndex) phải là số nguyên từ 0 đến 1000.",
    };
  }

  return {
    ok: true as const,
    data: {
      ...identity.data,
      ...card.data,
      description,
      iupacTermsJson: iupacCheck.value,
      orderIndex,
    },
  };
}

/**
 * GET /api/admin/topics
 * Lấy danh mục Chuyên đề & Bài giảng Hóa học GDPT 2018 (Lớp 10, 11, 12)
 */
export async function GET(req: NextRequest) {
  const auth = await requireAuthenticatedApi(req, ["ADMIN"]);
  if (!auth.ok) {
    return auth.response;
  }

  try {
    const topics = await prisma.topic.findMany({
      orderBy: [{ grade: "asc" }, { orderIndex: "asc" }],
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

    return NextResponse.json({
      ok: true,
      topics,
      total: topics.length,
    });
  } catch (error) {
    return apiErrorResponse(
      error,
      { route: "GET /api/admin/topics" },
      "Lỗi máy chủ khi lấy danh mục chuyên đề."
    );
  }
}

/**
 * POST /api/admin/topics
 * Tạo chuyên đề Hóa học mới (ADMIN-only).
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
      { ok: false, error: "Payload tạo chuyên đề không hợp lệ." },
      { status: 400 }
    );
  }

  const validated = validateCreateTopicPayload(rawBody as CreateTopicPayload);
  if (!validated.ok) {
    return NextResponse.json({ ok: false, error: validated.error }, { status: 400 });
  }

  try {
    const topic = await prisma.topic.create({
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

    return NextResponse.json({ ok: true, topic }, { status: 201 });
  } catch (error) {
    if (getPrismaErrorCode(error) === "P2002") {
      return NextResponse.json(
        {
          ok: false,
          code: "CONFLICT",
          error: `Mã chuyên đề "${validated.data.code}" đã tồn tại trong hệ thống.`,
        },
        { status: 409 }
      );
    }

    return apiErrorResponse(
      error,
      { route: "POST /api/admin/topics" },
      "Lỗi máy chủ khi tạo chuyên đề mới."
    );
  }
}
