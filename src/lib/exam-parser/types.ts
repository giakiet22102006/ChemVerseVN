export interface ParsedQuestionItem {
  partNumber: number;
  orderIndex: number;
  cognitiveLevel: "NHAN_BIET" | "THONG_HIEU" | "VAN_DUNG";
  stem: string;
  options?: { A: string; B: string; C: string; D: string };
  correctOption?: string;
  statements?: Array<{
    key: "a" | "b" | "c" | "d";
    text: string;
    isTrue: boolean;
    trapExplanation?: string;
  }>;
  shortAnswerValue?: number | null;
  shortAnswerTolerance?: number;
  shortAnswerUnit?: string;
  explanation: string;
  conservationMethod?: string;
  missingAnswerKey?: boolean;
}

export interface ExamParseResult {
  ok: boolean;
  parsedVia: "GEMINI_AI" | "SMART_PARSER" | "JSON_DIRECT";
  title: string;
  grade: number;
  textbookSeries: "KNTT" | "CTST" | "CD";
  durationMinutes: number;
  questions: ParsedQuestionItem[];
  warnings: string[];
  missingAnswerCount: number;
  error?: string;
}

function tryParseJson(candidate: string): unknown | null {
  try {
    return JSON.parse(candidate);
  } catch {
    return null;
  }
}

/**
 * Trích xuất khối JSON từ chuỗi kết quả của AI (hỗ trợ ```json, khoảng trắng, text kèm theo)
 */
export function extractJsonFromText(raw: string): unknown | null {
  if (!raw || typeof raw !== "string") return null;

  const direct = tryParseJson(raw.trim());
  if (direct !== null) return direct;

  const codeBlockMatch = raw.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
  if (codeBlockMatch) {
    const parsedBlock = tryParseJson(codeBlockMatch[1].trim());
    if (parsedBlock !== null) return parsedBlock;
  }

  const firstBrace = raw.indexOf("{");
  const lastBrace = raw.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    const parsedObj = tryParseJson(raw.slice(firstBrace, lastBrace + 1).trim());
    if (parsedObj !== null) return parsedObj;
  }

  const firstBracket = raw.indexOf("[");
  const lastBracket = raw.lastIndexOf("]");
  if (firstBracket !== -1 && lastBracket > firstBracket) {
    const parsedArr = tryParseJson(raw.slice(firstBracket, lastBracket + 1).trim());
    if (parsedArr !== null) return parsedArr;
  }

  return null;
}

export function collectMissingAnswerWarnings(questions: ParsedQuestionItem[]): {
  warnings: string[];
  missingAnswerCount: number;
} {
  const warnings: string[] = [];
  let missingAnswerCount = 0;

  for (const q of questions) {
    if (q.partNumber === 1) {
      if (!q.correctOption || !["A", "B", "C", "D"].includes(String(q.correctOption).toUpperCase())) {
        missingAnswerCount++;
        warnings.push(`Câu ${q.orderIndex} (Phần I): Thiếu đáp án chuẩn.`);
      }
    } else if (q.partNumber === 2) {
      if (q.missingAnswerKey) {
        missingAnswerCount++;
        warnings.push(`Câu ${q.orderIndex} (Phần II): Thiếu đáp án Đúng/Sai.`);
      }
    } else if (q.partNumber === 3) {
      if (
        q.shortAnswerValue === null ||
        q.shortAnswerValue === undefined ||
        !Number.isFinite(q.shortAnswerValue)
      ) {
        missingAnswerCount++;
        warnings.push(`Câu ${q.orderIndex} (Phần III): Thiếu đáp số chuẩn.`);
      }
    }
  }

  return { warnings, missingAnswerCount };
}

interface RawParsedQuestionInput {
  partNumber?: unknown;
  orderIndex?: unknown;
  cognitiveLevel?: unknown;
  stem?: unknown;
  options?: ParsedQuestionItem["options"];
  correctOption?: unknown;
  statements?: ParsedQuestionItem["statements"];
  shortAnswerValue?: unknown;
  shortAnswerTolerance?: unknown;
  shortAnswerUnit?: unknown;
  explanation?: unknown;
  missingAnswerKey?: unknown;
}

function parseShortAnswerNumeric(raw: unknown): number | null {
  if (raw === undefined || raw === null) return null;
  if (typeof raw === "number") return Number.isFinite(raw) ? raw : null;
  const trimmed = String(raw).trim();
  if (!trimmed) return null;
  const num = Number(trimmed.replace(",", "."));
  return Number.isFinite(num) ? num : null;
}

function normalizeCognitiveLevel(raw: unknown): ParsedQuestionItem["cognitiveLevel"] {
  if (raw === "NHAN_BIET" || raw === "THONG_HIEU" || raw === "VAN_DUNG") {
    return raw;
  }
  return "THONG_HIEU";
}

/**
 * Chuẩn hóa danh sách câu hỏi theo đúng format của CSDL ChemVerse
 */
export function normalizeQuestions(questions: unknown[]): ParsedQuestionItem[] {
  return questions.map((item, idx) => {
    const q = (item && typeof item === "object" ? item : {}) as RawParsedQuestionInput;
    const partNumber = Number(q.partNumber || 1);
    const rawCorrect = q.correctOption ? String(q.correctOption).trim().toUpperCase() : undefined;
    const hasValidP1 = rawCorrect ? ["A", "B", "C", "D"].includes(rawCorrect) : false;
    const validShort = parseShortAnswerNumeric(q.shortAnswerValue);

    const missingAnswerKey =
      q.missingAnswerKey === true ||
      (partNumber === 1 && !hasValidP1) ||
      (partNumber === 3 && validShort === null);

    return {
      partNumber,
      orderIndex: Number(q.orderIndex || idx + 1),
      cognitiveLevel: normalizeCognitiveLevel(q.cognitiveLevel),
      stem: typeof q.stem === "string" ? q.stem : "",
      options: q.options || {
        A: "Phương án A",
        B: "Phương án B",
        C: "Phương án C",
        D: "Phương án D",
      },
      correctOption: hasValidP1 ? rawCorrect : undefined,
      statements: q.statements || [
        { key: "a", text: "Mệnh đề a", isTrue: true },
        { key: "b", text: "Mệnh đề b", isTrue: false },
        { key: "c", text: "Mệnh đề c", isTrue: true },
        { key: "d", text: "Mệnh đề d", isTrue: false },
      ],
      shortAnswerValue: validShort,
      shortAnswerTolerance:
        typeof q.shortAnswerTolerance === "number" ? q.shortAnswerTolerance : 0.05,
      shortAnswerUnit: typeof q.shortAnswerUnit === "string" ? q.shortAnswerUnit : "",
      explanation: typeof q.explanation === "string" ? q.explanation : "Lời giải từ đề thi gốc.",
      missingAnswerKey,
    };
  });
}
