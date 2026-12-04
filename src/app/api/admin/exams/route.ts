import { NextRequest, NextResponse } from "next/server";
import { Prisma, TextbookSeries } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAuthenticatedApi } from "@/lib/session-guard";
import { captureServerException } from "@/lib/observability";

export const dynamic = "force-dynamic";

/**
 * GET /api/admin/exams
 * Lấy danh sách đề thi kèm thông tin kiểm duyệt, số câu hỏi, lượt làm bài và điểm trung bình
 */
export async function GET(req: NextRequest) {
  const auth = await requireAuthenticatedApi(req, ["ADMIN"]);
  if (!auth.ok) {
    return auth.response;
  }

  const { searchParams } = new URL(req.url);
  const grade = searchParams.get("grade") || "ALL";
  const published = searchParams.get("published") || "ALL";
  const search = searchParams.get("search")?.trim() || "";

  try {
    const where: Prisma.ExamWhereInput = {};

    if (grade !== "ALL") {
      const g = parseInt(grade, 10);
      if (!isNaN(g)) where.grade = g;
    }

    if (published === "TRUE") {
      where.isPublished = true;
    } else if (published === "FALSE") {
      where.isPublished = false;
    }

    if (search) {
      where.OR = [
        { title: { contains: search } },
        { code: { contains: search.toUpperCase() } },
        { description: { contains: search } },
      ];
    }

    const exams = await prisma.exam.findMany({
      where,
      orderBy: { createdAt: "desc" },
      include: {
        createdBy: {
          select: {
            id: true,
            fullName: true,
            email: true,
            role: true,
          },
        },
        _count: {
          select: {
            questions: true,
          },
        },
      },
    });

    const examIds = exams.map((ex) => ex.id);
    const submissionAggs =
      examIds.length > 0
        ? await prisma.examSubmission.groupBy({
            by: ["examId"],
            where: { examId: { in: examIds } },
            _count: { _all: true },
            _avg: { totalScore: true },
          })
        : [];

    const statsByExamId = new Map(
      submissionAggs.map((g) => [
        g.examId,
        {
          count: g._count._all,
          avgScore:
            g._avg.totalScore !== null && g._avg.totalScore !== undefined
              ? Number(g._avg.totalScore.toFixed(2))
              : 0,
        },
      ])
    );

    const formattedExams = exams.map((ex) => {
      const stat = statsByExamId.get(ex.id);
      return {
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
        createdAt: ex.createdAt,
        createdBy: ex.createdBy,
        questionCount: ex._count.questions,
        submissionCount: stat?.count ?? 0,
        avgScore: stat?.avgScore ?? 0,
      };
    });

    return NextResponse.json({
      ok: true,
      exams: formattedExams,
      total: formattedExams.length,
    });
  } catch (error) {
    void captureServerException(error, { route: "GET /api/admin/exams" });
    return NextResponse.json(
      { ok: false, error: "Lỗi máy chủ khi lấy danh sách đề thi." },
      { status: 500 }
    );
  }
}

/**
 * POST /api/admin/exams
 * Tạo nhanh đề thi từ Admin
 */
export async function POST(req: NextRequest) {
  const auth = await requireAuthenticatedApi(req, ["ADMIN"]);
  if (!auth.ok) {
    return auth.response;
  }

  try {
    const body = await req.json();
    const code = String(body.code || `THPT2025-ADMIN-${Date.now().toString().slice(-4)}`).trim().toUpperCase();
    const title = String(body.title || "").trim();
    const description = String(body.description || "Đề thi kiểm tra kiến thức Hóa học THPT").trim();
    const grade = Number(body.grade || 12);
    const textbookSeries = (body.textbookSeries as TextbookSeries) || TextbookSeries.KNTT;
    const durationMinutes = Number(body.durationMinutes || 50);
    const requestedPublish = body.isPublished === true;

    if (!title) {
      return NextResponse.json(
        { ok: false, error: "Tiêu đề đề thi không được để trống." },
        { status: 400 }
      );
    }

    if (requestedPublish) {
      return NextResponse.json(
        {
          ok: false,
          error: "Không thể công khai đề thi khi chưa có câu hỏi nào. Đề thi mới được tạo ở trạng thái nháp để thêm câu hỏi trước.",
        },
        { status: 400 }
      );
    }

    const exam = await prisma.exam.create({
      data: {
        code,
        title,
        description,
        grade,
        textbookSeries,
        durationMinutes,
        isPublished: false,
        createdById: auth.user.id,
      },
    });

    return NextResponse.json({
      ok: true,
      message: `Đã khởi tạo đề thi nháp "${exam.title}" (${exam.code}). Mở trình soạn câu hỏi để bổ sung nội dung trước khi công khai.`,
      exam,
      editQuestionsUrl: `/teacher/questions?examId=${exam.id}`,
    });
  } catch (error) {
    void captureServerException(error, { route: "POST /api/admin/exams" });
    return NextResponse.json(
      { ok: false, error: "Lỗi máy chủ khi tạo đề thi." },
      { status: 500 }
    );
  }
}
