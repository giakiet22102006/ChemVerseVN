import { NextRequest, NextResponse } from "next/server";
import { reportServerException } from "@/lib/api-error";
import { QuestionType, TextbookSeries } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAuthenticatedApi } from "@/lib/session-guard";
import { logStructuredEvent  } from "@/lib/observability";
import { checkAiRateLimit } from "@/lib/gemini";
import { createExamWithUniqueCode } from "@/lib/exam-code";
import {
  extractTextFromFile,
  parseExamWithGemini,
  parseExamWithDeterministicRules,
  normalizeQuestions,
} from "@/lib/exam-parser/smart-exam-parser";
import { MAX_UPLOAD_EXAM_FILE_BYTES, MAX_UPLOAD_EXAM_QUESTIONS } from "./_helpers";

export const dynamic = "force-dynamic";

const VALID_OPTIONS = new Set(["A", "B", "C", "D"]);

async function handleMultipartExtract(req: NextRequest): Promise<NextResponse> {
  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    if (!file) {
      return NextResponse.json(
        { ok: false, error: "Vui lòng chọn file đề thi hợp lệ." },
        { status: 400 }
      );
    }

    // Kiểm tra dung lượng tối đa 10 MB TRƯỚC khi gọi arrayBuffer() để tránh OOM
    if (typeof file.size === "number" && file.size > MAX_UPLOAD_EXAM_FILE_BYTES) {
      return NextResponse.json(
        { ok: false, error: "Dung lượng file đề thi vượt quá giới hạn tối đa 10MB." },
        { status: 413 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    if (buffer.byteLength > MAX_UPLOAD_EXAM_FILE_BYTES) {
      return NextResponse.json(
        { ok: false, error: "Dung lượng file đề thi vượt quá giới hạn tối đa 10MB." },
        { status: 413 }
      );
    }

    const rawText = await extractTextFromFile(buffer, file.name);
    if (!rawText || !rawText.trim()) {
      return NextResponse.json(
        { ok: false, error: "Không tìm thấy nội dung văn bản trong file đã tải lên." },
        { status: 400 }
      );
    }

    const meta = parseExamWithDeterministicRules(rawText);
    return NextResponse.json({
      ok: true,
      action: "extract",
      fileName: file.name,
      rawText: rawText.trim(),
      suggestedTitle: meta.title,
      suggestedGrade: meta.grade,
      suggestedSeries: meta.textbookSeries,
      durationMinutes: meta.durationMinutes,
      estimatedQuestions: meta.questions.length,
      warnings: meta.warnings,
      missingAnswerCount: meta.missingAnswerCount,
    });
  } catch (extractErr: unknown) {
    reportServerException(extractErr, {
      route: "POST /api/teacher/upload-exam",
      stage: "file_extraction",
    });
    return NextResponse.json(
      { ok: false, error: "Không thể trích xuất nội dung file đề thi. Vui lòng kiểm tra định dạng file." },
      { status: 400 }
    );
  }
}

function tryParseDirectJsonExam(rawText: string): NextResponse | null {
  if (!rawText.startsWith("{") && !rawText.startsWith("[")) {
    return null;
  }

  try {
    const parsedJson = JSON.parse(rawText);
    const questionsList = Array.isArray(parsedJson) ? parsedJson : parsedJson.questions || [];
    if (questionsList.length === 0) return null;

    const normalized = normalizeQuestions(questionsList);
    const missingCount = normalized.filter((q) => q.missingAnswerKey).length;
    return NextResponse.json({
      ok: true,
      parsedVia: "JSON_DIRECT",
      suggestedTitle: parsedJson.title || "Đề thi Hóa học THPT (File Upload)",
      suggestedGrade: parsedJson.grade || 12,
      suggestedSeries: parsedJson.textbookSeries || "KNTT",
      durationMinutes: parsedJson.durationMinutes || 50,
      questions: normalized,
      warnings:
        missingCount > 0
          ? [`Có ${missingCount} câu hỏi trong file JSON chưa có đáp án chuẩn.`]
          : [],
      missingAnswerCount: missingCount,
    });
  } catch (parseErr) {
    logStructuredEvent("warn", "upload_exam_json_parse_skipped", {
      route: "POST /api/teacher/upload-exam",
      error: parseErr instanceof Error ? parseErr.message : String(parseErr),
    });
    return null;
  }
}

const MAX_PARSE_RAW_TEXT_CHARS = 100_000;

async function handleParseAction(
  body: Record<string, unknown>,
  userId: string
): Promise<NextResponse> {
  const aiRate = await checkAiRateLimit(userId, 10, 60_000, "parse-exam");
  if (!aiRate.allowed) {
    return NextResponse.json(
      {
        ok: false,
        code: "AI_RATE_LIMIT_EXCEEDED",
        error: `Bạn đã phân tích đề bằng AI quá nhanh. Vui lòng thử lại sau ${aiRate.retryAfterSeconds ?? 60} giây.`,
      },
      {
        status: 429,
        headers: { "Retry-After": String(aiRate.retryAfterSeconds ?? 60) },
      }
    );
  }

  const rawText = String(body.rawText || "").trim();
  if (!rawText) {
    return NextResponse.json(
      { ok: false, error: "Nội dung đề thi rỗng. Vui lòng nạp file hoặc dán văn bản đề thi." },
      { status: 400 }
    );
  }
  if (rawText.length > MAX_PARSE_RAW_TEXT_CHARS) {
    return NextResponse.json(
      { ok: false, error: "Nội dung văn bản đề thi vượt quá giới hạn tối đa 100.000 ký tự." },
      { status: 413 }
    );
  }

  const directJsonResponse = tryParseDirectJsonExam(rawText);
  if (directJsonResponse) {
    return directJsonResponse;
  }

  try {
    const aiResult = await parseExamWithGemini(rawText, 18000);
    if (aiResult && aiResult.questions.length >= 5) {
      return NextResponse.json(aiResult);
    }
  } catch (aiErr: unknown) {
    logStructuredEvent("warn", "upload_exam_ai_parse_fallback", {
      route: "POST /api/teacher/upload-exam",
      error: aiErr instanceof Error ? aiErr.message : String(aiErr),
    });
  }

  const smartResult = parseExamWithDeterministicRules(rawText);
  return NextResponse.json(smartResult);
}

function parseOptionalShortAnswerNumber(rawShort: unknown): number | null {
  if (typeof rawShort === "number") {
    return Number.isFinite(rawShort) ? rawShort : null;
  }
  if (rawShort === undefined || rawShort === null) return null;
  const trimmed = String(rawShort).trim();
  if (!trimmed) return null;
  const parsed = Number(trimmed.replace(",", "."));
  return Number.isFinite(parsed) ? parsed : null;
}

function mapUploadQuestionToPrisma(q: Record<string, unknown>, idx: number) {
  const partNumber = Number(q.partNumber || 1);
  const orderIndex = Number(q.orderIndex || idx + 1);
  const cognitiveLevel =
    typeof q.cognitiveLevel === "string" && q.cognitiveLevel
      ? q.cognitiveLevel
      : "THONG_HIEU";
  const stem = String(q.stem || `Câu ${orderIndex}`).trim();
  const explanation = String(q.explanation || "").trim();

  if (partNumber === 1) {
    const options = q.options || {
      A: "Phương án A",
      B: "Phương án B",
      C: "Phương án C",
      D: "Phương án D",
    };
    const normalizedOption = String(q.correctOption || "A").trim().toUpperCase();
    return {
      type: QuestionType.MULTIPLE_CHOICE,
      partNumber: 1,
      orderIndex,
      cognitiveLevel,
      stem,
      optionsJson: JSON.stringify(options),
      correctOption: VALID_OPTIONS.has(normalizedOption) ? normalizedOption : "A",
      explanation,
    };
  }

  if (partNumber === 2) {
    const statements = q.statements || [
      { key: "a", text: "Mệnh đề a", isTrue: true, trapExplanation: "" },
      { key: "b", text: "Mệnh đề b", isTrue: false, trapExplanation: "" },
      { key: "c", text: "Mệnh đề c", isTrue: true, trapExplanation: "" },
      { key: "d", text: "Mệnh đề d", isTrue: false, trapExplanation: "" },
    ];
    return {
      type: QuestionType.TRUE_FALSE_GROUP,
      partNumber: 2,
      orderIndex,
      cognitiveLevel,
      stem,
      statementsJson: JSON.stringify(statements),
      explanation,
    };
  }

  const rawTol = Number(q.shortAnswerTolerance);
  return {
    type: QuestionType.SHORT_ANSWER,
    partNumber: 3,
    orderIndex,
    cognitiveLevel,
    stem,
    shortAnswerValue: parseOptionalShortAnswerNumber(q.shortAnswerValue),
    shortAnswerTolerance: Number.isFinite(rawTol) && rawTol >= 0 ? rawTol : 0.05,
    shortAnswerUnit: String(q.shortAnswerUnit || ""),
    explanation,
  };
}

function validatePublishQuestions(questions: unknown[]): string | null {
  if (questions.length === 0) {
    return "Đề thi phải có ít nhất 1 câu hỏi được trích xuất.";
  }
  if (questions.length > MAX_UPLOAD_EXAM_QUESTIONS) {
    return `Số lượng câu hỏi vượt quá giới hạn tối đa ${MAX_UPLOAD_EXAM_QUESTIONS} câu mỗi đề.`;
  }

  for (let i = 0; i < questions.length; i++) {
    const q = questions[i] as Record<string, unknown> | null;
    if (!q || typeof q !== "object") {
      return `Câu hỏi thứ ${i + 1} không hợp lệ.`;
    }
    const partNumber = Number(q.partNumber || 1);
    if (partNumber === 1 && q.correctOption !== undefined && q.correctOption !== null && q.correctOption !== "") {
      const opt = String(q.correctOption).trim().toUpperCase();
      if (!VALID_OPTIONS.has(opt)) {
        return `Câu ${i + 1}: Đáp án đúng (correctOption) phải là A, B, C hoặc D.`;
      }
    }
  }
  return null;
}

async function handlePublishAction(
  body: Record<string, unknown>,
  teacherId: string
): Promise<NextResponse> {
  const title = String(body.title || "").trim();
  const description = String(
    body.description || "Đề thi do giáo viên tải lên và xuất bản trên ChemVerse VN"
  ).trim();
  const grade = Number(body.grade ?? 12);
  const textbookSeries: TextbookSeries =
    body.textbookSeries === "CTST"
      ? TextbookSeries.CTST
      : body.textbookSeries === "CD"
      ? TextbookSeries.CD
      : TextbookSeries.KNTT;
  const durationMinutes = Number(body.durationMinutes ?? 50);
  const questions = Array.isArray(body.questions) ? body.questions : [];

  if (!title) {
    return NextResponse.json(
      { ok: false, error: "Tiêu đề đề thi không được để trống." },
      { status: 400 }
    );
  }
  if (![10, 11, 12].includes(grade)) {
    return NextResponse.json(
      { ok: false, error: "Khối lớp phải là 10, 11 hoặc 12." },
      { status: 400 }
    );
  }
  if (!Number.isFinite(durationMinutes) || durationMinutes < 1 || durationMinutes > 300) {
    return NextResponse.json(
      { ok: false, error: "Thời lượng làm bài phải từ 1 đến 300 phút." },
      { status: 400 }
    );
  }

  const questionsError = validatePublishQuestions(questions);
  if (questionsError) {
    return NextResponse.json({ ok: false, error: questionsError }, { status: 400 });
  }

  const isPublished = body.isPublished === true;
  const exam = await createExamWithUniqueCode(`CV-${new Date().getFullYear()}`, (examCode) =>
    prisma.exam.create({
      data: {
        code: examCode,
        title,
        description,
        grade,
        textbookSeries,
        durationMinutes: Math.round(durationMinutes),
        isPublished,
        createdById: teacherId,
        questions: {
          create: questions.map((q, idx) =>
            mapUploadQuestionToPrisma(q as Record<string, unknown>, idx)
          ),
        },
      },
    })
  );

  return NextResponse.json({
    ok: true,
    message: `Đã xuất bản đề thi thành công! Học sinh có thể làm online ngay tại mã đề ${exam.code}.`,
    exam: {
      id: exam.id,
      code: exam.code,
      title: exam.title,
      grade: exam.grade,
      questionCount: questions.length,
      examOnlineUrl: `/student/exam/${exam.id}`,
    },
  });
}

/**
 * POST /api/teacher/upload-exam
 */
export async function POST(req: NextRequest) {
  const auth = await requireAuthenticatedApi(req, ["TEACHER", "ADMIN"]);
  if (!auth.ok) {
    return auth.response;
  }

  const contentType = req.headers.get("content-type") || "";
  if (contentType.includes("multipart/form-data")) {
    return handleMultipartExtract(req);
  }

  try {
    const body = (await req.json()) as Record<string, unknown>;
    const action = body.action || "publish";

    if (action === "parse") {
      return handleParseAction(body, auth.user.id);
    }
    if (action === "publish") {
      return handlePublishAction(body, auth.user.id);
    }

    return NextResponse.json(
      { ok: false, error: "Hành động không hợp lệ (hỗ trợ 'parse' hoặc 'publish')." },
      { status: 400 }
    );
  } catch (err: unknown) {
    reportServerException(err, { route: "POST /api/teacher/upload-exam" });
    return NextResponse.json(
      { ok: false, error: "Lỗi xử lý file đề thi. Vui lòng thử lại sau." },
      { status: 500 }
    );
  }
}
