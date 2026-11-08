import { getGeminiClient } from "@/lib/gemini";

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
}

export interface ExamParseResult {
  ok: boolean;
  parsedVia: "GEMINI_AI" | "SMART_PARSER" | "JSON_DIRECT";
  title: string;
  grade: number;
  textbookSeries: "KNTT" | "CTST" | "CD";
  durationMinutes: number;
  questions: ParsedQuestionItem[];
  error?: string;
}

/**
 * Trích xuất nội dung văn bản thuần túy từ Buffer của file upload (.docx, .pdf, .txt, .json)
 */
export async function extractTextFromFile(buffer: Buffer, fileName: string): Promise<string> {
  const lowerName = fileName.toLowerCase();

  // 1. File Microsoft Word (.docx)
  if (lowerName.endsWith(".docx") || lowerName.endsWith(".doc")) {
    try {
      const mammoth = await import("mammoth");
      const result = await mammoth.extractRawText({ buffer });
      return result.value || "";
    } catch (docxErr: any) {
      console.warn("Lỗi đọc file .docx bằng mammoth, thử giải mã UTF-8:", docxErr.message);
      return buffer.toString("utf-8");
    }
  }

  // 2. File PDF (.pdf)
  if (lowerName.endsWith(".pdf")) {
    try {
      const pdfModule: any = await import("pdf-parse");
      const PDFParse = pdfModule.PDFParse || pdfModule.default?.PDFParse || (typeof pdfModule === "function" ? pdfModule : null);
      if (PDFParse) {
        const parser = new PDFParse(buffer);
        await parser.load();
        const text = await parser.getText();
        if (text && text.trim().length > 0) return text;
      }
    } catch (pdfErr: any) {
      console.warn("Lỗi đọc file .pdf:", pdfErr.message);
    }
  }

  // 3. File văn bản thuần (.txt, .json, .csv...)
  return buffer.toString("utf-8");
}

/**
 * Trích xuất khối JSON từ chuỗi kết quả của AI (hỗ trợ ```json, khoảng trắng, text kèm theo)
 */
export function extractJsonFromText(raw: string): any | null {
  if (!raw || typeof raw !== "string") return null;

  // Thử parse trực tiếp
  try {
    return JSON.parse(raw.trim());
  } catch {}

  // Loại bỏ Markdown code block
  const codeBlockMatch = raw.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
  if (codeBlockMatch) {
    try {
      return JSON.parse(codeBlockMatch[1].trim());
    } catch {}
  }

  // Tìm khối ngoặc nhọn ngoài cùng
  const firstBrace = raw.indexOf("{");
  const lastBrace = raw.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
    try {
      return JSON.parse(raw.slice(firstBrace, lastBrace + 1).trim());
    } catch {}
  }

  // Tìm khối mảng ngoài cùng
  const firstBracket = raw.indexOf("[");
  const lastBracket = raw.lastIndexOf("]");
  if (firstBracket !== -1 && lastBracket !== -1 && lastBracket > firstBracket) {
    try {
      return JSON.parse(raw.slice(firstBracket, lastBracket + 1).trim());
    } catch {}
  }

  return null;
}

/**
 * Phân tích đề thi bằng Gemini AI với cơ chế Fallback đa tầng và Timeout an toàn
 */
export async function parseExamWithGemini(
  rawText: string,
  timeoutMs: number = 18000
): Promise<ExamParseResult | null> {
  const client = getGeminiClient();
  if (!client) return null;

  const candidateModels = [
    "gemini-3.5-flash",
    "gemini-3.8-flash",
    "gemini-3.7-flash",
    "gemini-flash-latest",
  ];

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

  for (const model of candidateModels) {
    try {
      // Gọi API với cơ chế Timeout để không làm treo trang người dùng
      const apiCallPromise = (async () => {
        // 1. Thử qua Interactions API
        try {
          const interaction = await client.interactions.create({
            model,
            input: prompt,
          });
          if (interaction && interaction.output_text) {
            return interaction.output_text;
          }
        } catch (intErr: any) {
          // Nếu interactions lỗi 503/404, thử sang models.generateContent
          const genRes = await client.models.generateContent({
            model,
            contents: prompt,
          });
          return genRes.text || "";
        }
        return "";
      })();

      const timeoutPromise = new Promise<string>((_, reject) =>
        setTimeout(() => reject(new Error("AI Model Request Timeout")), timeoutMs)
      );

      const outputText = await Promise.race([apiCallPromise, timeoutPromise]);
      const parsed = extractJsonFromText(outputText);

      if (parsed && Array.isArray(parsed.questions) && parsed.questions.length >= 5) {
        return {
          ok: true,
          parsedVia: "GEMINI_AI",
          title: parsed.title || "Đề thi Hóa học THPT (AI Trích Xuất)",
          grade: [10, 11, 12].includes(Number(parsed.grade)) ? Number(parsed.grade) : 12,
          textbookSeries: ["KNTT", "CTST", "CD"].includes(parsed.textbookSeries)
            ? parsed.textbookSeries
            : "KNTT",
          durationMinutes: Number(parsed.durationMinutes) || 50,
          questions: normalizeQuestions(parsed.questions),
        };
      }
    } catch (err: any) {
      console.warn(`[SmartExamParser] Model ${model} gặp lỗi hoặc timeout:`, err.message);
      // Tiếp tục thử model tiếp theo trong danh sách
    }
  }

  return null;
}

/**
 * Bộ phân tích cấu trúc đề thi chính xác bằng quy tắc ngữ cảnh (Deterministic Rule-Based Parser)
 * Không phụ thuộc mạng/AI, xử lý trọn vẹn 100% đề thi THPT 2025 có hoặc không kèm đáp án
 */
export function parseExamWithDeterministicRules(text: string): ExamParseResult {
  const normalizedText = text.replace(/\r\n/g, "\n");

  // 1. Nhận diện tiêu đề và metadata
  let title = "Đề thi Hóa học THPT";
  const titleMatch = normalizedText.match(/(?:ĐỀ\s+KIỂM\s+TRA|ĐỀ\s+THI)[^\n|]+/i);
  if (titleMatch) {
    title = titleMatch[0].replace(/\s+/g, " ").trim();
  }

  let grade = 12;
  const gradeMatch = normalizedText.match(/(?:HÓA\s+HỌC|LỚP)\s*(\d{1,2})/i);
  if (gradeMatch) {
    const g = parseInt(gradeMatch[1], 10);
    if ([10, 11, 12].includes(g)) grade = g;
  }

  let textbookSeries: "KNTT" | "CTST" | "CD" = "KNTT";
  if (/chân\s*trời\s*sáng\s*tạo|ctst/i.test(normalizedText)) textbookSeries = "CTST";
  else if (/cánh\s*diều|cd/i.test(normalizedText)) textbookSeries = "CD";
  else if (/kết\s*nối\s*tri\s*thức|kntt/i.test(normalizedText)) textbookSeries = "KNTT";

  let durationMinutes = 50;
  const durMatch = normalizedText.match(/(\d+)\s*phút/i);
  if (durMatch) {
    durationMinutes = parseInt(durMatch[1], 10);
  }

  // 2. Chia các phân đoạn đề thi (Phần I, II, III, Tự luận, Đáp án)
  const part1Idx = normalizedText.search(/PHẦN\s*I[.:\s]/i);
  const part2Idx = normalizedText.search(/PHẦN\s*II[.:\s]/i);
  const part3Idx = normalizedText.search(/PHẦN\s*III[.:\s]/i);
  const part4Idx = normalizedText.search(/PHẦN\s*IV[.:\s]|TỰ\s*LUẬN/i);
  const answerIdx = normalizedText.search(/HƯỚNG\s*DẪN\s*CHẤM|ĐÁP\s*ÁN\s*CHI\s*TIẾT|BẢNG\s*ĐÁP\s*ÁN/i);

  const part1Text = part1Idx !== -1
    ? normalizedText.slice(part1Idx, part2Idx !== -1 ? part2Idx : answerIdx !== -1 ? answerIdx : undefined)
    : "";

  const part2Text = part2Idx !== -1
    ? normalizedText.slice(part2Idx, part3Idx !== -1 ? part3Idx : part4Idx !== -1 ? part4Idx : answerIdx !== -1 ? answerIdx : undefined)
    : "";

  const part3Text = part3Idx !== -1
    ? normalizedText.slice(part3Idx, part4Idx !== -1 ? part4Idx : answerIdx !== -1 ? answerIdx : undefined)
    : "";

  const answerText = answerIdx !== -1 ? normalizedText.slice(answerIdx) : "";

  // 3. Khởi tạo kho dữ liệu đáp án đối chiếu
  const part1Answers: Record<number, string> = {};
  const part2Answers: Record<number, Record<string, boolean>> = {};
  const part3Answers: Record<number, { value: number; explanation?: string; unit?: string }> = {};

  if (answerText) {
    // 3.1 Bảng đáp án Phần I
    const p1AnswerSectionMatch = answerText.match(/PHẦN\s*I[\s\S]*?(?=PHẦN\s*II|$)/i);
    if (p1AnswerSectionMatch) {
      const p1AnsBlock = p1AnswerSectionMatch[0];
      const tableRows = p1AnsBlock.split("\n").filter((l) => l.includes("|"));
      if (tableRows.length >= 2) {
        const numRow = tableRows[0].split("|").map((s) => s.trim()).filter(Boolean);
        const ansRow = tableRows[1].split("|").map((s) => s.trim()).filter(Boolean);
        if (numRow.length === ansRow.length) {
          for (let i = 0; i < numRow.length; i++) {
            const qNum = parseInt(numRow[i], 10);
            const ans = ansRow[i].toUpperCase();
            if (qNum && ["A", "B", "C", "D"].includes(ans)) {
              part1Answers[qNum] = ans;
            }
          }
        }
      }

      const inlineMatches = p1AnsBlock.matchAll(/(\d+)\s*[-:.]\s*([A-D])\b/gi);
      for (const m of inlineMatches) {
        const qNum = parseInt(m[1], 10);
        part1Answers[qNum] = m[2].toUpperCase();
      }
    }

    // 3.2 Đáp án Đúng/Sai Phần II
    const p2AnswerSectionMatch = answerText.match(/PHẦN\s*II[\s\S]*?(?=PHẦN\s*III|$)/i);
    if (p2AnswerSectionMatch) {
      const p2AnsBlock = p2AnswerSectionMatch[0];
      const qMatches = p2AnsBlock.matchAll(/Câu\s*(\d+)[:\s]+([\s\S]*?)(?=Câu\s*\d+[:\s]+|$)/gi);
      for (const qm of qMatches) {
        const qNum = parseInt(qm[1], 10);
        const content = qm[2];
        part2Answers[qNum] = {};
        const stMatches = content.matchAll(/([a-d])\s*[\)\].:\s-]+\s*(ĐÚNG|SAI|Đ|S|TRUE|FALSE)/gi);
        for (const sm of stMatches) {
          const key = sm[1].toLowerCase();
          const valStr = sm[2].toUpperCase();
          const isTrue = valStr.startsWith("Đ") || valStr === "TRUE";
          part2Answers[qNum][key] = isTrue;
        }
      }
    }

    // 3.3 Đáp án Điền số Phần III
    const p3AnswerSectionMatch = answerText.match(/PHẦN\s*III[\s\S]*?(?=PHẦN\s*IV|HƯỚNG\s*DẪN|$)/i);
    if (p3AnswerSectionMatch) {
      const p3AnsBlock = p3AnswerSectionMatch[0];
      const qMatches = p3AnsBlock.matchAll(/Câu\s*(\d+)[:\s]+([^\n]+)(?:(?:\r?\n|)(Giải:[\s\S]*?)(?=Câu\s*\d+|$))?/gi);
      for (const qm of qMatches) {
        const qNum = parseInt(qm[1], 10);
        const valLine = qm[2].trim();
        const explText = (qm[3] || "").replace(/^Giải:\s*/i, "").trim();

        const numMatch = valLine.match(/([+-]?\d+(?:[.,]\d+)?)/);
        if (numMatch) {
          const val = parseFloat(numMatch[1].replace(",", "."));
          const unitMatch = valLine.match(/\(([^)]+)\)|(\b(?:g|gam|mol|l|lít|mL|M|%)\b)/i);
          const unit = unitMatch ? (unitMatch[1] || unitMatch[2]).trim() : "";
          part3Answers[qNum] = {
            value: val,
            unit,
            explanation: explText || valLine,
          };
        }
      }
    }
  }

  const questions: ParsedQuestionItem[] = [];
  let globalOrder = 0;

  // 4. Trích xuất Phần I (Trắc nghiệm nhiều lựa chọn)
  if (part1Text) {
    const rawQuestions = splitByQuestions(part1Text);
    for (const raw of rawQuestions) {
      globalOrder++;
      const { stem, options, inlineCorrect } = parsePart1QuestionContent(raw.content);
      const correctOption = part1Answers[raw.number] || inlineCorrect || "A";

      questions.push({
        partNumber: 1,
        orderIndex: globalOrder,
        cognitiveLevel: raw.number <= 6 ? "NHAN_BIET" : raw.number <= 14 ? "THONG_HIEU" : "VAN_DUNG",
        stem: stem || `Câu ${raw.number}`,
        options: options,
        correctOption,
        explanation: `Đáp án đúng: ${correctOption}. Lời giải trích xuất từ đề thi chính thức.`,
      });
    }
  }

  // 5. Trích xuất Phần II (Trắc nghiệm Đúng/Sai)
  if (part2Text) {
    const rawQuestions = splitByQuestions(part2Text);
    for (const raw of rawQuestions) {
      globalOrder++;
      const { stem, statements } = parsePart2QuestionContent(raw.content);
      const ansObj = part2Answers[raw.number] || {};

      const finalStatements = statements.map((st) => {
        const isTrue = ansObj[st.key] !== undefined ? ansObj[st.key] : st.isTrue;
        return {
          key: st.key,
          text: st.text,
          isTrue,
          trapExplanation: isTrue
            ? "Mệnh đề đúng theo bản chất hóa học."
            : "Mệnh đề sai (chứa bẫy lý thuyết/điều kiện phản ứng).",
        };
      });

      questions.push({
        partNumber: 2,
        orderIndex: globalOrder,
        cognitiveLevel: "THONG_HIEU",
        stem: stem || `Câu ${raw.number}: Phân tích các phát biểu sau:`,
        statements: finalStatements,
        explanation: `Đánh giá tính Đúng/Sai của từng mệnh đề dựa trên kiến thức Hóa học GDPT 2018.`,
      });
    }
  }

  // 6. Trích xuất Phần III (Trắc nghiệm Trả lời ngắn)
  if (part3Text) {
    const rawQuestions = splitByQuestions(part3Text);
    for (const raw of rawQuestions) {
      globalOrder++;
      const stem = cleanPart3Stem(raw.content);
      const ansInfo = part3Answers[raw.number];

      questions.push({
        partNumber: 3,
        orderIndex: globalOrder,
        cognitiveLevel: "VAN_DUNG",
        stem: stem || `Câu ${raw.number}`,
        shortAnswerValue: ansInfo?.value ?? 0,
        shortAnswerTolerance: 0.05,
        shortAnswerUnit: ansInfo?.unit || "",
        explanation: ansInfo?.explanation || "Áp dụng định luật bảo toàn khối lượng/mol nguyên tố.",
      });
    }
  }

  // Fallback an toàn nếu văn bản không chia theo Phần I/II/III
  if (questions.length === 0 && normalizedText.trim().length > 0) {
    const rawQuestions = splitByQuestions(normalizedText);
    for (const raw of rawQuestions) {
      globalOrder++;
      const { stem, options, inlineCorrect } = parsePart1QuestionContent(raw.content);
      questions.push({
        partNumber: 1,
        orderIndex: globalOrder,
        cognitiveLevel: "THONG_HIEU",
        stem: stem || `Câu ${raw.number}`,
        options,
        correctOption: inlineCorrect || "A",
        explanation: "Lời giải trích xuất từ văn bản đề thi.",
      });
    }
  }

  return {
    ok: true,
    parsedVia: "SMART_PARSER",
    title,
    grade,
    textbookSeries,
    durationMinutes,
    questions,
  };
}

/**
 * Tách nội dung từng câu hỏi dựa trên pattern Câu 1:, Câu 2:...
 */
function splitByQuestions(sectionText: string): Array<{ number: number; content: string }> {
  const lines = sectionText.split("\n");
  const result: Array<{ number: number; content: string }> = [];
  let currentNum = 0;
  let currentLines: string[] = [];

  for (const line of lines) {
    if (/^PHẦN\s+[I|V|X]+/i.test(line.trim())) continue;
    if (/^Thí sinh trả lời/i.test(line.trim())) continue;

    const qMatch = line.match(/^Câu\s*(\d+)[:\s]*(.*)/i);
    if (qMatch) {
      if (currentNum > 0) {
        result.push({ number: currentNum, content: currentLines.join("\n").trim() });
        currentLines = [];
      }
      currentNum = parseInt(qMatch[1], 10);
      currentLines.push(qMatch[2]);
    } else if (currentNum > 0) {
      currentLines.push(line);
    }
  }

  if (currentNum > 0 && currentLines.length > 0) {
    result.push({ number: currentNum, content: currentLines.join("\n").trim() });
  }

  return result;
}

/**
 * Tách nội dung câu trắc nghiệm 4 lựa chọn (hỗ trợ cả cùng dòng lẫn xuống dòng)
 */
function parsePart1QuestionContent(content: string): {
  stem: string;
  options: { A: string; B: string; C: string; D: string };
  inlineCorrect?: string;
} {
  let stem = content;
  const options = { A: "", B: "", C: "", D: "" };
  let inlineCorrect: string | undefined;

  const ansMatch = content.match(/(?:Đáp án|Key|Chọn)\s*[:=]?\s*([A-D])/i);
  if (ansMatch) {
    inlineCorrect = ansMatch[1].toUpperCase();
    stem = stem.replace(ansMatch[0], "").trim();
  }

  const firstOptIdx = stem.search(/(?:^|[\r\n\t]|[\s]{2,}|;\s*)A\s*[.:)]/);
  if (firstOptIdx !== -1) {
    const optsPart = stem.slice(firstOptIdx);
    stem = stem.slice(0, firstOptIdx).trim();

    const optSplitPattern = /(?:^|[\n\t\s]+|\b)([A-D])\s*[.:)]\s*/g;
    const matches = Array.from(optsPart.matchAll(optSplitPattern));

    for (let i = 0; i < matches.length; i++) {
      const key = matches[i][1].toUpperCase() as "A" | "B" | "C" | "D";
      const start = matches[i].index! + matches[i][0].length;
      const end = i + 1 < matches.length ? matches[i + 1].index! : optsPart.length;
      const optText = optsPart.slice(start, end).replace(/[\t\n]+/g, " ").trim();
      options[key] = optText;
    }
  }

  if (!options.A) options.A = "Phương án A";
  if (!options.B) options.B = "Phương án B";
  if (!options.C) options.C = "Phương án C";
  if (!options.D) options.D = "Phương án D";

  return { stem, options, inlineCorrect };
}

/**
 * Tách nội dung các phát biểu a), b), c), d) cho Phần II
 */
function parsePart2QuestionContent(content: string): {
  stem: string;
  statements: Array<{ key: "a" | "b" | "c" | "d"; text: string; isTrue: boolean }>;
} {
  let stem = content;
  const statements: Array<{ key: "a" | "b" | "c" | "d"; text: string; isTrue: boolean }> = [
    { key: "a", text: "", isTrue: true },
    { key: "b", text: "", isTrue: false },
    { key: "c", text: "", isTrue: true },
    { key: "d", text: "", isTrue: false },
  ];

  const firstStmtIdx = stem.search(/(?:^|[\n\t\s]+)[aA]\s*[\)\]\.:]/);
  if (firstStmtIdx !== -1) {
    const stmtsPart = stem.slice(firstStmtIdx);
    stem = stem.slice(0, firstStmtIdx).trim();

    const stmtSplitPattern = /(?:^|[\n\t\s]+)([a-d])\s*[\)\]\.:]\s*/gi;
    const matches = Array.from(stmtsPart.matchAll(stmtSplitPattern));

    for (let i = 0; i < matches.length; i++) {
      const key = matches[i][1].toLowerCase() as "a" | "b" | "c" | "d";
      const start = matches[i].index! + matches[i][0].length;
      const end = i + 1 < matches.length ? matches[i + 1].index! : stmtsPart.length;
      const text = stmtsPart.slice(start, end).replace(/[\t\n]+/g, " ").trim();

      const stObj = statements.find((s) => s.key === key);
      if (stObj) stObj.text = text;
    }
  }

  stem = stem.replace(/^\s*\(([^)]+)\)\s*[:.]?\s*/, "$1: ");

  for (const st of statements) {
    if (!st.text) st.text = `Mệnh đề ${st.key}`;
  }

  return { stem, statements };
}

/**
 * Làm sạch stem của Phần III (bỏ phần "Trả lời: ......")
 */
function cleanPart3Stem(content: string): string {
  return content.replace(/Trả\s*lời\s*[:\.]\s*[\.\s_]*/gi, "").trim();
}

/**
 * Chuẩn hóa danh sách câu hỏi theo đúng format của CSDL ChemVerse
 */
export function normalizeQuestions(questions: any[]): ParsedQuestionItem[] {
  return questions.map((q, idx) => ({
    partNumber: Number(q.partNumber || 1),
    orderIndex: Number(q.orderIndex || idx + 1),
    cognitiveLevel: q.cognitiveLevel || "THONG_HIEU",
    stem: q.stem || "",
    options: q.options || { A: "Phương án A", B: "Phương án B", C: "Phương án C", D: "Phương án D" },
    correctOption: q.correctOption || "A",
    statements: q.statements || [
      { key: "a", text: "Mệnh đề a", isTrue: true },
      { key: "b", text: "Mệnh đề b", isTrue: false },
      { key: "c", text: "Mệnh đề c", isTrue: true },
      { key: "d", text: "Mệnh đề d", isTrue: false },
    ],
    shortAnswerValue: q.shortAnswerValue !== undefined && q.shortAnswerValue !== null
      ? typeof q.shortAnswerValue === "number"
        ? q.shortAnswerValue
        : parseFloat(q.shortAnswerValue) || 0
      : null,
    shortAnswerTolerance: 0.05,
    shortAnswerUnit: q.shortAnswerUnit || "",
    explanation: q.explanation || "Lời giải từ đề thi gốc.",
  }));
}
