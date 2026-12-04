import { NextRequest, NextResponse } from "next/server";
import { QuestionType, TextbookSeries } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAuthenticatedApi } from "@/lib/session-guard";
import { captureServerException, logStructuredEvent } from "@/lib/observability";
import {
  extractTextFromFile,
  parseExamWithGemini,
  parseExamWithDeterministicRules,
  normalizeQuestions,
} from "@/lib/exam-parser/smart-exam-parser";

export const dynamic = "force-dynamic";

/**
 * POST /api/teacher/upload-exam
 * Chức năng:
 * - Content-Type multipart/form-data: Trích xuất nội dung file (.docx, .pdf, .txt, .json) trên server, tránh đơ trình duyệt
 * - action === "parse": Phân tích nội dung thô bằng Gemini AI hoặc Bộ phân tích thông minh chuẩn THPT 2025
 * - action === "publish": Lưu đề thi và toàn bộ câu hỏi vào CSDL để học sinh vào làm online ngay
 */
export async function POST(req: NextRequest) {
  const auth = await requireAuthenticatedApi(req, ["TEACHER", "ADMIN"]);
  if (!auth.ok) {
    return auth.response;
  }

  const contentType = req.headers.get("content-type") || "";

  // =========================================================================
  // 1. TRÍCH XUẤT FILE UPLOAD (multipart/form-data)
  // Xử lý file .docx, .pdf, .txt, .json trên máy chủ để máy khách không bị treo
  // =========================================================================
  if (contentType.includes("multipart/form-data")) {
    try {
      const formData = await req.formData();
      const file = formData.get("file") as File | null;
      if (!file) {
        return NextResponse.json(
          { ok: false, error: "Vui lòng chọn file đề thi hợp lệ." },
          { status: 400 }
        );
      }

      const buffer = Buffer.from(await file.arrayBuffer());
      const rawText = await extractTextFromFile(buffer, file.name);

      if (!rawText || !rawText.trim()) {
        return NextResponse.json(
          { ok: false, error: "Không tìm thấy nội dung văn bản trong file đã tải lên." },
          { status: 400 }
        );
      }

      // Nhận diện nhanh thông tin cấu trúc từ văn bản đã trích xuất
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
      const errMsg = extractErr instanceof Error ? extractErr.message : "Định dạng file không hợp lệ";
      void captureServerException(extractErr, {
        route: "POST /api/teacher/upload-exam",
        stage: "file_extraction",
      });
      return NextResponse.json(
        { ok: false, error: "Lỗi trích xuất file: " + errMsg },
        { status: 400 }
      );
    }
  }

  // =========================================================================
  // 2. XỬ LÝ YÊU CẦU DẠNG JSON
  // =========================================================================
  try {
    const body = await req.json();
    const action = body.action || "publish";

    // -----------------------------------------------------------------------
    // ACTION: PARSE (Phân tích cấu trúc đề thi thành câu hỏi chuẩn THPT 2025)
    // -----------------------------------------------------------------------
    if (action === "parse") {
      const rawText = String(body.rawText || "").trim();
      if (!rawText) {
        return NextResponse.json(
          { ok: false, error: "Nội dung đề thi rỗng. Vui lòng nạp file hoặc dán văn bản đề thi." },
          { status: 400 }
        );
      }

      // A. Nếu người dùng nạp file JSON có sẵn cấu trúc
      if (rawText.startsWith("{") || rawText.startsWith("[")) {
        try {
          const parsedJson = JSON.parse(rawText);
          const questionsList = Array.isArray(parsedJson) ? parsedJson : parsedJson.questions || [];
          if (questionsList.length > 0) {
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
          }
        } catch (parseErr) {
          logStructuredEvent("warn", "upload_exam_json_parse_skipped", {
            route: "POST /api/teacher/upload-exam",
            error: parseErr instanceof Error ? parseErr.message : String(parseErr),
          });
        }
      }

      // B. Thử phân tích bằng Gemini AI (với timeout an toàn và fallback models)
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

      // C. Bộ phân tích dự phòng thông minh (Deterministic Smart Parser)
      // Tự động bóc tách Phần I (cùng dòng hoặc xuống dòng), Phần II (a, b, c, d),
      // Phần III (điền số) và tự động khớp bảng đáp án ở cuối đề!
      const smartResult = parseExamWithDeterministicRules(rawText);
      return NextResponse.json(smartResult);
    }

    // -----------------------------------------------------------------------
    // ACTION: PUBLISH (Lưu vào CSDL để học sinh vào thi online)
    // -----------------------------------------------------------------------
    if (action === "publish") {
      const title = String(body.title || "").trim();
      const description = String(
        body.description || "Đề thi do giáo viên tải lên và xuất bản trên ChemVerse VN"
      ).trim();
      const grade = Number(body.grade || 12);
      const textbookSeries: TextbookSeries =
        body.textbookSeries === "CTST"
          ? TextbookSeries.CTST
          : body.textbookSeries === "CD"
          ? TextbookSeries.CD
          : TextbookSeries.KNTT;
      const durationMinutes = Number(body.durationMinutes || 50);
      const questions = Array.isArray(body.questions) ? body.questions : [];

      if (!title) {
        return NextResponse.json(
          { ok: false, error: "Tiêu đề đề thi không được để trống." },
          { status: 400 }
        );
      }

      if (questions.length === 0) {
        return NextResponse.json(
          { ok: false, error: "Đề thi phải có ít nhất 1 câu hỏi được trích xuất." },
          { status: 400 }
        );
      }

      // Tạo mã đề thi ngẫu nhiên (Ví dụ: CV-2025-ABCD)
      const randomSuffix = Math.random().toString(36).substring(2, 6).toUpperCase();
      const examCode = `CV-${new Date().getFullYear()}-${randomSuffix}`;

      // Tạo bản ghi Exam và các Question liên kết trong Prisma Transaction
      const exam = await prisma.exam.create({
        data: {
          code: examCode,
          title,
          description,
          grade,
          textbookSeries,
          durationMinutes,
          isPublished: true,
          createdById: auth.user.id,
          questions: {
            create: questions.map((q: Record<string, unknown>, idx: number) => {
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
                return {
                  type: QuestionType.MULTIPLE_CHOICE,
                  partNumber: 1,
                  orderIndex,
                  cognitiveLevel,
                  stem,
                  optionsJson: JSON.stringify(options),
                  correctOption: String(q.correctOption || "A").toUpperCase(),
                  explanation,
                };
              } else if (partNumber === 2) {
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
              } else {
                const rawShort = q.shortAnswerValue;
                const parsedShort =
                  typeof rawShort === "number"
                    ? rawShort
                    : rawShort !== undefined &&
                      rawShort !== null &&
                      String(rawShort).trim() !== ""
                    ? Number(String(rawShort).trim().replace(",", "."))
                    : null;
                const safeShortValue =
                  parsedShort !== null && Number.isFinite(parsedShort) ? parsedShort : null;

                return {
                  type: QuestionType.SHORT_ANSWER,
                  partNumber: 3,
                  orderIndex,
                  cognitiveLevel,
                  stem,
                  shortAnswerValue: safeShortValue,
                  shortAnswerTolerance: q.shortAnswerTolerance ?? 0.05,
                  shortAnswerUnit: String(q.shortAnswerUnit || ""),
                  explanation,
                };
              }
            }),
          },
        },
      });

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

    return NextResponse.json(
      { ok: false, error: "Hành động không hợp lệ (hỗ trợ 'parse' hoặc 'publish')." },
      { status: 400 }
    );
  } catch (err: unknown) {
    const errMsg = err instanceof Error ? err.message : String(err);
    void captureServerException(err, { route: "POST /api/teacher/upload-exam" });
    return NextResponse.json(
      { ok: false, error: "Lỗi xử lý file đề thi: " + errMsg },
      { status: 500 }
    );
  }
}
