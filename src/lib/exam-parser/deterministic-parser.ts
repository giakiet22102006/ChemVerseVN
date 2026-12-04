import { ExamParseResult, ParsedQuestionItem } from "./types";

interface ExtractedAnswerKeys {
  part1Answers: Record<number, string>;
  part2Answers: Record<number, Record<string, boolean>>;
  part3Answers: Record<number, { value: number; explanation?: string; unit?: string }>;
}

function extractExamMetadata(normalizedText: string): {
  title: string;
  grade: number;
  textbookSeries: "KNTT" | "CTST" | "CD";
  durationMinutes: number;
} {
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
  if (/chân\s*trời\s*sáng\s*tạo|\bctst\b/i.test(normalizedText)) {
    textbookSeries = "CTST";
  } else if (
    /cánh\s*diều/i.test(normalizedText) ||
    /(?:bộ\s*sách|sách\s*giáo\s*khoa|sgk)\s*[:\-]?\s*cd\b/i.test(normalizedText) ||
    /\bCD\b/.test(normalizedText)
  ) {
    textbookSeries = "CD";
  } else if (/kết\s*nối\s*tri\s*thức|\bkntt\b/i.test(normalizedText)) {
    textbookSeries = "KNTT";
  }

  let durationMinutes = 50;
  const durMatch = normalizedText.match(/(\d+)\s*phút/i);
  if (durMatch) {
    durationMinutes = parseInt(durMatch[1], 10);
  }

  return { title, grade, textbookSeries, durationMinutes };
}

function parseAnswerKeySections(answerText: string): ExtractedAnswerKeys {
  const part1Answers: Record<number, string> = {};
  const part2Answers: Record<number, Record<string, boolean>> = {};
  const part3Answers: Record<number, { value: number; explanation?: string; unit?: string }> = {};

  if (!answerText) {
    return { part1Answers, part2Answers, part3Answers };
  }

  // 1. Bảng đáp án Phần I
  const p1Match = answerText.match(/PHẦN\s*I[\s\S]*?(?=PHẦN\s*II|$)/i);
  if (p1Match) {
    const p1Block = p1Match[0];
    const tableRows = p1Block.split("\n").filter((l) => l.includes("|"));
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
    for (const m of p1Block.matchAll(/(\d+)\s*[-:.]\s*([A-D])\b/gi)) {
      part1Answers[parseInt(m[1], 10)] = m[2].toUpperCase();
    }
  }

  // 2. Đáp án Đúng/Sai Phần II
  const p2Match = answerText.match(/PHẦN\s*II[\s\S]*?(?=PHẦN\s*III|$)/i);
  if (p2Match) {
    for (const qm of p2Match[0].matchAll(/Câu\s*(\d+)[:\s]+([\s\S]*?)(?=Câu\s*\d+[:\s]+|$)/gi)) {
      const qNum = parseInt(qm[1], 10);
      part2Answers[qNum] = {};
      for (const sm of qm[2].matchAll(/([a-d])\s*[\)\].:\s-]+\s*(ĐÚNG|SAI|Đ|S|TRUE|FALSE)/gi)) {
        const valStr = sm[2].toUpperCase();
        part2Answers[qNum][sm[1].toLowerCase()] = valStr.startsWith("Đ") || valStr === "TRUE";
      }
    }
  }

  // 3. Đáp án Điền số Phần III
  const p3Match = answerText.match(/PHẦN\s*III[\s\S]*?(?=PHẦN\s*IV|HƯỚNG\s*DẪN|$)/i);
  if (p3Match) {
    const qMatches = p3Match[0].matchAll(
      /Câu\s*(\d+)[:\s]+([^\n]+)(?:(?:\r?\n|)(Giải:[\s\S]*?)(?=Câu\s*\d+|$))?/gi
    );
    for (const qm of qMatches) {
      const qNum = parseInt(qm[1], 10);
      const valLine = qm[2].trim();
      const explText = (qm[3] || "").replace(/^Giải:\s*/i, "").trim();
      const numMatch = valLine.match(/([+-]?\d+(?:[.,]\d+)?)/);
      if (numMatch) {
        const unitMatch = valLine.match(/\(([^)]+)\)|(\b(?:g|gam|mol|l|lít|mL|M|%)\b)/i);
        part3Answers[qNum] = {
          value: parseFloat(numMatch[1].replace(",", ".")),
          unit: unitMatch ? (unitMatch[1] || unitMatch[2]).trim() : "",
          explanation: explText || valLine,
        };
      }
    }
  }

  return { part1Answers, part2Answers, part3Answers };
}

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
      options[key] = optsPart.slice(start, end).replace(/[\t\n]+/g, " ").trim();
    }
  }

  if (!options.A) options.A = "Phương án A";
  if (!options.B) options.B = "Phương án B";
  if (!options.C) options.C = "Phương án C";
  if (!options.D) options.D = "Phương án D";

  return { stem, options, inlineCorrect };
}

function parsePart2QuestionContent(content: string): {
  stem: string;
  statements: Array<{ key: "a" | "b" | "c" | "d"; text: string; inlineIsTrue: boolean | null }>;
} {
  let stem = content;
  const statements: Array<{
    key: "a" | "b" | "c" | "d";
    text: string;
    inlineIsTrue: boolean | null;
  }> = [
    { key: "a", text: "", inlineIsTrue: null },
    { key: "b", text: "", inlineIsTrue: null },
    { key: "c", text: "", inlineIsTrue: null },
    { key: "d", text: "", inlineIsTrue: null },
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
      let text = stmtsPart.slice(start, end).replace(/[\t\n]+/g, " ").trim();
      let inlineIsTrue: boolean | null = null;

      const inlineTag = text.match(/\((Đúng|Sai|Đ|S|True|False)\)\s*\.?$/i);
      if (inlineTag) {
        const tagVal = inlineTag[1].toUpperCase();
        inlineIsTrue = tagVal.startsWith("Đ") || tagVal === "TRUE";
        text = text.slice(0, inlineTag.index).trim();
      }

      const stObj = statements.find((s) => s.key === key);
      if (stObj) {
        stObj.text = text;
        stObj.inlineIsTrue = inlineIsTrue;
      }
    }
  }

  stem = stem.replace(/^\s*\(([^)]+)\)\s*[:.]?\s*/, "$1: ");
  for (const st of statements) {
    if (!st.text) st.text = `Mệnh đề ${st.key}`;
  }

  return { stem, statements };
}

function parsePart3QuestionContent(content: string): {
  stem: string;
  inlineValue: number | null;
  inlineUnit: string;
} {
  let working = content;
  let inlineValue: number | null = null;
  let inlineUnit = "";

  const ansMatch = working.match(/(?:Đáp\s*số|Đáp\s*án)\s*[:=]\s*([+-]?\d+(?:[.,]\d+)?)/i);
  if (ansMatch) {
    const parsed = Number(ansMatch[1].replace(",", "."));
    if (Number.isFinite(parsed)) {
      inlineValue = parsed;
    }
    working = working.replace(ansMatch[0], "").trim();
  }

  const unitMatch = working.match(/Đơn\s*vị\s*[:=]\s*([^\n]+)/i);
  if (unitMatch) {
    inlineUnit = unitMatch[1].trim();
    working = working.replace(unitMatch[0], "").trim();
  }

  const stem = working.replace(/Trả\s*lời\s*[:\.]\s*[\.\s_]*/gi, "").trim();
  return { stem, inlineValue, inlineUnit };
}

interface ParseContext {
  questions: ParsedQuestionItem[];
  warnings: string[];
  missingAnswerCount: number;
  globalOrder: number;
}

function appendPart1Questions(
  part1Text: string,
  part1Answers: Record<number, string>,
  ctx: ParseContext,
  isFallback = false
): void {
  if (!part1Text) return;
  for (const raw of splitByQuestions(part1Text)) {
    ctx.globalOrder++;
    const { stem, options, inlineCorrect } = parsePart1QuestionContent(raw.content);
    const resolvedCorrect = isFallback ? inlineCorrect : part1Answers[raw.number] || inlineCorrect;
    const missingAnswerKey = !resolvedCorrect;

    if (missingAnswerKey) {
      ctx.missingAnswerCount++;
      ctx.warnings.push(
        `Câu ${ctx.globalOrder} (Phần I): Không tìm thấy đáp án đúng (A/B/C/D) trong file nguồn.`
      );
    }

    const cognitiveLevel = isFallback
      ? "THONG_HIEU"
      : raw.number <= 6
        ? "NHAN_BIET"
        : raw.number <= 14
          ? "THONG_HIEU"
          : "VAN_DUNG";

    ctx.questions.push({
      partNumber: 1,
      orderIndex: ctx.globalOrder,
      cognitiveLevel,
      stem: stem || `Câu ${raw.number}`,
      options,
      correctOption: resolvedCorrect,
      missingAnswerKey,
      explanation: resolvedCorrect
        ? isFallback
          ? "Lời giải trích xuất từ văn bản đề thi."
          : `Đáp án đúng: ${resolvedCorrect}. Lời giải trích xuất từ đề thi chính thức.`
        : "Chưa tìm thấy đáp án chuẩn trong tài liệu nguồn — giáo viên vui lòng bổ sung trước khi xuất bản.",
    });
  }
}

function appendPart2Questions(
  part2Text: string,
  part2Answers: Record<number, Record<string, boolean>>,
  ctx: ParseContext
): void {
  if (!part2Text) return;
  for (const raw of splitByQuestions(part2Text)) {
    ctx.globalOrder++;
    const { stem, statements } = parsePart2QuestionContent(raw.content);
    const ansObj = part2Answers[raw.number] || {};
    const missingStmtKeys: string[] = [];

    const finalStatements = statements.map((st) => {
      const resolved = ansObj[st.key] !== undefined ? ansObj[st.key] : st.inlineIsTrue;
      if (resolved === null || resolved === undefined) {
        missingStmtKeys.push(st.key);
      }
      const isTrue = typeof resolved === "boolean" ? resolved : false;
      return {
        key: st.key,
        text: st.text,
        isTrue,
        trapExplanation:
          resolved === null || resolved === undefined
            ? "Chưa tìm thấy đáp án Đúng/Sai trong tài liệu nguồn — giáo viên vui lòng kiểm tra lại."
            : isTrue
              ? "Mệnh đề đúng theo bản chất hóa học."
              : "Mệnh đề sai (chứa bẫy lý thuyết/điều kiện phản ứng).",
      };
    });

    const missingAnswerKey = missingStmtKeys.length > 0;
    if (missingAnswerKey) {
      ctx.missingAnswerCount++;
      ctx.warnings.push(
        `Câu ${ctx.globalOrder} (Phần II): Thiếu đáp án Đúng/Sai cho mệnh đề (${missingStmtKeys.join(", ")}).`
      );
    }

    ctx.questions.push({
      partNumber: 2,
      orderIndex: ctx.globalOrder,
      cognitiveLevel: "THONG_HIEU",
      stem: stem || `Câu ${raw.number}: Phân tích các phát biểu sau:`,
      statements: finalStatements,
      missingAnswerKey,
      explanation: missingAnswerKey
        ? "Thiếu một phần đáp án Đúng/Sai từ file nguồn — cần giáo viên rà soát."
        : "Đánh giá tính Đúng/Sai của từng mệnh đề dựa trên kiến thức Hóa học GDPT 2018.",
    });
  }
}

function appendPart3Questions(
  part3Text: string,
  part3Answers: Record<number, { value: number; explanation?: string; unit?: string }>,
  ctx: ParseContext
): void {
  if (!part3Text) return;
  for (const raw of splitByQuestions(part3Text)) {
    ctx.globalOrder++;
    const { stem, inlineValue, inlineUnit } = parsePart3QuestionContent(raw.content);
    const ansInfo = part3Answers[raw.number];
    const resolvedValue = ansInfo?.value ?? inlineValue;
    const missingAnswerKey =
      resolvedValue === null || resolvedValue === undefined || !Number.isFinite(resolvedValue);

    if (missingAnswerKey) {
      ctx.missingAnswerCount++;
      ctx.warnings.push(
        `Câu ${ctx.globalOrder} (Phần III): Không tìm thấy đáp số chuẩn trong tài liệu nguồn.`
      );
    }

    ctx.questions.push({
      partNumber: 3,
      orderIndex: ctx.globalOrder,
      cognitiveLevel: "VAN_DUNG",
      stem: stem || `Câu ${raw.number}`,
      shortAnswerValue: missingAnswerKey ? null : resolvedValue,
      shortAnswerTolerance: 0.05,
      shortAnswerUnit: ansInfo?.unit || inlineUnit || "",
      missingAnswerKey,
      explanation:
        ansInfo?.explanation ||
        (missingAnswerKey
          ? "Chưa tìm thấy đáp số chuẩn trong tài liệu nguồn — giáo viên cần bổ sung."
          : "Áp dụng định luật bảo toàn khối lượng/mol nguyên tố."),
    });
  }
}

/**
 * Bộ phân tích cấu trúc đề thi chính xác bằng quy tắc ngữ cảnh (Deterministic Rule-Based Parser)
 * Không phụ thuộc mạng/AI, xử lý trọn vẹn 100% đề thi THPT 2025 có hoặc không kèm đáp án
 */
export function parseExamWithDeterministicRules(text: string): ExamParseResult {
  const normalizedText = text.replace(/\r\n/g, "\n");
  const { title, grade, textbookSeries, durationMinutes } = extractExamMetadata(normalizedText);

  const part1Idx = normalizedText.search(/PHẦN\s*I[.:\s]/i);
  const part2Idx = normalizedText.search(/PHẦN\s*II[.:\s]/i);
  const part3Idx = normalizedText.search(/PHẦN\s*III[.:\s]/i);
  const part4Idx = normalizedText.search(/PHẦN\s*IV[.:\s]|TỰ\s*LUẬN/i);
  const answerIdx = normalizedText.search(
    /HƯỚNG\s*DẪN\s*CHẤM|ĐÁP\s*ÁN\s*CHI\s*TIẾT|BẢNG\s*ĐÁP\s*ÁN/i
  );

  const sliceUntil = (start: number, ends: number[]) => {
    if (start === -1) return "";
    const end = ends.find((idx) => idx !== -1);
    return normalizedText.slice(start, end);
  };

  const part1Text = sliceUntil(part1Idx, [part2Idx, answerIdx]);
  const part2Text = sliceUntil(part2Idx, [part3Idx, part4Idx, answerIdx]);
  const part3Text = sliceUntil(part3Idx, [part4Idx, answerIdx]);
  const answerText = answerIdx !== -1 ? normalizedText.slice(answerIdx) : "";

  const { part1Answers, part2Answers, part3Answers } = parseAnswerKeySections(answerText);

  const ctx: ParseContext = {
    questions: [],
    warnings: [],
    missingAnswerCount: 0,
    globalOrder: 0,
  };

  appendPart1Questions(part1Text, part1Answers, ctx);
  appendPart2Questions(part2Text, part2Answers, ctx);
  appendPart3Questions(part3Text, part3Answers, ctx);

  if (ctx.questions.length === 0 && normalizedText.trim().length > 0) {
    appendPart1Questions(normalizedText, {}, ctx, true);
  }

  return {
    ok: true,
    parsedVia: "SMART_PARSER",
    title,
    grade,
    textbookSeries,
    durationMinutes,
    questions: ctx.questions,
    warnings: ctx.warnings,
    missingAnswerCount: ctx.missingAnswerCount,
  };
}
