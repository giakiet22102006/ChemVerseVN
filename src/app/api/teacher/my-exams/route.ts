import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuthenticatedApi } from "@/lib/session-guard";

export const dynamic = "force-dynamic";

/**
 * GET /api/teacher/my-exams
 * Lấy danh sách đề thi do giáo viên hiện tại tạo
 */
export async function GET(req: NextRequest) {
  const auth = await requireAuthenticatedApi(req, ["TEACHER"]);
  if (!auth.ok) {
    return auth.response;
  }

  try {
    const exams = await prisma.exam.findMany({
      where: {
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
      take: 50,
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
        isMine: ex.createdById === auth.user.id,
        questionCount: ex._count.questions,
        submissionCount: ex._count.submissions,
        createdAt: ex.createdAt.toISOString(),
      })),
    });
  } catch (err: any) {
    console.error("[GET /api/teacher/my-exams] Error:", err);
    return NextResponse.json(
      { ok: false, error: "Không thể tải danh sách đề thi: " + err.message },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/teacher/my-exams
 * Xóa đề thi do chính giáo viên tạo
 */
export async function DELETE(req: NextRequest) {
  const auth = await requireAuthenticatedApi(req, ["TEACHER"]);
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

    if (!exam.createdById || exam.createdById !== auth.user.id) {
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
  } catch (err: any) {
    console.error("[DELETE /api/teacher/my-exams] Error:", err);
    return NextResponse.json(
      { ok: false, error: "Lỗi khi xóa đề thi: " + err.message },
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
  } catch (err: any) {
    console.error("[PATCH /api/teacher/my-exams] Error:", err);
    return NextResponse.json(
      { ok: false, error: "Lỗi cập nhật đề thi: " + err.message },
      { status: 500 }
    );
  }
}
