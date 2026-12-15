import { NextResponse } from "next/server";
import { Prisma, QuestionType, TextbookSeries } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { logStructuredEvent } from "@/lib/observability";

export type AuthorizedUser = {
  id: string;
  role: string;
};

export interface QuestionPayloadData {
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
  topicId: string | null;
}

export interface EditorQuestionInput {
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
}

interface RawStatementInput {
  key?: unknown;
  text?: unknown;
  isTrue?: unknown;
  trapExplanation?: unknown;
}

interface QuestionBaseFields {
  type: QuestionType;
  partNumber: number;
  orderIndex: number;
  cognitiveLevel: string;
  stem: string;
  explanation: string;
  conservationMethod: string | null;
  commonMisconception: string | null;
  topicId: string | null;
}

type BuildResult = { ok: true; data: QuestionPayloadData } | { ok: false; error: string };

export async function loadAuthorizedExam(examId: string, user: AuthorizedUser) {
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
      response: NextResponse.json({ ok: false, error: "Không tìm thấy đề thi." }, { status: 404 }),
    };
  }

  if (user.role !== "ADMIN" && exam.createdById !== user.id) {
    return {
      ok: false as const,
      response: NextResponse.json(
        { ok: false, error: "Bạn chỉ có quyền xem hoặc chỉnh sửa đề thi do chính mình tạo." },
        { status: 403 }
      ),
    };
  }

  return { ok: true as const, exam };
}

export function formatQuestionForEditor(q: EditorQuestionInput) {
  let options: Record<string, string> | null = null;
  if (q.optionsJson) {
    try {
      options = JSON.parse(q.optionsJson) as Record<string, string>;
    } catch (parseErr) {
      logStructuredEvent("warn", "teacher_exam_question_options_parse_failed", {
        questionId: q.id,
        error: parseErr instanceof Error ? parseErr.message : String(parseErr),
      });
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
      statements = JSON.parse(q.statementsJson) as Array<{
        key: string;
        text: string;
        isTrue: boolean;
        trapExplanation?: string;
      }>;
    } catch (parseErr) {
      logStructuredEvent("warn", "teacher_exam_question_statements_parse_failed", {
        questionId: q.id,
        error: parseErr instanceof Error ? parseErr.message : String(parseErr),
      });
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

function resolveQuestionType(body: Record<string, unknown>): QuestionType {
  const rawType = String(body.type || "").toUpperCase();
  if (
    rawType === "MULTIPLE_CHOICE" ||
    rawType === "TRUE_FALSE_GROUP" ||
    rawType === "SHORT_ANSWER"
  ) {
    return rawType as QuestionType;
  }
  const rawPart = Number(body.partNumber);
  if (rawPart === 2) return QuestionType.TRUE_FALSE_GROUP;
  if (rawPart === 3) return QuestionType.SHORT_ANSWER;
  return QuestionType.MULTIPLE_CHOICE;
}

function parseJsonOrNull(raw: unknown, eventName: string): unknown {
  if (typeof raw !== "string") return null;
  try {
    return JSON.parse(raw);
  } catch (parseErr) {
    logStructuredEvent("warn", eventName, {
      error: parseErr instanceof Error ? parseErr.message : String(parseErr),
    });
    return null;
  }
}

function buildMultipleChoicePayload(
  body: Record<string, unknown>,
  base: QuestionBaseFields
): BuildResult {
  const optionsObj = (body.options ??
    parseJsonOrNull(body.optionsJson, "teacher_exam_payload_options_parse_failed")) as
    | Record<string, unknown>
    | null
    | undefined;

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

  const correctOption = String(body.correctOption || "").trim().toUpperCase();
  if (!["A", "B", "C", "D"].includes(correctOption)) {
    return { ok: false, error: "Đáp án đúng (correctOption) phải là A, B, C hoặc D." };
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

function buildTrueFalsePayload(
  body: Record<string, unknown>,
  base: QuestionBaseFields
): BuildResult {
  const statementsList =
    body.statements ??
    parseJsonOrNull(body.statementsJson, "teacher_exam_payload_statements_parse_failed");

  if (!Array.isArray(statementsList) || statementsList.length !== 4) {
    return { ok: false, error: "Câu Đúng/Sai phải có đủ 4 mệnh đề (a, b, c, d)." };
  }

  const typedStatements = statementsList as RawStatementInput[];
  const keys = ["a", "b", "c", "d"] as const;
  const normalizedStatements = keys.map((k, idx) => {
    const item = typedStatements.find((s) => s?.key === k) || typedStatements[idx];
    return {
      key: k,
      text: String(item?.text || "").trim(),
      isTrue: Boolean(item?.isTrue),
      trapExplanation: String(item?.trapExplanation || "").trim(),
    };
  });

  if (normalizedStatements.some((st) => !st.text)) {
    return { ok: false, error: "Cả 4 mệnh đề (a, b, c, d) đều phải có nội dung văn bản." };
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

function parseLocaleNumber(raw: unknown): number {
  if (typeof raw === "number") return raw;
  if (raw === undefined || raw === null) return Number.NaN;
  const str = String(raw).trim();
  return str === "" ? Number.NaN : Number(str.replace(",", "."));
}

function buildShortAnswerPayload(
  body: Record<string, unknown>,
  base: QuestionBaseFields
): BuildResult {
  const parsedVal = parseLocaleNumber(body.shortAnswerValue);
  if (!Number.isFinite(parsedVal)) {
    return {
      ok: false,
      error: "Câu trả lời ngắn phải có đáp số dạng số hợp lệ (shortAnswerValue).",
    };
  }

  const rawTol = body.shortAnswerTolerance;
  const isTolEmpty = rawTol === undefined || rawTol === null || String(rawTol).trim() === "";
  const parsedTol = isTolEmpty ? 0.05 : parseLocaleNumber(rawTol);

  if (!Number.isFinite(parsedTol) || parsedTol < 0) {
    return { ok: false, error: "Dung sai (shortAnswerTolerance) phải là số không âm." };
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

export function buildQuestionPayload(
  body: Record<string, unknown>,
  defaultOrderIndex: number
): BuildResult {
  const type = resolveQuestionType(body);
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

  const base: QuestionBaseFields = {
    type,
    partNumber,
    orderIndex,
    cognitiveLevel,
    stem,
    explanation:
      String(body.explanation || "").trim() ||
      "Lời giải chi tiết theo Chương trình GDPT 2018.",
    conservationMethod: body.conservationMethod ? String(body.conservationMethod).trim() || null : null,
    commonMisconception: body.commonMisconception
      ? String(body.commonMisconception).trim() || null
      : null,
    topicId: body.topicId ? String(body.topicId).trim() || null : null,
  };

  if (type === QuestionType.MULTIPLE_CHOICE) {
    return buildMultipleChoicePayload(body, base);
  }
  if (type === QuestionType.TRUE_FALSE_GROUP) {
    return buildTrueFalsePayload(body, base);
  }
  return buildShortAnswerPayload(body, base);
}

export function buildExamMetadataUpdate(
  body: Record<string, unknown>,
  questionCount: number
): { ok: true; data: Prisma.ExamUpdateInput } | { ok: false; error: string } {
  const updateData: Prisma.ExamUpdateInput = {};

  if (body.title !== undefined) {
    const trimmedTitle = String(body.title).trim();
    if (!trimmedTitle) {
      return { ok: false, error: "Tiêu đề đề thi không được để trống." };
    }
    updateData.title = trimmedTitle;
  }

  if (body.description !== undefined) {
    updateData.description = String(body.description).trim();
  }

  if (body.grade !== undefined) {
    const g = Number(body.grade);
    if (![10, 11, 12].includes(g)) {
      return { ok: false, error: "Khối lớp phải là 10, 11 hoặc 12." };
    }
    updateData.grade = g;
  }

  if (body.textbookSeries !== undefined) {
    const validSeries: TextbookSeries[] = ["KNTT", "CTST", "CD"];
    if (!validSeries.includes(body.textbookSeries as TextbookSeries)) {
      return { ok: false, error: "Bộ sách giáo khoa phải là KNTT, CTST hoặc CD." };
    }
    updateData.textbookSeries = body.textbookSeries as TextbookSeries;
  }

  if (body.durationMinutes !== undefined) {
    const dur = Number(body.durationMinutes);
    if (!Number.isFinite(dur) || dur < 1 || dur > 300) {
      return { ok: false, error: "Thời lượng làm bài phải từ 1 đến 300 phút." };
    }
    updateData.durationMinutes = Math.round(dur);
  }

  if (body.isPublished !== undefined) {
    const nextPublished = Boolean(body.isPublished);
    if (nextPublished && questionCount === 0) {
      return {
        ok: false,
        error: "Không thể xuất bản đề thi khi chưa có câu hỏi nào (0 câu hỏi).",
      };
    }
    updateData.isPublished = nextPublished;
  }

  return { ok: true, data: updateData };
}

export async function deleteExamQuestion(
  exam: { id: string; isPublished: boolean },
  questionId: string
): Promise<NextResponse> {
  const result = await prisma.$transaction(async (tx) => {
    const targetQuestion = await tx.question.findUnique({ where: { id: questionId } });
    if (!targetQuestion || targetQuestion.examId !== exam.id) {
      return null;
    }

    await tx.question.delete({ where: { id: targetQuestion.id } });
    const remainingCount = await tx.question.count({ where: { examId: exam.id } });
    if (remainingCount === 0 && exam.isPublished) {
      await tx.exam.update({ where: { id: exam.id }, data: { isPublished: false } });
    }
    return { deletedQuestionId: targetQuestion.id, remainingCount };
  });

  if (!result) {
    return NextResponse.json(
      { ok: false, error: "Không tìm thấy câu hỏi thuộc đề thi này." },
      { status: 404 }
    );
  }

  return NextResponse.json({
    ok: true,
    deletedQuestionId: result.deletedQuestionId,
    remainingQuestionCount: result.remainingCount,
    message: "Đã xóa câu hỏi khỏi đề thi.",
  });
}
