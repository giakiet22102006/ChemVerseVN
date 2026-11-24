import { NextRequest, NextResponse } from "next/server";
import { QuestionType, TextbookSeries } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAuthenticatedApi } from "@/lib/session-guard";

export const dynamic = "force-dynamic";

type AuthorizedUser = {
  id: string;
  role: string;
};

async function loadAuthorizedExam(examId: string, user: AuthorizedUser) {
  const exam = await prisma.exam.findUnique({
    where: { id: examId },
    include: {
      createdBy: {
        select: { id: true, fullName: true, email: true, role: true },
      },
      questions: {
        orderBy: [{ partNumber: "asc" }, { orderIndex: "asc" }],
      },
      _count: {
        select: { questions: true, submissions: true },
      },
    },
  });

  if (!exam) {
    return {
      ok: false as const,
      response: NextResponse.json(
        { ok: false, error: "Không tìm thấy đề thi." },
        { status: 404 }
      ),
    };
  }

  if (user.role !== "ADMIN" && exam.createdById !== user.id) {
    return {
      ok: false as const,
      response: NextResponse.json(
        {
          ok: false,
          error: "Bạn chỉ có quyền xem hoặc chỉnh sửa đề thi do chính mình tạo.",
        },
        { status: 403 }
      ),
    };
  }

  return { ok: true as const, exam };
}

function formatQuestionForEditor(q: {
  id: string;
  examId: string | null;
  topicId: string | null;
  type: QuestionType;
  partNumber: number;
  orderIndex: number;
  cognitiveLevel: string;
  stem: string;
  optionsJson: string | null;
  correctOption: string | null;
  statementsJson: string | null;
  shortAnswerValue: number | null;
  shortAnswerTolerance: number | null;
  shortAnswerUnit: string | null;
  explanation: string;
  conservationMethod: string | null;
  commonMisconception: string | null;
  createdAt: Date;
}) {
  let options: Record<string, string> | null = null;
  if (q.optionsJson) {
    try {
      options = JSON.parse(q.optionsJson);
    } catch {
      options = null;
    }
  }

  let statements: Array<{
    key: string;
    text: string;
    isTrue: boolean;
    trapExplanation?: string;
  }> | null = null;
  if (q.statementsJson) {
    try {
      statements = JSON.parse(q.statementsJson);
    } catch {
      statements = null;
    }
  }

  return {
    ...q,
    options,
    statements,
    createdAt: q.createdAt.toISOString(),
  };
}

function buildQuestionPayload(
  body: any,
  defaultOrderIndex: number
):
  | { ok: true; data: Record<string, any> }
  | { ok: false; error: string } {
  const rawType = String(body.type || "").toUpperCase();
  const rawPart = Number(body.partNumber);
  let type: QuestionType;
  if (
    rawType === "MULTIPLE_CHOICE" ||
    rawType === "TRUE_FALSE_GROUP" ||
    rawType === "SHORT_ANSWER"
  ) {
    type = rawType as QuestionType;
  } else if (rawPart === 2) {
    type = QuestionType.TRUE_FALSE_GROUP;
  } else if (rawPart === 3) {
    type = QuestionType.SHORT_ANSWER;
  } else {
    type = QuestionType.MULTIPLE_CHOICE;
  }

  const partNumber =
    type === QuestionType.MULTIPLE_CHOICE
      ? 1
      : type === QuestionType.TRUE_FALSE_GROUP
      ? 2
      : 3;

  const stem = String(body.stem || "").trim();
  if (!stem) {
    return { ok: false, error: "Nội dung câu hỏi (stem) không được để trống." };
  }

  const validLevels = ["NHAN_BIET", "THONG_HIEU", "VAN_DUNG", "VAN_DUNG_CAO"];
  const cognitiveLevel = validLevels.includes(String(body.cognitiveLevel))
    ? String(body.cognitiveLevel)
    : "THONG_HIEU";

  const parsedOrder = Number(body.orderIndex);
  const orderIndex =
    Number.isFinite(parsedOrder) && parsedOrder > 0
      ? Math.round(parsedOrder)
      : defaultOrderIndex;

  const explanation =
    String(body.explanation || "").trim() ||
    "Lời giải chi tiết theo Chương trình GDPT 2018.";
  const conservationMethod = body.conservationMethod
    ? String(body.conservationMethod).trim() || null
    : null;
  const commonMisconception = body.commonMisconception
    ? String(body.commonMisconception).trim() || null
    : null;
  const topicId = body.topicId ? String(body.topicId).trim() || null : null;

  const base = {
    type,
    partNumber,
    orderIndex,
    cognitiveLevel,
    stem,
    explanation,
    conservationMethod,
    commonMisconception,
    topicId,
  };

  if (type === QuestionType.MULTIPLE_CHOICE) {
    let optionsObj = body.options;
    if (!optionsObj && typeof body.optionsJson === "string") {
      try {
        optionsObj = JSON.parse(body.optionsJson);
      } catch {
        optionsObj = null;
      }
    }
    const normalizedOptions = {
      A: String(optionsObj?.A || "").trim(),
      B: String(optionsObj?.B || "").trim(),
      C: String(optionsObj?.C || "").trim(),
      D: String(optionsObj?.D || "").trim(),
    };
    if (
      !normalizedOptions.A ||
      !normalizedOptions.B ||
      !normalizedOptions.C ||
      !normalizedOptions.D
    ) {
      return {
        ok: false,
        error: "Câu trắc nghiệm 4 lựa chọn phải có đầy đủ nội dung các phương án A, B, C, D.",
      };
    }

    const correctOption = String(body.correctOption || "")
      .trim()
      .toUpperCase();
    if (!["A", "B", "C", "D"].includes(correctOption)) {
      return {
        ok: false,
        error: "Đáp án đúng (correctOption) phải là A, B, C hoặc D.",
      };
    }

    return {
      ok: true,
      data: {
        ...base,
        optionsJson: JSON.stringify(normalizedOptions),
        correctOption,
        statementsJson: null,
        shortAnswerValue: null,
        shortAnswerTolerance: null,
        shortAnswerUnit: null,
      },
    };
  }

  if (type === QuestionType.TRUE_FALSE_GROUP) {
    let statementsList = body.statements;
    if (!statementsList && typeof body.statementsJson === "string") {
      try {
        statementsList = JSON.parse(body.statementsJson);
      } catch {
        statementsList = null;
      }
    }

    if (!Array.isArray(statementsList) || statementsList.length !== 4) {
      return {
        ok: false,
        error: "Câu Đúng/Sai phải có đủ 4 mệnh đề (a, b, c, d).",
      };
    }

    const keys = ["a", "b", "c", "d"] as const;
    const normalizedStatements = keys.map((k, idx) => {
      const item = statementsList.find((s: any) => s?.key === k) || statementsList[idx];
      return {
        key: k,
        text: String(item?.text || "").trim(),
        isTrue: Boolean(item?.isTrue),
        trapExplanation: String(item?.trapExplanation || "").trim(),
      };
    });

    if (normalizedStatements.some((st) => !st.text)) {
      return {
        ok: false,
        error: "Cả 4 mệnh đề (a, b, c, d) đều phải có nội dung văn bản.",
      };
    }

    return {
      ok: true,
      data: {
        ...base,
        optionsJson: null,
        correctOption: null,
        statementsJson: JSON.stringify(normalizedStatements),
        shortAnswerValue: null,
        shortAnswerTolerance: null,
        shortAnswerUnit: null,
      },
    };
  }

  // SHORT_ANSWER
  const rawVal = body.shortAnswerValue;
  const parsedVal =
    typeof rawVal === "number"
      ? rawVal
      : rawVal !== undefined && rawVal !== null && String(rawVal).trim() !== ""
      ? Number(String(rawVal).trim().replace(",", "."))
      : Number.NaN;

  if (!Number.isFinite(parsedVal)) {
    return {
      ok: false,
      error: "Câu trả lời ngắn phải có đáp số dạng số hợp lệ (shortAnswerValue).",
    };
  }

  const rawTol = body.shortAnswerTolerance;
  const parsedTol =
    rawTol === undefined || rawTol === null || String(rawTol).trim() === ""
      ? 0.05
      : typeof rawTol === "number"
      ? rawTol
      : Number(String(rawTol).trim().replace(",", "."));

  if (!Number.isFinite(parsedTol) || parsedTol < 0) {
    return {
      ok: false,
      error: "Dung sai (shortAnswerTolerance) phải là số không âm.",
    };
  }

  const shortAnswerUnit =
    body.shortAnswerUnit !== undefined ? String(body.shortAnswerUnit).trim() : "";

  return {
    ok: true,
    data: {
      ...base,
      optionsJson: null,
      correctOption: null,
      statementsJson: null,
      shortAnswerValue: parsedVal,
      shortAnswerTolerance: parsedTol,
      shortAnswerUnit,
    },
  };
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
  } catch (error: any) {
    console.error("[GET /api/teacher/exams/[id]] Error:", error);
    return NextResponse.json(
      { ok: false, error: "Lỗi tải chi tiết đề thi: " + error.message },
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

    const body = await req.json();

    // 1. Xóa câu hỏi thông qua PATCH action
    if (body.action === "DELETE_QUESTION" && body.questionId) {
      const targetQuestion = await prisma.question.findUnique({
        where: { id: String(body.questionId) },
      });
      if (!targetQuestion || targetQuestion.examId !== exam.id) {
        return NextResponse.json(
          { ok: false, error: "Không tìm thấy câu hỏi thuộc đề thi này." },
          { status: 404 }
        );
      }

      await prisma.question.delete({ where: { id: targetQuestion.id } });
      const remainingCount = await prisma.question.count({ where: { examId: exam.id } });
      if (remainingCount === 0 && exam.isPublished) {
        await prisma.exam.update({ where: { id: exam.id }, data: { isPublished: false } });
      }

      return NextResponse.json({
        ok: true,
        deletedQuestionId: targetQuestion.id,
        remainingQuestionCount: remainingCount,
        message: "Đã xóa câu hỏi khỏi đề thi.",
      });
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
    const updateData: Record<string, any> = {};
    if (body.title !== undefined) {
      const trimmedTitle = String(body.title).trim();
      if (!trimmedTitle) {
        return NextResponse.json(
          { ok: false, error: "Tiêu đề đề thi không được để trống." },
          { status: 400 }
        );
      }
      updateData.title = trimmedTitle;
    }
    if (body.description !== undefined) {
      updateData.description = String(body.description).trim();
    }
    if (body.grade !== undefined) {
      const g = Number(body.grade);
      if (![10, 11, 12].includes(g)) {
        return NextResponse.json(
          { ok: false, error: "Khối lớp phải là 10, 11 hoặc 12." },
          { status: 400 }
        );
      }
      updateData.grade = g;
    }
    if (body.textbookSeries !== undefined) {
      const validSeries: TextbookSeries[] = ["KNTT", "CTST", "CD"];
      if (!validSeries.includes(body.textbookSeries)) {
        return NextResponse.json(
          { ok: false, error: "Bộ sách giáo khoa phải là KNTT, CTST hoặc CD." },
          { status: 400 }
        );
      }
      updateData.textbookSeries = body.textbookSeries;
    }
    if (body.durationMinutes !== undefined) {
      const dur = Number(body.durationMinutes);
      if (!Number.isFinite(dur) || dur < 1 || dur > 300) {
        return NextResponse.json(
          { ok: false, error: "Thời lượng làm bài phải từ 1 đến 300 phút." },
          { status: 400 }
        );
      }
      updateData.durationMinutes = Math.round(dur);
    }
    if (body.isPublished !== undefined) {
      const nextPublished = Boolean(body.isPublished);
      if (nextPublished && exam._count.questions === 0) {
        return NextResponse.json(
          {
            ok: false,
            error: "Không thể xuất bản đề thi khi chưa có câu hỏi nào (0 câu hỏi).",
          },
          { status: 400 }
        );
      }
      updateData.isPublished = nextPublished;
    }

    const updatedExam = await prisma.exam.update({
      where: { id: exam.id },
      data: updateData,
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
  } catch (error: any) {
    console.error("[PATCH /api/teacher/exams/[id]] Error:", error);
    return NextResponse.json(
      { ok: false, error: "Lỗi cập nhật đề thi: " + error.message },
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

    const body = await req.json();

    if (body.action === "DELETE_QUESTION" && body.questionId) {
      const targetQuestion = await prisma.question.findUnique({
        where: { id: String(body.questionId) },
      });
      if (!targetQuestion || targetQuestion.examId !== exam.id) {
        return NextResponse.json(
          { ok: false, error: "Không tìm thấy câu hỏi thuộc đề thi này." },
          { status: 404 }
        );
      }

      await prisma.question.delete({ where: { id: targetQuestion.id } });
      const remainingCount = await prisma.question.count({ where: { examId: exam.id } });
      if (remainingCount === 0 && exam.isPublished) {
        await prisma.exam.update({ where: { id: exam.id }, data: { isPublished: false } });
      }

      return NextResponse.json({
        ok: true,
        deletedQuestionId: targetQuestion.id,
        remainingQuestionCount: remainingCount,
        message: "Đã xóa câu hỏi khỏi đề thi.",
      });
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
        type: built.data.type,
        partNumber: built.data.partNumber,
        orderIndex: built.data.orderIndex,
        cognitiveLevel: built.data.cognitiveLevel,
        stem: built.data.stem,
        optionsJson: built.data.optionsJson,
        correctOption: built.data.correctOption,
        statementsJson: built.data.statementsJson,
        shortAnswerValue: built.data.shortAnswerValue,
        shortAnswerTolerance: built.data.shortAnswerTolerance,
        shortAnswerUnit: built.data.shortAnswerUnit,
        explanation: built.data.explanation,
        conservationMethod: built.data.conservationMethod,
        commonMisconception: built.data.commonMisconception,
        topicId: built.data.topicId,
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
  } catch (error: any) {
    console.error("[POST /api/teacher/exams/[id]] Error:", error);
    return NextResponse.json(
      { ok: false, error: "Lỗi thêm câu hỏi vào đề thi: " + error.message },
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
        const body = await req.json();
        questionId = body.questionId || null;
      } catch {
        // Ignore empty body
      }
    }

    if (!questionId) {
      return NextResponse.json(
        { ok: false, error: "Thiếu mã câu hỏi (questionId) cần xóa." },
        { status: 400 }
      );
    }

    const targetQuestion = await prisma.question.findUnique({
      where: { id: String(questionId) },
    });
    if (!targetQuestion || targetQuestion.examId !== exam.id) {
      return NextResponse.json(
        { ok: false, error: "Không tìm thấy câu hỏi thuộc đề thi này." },
        { status: 404 }
      );
    }

    await prisma.question.delete({ where: { id: targetQuestion.id } });
    const remainingCount = await prisma.question.count({ where: { examId: exam.id } });
    if (remainingCount === 0 && exam.isPublished) {
      await prisma.exam.update({ where: { id: exam.id }, data: { isPublished: false } });
    }

    return NextResponse.json({
      ok: true,
      deletedQuestionId: targetQuestion.id,
      remainingQuestionCount: remainingCount,
      message: "Đã xóa câu hỏi khỏi đề thi.",
    });
  } catch (error: any) {
    console.error("[DELETE /api/teacher/exams/[id]] Error:", error);
    return NextResponse.json(
      { ok: false, error: "Lỗi xóa câu hỏi: " + error.message },
      { status: 500 }
    );
  }
}
