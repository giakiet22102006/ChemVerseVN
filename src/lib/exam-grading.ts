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

  const cleaned = String(rawUserInput)
    .trim()
    .replace(/\s+/g, "")
    .replace(",", ".");

  if (!cleaned) {
    return { isCorrect: false, normalizedNumber: null };
  }

  const parsed = Number(cleaned);
  if (Number.isNaN(parsed)) {
    return { isCorrect: false, normalizedNumber: null };
  }

  const diff = Math.abs(parsed - expectedValue);
  return {
    isCorrect: diff <= tolerance + 1e-9,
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
  questionResults: Record<
    number,
    {
      partNumber: number;
      isCorrect: boolean;
      score: number;
      maxScore: number;
      userAnswer: any;
      correctAnswer: any;
      explanation: string;
      conservationMethod?: string | null;
      subResults?: Record<string, { user: boolean | null; correct: boolean; isMatch: boolean; trap?: string }>;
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

export function gradeFullExam(
  questions: QuestionGradingInput[],
  answers: {
    part1?: Record<string, string>;
    part2?: Record<string, Record<string, boolean | null | undefined>>;
    part3?: Record<string, string | number>;
  }
): FullGradingResult {
  let part1Score = 0;
  let part2Score = 0;
  let part3Score = 0;

  let correctCountPart1 = 0;
  let correctStatementsPart2 = 0;
  let correctCountPart3 = 0;

  const questionResults: FullGradingResult["questionResults"] = {};
  const trapsDetected: TrapDetectorItem[] = [];

  // Competency counters
  let p1Correct = 0;
  let p1Total = 0;
  let p2CorrectSubs = 0;
  let p2TotalSubs = 0;
  let p3Correct = 0;
  let p3Total = 0;
  let calcCorrect = 0;
  let calcTotal = 0;

  for (const q of questions) {
    const qNum = q.orderIndex;

    if (q.partNumber === 1) {
      p1Total++;
      const userChoice = answers.part1?.[String(qNum)] || answers.part1?.[q.id];
      const isMatch = Boolean(userChoice && userChoice.toUpperCase() === q.correctOption?.toUpperCase());

      const score = isMatch ? 0.25 : 0;
      part1Score += score;
      if (isMatch) {
        correctCountPart1++;
        p1Correct++;
      }

      if (q.cognitiveLevel === "VAN_DUNG" || q.stem.includes("gam") || q.stem.includes("mol") || q.stem.includes("kJ")) {
        calcTotal++;
        if (isMatch) calcCorrect++;
      }

      questionResults[qNum] = {
        partNumber: 1,
        isCorrect: isMatch,
        score,
        maxScore: 0.25,
        userAnswer: userChoice || null,
        correctAnswer: q.correctOption,
        explanation: q.explanation,
        conservationMethod: q.conservationMethod,
      };
    } else if (q.partNumber === 2) {
      const statements: TrueFalseStatement[] = q.statementsJson ? JSON.parse(q.statementsJson) : [];
      const userAnswersForQ = answers.part2?.[String(qNum)] || answers.part2?.[q.id] || {};

      let correctSubsInThisQ = 0;
      const subResults: Record<string, { user: boolean | null; correct: boolean; isMatch: boolean; trap?: string }> = {};

      for (const st of statements) {
        p2TotalSubs++;
        const userVal = userAnswersForQ[st.key];
        const isAnswered = userVal !== undefined && userVal !== null;
        const normalizedUserVal: boolean | null = isAnswered ? Boolean(userVal) : null;
        const isMatch = isAnswered && normalizedUserVal === Boolean(st.isTrue);

        if (isMatch) {
          correctSubsInThisQ++;
          correctStatementsPart2++;
          p2CorrectSubs++;
        } else if (isAnswered) {
          // Trap detection: chỉ ghi nhận bẫy khi học sinh thực sự chọn sai, không gán nhãn cho ý bỏ trống
          const matchedKeywords = COMMON_TRAP_KEYWORDS.filter((kw) =>
            st.text.toLowerCase().includes(kw) || (st.trapExplanation || "").toLowerCase().includes(kw)
          );

          trapsDetected.push({
            questionNumber: qNum,
            subKey: st.key,
            statementText: st.text,
            userChose: normalizedUserVal,
            correctValue: Boolean(st.isTrue),
            trapExplanation: st.trapExplanation || q.explanation,
            detectedKeywords: matchedKeywords.length > 0 ? matchedKeywords : ["Gài bẫy mệnh đề Đúng/Sai"],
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
      part2Score += score;

      questionResults[qNum] = {
        partNumber: 2,
        isCorrect: correctSubsInThisQ === 4,
        score,
        maxScore: 1.0,
        userAnswer: userAnswersForQ,
        correctAnswer: statements.map((s) => ({ key: s.key, isTrue: s.isTrue })),
        explanation: q.explanation,
        conservationMethod: q.conservationMethod,
        subResults,
      };
    } else if (q.partNumber === 3) {
      p3Total++;
      calcTotal++;
      const userVal = answers.part3?.[String(qNum)] || answers.part3?.[q.id];
      const evaluation = evaluateShortAnswer(userVal, q.shortAnswerValue || 0, q.shortAnswerTolerance || 0.05);

      const score = evaluation.isCorrect ? 0.25 : 0;
      part3Score += score;
      if (evaluation.isCorrect) {
        correctCountPart3++;
        p3Correct++;
        calcCorrect++;
      }

      questionResults[qNum] = {
        partNumber: 3,
        isCorrect: evaluation.isCorrect,
        score,
        maxScore: 0.25,
        userAnswer: userVal || "",
        correctAnswer: `${q.shortAnswerValue}${q.shortAnswerUnit ? " " + q.shortAnswerUnit : ""}`,
        explanation: q.explanation,
        conservationMethod: q.conservationMethod,
      };
    }
  }

  // Round scores to 2 decimal places
  part1Score = Math.round(part1Score * 100) / 100;
  part2Score = Math.round(part2Score * 100) / 100;
  part3Score = Math.round(part3Score * 100) / 100;
  const totalScore = Math.min(10.0, Math.round((part1Score + part2Score + part3Score) * 100) / 100);

  // Radar competencies (0 - 100)
  const iupacTheory = Math.round(((p1Correct + (p2CorrectSubs >= 8 ? 2 : 0)) / Math.max(1, p1Total)) * 100);
  const conservationCalc = Math.round((calcCorrect / Math.max(1, calcTotal)) * 100);
  const trueFalseHandling = Math.round((p2CorrectSubs / Math.max(1, p2TotalSubs)) * 100);
  const labPractical = Math.round(
    ((part2Score >= 2.0 ? 50 : 20) + (p1Correct >= 12 ? 35 : 15) + (p3Correct >= 3 ? 15 : 0))
  );

  // Socratic advice
  const strengths: string[] = [];
  const weaknesses: string[] = [];
  const actionItems: string[] = [];

  if (part1Score >= 3.75) {
    strengths.push("Nắm rất vững lý thuyết nền tảng và danh pháp IUPAC mới (Phần I đạt điểm cao).");
  } else {
    weaknesses.push("Cần củng cố thêm danh pháp IUPAC thay thế và các phản ứng nhận biết chất.");
    actionItems.push("Ôn lại bảng IUPAC tại chuyên đề Ester - Lipid và Hợp chất Carbonyl.");
  }

  if (part2Score >= 3.0) {
    strengths.push("Kỹ năng phát hiện bẫy câu hỏi Đúng/Sai chùm 4 mệnh đề rất sắc bén.");
  } else if (trapsDetected.length > 0) {
    weaknesses.push(`Đã mắc phải ${trapsDetected.length} bẫy Đúng/Sai tinh vi (đặc biệt là bẫy về điều kiện phản ứng và hiện tượng).`);
    actionItems.push("Xem kỹ phân tích AI Trap Detector phía dưới cho từng mệnh đề vừa làm sai.");
  } else {
    const unansweredPart2 = Math.max(0, p2TotalSubs - p2CorrectSubs);
    weaknesses.push(
      unansweredPart2 > 0
        ? `Phần II Đúng/Sai chưa hoàn thành (còn ${unansweredPart2}/${p2TotalSubs} mệnh đề bỏ trống chưa chọn).`
        : "Phần II Đúng/Sai chưa hoàn thành đầy đủ các mệnh đề."
    );
    actionItems.push("Hoàn thành đầy đủ cả 4 mệnh đề a, b, c, d ở mỗi câu Phần II để tối ưu điểm lũy tiến.");
  }

  if (part3Score >= 1.0) {
    strengths.push("Vận dụng xuất sắc các Định luật Bảo toàn (Bảo toàn e, Bảo toàn khối lượng, Faraday, pH).");
  } else {
    weaknesses.push("Còn lúng túng trong các bài toán tính toán điền số Phần III.");
    actionItems.push("Sử dụng Gia sư AI Socratic (/student/ai-tutor) để luyện tập phương pháp bảo toàn.");
  }

  return {
    part1Score,
    part2Score,
    part3Score,
    totalScore,
    correctCountPart1,
    correctStatementsPart2,
    correctCountPart3,
    questionResults,
    trapsDetected,
    radarScores: {
      iupacTheory: Math.min(100, Math.max(15, iupacTheory)),
      conservationCalc: Math.min(100, Math.max(15, conservationCalc)),
      labPractical: Math.min(100, Math.max(20, labPractical)),
      trueFalseHandling: Math.min(100, Math.max(10, trueFalseHandling)),
    },
    socraticAdvice: {
      strengths,
      weaknesses,
      actionItems,
    },
  };
}
