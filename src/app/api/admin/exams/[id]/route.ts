import { NextRequest, NextResponse } from "next/server";
import { TextbookSeries } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAuthenticatedApi } from "@/lib/session-guard";
import { apiErrorResponse } from "@/lib/api-error";

export const dynamic = "force-dynamic";

/**
 * GET /api/admin/exams/[id]
 * Lấy chi tiết đề thi kèm danh sách toàn bộ câu hỏi (Phần I, II, III) và các bài thi đã nộp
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
    const exam = await prisma.exam.findUnique({
      where: { id },
      include: {
        createdBy: {
          select: {
            id: true,
            fullName: true,
            email: true,
            role: true,
          },
        },
        questions: {
          orderBy: [{ partNumber: "asc" }, { orderIndex: "asc" }],
          include: {
            topic: {
              select: {
                id: true,
                title: true,
                elementSymbol: true,
              },
            },
          },
        },
        submissions: {
          orderBy: { submittedAt: "desc" },
          take: 20,
          include: {
            user: {
              select: {
                fullName: true,
                email: true,
                grade: true,
              },
            },
          },
        },
      },
    });

    if (!exam) {
      return NextResponse.json(
        { ok: false, error: "Không tìm thấy đề thi." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      ok: true,
      exam,
    });
  } catch (error) {
    return apiErrorResponse(
      error,
      { route: "GET /api/admin/exams/[id]" },
      "Lỗi máy chủ khi lấy chi tiết đề thi."
    );
  }
}

/**
 * PATCH /api/admin/exams/[id]
 * Kiểm duyệt đề thi: Phê duyệt / Thu hồi xuất bản (toggle isPublished) hoặc sửa thông tin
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

  try {
    const body = await req.json();
    const isPublished = body.isPublished !== undefined ? Boolean(body.isPublished) : undefined;
    const title = body.title !== undefined ? String(body.title).trim() : undefined;
    const description = body.description !== undefined ? String(body.description).trim() : undefined;
    const durationMinutes = body.durationMinutes !== undefined ? Number(body.durationMinutes) : undefined;
    const grade = body.grade !== undefined ? Number(body.grade) : undefined;
    const rawSeries =
      body.textbookSeries !== undefined ? String(body.textbookSeries).trim().toUpperCase() : undefined;

    if (title !== undefined && (title.length < 1 || title.length > 200)) {
      return NextResponse.json(
        { ok: false, error: "Tiêu đề đề thi phải có độ dài từ 1 đến 200 ký tự." },
        { status: 400 }
      );
    }

    if (grade !== undefined && (!Number.isInteger(grade) || ![10, 11, 12].includes(grade))) {
      return NextResponse.json(
        { ok: false, error: "Khối lớp phải là số nguyên thuộc {10, 11, 12}." },
        { status: 400 }
      );
    }

    if (rawSeries !== undefined && !["KNTT", "CTST", "CD"].includes(rawSeries)) {
      return NextResponse.json(
        { ok: false, error: "Bộ sách giáo khoa không hợp lệ (chỉ chấp nhận KNTT, CTST, CD)." },
        { status: 400 }
      );
    }
    const textbookSeries = rawSeries as TextbookSeries | undefined;

    if (
      durationMinutes !== undefined &&
      (!Number.isInteger(durationMinutes) || durationMinutes < 5 || durationMinutes > 300)
    ) {
      return NextResponse.json(
        { ok: false, error: "Thời lượng làm bài phải là số nguyên từ 5 đến 300 phút." },
        { status: 400 }
      );
    }

    const existing = await prisma.exam.findUnique({
      where: { id },
      include: { _count: { select: { questions: true } } },
    });
    if (!existing) {
      return NextResponse.json(
        { ok: false, error: "Không tìm thấy đề thi cần cập nhật." },
        { status: 404 }
      );
    }

    if (isPublished === true && existing._count.questions === 0) {
      return NextResponse.json(
        {
          ok: false,
          error: "Không thể công khai đề thi khi chưa có câu hỏi nào (0 câu hỏi). Hãy thêm câu hỏi trước.",
        },
        { status: 400 }
      );
    }

    const updated = await prisma.exam.update({
      where: { id },
      data: {
        ...(isPublished !== undefined && { isPublished }),
        ...(title !== undefined && { title }),
        ...(description !== undefined && { description }),
        ...(grade !== undefined && { grade }),
        ...(textbookSeries !== undefined && { textbookSeries }),
        ...(durationMinutes !== undefined && { durationMinutes }),
      },
    });

    return NextResponse.json({
      ok: true,
      message: `Đã cập nhật trạng thái đề thi "${updated.title}" thành ${
        updated.isPublished ? "ĐÃ PHÊ DUYỆT (CÔNG KHAI)" : "TẠM KHÓA / CHỜ DUYỆT"
      }.`,
      exam: updated,
    });
  } catch (error) {
    return apiErrorResponse(
      error,
      { route: "PATCH /api/admin/exams/[id]" },
      "Lỗi máy chủ khi cập nhật đề thi."
    );
  }
}

/**
 * DELETE /api/admin/exams/[id]
 * Xóa đề thi khỏi hệ thống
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
    const exam = await prisma.exam.findUnique({ where: { id } });
    if (!exam) {
      return NextResponse.json(
        { ok: false, error: "Không tìm thấy đề thi cần xóa." },
        { status: 404 }
      );
    }

    await prisma.exam.delete({ where: { id } });

    return NextResponse.json({
      ok: true,
      message: `Đã xóa đề thi "${exam.title}" (${exam.code}) thành công.`,
    });
  } catch (error) {
    return apiErrorResponse(
      error,
      { route: "DELETE /api/admin/exams/[id]" },
      "Lỗi máy chủ khi xóa đề thi."
    );
  }
}
