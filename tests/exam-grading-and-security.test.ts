import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  calculateProgressiveTrueFalseScore,
  evaluateShortAnswer,
  gradeFullExam,
  normalizeIntegrityScore,
  sanitizeGradingResultForHiddenAnswers,
  type QuestionGradingInput,
} from "../src/lib/exam-grading";

function makePart1Question(
  orderIndex: number,
  correctOption: string = "A",
  cognitiveLevel: string = "NHAN_BIET"
): QuestionGradingInput {
  return {
    id: `q-p1-${orderIndex}`,
    partNumber: 1,
    orderIndex,
    type: "MULTIPLE_CHOICE",
    cognitiveLevel,
    stem: `Câu hỏi trắc nghiệm số ${orderIndex}`,
    correctOption,
    explanation: `Lời giải câu ${orderIndex}`,
    conservationMethod: "Bảo toàn nguyên tố",
  };
}

function makePart2Question(
  orderIndex: number,
  truths: [boolean, boolean, boolean, boolean] = [true, false, true, false]
): QuestionGradingInput {
  const keys = ["a", "b", "c", "d"] as const;
  return {
    id: `q-p2-${orderIndex}`,
    partNumber: 2,
    orderIndex,
    type: "TRUE_FALSE_GROUP",
    cognitiveLevel: "THONG_HIEU",
    stem: `Câu hỏi Đúng/Sai số ${orderIndex}`,
    statementsJson: JSON.stringify(
      keys.map((key, idx) => ({
        key,
        text: `Mệnh đề ${key} câu ${orderIndex} luôn luôn đúng`,
        isTrue: truths[idx],
        trapExplanation: `Bẫy ở mệnh đề ${key}`,
      }))
    ),
    explanation: `Giải thích tổng quát câu ${orderIndex}`,
  };
}

function makePart3Question(
  orderIndex: number,
  shortAnswerValue: number | null,
  shortAnswerTolerance: number | null = 0.05,
  shortAnswerUnit: string = "gam"
): QuestionGradingInput {
  return {
    id: `q-p3-${orderIndex}`,
    partNumber: 3,
    orderIndex,
    type: "SHORT_ANSWER",
    cognitiveLevel: "VAN_DUNG",
    stem: `Câu trả lời ngắn số ${orderIndex}`,
    shortAnswerValue,
    shortAnswerTolerance,
    shortAnswerUnit,
    explanation: `Lời giải chi tiết câu ${orderIndex}`,
    conservationMethod: "Bảo toàn electron",
  };
}

describe("Exam Grading Engine & Security Rules", () => {
  describe("Part III Short Answer Evaluation & Numeric Edge Cases", () => {
    it("accepts 5+ char numbers such as 10.25, 10,25, -12.5, and -12,5", () => {
      assert.equal(evaluateShortAnswer("10.25", 10.25, 0.05).isCorrect, true);
      assert.equal(evaluateShortAnswer("10,25", 10.25, 0.05).isCorrect, true);
      assert.equal(evaluateShortAnswer("-12.5", -12.5, 0.05).isCorrect, true);
      assert.equal(evaluateShortAnswer("-12,5", -12.5, 0.05).isCorrect, true);
      assert.equal(evaluateShortAnswer(" -12,5 ", -12.5, 0).normalizedNumber, -12.5);
    });

    it("handles numeric 0 answer cleanly without treating 0 as falsy/empty", () => {
      assert.deepEqual(evaluateShortAnswer("0", 0, 0), {
        isCorrect: true,
        normalizedNumber: 0,
      });
      assert.deepEqual(evaluateShortAnswer(0, 0, 0), {
        isCorrect: true,
        normalizedNumber: 0,
      });
      assert.deepEqual(evaluateShortAnswer("", 0, 0), {
        isCorrect: false,
        normalizedNumber: null,
      });

      const qZero = makePart3Question(23, 0, 0, "mol");
      const graded = gradeFullExam([qZero], { part3: { "23": 0 } });
      assert.equal(graded.part3Score, 0.25);
      assert.equal(graded.correctCountPart3, 1);
      assert.equal(graded.questionResults[23].isCorrect, true);
      assert.equal(graded.questionResults[23].userAnswer, 0);
      assert.equal(graded.questionResults[23].correctAnswer, "0 mol");
    });

    it("preserves shortAnswerTolerance = 0 instead of falling back to 0.05", () => {
      const qExact = makePart3Question(24, 10, 0, "%");
      const qDecimal = makePart3Question(25, 10.25, 0, "gam");
      const qNegative = makePart3Question(26, -12.5, 0, "kJ");

      // 10.04 would falsely pass if 0 || 0.05 fallback were used; with ?? it MUST fail!
      const resultWrong = gradeFullExam([qExact, qDecimal, qNegative], {
        part3: {
          "24": "10.04",
          "25": "10.29",
          "26": "-12.54",
        },
      });
      assert.equal(resultWrong.part3Score, 0);
      assert.equal(resultWrong.correctCountPart3, 0);
      assert.equal(resultWrong.questionResults[24].isCorrect, false);
      assert.equal(resultWrong.questionResults[25].isCorrect, false);
      assert.equal(resultWrong.questionResults[26].isCorrect, false);

      // Exact values with tolerance = 0 MUST pass
      const resultExact = gradeFullExam([qExact, qDecimal, qNegative], {
        part3: {
          "24": "10",
          "25": "10,25",
          "26": "-12.5",
        },
      });
      assert.equal(resultExact.part3Score, 0.75);
      assert.equal(resultExact.correctCountPart3, 3);
    });

    it("does not match '0' when shortAnswerValue is null/missing", () => {
      const qMissing = makePart3Question(27, null, 0.05);
      const graded = gradeFullExam([qMissing], { part3: { "27": "0" } });
      assert.equal(graded.part3Score, 0);
      assert.equal(graded.questionResults[27].isCorrect, false);
      assert.equal(graded.questionResults[27].correctAnswer, null);
    });

    it("rejects non-finite strings like Infinity or NaN", () => {
      assert.deepEqual(evaluateShortAnswer("Infinity", 0, 0.05), {
        isCorrect: false,
        normalizedNumber: null,
      });
      assert.deepEqual(evaluateShortAnswer("abc", 10, 0.05), {
        isCorrect: false,
        normalizedNumber: null,
      });
    });
  });

  describe("Part II Progressive Scoring (0.1 / 0.25 / 0.5 / 1.0)", () => {
    it("awards exact progressive points for 0, 1, 2, 3, and 4 correct statements", () => {
      assert.equal(calculateProgressiveTrueFalseScore(0), 0.0);
      assert.equal(calculateProgressiveTrueFalseScore(1), 0.1);
      assert.equal(calculateProgressiveTrueFalseScore(2), 0.25);
      assert.equal(calculateProgressiveTrueFalseScore(3), 0.5);
      assert.equal(calculateProgressiveTrueFalseScore(4), 1.0);
    });

    it("computes full Part II progressive total and only logs traps for answered wrong statements", () => {
      const q19 = makePart2Question(19, [true, false, true, false]); // 1 right -> 0.10
      const q20 = makePart2Question(20, [true, false, true, false]); // 2 right -> 0.25
      const q21 = makePart2Question(21, [true, false, true, false]); // 3 right -> 0.50
      const q22 = makePart2Question(22, [true, false, true, false]); // 4 right -> 1.00

      const result = gradeFullExam([q19, q20, q21, q22], {
        part2: {
          "19": { a: true, b: true, c: false, d: true }, // 1/4 right, 3 wrong answered
          "20": { a: true, b: false }, // 2/4 right, 2 unanswered (no traps)
          "21": { a: true, b: false, c: true, d: true }, // 3/4 right, 1 wrong answered
          "22": { a: true, b: false, c: true, d: false }, // 4/4 right
        },
      });

      assert.equal(result.part2Score, 1.85);
      assert.equal(result.correctStatementsPart2, 10);
      assert.equal(result.questionResults[19].score, 0.1);
      assert.equal(result.questionResults[20].score, 0.25);
      assert.equal(result.questionResults[21].score, 0.5);
      assert.equal(result.questionResults[22].score, 1.0);
      assert.equal(result.questionResults[22].isCorrect, true);
      assert.equal(result.trapsDetected.length, 4);
    });
  });

  describe("Integrity Score Preservation & Dynamic Totals", () => {
    it("preserves integrityScore = 0 and clamps invalid/out-of-range values", () => {
      assert.equal(normalizeIntegrityScore(0), 0);
      assert.equal(normalizeIntegrityScore("0"), 0);
      assert.equal(normalizeIntegrityScore(-25), 0);
      assert.equal(normalizeIntegrityScore(125), 100);
      assert.equal(normalizeIntegrityScore(50), 50);
      assert.equal(normalizeIntegrityScore(undefined), 100);
      assert.equal(normalizeIntegrityScore(null), 100);
      assert.equal(normalizeIntegrityScore(""), 100);
      assert.equal(normalizeIntegrityScore("not-a-number"), 100);
    });

    it("computes dynamic part totals from actual questions and strips keys cleanly when hidden", () => {
      const questions: QuestionGradingInput[] = [
        makePart1Question(1, "B"),
        makePart1Question(2, "C"),
        makePart2Question(3, [true, true, false, false]),
        makePart3Question(4, 10.25, 0),
        makePart3Question(5, -12.5, 0),
      ];

      const full = gradeFullExam(questions, {
        part1: { "1": "B", "2": "A" },
        part2: { "3": { a: true, b: true, c: false, d: true } }, // 3 right -> 0.5
        part3: { "4": "10.25", "5": "-12.5" }, // 2 * 0.25 = 0.5
      });

      assert.equal(full.part1Score, 0.25);
      assert.equal(full.part2Score, 0.5);
      assert.equal(full.part3Score, 0.5);
      assert.equal(full.totalScore, 1.25);
      assert.deepEqual(full.maxScores, {
        part1: 0.5,
        part2: 1.0,
        part3: 0.5,
        total: 2.0,
        part1Count: 2,
        part2Count: 1,
        part2StatementsCount: 4,
        part3Count: 2,
      });

      const hidden = sanitizeGradingResultForHiddenAnswers(full);
      assert.equal(hidden.answersHidden, true);
      assert.equal(hidden.totalScore, 1.25);
      assert.equal(hidden.part1Score, 0.25);
      assert.equal(hidden.part2Score, 0.5);
      assert.equal(hidden.part3Score, 0.5);
      assert.equal(hidden.trapsDetected.length, 0);
      assert.equal(hidden.questionResults[1].correctAnswer, null);
      assert.equal(hidden.questionResults[1].explanation, "");
      assert.equal(hidden.questionResults[1].conservationMethod, null);
      assert.equal(hidden.questionResults[3].subResults?.a.correct, undefined);
      assert.equal(hidden.questionResults[3].subResults?.a.trap, undefined);
      assert.equal(hidden.questionResults[4].correctAnswer, null);
    });
  });
});
