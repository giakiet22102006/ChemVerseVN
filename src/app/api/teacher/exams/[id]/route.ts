import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuthenticatedApi } from "@/lib/session-guard";
import { captureServerException, logStructuredEvent } from "@/lib/observability";
import {
  buildExamMetadataUpdate,
  buildQuestionPayload,
  deleteExamQuestion,
  formatQuestionForEditor,
  loadAuthorizedExam,
} from "./_helpers";

export const dynamic = "force-dynamic";

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/**
 * GET /api/teacher/exams/[id]
 * Lấy chi tiết đề thi và toàn bộ câu hỏi cho chủ sở hữu (TEACHER) hoặc ADMIN
 */
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuthenticatedApi(req, ["TEACHER", "ADMIN"]);
  if (!auth.ok) {
    return auth.response;
  }

  const { id } = await params;

  try {
    const res = await loadAuthorizedExam(id, auth.user);
    if (!res.ok) return res.response;

    const { exam } = res;
    return NextResponse.json({
      ok: true,
      exam: {
        id: exam.id,
        code: exam.code,
        title: exam.title,
        description: exam.description,
        grade: exam.grade,
        textbookSeries: exam.textbookSeries,
        durationMinutes: exam.durationMinutes,
        totalScore: exam.totalScore,
        isPublished: exam.isPublished,
        isAiGenerated: exam.isAiGenerated,
        createdById: exam.createdById,
        createdBy: exam.createdBy,
        questionCount: exam._count.questions,
        submissionCount: exam._count.submissions,
        createdAt: exam.createdAt.toISOString(),
        questions: exam.questions.map(formatQuestionForEditor),
      },
    });
  } catch (error: unknown) {
    void captureServerException(error, { route: "GET /api/teacher/exams/[id]" });
    return NextResponse.json(
      { ok: false, error: "Lỗi tải chi tiết đề thi: " + getErrorMessage(error) },
      { status: 500 }
    );
  }
}

/**
 * PATCH /api/teacher/exams/[id]
 * - Cập nhật metadata đề thi (title, description, grade, textbookSeries, durationMinutes, isPublished)
 * - Chặn xuất bản (isPublished = true) nếu đề có 0 câu hỏi (HTTP 400)
 * - Cập nhật hoặc xóa từng câu hỏi khi truyền questionId
 */
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuthenticatedApi(req, ["TEACHER", "ADMIN"]);
  if (!auth.ok) {
    return auth.response;
  }

  const { id } = await params;

  try {
    const res = await loadAuthorizedExam(id, auth.user);
    if (!res.ok) return res.response;
    const { exam } = res;

    const body = (await req.json()) as Record<string, unknown>;

    // 1. Xóa câu hỏi thông qua PATCH action
    if (body.action === "DELETE_QUESTION" && body.questionId) {
      return deleteExamQuestion(exam, String(body.questionId));
    }

    // 2. Cập nhật câu hỏi cụ thể
    if (body.questionId || body.action === "UPDATE_QUESTION") {
      const questionId = String(body.questionId || "");
      if (!questionId) {
        return NextResponse.json(
          { ok: false, error: "Thiếu mã câu hỏi (questionId) cần cập nhật." },
          { status: 400 }
        );
      }

      const existingQuestion = await prisma.question.findUnique({
        where: { id: questionId },
      });
      if (!existingQuestion || existingQuestion.examId !== exam.id) {
        return NextResponse.json(
          { ok: false, error: "Không tìm thấy câu hỏi thuộc đề thi này." },
          { status: 404 }
        );
      }

      const built = buildQuestionPayload(body, existingQuestion.orderIndex);
      if (!built.ok) {
        return NextResponse.json({ ok: false, error: built.error }, { status: 400 });
      }

      const updatedQuestion = await prisma.question.update({
        where: { id: existingQuestion.id },
        data: built.data,
      });

      return NextResponse.json({
        ok: true,
        question: formatQuestionForEditor(updatedQuestion),
        message: `Đã cập nhật Câu ${updatedQuestion.orderIndex} thành công.`,
      });
    }

    // 3. Cập nhật thông tin đề thi & trạng thái isPublished
    const metadataResult = buildExamMetadataUpdate(body, exam._count.questions);
    if (!metadataResult.ok) {
      return NextResponse.json(
        { ok: false, error: metadataResult.error },
        { status: 400 }
      );
    }

    const updatedExam = await prisma.exam.update({
      where: { id: exam.id },
      data: metadataResult.data,
    });

    return NextResponse.json({
      ok: true,
      exam: {
        ...updatedExam,
        questionCount: exam._count.questions,
        createdAt: updatedExam.createdAt.toISOString(),
      },
      message:
        body.isPublished !== undefined
          ? updatedExam.isPublished
            ? `Đã xuất bản đề thi "${updatedExam.title}" thành công.`
            : `Đã chuyển đề thi "${updatedExam.title}" về trạng thái nháp.`
          : `Đã cập nhật thông tin đề thi "${updatedExam.title}".`,
    });
  } catch (error: unknown) {
    void captureServerException(error, { route: "PATCH /api/teacher/exams/[id]" });
    return NextResponse.json(
      { ok: false, error: "Lỗi cập nhật đề thi: " + getErrorMessage(error) },
      { status: 500 }
    );
  }
}

/**
 * POST /api/teacher/exams/[id]
 * Thêm mới 1 câu hỏi (MULTIPLE_CHOICE / TRUE_FALSE_GROUP / SHORT_ANSWER) hoặc xử lý DELETE_QUESTION
 */
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuthenticatedApi(req, ["TEACHER", "ADMIN"]);
  if (!auth.ok) {
    return auth.response;
  }

  const { id } = await params;

  try {
    const res = await loadAuthorizedExam(id, auth.user);
    if (!res.ok) return res.response;
    const { exam } = res;

    const body = (await req.json()) as Record<string, unknown>;

    if (body.action === "DELETE_QUESTION" && body.questionId) {
      return deleteExamQuestion(exam, String(body.questionId));
    }

    const maxOrder = exam.questions.reduce(
      (max, q) => (q.orderIndex > max ? q.orderIndex : max),
      0
    );

    const built = buildQuestionPayload(body, maxOrder + 1);
    if (!built.ok) {
      return NextResponse.json({ ok: false, error: built.error }, { status: 400 });
    }

    const created = await prisma.question.create({
      data: {
        examId: exam.id,
        ...built.data,
      },
    });

    return NextResponse.json(
      {
        ok: true,
        question: formatQuestionForEditor(created),
        message: `Đã thêm Câu ${created.orderIndex} vào đề thi.`,
      },
      { status: 201 }
    );
  } catch (error: unknown) {
    void captureServerException(error, { route: "POST /api/teacher/exams/[id]" });
    return NextResponse.json(
      { ok: false, error: "Lỗi thêm câu hỏi vào đề thi: " + getErrorMessage(error) },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/teacher/exams/[id]?questionId=...
 * Xóa một câu hỏi cụ thể khỏi đề thi
 */
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuthenticatedApi(req, ["TEACHER", "ADMIN"]);
  if (!auth.ok) {
    return auth.response;
  }

  const { id } = await params;

  try {
    const res = await loadAuthorizedExam(id, auth.user);
    if (!res.ok) return res.response;
    const { exam } = res;

    const { searchParams } = new URL(req.url);
    let questionId = searchParams.get("questionId");
    if (!questionId) {
      try {
        const body = (await req.json()) as { questionId?: string };
        questionId = body.questionId || null;
      } catch (parseErr) {
        logStructuredEvent("warn", "teacher_exam_delete_body_parse_failed", {
          route: "DELETE /api/teacher/exams/[id]",
          error: getErrorMessage(parseErr),
        });
      }
    }

    if (!questionId) {
      return NextResponse.json(
        { ok: false, error: "Thiếu mã câu hỏi (questionId) cần xóa." },
        { status: 400 }
      );
    }

    return deleteExamQuestion(exam, String(questionId));
  } catch (error: unknown) {
    void captureServerException(error, { route: "DELETE /api/teacher/exams/[id]" });
    return NextResponse.json(
      { ok: false, error: "Lỗi xóa câu hỏi: " + getErrorMessage(error) },
      { status: 500 }
    );
  }
}
