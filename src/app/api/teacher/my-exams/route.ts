import { NextRequest, NextResponse } from "next/server";
import { reportServerException } from "@/lib/api-error";
import { TextbookSeries } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAuthenticatedApi } from "@/lib/session-guard";
import { createExamWithUniqueCode, isPrismaExamCodeConflict } from "@/lib/exam-code";

export const dynamic = "force-dynamic";

/**
 * GET /api/teacher/my-exams
 * Lấy danh sách đề thi do giáo viên hiện tại tạo (hoặc toàn bộ nếu ADMIN)
 */
export async function GET(req: NextRequest) {
  const auth = await requireAuthenticatedApi(req, ["TEACHER", "ADMIN"]);
  if (!auth.ok) {
    return auth.response;
  }

  try {
    const isAdmin = auth.user.role === "ADMIN";
    const exams = await prisma.exam.findMany({
      where: isAdmin
        ? {}
        : {
            OR: [
              { createdById: auth.user.id },
              { isPublished: true },
            ],
          },
      include: {
        _count: {
          select: {
            questions: true,
            submissions: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
      take: isAdmin ? 100 : 50,
    });

    return NextResponse.json({
      ok: true,
      exams: exams.map((ex) => ({
        id: ex.id,
        code: ex.code,
        title: ex.title,
        description: ex.description,
        grade: ex.grade,
        textbookSeries: ex.textbookSeries,
        durationMinutes: ex.durationMinutes,
        totalScore: ex.totalScore,
        isPublished: ex.isPublished,
        isAiGenerated: ex.isAiGenerated,
        isMine: isAdmin || ex.createdById === auth.user.id,
        canEdit: isAdmin || ex.createdById === auth.user.id,
        questionCount: ex._count.questions,
        submissionCount: ex._count.submissions,
        createdAt: ex.createdAt.toISOString(),
      })),
    });
  } catch (err: unknown) {
    reportServerException(err, { route: "GET /api/teacher/my-exams" });
    return NextResponse.json(
      { ok: false, error: "Không thể tải danh sách đề thi." },
      { status: 500 }
    );
  }
}

/**
 * POST /api/teacher/my-exams
 * Khởi tạo đề thi nháp (manual draft) để giáo viên biên tập câu hỏi tại /teacher/questions?examId=...
 */
export async function POST(req: NextRequest) {
  const auth = await requireAuthenticatedApi(req, ["TEACHER", "ADMIN"]);
  if (!auth.ok) {
    return auth.response;
  }

  try {
    const body = await req.json();
    const title = String(body.title || "").trim();
    const description = String(
      body.description || "Đề thi Hóa học chuẩn cấu trúc THPT 2025 (Soạn thảo thủ công)."
    ).trim();
    const grade = [10, 11, 12].includes(Number(body.grade)) ? Number(body.grade) : 12;
    const validSeries: TextbookSeries[] = ["KNTT", "CTST", "CD"];
    const textbookSeries: TextbookSeries = validSeries.includes(body.textbookSeries)
      ? body.textbookSeries
      : TextbookSeries.KNTT;
    const durationMinutes =
      Number(body.durationMinutes) >= 5 && Number(body.durationMinutes) <= 300
        ? Math.round(Number(body.durationMinutes))
        : 50;

    if (!title) {
      return NextResponse.json(
        { ok: false, error: "Tiêu đề đề thi không được để trống." },
        { status: 400 }
      );
    }

    if (body.isPublished === true) {
      return NextResponse.json(
        {
          ok: false,
          error: "Không thể xuất bản ngay đề thi 0 câu hỏi. Hãy tạo bản nháp và thêm câu hỏi trước.",
        },
        { status: 400 }
      );
    }

    const requestedCode = body.code
      ? String(body.code)
          .trim()
          .toUpperCase()
          .replace(/[^A-Z0-9_-]/g, "")
          .slice(0, 32)
      : "";

    let exam;
    try {
      exam = requestedCode
        ? await prisma.exam.create({
            data: {
              code: requestedCode,
              title,
              description,
              grade,
              textbookSeries,
              durationMinutes,
              isPublished: false,
              isAiGenerated: false,
              createdById: auth.user.id,
            },
          })
        : await createExamWithUniqueCode(`CV-${new Date().getFullYear()}`, (code) =>
            prisma.exam.create({
              data: {
                code,
                title,
                description,
                grade,
                textbookSeries,
                durationMinutes,
                isPublished: false,
                isAiGenerated: false,
                createdById: auth.user.id,
              },
            })
          );
    } catch (createErr: unknown) {
      if (requestedCode && isPrismaExamCodeConflict(createErr)) {
        return NextResponse.json(
          { ok: false, code: "DUPLICATE_EXAM_CODE", error: `Mã đề "${requestedCode}" đã tồn tại.` },
          { status: 409 }
        );
      }
      throw createErr;
    }

    return NextResponse.json(
      {
        ok: true,
        exam: {
          ...exam,
          questionCount: 0,
          createdAt: exam.createdAt.toISOString(),
        },
        editQuestionsUrl: `/teacher/questions?examId=${exam.id}`,
        message: `Đã khởi tạo đề thi nháp "${exam.title}" (${exam.code}).`,
      },
      { status: 201 }
    );
  } catch (err: unknown) {
    reportServerException(err, { route: "POST /api/teacher/my-exams" });
    return NextResponse.json(
      { ok: false, error: "Lỗi khi khởi tạo đề thi mới." },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/teacher/my-exams
 * Xóa đề thi do chính giáo viên tạo (hoặc ADMIN)
 */
export async function DELETE(req: NextRequest) {
  const auth = await requireAuthenticatedApi(req, ["TEACHER", "ADMIN"]);
  if (!auth.ok) {
    return auth.response;
  }

  try {
    const { searchParams } = new URL(req.url);
    const examId = searchParams.get("id");

    if (!examId) {
      return NextResponse.json(
        { ok: false, error: "Thiếu ID đề thi cần xóa." },
        { status: 400 }
      );
    }

    const exam = await prisma.exam.findUnique({
      where: { id: examId },
    });

    if (!exam) {
      return NextResponse.json(
        { ok: false, error: "Không tìm thấy đề thi." },
        { status: 404 }
      );
    }

    if (auth.user.role !== "ADMIN" && (!exam.createdById || exam.createdById !== auth.user.id)) {
      return NextResponse.json(
        { ok: false, error: "Bạn chỉ có quyền xóa đề thi do chính mình tạo (không được xóa đề thi hệ thống)." },
        { status: 403 }
      );
    }

    await prisma.exam.delete({
      where: { id: examId },
    });

    return NextResponse.json({
      ok: true,
      message: "Đã xóa đề thi thành công.",
    });
  } catch (err: unknown) {
    reportServerException(err, { route: "DELETE /api/teacher/my-exams" });
    return NextResponse.json(
      { ok: false, error: "Lỗi khi xóa đề thi." },
      { status: 500 }
    );
  }
}

/**
 * PATCH /api/teacher/my-exams
 * Đổi tên / Cập nhật tiêu đề và mô tả đề thi do giáo viên tạo
 */
export async function PATCH(req: NextRequest) {
  const auth = await requireAuthenticatedApi(req, ["TEACHER", "ADMIN"]);
  if (!auth.ok) {
    return auth.response;
  }

  try {
    const body = await req.json();
    const { id, title, description, durationMinutes } = body;

    if (!id || typeof id !== "string") {
      return NextResponse.json(
        { ok: false, error: "Thiếu ID đề thi cần cập nhật." },
        { status: 400 }
      );
    }

    if (!title || typeof title !== "string" || !title.trim()) {
      return NextResponse.json(
        { ok: false, error: "Tiêu đề đề thi không được để trống." },
        { status: 400 }
      );
    }

    const exam = await prisma.exam.findUnique({
      where: { id },
    });

    if (!exam) {
      return NextResponse.json(
        { ok: false, error: "Không tìm thấy đề thi." },
        { status: 404 }
      );
    }

    // Kiểm tra quyền: chỉ tác giả hoặc ADMIN mới được sửa
    if (auth.user.role !== "ADMIN" && exam.createdById !== auth.user.id) {
      return NextResponse.json(
        { ok: false, error: "Bạn chỉ có thể chỉnh sửa đề thi do chính mình tạo." },
        { status: 403 }
      );
    }

    const updatedExam = await prisma.exam.update({
      where: { id },
      data: {
        title: title.trim(),
        description: description !== undefined ? String(description).trim() : exam.description,
        ...(durationMinutes && Number(durationMinutes) > 0 ? { durationMinutes: Number(durationMinutes) } : {}),
      },
    });

    return NextResponse.json({
      ok: true,
      message: "Cập nhật tên đề thi thành công.",
      exam: {
        id: updatedExam.id,
        code: updatedExam.code,
        title: updatedExam.title,
        description: updatedExam.description,
        durationMinutes: updatedExam.durationMinutes,
      },
    });
  } catch (err: unknown) {
    reportServerException(err, { route: "PATCH /api/teacher/my-exams" });
    return NextResponse.json(
      { ok: false, error: "Lỗi cập nhật đề thi." },
      { status: 500 }
    );
  }
}
