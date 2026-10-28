import { NextRequest, NextResponse } from "next/server";
import { QuestionType, TextbookSeries } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAuthenticatedApi } from "@/lib/session-guard";
import { getGeminiClient } from "@/lib/gemini";

export const dynamic = "force-dynamic";

/**
 * POST /api/teacher/upload-exam
 * Chức năng:
 * - action === "parse": Phân tích nội dung file (txt, docx text, pdf text, json) thành các câu hỏi theo cấu trúc Bộ GD&ĐT 2025
 * - action === "publish": Lưu đề thi và toàn bộ câu hỏi vào CSDL để học sinh vào làm online ngay
 */
export async function POST(req: NextRequest) {
  const auth = await requireAuthenticatedApi(req, ["TEACHER"]);
  if (!auth.ok) {
    return auth.response;
  }

  try {
    const body = await req.json();
    const action = body.action || "publish";

    // =========================================================================
    // 1. ACTION: PARSE (Phân tích nội dung thô / JSON sang danh sách câu hỏi)
    // =========================================================================
    if (action === "parse") {
      const rawText = String(body.rawText || "").trim();
      if (!rawText) {
        return NextResponse.json(
          { ok: false, error: "Nội dung file đề thi rỗng. Vui lòng chọn file có dữ liệu." },
          { status: 400 }
        );
      }

      // Thử parse dạng JSON trước nếu người dùng upload file .json
      if (rawText.startsWith("{") || rawText.startsWith("[")) {
        try {
          const parsedJson = JSON.parse(rawText);
          const questionsList = Array.isArray(parsedJson) ? parsedJson : parsedJson.questions || [];
          if (questionsList.length > 0) {
            return NextResponse.json({
              ok: true,
              parsedVia: "JSON_DIRECT",
              suggestedTitle: parsedJson.title || "Đề thi Hóa học THPT (File Upload)",
              suggestedGrade: parsedJson.grade || 12,
              suggestedSeries: parsedJson.textbookSeries || "KNTT",
              questions: normalizeQuestions(questionsList),
            });
          }
        } catch {
          // Nếu không phải JSON hợp lệ, tiếp tục phân tích bằng AI
        }
      }

      // Sử dụng Gemini AI để phân tích đề thi văn bản sang cấu trúc chuẩn THPT 2025
      const client = getGeminiClient();
      if (client) {
        try {
          const prompt = `Bạn là chuyên gia khảo thí Hóa học THPT Việt Nam (Chương trình GDPT 2018).
Hãy phân tích văn bản đề thi Hóa học dưới đây và trích xuất thành danh sách câu hỏi JSON theo đúng chuẩn 3 phần cấu trúc đề thi Tốt nghiệp THPT 2025 của Bộ GD&ĐT:
- Phần I (partNumber: 1): Câu hỏi trắc nghiệm nhiều lựa chọn (4 phương án A, B, C, D, chọn 1 đáp án đúng).
- Phần II (partNumber: 2): Câu hỏi trắc nghiệm Đúng/Sai (Mỗi câu gồm 4 ý a, b, c, d; mỗi ý xác định đúng: true hoặc sai: false).
- Phần III (partNumber: 3): Câu hỏi trắc nghiệm trả lời ngắn (Điền đáp số là một số thực, ví dụ: 12.5, 3, 0.45).

Mọi công thức hóa học hãy giữ nguyên hoặc viết chuẩn KaTeX mhchem \\ce{...} (ví dụ: \\ce{CH3COOH}, \\ce{Fe3O4}).

Văn bản đề thi:
"""
${rawText.slice(0, 15000)}
"""

Hãy trả về DUY NHẤT một chuỗi JSON hợp lệ với cấu trúc sau (không kèm markdown code block \`\`\`json):
{
  "title": "Tiêu đề đề thi được trích xuất (nếu có, hoặc đặt tên phù hợp)",
  "grade": 12,
  "questions": [
    {
      "partNumber": 1,
      "orderIndex": 1,
      "cognitiveLevel": "THONG_HIEU",
      "stem": "Nội dung câu hỏi...",
      "options": { "A": "...", "B": "...", "C": "...", "D": "..." },
      "correctOption": "A",
      "explanation": "Lời giải chi tiết..."
    },
    {
      "partNumber": 2,
      "orderIndex": 19,
      "cognitiveLevel": "VAN_DUNG",
      "stem": "Nội dung câu hỏi Đúng/Sai...",
      "statements": [
        { "key": "a", "text": "Ý a...", "isTrue": true, "trapExplanation": "Giải thích vì sao đúng..." },
        { "key": "b", "text": "Ý b...", "isTrue": false, "trapExplanation": "Giải thích lỗi sai..." },
        { "key": "c", "text": "Ý c...", "isTrue": true, "trapExplanation": "Giải thích..." },
        { "key": "d", "text": "Ý d...", "isTrue": false, "trapExplanation": "Giải thích..." }
      ],
      "explanation": "Tổng kết câu hỏi..."
    },
    {
      "partNumber": 3,
      "orderIndex": 23,
      "cognitiveLevel": "VAN_DUNG",
      "stem": "Nội dung câu hỏi tính toán điền số...",
      "shortAnswerValue": 12.5,
      "shortAnswerUnit": "gam",
      "explanation": "Phương pháp bảo toàn khối lượng/mol..."
    }
  ]
}`;

          const interaction = await client.interactions.create({
            model: "gemini-3.8-flash",
            input: prompt,
          });

          const outputText = (interaction as any).output_text?.trim() || "";
          const cleanedJson = outputText.replace(/^```json\s*/, "").replace(/```$/, "").trim();
          const parsedAi = JSON.parse(cleanedJson);

          if (parsedAi.questions && Array.isArray(parsedAi.questions) && parsedAi.questions.length > 0) {
            return NextResponse.json({
              ok: true,
              parsedVia: "GEMINI_AI",
              suggestedTitle: parsedAi.title || "Đề thi Hóa học (Trích xuất từ File)",
              suggestedGrade: parsedAi.grade || 12,
              questions: normalizeQuestions(parsedAi.questions),
            });
          }
        } catch (aiErr: any) {
          console.warn("[UploadExam] AI parsing warning, falling back to regex parser:", aiErr.message);
        }
      }

      // Bộ phân tích dự phòng Regex (Fallback Regex Parser)
      const fallbackQuestions = parseQuestionsWithRegex(rawText);
      return NextResponse.json({
        ok: true,
        parsedVia: "REGEX_PARSER",
        suggestedTitle: "Đề thi Hóa học THPT (File Tải Lên)",
        suggestedGrade: 12,
        questions: fallbackQuestions,
      });
    }

    // =========================================================================
    // 2. ACTION: PUBLISH (Lưu vào CSDL để tạo đề thi cho học sinh làm online)
    // =========================================================================
    if (action === "publish") {
      const title = String(body.title || "").trim();
      const description = String(body.description || "Đề thi do giáo viên tải lên và xuất bản trên ChemVerse VN").trim();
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
          { ok: false, error: "Vui lòng nhập tiêu đề cho đề thi." },
          { status: 400 }
        );
      }

      if (questions.length === 0) {
        return NextResponse.json(
          { ok: false, error: "Đề thi phải có ít nhất 1 câu hỏi để xuất bản cho học sinh." },
          { status: 400 }
        );
      }

      const examCode = `GV-${grade}-${Date.now().toString().slice(-6)}`;

      // Lưu Exam và Question vào cơ sở dữ liệu
      const exam = await prisma.exam.create({
        data: {
          code: examCode,
          title,
          description,
          grade,
          textbookSeries,
          durationMinutes,
          totalScore: 10.0,
          isPublished: true,
          isAiGenerated: false,
          createdById: auth.user.id,
          questions: {
            create: questions.map((q: any, idx: number) => {
              const partNumber = Number(q.partNumber || (idx < 18 ? 1 : idx < 22 ? 2 : 3));
              const orderIndex = Number(q.orderIndex || idx + 1);
              const cognitiveLevel = String(q.cognitiveLevel || "THONG_HIEU");
              const stem = String(q.stem || `Câu ${orderIndex}`);
              const explanation = String(q.explanation || "Chưa có lời giải chi tiết");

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
                return {
                  type: QuestionType.SHORT_ANSWER,
                  partNumber: 3,
                  orderIndex,
                  cognitiveLevel,
                  stem,
                  shortAnswerValue: typeof q.shortAnswerValue === "number" ? q.shortAnswerValue : parseFloat(q.shortAnswerValue) || 0,
                  shortAnswerTolerance: 0.05,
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
  } catch (err: any) {
    console.error("[POST /api/teacher/upload-exam] Error:", err);
    return NextResponse.json(
      { ok: false, error: "Lỗi xử lý file đề thi: " + err.message },
      { status: 500 }
    );
  }
}

/**
 * Chuẩn hóa danh sách câu hỏi
 */
function normalizeQuestions(questions: any[]): any[] {
  return questions.map((q, idx) => ({
    partNumber: Number(q.partNumber || 1),
    orderIndex: Number(q.orderIndex || idx + 1),
    cognitiveLevel: q.cognitiveLevel || "THONG_HIEU",
    stem: q.stem || "",
    options: q.options || { A: "", B: "", C: "", D: "" },
    correctOption: q.correctOption || "A",
    statements: q.statements || [],
    shortAnswerValue: q.shortAnswerValue ?? null,
    shortAnswerUnit: q.shortAnswerUnit || "",
    explanation: q.explanation || "",
  }));
}

/**
 * Bộ phân tích câu hỏi bằng biểu thức chính quy (Regex) khi không dùng AI
 */
function parseQuestionsWithRegex(text: string): any[] {
  const questions: any[] = [];
  const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);

  let currentStem = "";
  let currentOptions: Record<string, string> = {};
  let currentCorrect = "A";
  let count = 0;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    // Phát hiện câu mới (VD: "Câu 1:", "Câu 2.", "1.")
    const isNewQuestion = /^(câu\s*\d+[:.]|\d+[:.])/i.test(line);

    if (isNewQuestion) {
      if (currentStem && Object.keys(currentOptions).length > 0) {
        count++;
        questions.push({
          partNumber: 1,
          orderIndex: count,
          cognitiveLevel: "THONG_HIEU",
          stem: currentStem,
          options: currentOptions,
          correctOption: currentCorrect,
          explanation: "Lời giải trích xuất từ đề thi gốc.",
        });
        currentOptions = {};
        currentCorrect = "A";
      }
      currentStem = line.replace(/^(câu\s*\d+[:.]|\d+[:.])/i, "").trim();
      continue;
    }

    // Phát hiện phương án A, B, C, D
    const optMatch = line.match(/^([A-D])\s*[.:)]\s*(.*)/i);
    if (optMatch) {
      const key = optMatch[1].toUpperCase();
      currentOptions[key] = optMatch[2].trim();
      continue;
    }

    // Phát hiện đáp án (VD: "Đáp án: A", "Key: B")
    const ansMatch = line.match(/^(đáp án|key|chọn)\s*[:=]?\s*([A-D])/i);
    if (ansMatch) {
      currentCorrect = ansMatch[2].toUpperCase();
      continue;
    }

    // Ghép vào nội dung câu nếu chưa có phương án
    if (Object.keys(currentOptions).length === 0) {
      currentStem += " " + line;
    }
  }

  // Đẩy câu cuối cùng
  if (currentStem && Object.keys(currentOptions).length > 0) {
    count++;
    questions.push({
      partNumber: 1,
      orderIndex: count,
      cognitiveLevel: "THONG_HIEU",
      stem: currentStem,
      options: currentOptions,
      correctOption: currentCorrect,
      explanation: "Lời giải trích xuất từ đề thi gốc.",
    });
  }

  // Nếu file quá ngắn hoặc không theo format câu, tạo ít nhất 1 câu mẫu từ text
  if (questions.length === 0 && text.trim().length > 0) {
    questions.push({
      partNumber: 1,
      orderIndex: 1,
      cognitiveLevel: "NHAN_BIET",
      stem: text.slice(0, 300),
      options: {
        A: "Phương án A",
        B: "Phương án B",
        C: "Phương án C",
        D: "Phương án D",
      },
      correctOption: "A",
      explanation: "Vui lòng xem lại nội dung và chỉnh sửa phương án phù hợp.",
    });
  }

  return questions;
}
