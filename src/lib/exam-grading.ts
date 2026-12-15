/**
 * CHEMVERSE VN — BỘ CHẤM ĐIỂM CHUẨN ĐỀ THI TỐT NGHIỆP THPT TỪ NĂM 2025
 * - Phần I (MULTIPLE_CHOICE): 18 câu x 0.25đ = 4.5đ
 * - Phần II (TRUE_FALSE_GROUP): 4 câu, mỗi câu 4 mệnh đề a, b, c, d chấm lũy tiến:
 *     + Đúng 1 ý: 0.10 điểm
 *     + Đúng 2 ý: 0.25 điểm
 *     + Đúng 3 ý: 0.50 điểm
 *     + Đúng 4 ý: 1.00 điểm
 * - Phần III (SHORT_ANSWER): 6 câu x 0.25đ = 1.5đ (hỗ trợ cả dấu "." và "," như 12.5 hoặc 12,5)
 */

import { logStructuredEvent } from "./observability";

export interface TrueFalseStatement {
  key: "a" | "b" | "c" | "d";
  text: string;
  isTrue: boolean;
  trapExplanation?: string;
}

export function calculateProgressiveTrueFalseScore(correctSubCount: number): number {
  switch (correctSubCount) {
    case 1:
      return 0.1;
    case 2:
      return 0.25;
    case 3:
      return 0.5;
    case 4:
      return 1.0;
    default:
      return 0.0;
  }
}

export function normalizeIntegrityScore(raw: unknown): number {
  if (raw === undefined || raw === null || raw === "") {
    return 100;
  }
  const parsed = typeof raw === "number" ? raw : Number(raw);
  if (!Number.isFinite(parsed)) {
    return 100;
  }
  return Math.max(0, Math.min(100, Math.round(parsed)));
}

/**
 * Chuẩn hóa câu trả lời ngắn của học sinh:
 * Chấp nhận cả dấu phẩy thập phân kiểu Việt Nam ("12,5") và dấu chấm ("12.5"),
 * kiểm tra với dung sai làm tròn (tolerance).
 */
export function evaluateShortAnswer(
  rawUserInput: string | number | undefined | null,
  expectedValue: number,
  tolerance: number = 0.05
): { isCorrect: boolean; normalizedNumber: number | null } {
  if (rawUserInput === undefined || rawUserInput === null) {
    return { isCorrect: false, normalizedNumber: null };
  }
  if (!Number.isFinite(expectedValue)) {
    return { isCorrect: false, normalizedNumber: null };
  }

  const cleaned = String(rawUserInput)
    .trim()
    .replace(/\s+/g, "")
    .replace(",", ".");

  if (!cleaned) {
    return { isCorrect: false, normalizedNumber: null };
  }

  const parsed = Number(cleaned);
  if (!Number.isFinite(parsed)) {
    return { isCorrect: false, normalizedNumber: null };
  }

  const safeTolerance = Math.max(0, Number.isFinite(tolerance) ? tolerance : 0.05);
  const diff = Math.abs(parsed - expectedValue);
  return {
    isCorrect: diff <= safeTolerance + 1e-9,
    normalizedNumber: parsed,
  };
}

export interface QuestionGradingInput {
  id: string;
  partNumber: number;
  orderIndex: number;
  type: string;
  cognitiveLevel?: string | null;
  stem: string;
  correctOption?: string | null;
  statementsJson?: string | null;
  shortAnswerValue?: number | null;
  shortAnswerTolerance?: number | null;
  shortAnswerUnit?: string | null;
  explanation: string;
  conservationMethod?: string | null;
  commonMisconception?: string | null;
}

export interface TrapDetectorItem {
  questionNumber: number;
  subKey: "a" | "b" | "c" | "d";
  statementText: string;
  userChose: boolean | null;
  correctValue: boolean;
  trapExplanation: string;
  detectedKeywords: string[];
}

export interface FullGradingResult {
  part1Score: number;
  part2Score: number;
  part3Score: number;
  totalScore: number;
  correctCountPart1: number;
  correctStatementsPart2: number;
  correctCountPart3: number;
  answersHidden?: boolean;
  maxScores?: {
    part1: number;
    part2: number;
    part3: number;
    total: number;
    part1Count: number;
    part2Count: number;
    part2StatementsCount: number;
    part3Count: number;
  };
  questionResults: Record<
    number,
    {
      partNumber: number;
      isCorrect: boolean;
      score: number;
      maxScore: number;
      userAnswer: string | number | Record<string, boolean | null | undefined> | null;
      correctAnswer: string | null;
      explanation: string;
      conservationMethod?: string | null;
      subResults?: Record<
        string,
        { user: boolean | null; correct?: boolean; isMatch: boolean; trap?: string }
      >;
    }
  >;
  trapsDetected: TrapDetectorItem[];
  radarScores: {
    iupacTheory: number;
    conservationCalc: number;
    labPractical: number;
    trueFalseHandling: number;
  };
  socraticAdvice: {
    strengths: string[];
    weaknesses: string[];
    actionItems: string[];
  };
}

interface ExamAnswersInput {
  part1?: Record<string, string>;
  part2?: Record<string, Record<string, boolean | null | undefined>>;
  part3?: Record<string, string | number>;
}

interface GradingAccumulator {
  part1Score: number;
  part2Score: number;
  part3Score: number;
  correctCountPart1: number;
  correctStatementsPart2: number;
  correctCountPart3: number;
  p1Correct: number;
  p1Total: number;
  p2Total: number;
  p2CorrectSubs: number;
  p2TotalSubs: number;
  p3Correct: number;
  p3Total: number;
  calcCorrect: number;
  calcTotal: number;
  questionResults: FullGradingResult["questionResults"];
  trapsDetected: TrapDetectorItem[];
}

const COMMON_TRAP_KEYWORDS = [
  "hoàn toàn",
  "ở đáy",
  "dưới đáy",
  "nổi lên",
  "chỉ tạo",
  "luôn luôn",
  "không tan",
  "không màu",
  "không phản ứng",
  "tăng dần",
  "giảm dần",
  "alcohol bậc một",
  "alcohol bậc hai",
  "trùng ngưng",
  "trùng hợp",
  "tím thẫm",
  "xanh lam",
  "hóa đỏ",
  "hóa xanh",
  "hiệu suất 100%",
  "bảo vệ cathode",
  "anode",
  "cathode",
];

function parseTrueFalseStatements(q: QuestionGradingInput): TrueFalseStatement[] {
  if (!q.statementsJson) return [];
  try {
    const parsed: unknown = JSON.parse(q.statementsJson);
    return Array.isArray(parsed) ? (parsed as TrueFalseStatement[]) : [];
  } catch (err) {
    logStructuredEvent("warn", "exam_grading_invalid_statements_json", {
      questionId: q.id,
      error: err instanceof Error ? err.message : String(err),
    });
    return [];
  }
}

function gradePart1Question(
  q: QuestionGradingInput,
  answers: ExamAnswersInput,
  acc: GradingAccumulator
): void {
  const qNum = q.orderIndex;
  acc.p1Total += 1;
  const userChoice = answers.part1?.[String(qNum)] ?? answers.part1?.[q.id];
  const isMatch = Boolean(userChoice && userChoice.toUpperCase() === q.correctOption?.toUpperCase());
  const score = isMatch ? 0.25 : 0;

  acc.part1Score += score;
  if (isMatch) {
    acc.correctCountPart1 += 1;
    acc.p1Correct += 1;
  }

  const isCalc =
    q.cognitiveLevel === "VAN_DUNG" ||
    q.stem.includes("gam") ||
    q.stem.includes("mol") ||
    q.stem.includes("kJ");
  if (isCalc) {
    acc.calcTotal += 1;
    if (isMatch) acc.calcCorrect += 1;
  }

  acc.questionResults[qNum] = {
    partNumber: 1,
    isCorrect: isMatch,
    score,
    maxScore: 0.25,
    userAnswer: userChoice || null,
    correctAnswer: q.correctOption ?? null,
    explanation: q.explanation,
    conservationMethod: q.conservationMethod,
  };
}

function gradePart2Question(
  q: QuestionGradingInput,
  answers: ExamAnswersInput,
  acc: GradingAccumulator
): void {
  const qNum = q.orderIndex;
  acc.p2Total += 1;
  const statements = parseTrueFalseStatements(q);
  const userAnswersForQ = answers.part2?.[String(qNum)] ?? answers.part2?.[q.id] ?? {};

  let correctSubsInThisQ = 0;
  const subResults: Record<
    string,
    { user: boolean | null; correct?: boolean; isMatch: boolean; trap?: string }
  > = {};

  for (const st of statements) {
    acc.p2TotalSubs += 1;
    const userVal = userAnswersForQ[st.key];
    const isAnswered = userVal !== undefined && userVal !== null;
    const normalizedUserVal: boolean | null = isAnswered ? Boolean(userVal) : null;
    const isMatch = isAnswered && normalizedUserVal === Boolean(st.isTrue);

    if (isMatch) {
      correctSubsInThisQ += 1;
      acc.correctStatementsPart2 += 1;
      acc.p2CorrectSubs += 1;
    } else if (isAnswered) {
      const matchedKeywords = COMMON_TRAP_KEYWORDS.filter(
        (kw) =>
          st.text.toLowerCase().includes(kw) ||
          (st.trapExplanation || "").toLowerCase().includes(kw)
      );
      acc.trapsDetected.push({
        questionNumber: qNum,
        subKey: st.key,
        statementText: st.text,
        userChose: normalizedUserVal,
        correctValue: Boolean(st.isTrue),
        trapExplanation: st.trapExplanation || q.explanation,
        detectedKeywords:
          matchedKeywords.length > 0 ? matchedKeywords : ["Gài bẫy mệnh đề Đúng/Sai"],
      });
    }

    subResults[st.key] = {
      user: normalizedUserVal,
      correct: Boolean(st.isTrue),
      isMatch,
      trap: st.trapExplanation,
    };
  }

  const score = calculateProgressiveTrueFalseScore(correctSubsInThisQ);
  acc.part2Score += score;

  acc.questionResults[qNum] = {
    partNumber: 2,
    isCorrect: statements.length > 0 && correctSubsInThisQ === statements.length,
    score,
    maxScore: 1.0,
    userAnswer: userAnswersForQ,
    correctAnswer: statements.map((s) => `${s.key}:${s.isTrue ? "Đ" : "S"}`).join(", "),
    explanation: q.explanation,
    conservationMethod: q.conservationMethod,
    subResults,
  };
}

function gradePart3Question(
  q: QuestionGradingInput,
  answers: ExamAnswersInput,
  acc: GradingAccumulator
): void {
  const qNum = q.orderIndex;
  acc.p3Total += 1;
  acc.calcTotal += 1;
  const userVal = answers.part3?.[String(qNum)] ?? answers.part3?.[q.id];
  const expectedValue = q.shortAnswerValue ?? null;
  const tolerance = q.shortAnswerTolerance ?? 0.05;
  const evaluation =
    expectedValue !== null && Number.isFinite(expectedValue)
      ? evaluateShortAnswer(userVal, expectedValue, tolerance)
      : { isCorrect: false, normalizedNumber: null };

  const score = evaluation.isCorrect ? 0.25 : 0;
  acc.part3Score += score;
  if (evaluation.isCorrect) {
    acc.correctCountPart3 += 1;
    acc.p3Correct += 1;
    acc.calcCorrect += 1;
  }

  acc.questionResults[qNum] = {
    partNumber: 3,
    isCorrect: evaluation.isCorrect,
    score,
    maxScore: 0.25,
    userAnswer: userVal ?? "",
    correctAnswer:
      expectedValue !== null
        ? `${expectedValue}${q.shortAnswerUnit ? " " + q.shortAnswerUnit : ""}`
        : null,
    explanation: q.explanation,
    conservationMethod: q.conservationMethod,
  };
}

function buildSocraticAdvice(params: {
  p1Total: number;
  p2Total: number;
  p2TotalSubs: number;
  p2CorrectSubs: number;
  p3Total: number;
  part1Score: number;
  part2Score: number;
  part3Score: number;
  part1MaxScore: number;
  part2MaxScore: number;
  part3MaxScore: number;
  trapsCount: number;
}): FullGradingResult["socraticAdvice"] {
  const strengths: string[] = [];
  const weaknesses: string[] = [];
  const actionItems: string[] = [];

  if (params.p1Total > 0 && params.part1Score >= params.part1MaxScore * 0.8) {
    strengths.push("Nắm rất vững lý thuyết nền tảng và danh pháp IUPAC mới (Phần I đạt điểm cao).");
  } else if (params.p1Total > 0) {
    weaknesses.push("Cần củng cố thêm danh pháp IUPAC thay thế và các phản ứng nhận biết chất.");
    actionItems.push("Ôn lại bảng IUPAC tại chuyên đề Ester - Lipid và Hợp chất Carbonyl.");
  }

  if (params.p2Total > 0 && params.part2Score >= params.part2MaxScore * 0.75) {
    strengths.push("Kỹ năng phát hiện bẫy câu hỏi Đúng/Sai chùm 4 mệnh đề rất sắc bén.");
  } else if (params.trapsCount > 0) {
    weaknesses.push(
      `Đã mắc phải ${params.trapsCount} bẫy Đúng/Sai tinh vi (đặc biệt là bẫy về điều kiện phản ứng và hiện tượng).`
    );
    actionItems.push("Xem kỹ phân tích AI Trap Detector phía dưới cho từng mệnh đề vừa làm sai.");
  } else if (params.p2Total > 0) {
    const unansweredPart2 = Math.max(0, params.p2TotalSubs - params.p2CorrectSubs);
    weaknesses.push(
      unansweredPart2 > 0
        ? `Phần II Đúng/Sai chưa hoàn thành (còn ${unansweredPart2}/${params.p2TotalSubs} mệnh đề bỏ trống chưa chọn).`
        : "Phần II Đúng/Sai chưa hoàn thành đầy đủ các mệnh đề."
    );
    actionItems.push("Hoàn thành đầy đủ cả 4 mệnh đề a, b, c, d ở mỗi câu Phần II để tối ưu điểm lũy tiến.");
  }

  if (params.p3Total > 0 && params.part3Score >= params.part3MaxScore * 0.65) {
    strengths.push("Vận dụng xuất sắc các Định luật Bảo toàn (Bảo toàn e, Bảo toàn khối lượng, Faraday, pH).");
  } else if (params.p3Total > 0) {
    weaknesses.push("Còn lúng túng trong các bài toán tính toán điền số Phần III.");
    actionItems.push("Sử dụng Gia sư AI Socratic (/student/ai-tutor) để luyện tập phương pháp bảo toàn.");
  }

  return { strengths, weaknesses, actionItems };
}

export function gradeFullExam(
  questions: QuestionGradingInput[],
  answers: ExamAnswersInput
): FullGradingResult {
  const acc: GradingAccumulator = {
    part1Score: 0,
    part2Score: 0,
    part3Score: 0,
    correctCountPart1: 0,
    correctStatementsPart2: 0,
    correctCountPart3: 0,
    p1Correct: 0,
    p1Total: 0,
    p2Total: 0,
    p2CorrectSubs: 0,
    p2TotalSubs: 0,
    p3Correct: 0,
    p3Total: 0,
    calcCorrect: 0,
    calcTotal: 0,
    questionResults: {},
    trapsDetected: [],
  };

  for (const q of questions) {
    if (q.partNumber === 1 || (!q.partNumber && q.type === "MULTIPLE_CHOICE")) {
      gradePart1Question(q, answers, acc);
    } else if (q.partNumber === 2 || (!q.partNumber && q.type === "TRUE_FALSE_GROUP")) {
      gradePart2Question(q, answers, acc);
    } else if (q.partNumber === 3 || (!q.partNumber && q.type === "SHORT_ANSWER")) {
      gradePart3Question(q, answers, acc);
    }
  }

  const part1Score = Math.round(acc.part1Score * 100) / 100;
  const part2Score = Math.round(acc.part2Score * 100) / 100;
  const part3Score = Math.round(acc.part3Score * 100) / 100;

  const part1MaxScore = Math.round(acc.p1Total * 0.25 * 100) / 100;
  const part2MaxScore = Math.round(acc.p2Total * 1.0 * 100) / 100;
  const part3MaxScore = Math.round(acc.p3Total * 0.25 * 100) / 100;
  const totalMaxScore = Math.round((part1MaxScore + part2MaxScore + part3MaxScore) * 100) / 100;
  const scoreCap = totalMaxScore > 0 ? totalMaxScore : 10.0;
  const totalScore = Math.min(scoreCap, Math.round((part1Score + part2Score + part3Score) * 100) / 100);

  const p1Ratio = acc.p1Total > 0 ? acc.p1Correct / acc.p1Total : 0;
  const p2Ratio = acc.p2TotalSubs > 0 ? acc.p2CorrectSubs / acc.p2TotalSubs : 0;
  const p3Ratio = acc.p3Total > 0 ? acc.p3Correct / acc.p3Total : 0;

  const iupacTheory = Math.round(
    ((acc.p1Correct + (p2Ratio >= 0.5 ? Math.min(2, acc.p1Total * 0.1) : 0)) / Math.max(1, acc.p1Total)) * 100
  );
  const conservationCalc = Math.round((acc.calcCorrect / Math.max(1, acc.calcTotal)) * 100);
  const trueFalseHandling = Math.round(p2Ratio * 100);
  const labPractical = Math.round(
    (p2Ratio >= 0.5 ? 50 : 20) + (p1Ratio >= 0.65 ? 35 : 15) + (p3Ratio >= 0.5 ? 15 : 0)
  );

  return {
    part1Score,
    part2Score,
    part3Score,
    totalScore,
    correctCountPart1: acc.correctCountPart1,
    correctStatementsPart2: acc.correctStatementsPart2,
    correctCountPart3: acc.correctCountPart3,
    maxScores: {
      part1: part1MaxScore,
      part2: part2MaxScore,
      part3: part3MaxScore,
      total: totalMaxScore,
      part1Count: acc.p1Total,
      part2Count: acc.p2Total,
      part2StatementsCount: acc.p2TotalSubs,
      part3Count: acc.p3Total,
    },
    questionResults: acc.questionResults,
    trapsDetected: acc.trapsDetected,
    radarScores: {
      iupacTheory: Math.min(100, Math.max(15, iupacTheory)),
      conservationCalc: Math.min(100, Math.max(15, conservationCalc)),
      labPractical: Math.min(100, Math.max(20, labPractical)),
      trueFalseHandling: Math.min(100, Math.max(10, trueFalseHandling)),
    },
    socraticAdvice: buildSocraticAdvice({
      p1Total: acc.p1Total,
      p2Total: acc.p2Total,
      p2TotalSubs: acc.p2TotalSubs,
      p2CorrectSubs: acc.p2CorrectSubs,
      p3Total: acc.p3Total,
      part1Score,
      part2Score,
      part3Score,
      part1MaxScore,
      part2MaxScore,
      part3MaxScore,
      trapsCount: acc.trapsDetected.length,
    }),
  };
}

/**
 * Loại bỏ toàn bộ đáp án đúng, giải thích và bẫy chi tiết khỏi kết quả chấm điểm
 * khi giáo viên cấu hình `showAnswerAfterSubmit = false`.
 */
export function sanitizeGradingResultForHiddenAnswers(
  result: FullGradingResult
): FullGradingResult {
  const sanitizedQuestions: FullGradingResult["questionResults"] = {};

  for (const [key, qRes] of Object.entries(result.questionResults)) {
    const qNum = Number(key);
    const sanitizedSubResults = qRes.subResults
      ? Object.fromEntries(
          Object.entries(qRes.subResults).map(([subKey, subVal]) => [
            subKey,
            {
              user: subVal.user,
              isMatch: false,
            },
          ])
        )
      : undefined;

    sanitizedQuestions[qNum] = {
      partNumber: qRes.partNumber,
      isCorrect: false,
      score: qRes.score,
      maxScore: qRes.maxScore,
      userAnswer: qRes.userAnswer,
      correctAnswer: null,
      explanation: "",
      conservationMethod: null,
      ...(sanitizedSubResults ? { subResults: sanitizedSubResults } : {}),
    };
  }

  return {
    ...result,
    answersHidden: true,
    questionResults: sanitizedQuestions,
    trapsDetected: [],
  };
}
