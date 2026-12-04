import { GEMINI_CANDIDATE_MODELS, getGeminiClient, raceWithTimeout } from "@/lib/gemini";
import { logStructuredEvent } from "@/lib/observability";
import {
  ExamParseResult,
  ParsedQuestionItem,
  collectMissingAnswerWarnings,
  extractJsonFromText,
  normalizeQuestions,
} from "./types";
import { extractTextFromFile } from "./file-extractor";
import { parseExamWithDeterministicRules } from "./deterministic-parser";

export type { ExamParseResult, ParsedQuestionItem };
export {
  extractJsonFromText,
  extractTextFromFile,
  normalizeQuestions,
  parseExamWithDeterministicRules,
};

interface GeminiExamJsonShape {
  title?: string;
  grade?: number | string;
  textbookSeries?: string;
  durationMinutes?: number | string;
  questions?: unknown[];
}

/**
 * Phân tích đề thi bằng Gemini AI với cơ chế Fallback đa tầng và Timeout an toàn
 */
export async function parseExamWithGemini(
  rawText: string,
  timeoutMs: number = 12000
): Promise<ExamParseResult | null> {
  const client = getGeminiClient();
  if (!client) return null;

  const deadline = Date.now() + timeoutMs;

  const prompt = `Bạn là chuyên gia thẩm định và số hóa đề thi môn Hóa học THPT (Chương trình GDPT 2018).
Nhiệm vụ của bạn: Hãy phân tích toàn bộ văn bản đề thi sau và trích xuất thành JSON danh sách câu hỏi theo đúng 3 phần cấu trúc đề thi Tốt nghiệp THPT 2025:
- Phần I (partNumber: 1): Trắc nghiệm 4 lựa chọn (A, B, C, D), chỉ có 1 đáp án đúng.
- Phần II (partNumber: 2): Trắc nghiệm Đúng/Sai, mỗi câu có 4 phát biểu (a, b, c, d), mỗi phát biểu có isTrue: true|false và trapExplanation.
- Phần III (partNumber: 3): Trắc nghiệm trả lời ngắn (tính toán điền số), có shortAnswerValue (số thực), shortAnswerUnit và explanation.

LƯU Ý ĐẶC BIỆT VỀ ĐÁP ÁN:
Nếu trong đề có phần "HƯỚNG DẪN CHẤM VÀ ĐÁP ÁN CHI TIẾT" hoặc bảng đáp án ở cuối, hãy đối chiếu và điền chính xác đáp án (correctOption, isTrue, shortAnswerValue) và lời giải (explanation) vào từng câu tương ứng!
Mọi công thức hóa học bọc KaTeX \\ce{...} (ví dụ \\ce{CH3COOH}, \\ce{Fe3O4}).

Văn bản đề thi:
"""
${rawText.slice(0, 20000)}
"""

Hãy trả về DUY NHẤT một đối tượng JSON hợp lệ theo cấu trúc sau (không kèm văn bản giải thích ngoài JSON):
{
  "title": "Tiêu đề đề thi",
  "grade": 12,
  "textbookSeries": "KNTT",
  "durationMinutes": 50,
  "questions": [
    {
      "partNumber": 1,
      "orderIndex": 1,
      "cognitiveLevel": "THONG_HIEU",
      "stem": "Nội dung câu hỏi...",
      "options": { "A": "...", "B": "...", "C": "...", "D": "..." },
      "correctOption": "A",
      "explanation": "Lời giải..."
    },
    {
      "partNumber": 2,
      "orderIndex": 19,
      "cognitiveLevel": "THONG_HIEU",
      "stem": "Nội dung câu hỏi...",
      "statements": [
        { "key": "a", "text": "...", "isTrue": true, "trapExplanation": "..." },
        { "key": "b", "text": "...", "isTrue": false, "trapExplanation": "..." },
        { "key": "c", "text": "...", "isTrue": true, "trapExplanation": "..." },
        { "key": "d", "text": "...", "isTrue": false, "trapExplanation": "..." }
      ],
      "explanation": "..."
    },
    {
      "partNumber": 3,
      "orderIndex": 23,
      "cognitiveLevel": "VAN_DUNG",
      "stem": "...",
      "shortAnswerValue": 12.5,
      "shortAnswerUnit": "gam",
      "explanation": "..."
    }
  ]
}`;

  for (const model of GEMINI_CANDIDATE_MODELS) {
    const remaining = deadline - Date.now();
    if (remaining < 1500) {
      break;
    }

    try {
      const genRes = await raceWithTimeout(
        client.models.generateContent({
          model,
          contents: prompt,
        }),
        Math.min(remaining, 7000),
        `AI Model Request Timeout (${model})`
      );

      const outputText = genRes.text || "";
      const parsed = extractJsonFromText(outputText) as GeminiExamJsonShape | null;

      if (parsed && Array.isArray(parsed.questions) && parsed.questions.length >= 5) {
        const normalized = normalizeQuestions(parsed.questions);
        const { warnings, missingAnswerCount } = collectMissingAnswerWarnings(normalized);
        const series = parsed.textbookSeries;
        const textbookSeries: "KNTT" | "CTST" | "CD" =
          series === "KNTT" || series === "CTST" || series === "CD" ? series : "KNTT";

        return {
          ok: true,
          parsedVia: "GEMINI_AI",
          title: parsed.title || "Đề thi Hóa học THPT (AI Trích Xuất)",
          grade: [10, 11, 12].includes(Number(parsed.grade)) ? Number(parsed.grade) : 12,
          textbookSeries,
          durationMinutes: Number(parsed.durationMinutes) || 50,
          questions: normalized,
          warnings,
          missingAnswerCount,
        };
      }
    } catch (err: unknown) {
      logStructuredEvent("warn", "smart_exam_parser_gemini_model_failed", {
        model,
        error: err instanceof Error ? err.message : String(err),
      });
    }
  }

  return null;
}
