import { NextRequest, NextResponse } from "next/server";
import { Prisma, TextbookSeries } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAuthenticatedApi } from "@/lib/session-guard";
import { apiErrorResponse } from "@/lib/api-error";
import { createExamWithUniqueCode, isPrismaExamCodeConflict } from "@/lib/exam-code";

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
        { title: { contains: search, mode: "insensitive" } },
        { code: { contains: search, mode: "insensitive" } },
        { description: { contains: search, mode: "insensitive" } },
      ];
    }

    const exams = await prisma.exam.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: 200,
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
    return apiErrorResponse(
      error,
      { route: "GET /api/admin/exams" },
      "Lỗi máy chủ khi lấy danh sách đề thi."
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
    const requestedCode = body.code
      ? String(body.code)
          .trim()
          .toUpperCase()
          .replace(/[^A-Z0-9_-]/g, "")
          .slice(0, 32)
      : "";
    const title = String(body.title || "").trim();
    const description = String(body.description || "Đề thi kiểm tra kiến thức Hóa học THPT").trim();
    const grade = body.grade !== undefined && body.grade !== null && body.grade !== "" ? Number(body.grade) : 12;
    const rawSeries =
      body.textbookSeries !== undefined && body.textbookSeries !== null && body.textbookSeries !== ""
        ? String(body.textbookSeries).trim().toUpperCase()
        : "KNTT";
    const durationMinutes =
      body.durationMinutes !== undefined && body.durationMinutes !== null && body.durationMinutes !== ""
        ? Number(body.durationMinutes)
        : 50;
    const requestedPublish = body.isPublished === true;

    if (!title || title.length > 200) {
      return NextResponse.json(
        { ok: false, error: "Tiêu đề đề thi phải có độ dài từ 1 đến 200 ký tự." },
        { status: 400 }
      );
    }

    if (!Number.isInteger(grade) || ![10, 11, 12].includes(grade)) {
      return NextResponse.json(
        { ok: false, error: "Khối lớp phải là số nguyên thuộc {10, 11, 12}." },
        { status: 400 }
      );
    }

    if (!["KNTT", "CTST", "CD"].includes(rawSeries)) {
      return NextResponse.json(
        { ok: false, error: "Bộ sách giáo khoa không hợp lệ (chỉ chấp nhận KNTT, CTST, CD)." },
        { status: 400 }
      );
    }
    const textbookSeries = rawSeries as TextbookSeries;

    if (!Number.isInteger(durationMinutes) || durationMinutes < 5 || durationMinutes > 300) {
      return NextResponse.json(
        { ok: false, error: "Thời lượng làm bài phải là số nguyên từ 5 đến 300 phút." },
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
              createdById: auth.user.id,
            },
          })
        : await createExamWithUniqueCode("THPT2025-ADMIN", (code) =>
            prisma.exam.create({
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

    return NextResponse.json({
      ok: true,
      message: `Đã khởi tạo đề thi nháp "${exam.title}" (${exam.code}). Mở trình soạn câu hỏi để bổ sung nội dung trước khi công khai.`,
      exam,
      editQuestionsUrl: `/teacher/questions?examId=${exam.id}`,
    });
  } catch (error) {
    return apiErrorResponse(
      error,
      { route: "POST /api/admin/exams" },
      "Lỗi máy chủ khi tạo đề thi."
    );
  }
}
