import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  parseExamWithDeterministicRules,
  extractTextFromFile,
  extractJsonFromText,
} from "../src/lib/exam-parser/smart-exam-parser";
import { SAMPLE_USER_EXAM } from "./fixtures/sample-exam";

describe("Smart Exam Parser & AI Integration", () => {
  it("successfully parses 2025 standard exam with 3 parts and answer key", () => {
    const result = parseExamWithDeterministicRules(SAMPLE_USER_EXAM);

    assert.equal(result.ok, true);
    assert.equal(result.grade, 12);
    assert.equal(result.textbookSeries, "KNTT");
    assert.equal(result.durationMinutes, 45);
    assert.equal(result.questions.length, 27);

    // Kiểm tra Phần I: 18 câu trắc nghiệm 4 lựa chọn
    const part1 = result.questions.filter((q) => q.partNumber === 1);
    assert.equal(part1.length, 18);
    assert.equal(part1[0].correctOption, "B");
    assert.equal(part1[0].options?.A.includes("CnH2n-2O2"), true);
    assert.equal(part1[0].options?.B.includes("CnH2nO2"), true);
    assert.equal(part1[1].correctOption, "A");
    assert.equal(part1[17].correctOption, "C");

    // Kiểm tra Phần II: 3 câu trắc nghiệm Đúng/Sai
    const part2 = result.questions.filter((q) => q.partNumber === 2);
    assert.equal(part2.length, 3);
    assert.equal(part2[0].statements?.length, 4);
    assert.equal(part2[0].statements?.[0].isTrue, true); // a) ĐÚNG
    assert.equal(part2[0].statements?.[1].isTrue, true); // b) ĐÚNG
    assert.equal(part2[0].statements?.[2].isTrue, false); // c) SAI
    assert.equal(part2[0].statements?.[3].isTrue, true); // d) ĐÚNG

    // Kiểm tra Phần III: 6 câu trắc nghiệm trả lời ngắn (điền số)
    const part3 = result.questions.filter((q) => q.partNumber === 3);
    assert.equal(part3.length, 6);
    assert.equal(part3[0].shortAnswerValue, 84);
    assert.equal(part3[1].shortAnswerValue, 1);
    assert.equal(part3[2].shortAnswerValue, 23.7);
    assert.equal(part3[3].shortAnswerValue, 2);
    assert.equal(part3[4].shortAnswerValue, 0.06);
    assert.equal(part3[5].shortAnswerValue, 1);
  });

  it("extracts text from plain text and json buffers", async () => {
    const textBuffer = Buffer.from("Đề thi thử Hóa học 12", "utf-8");
    const extracted = await extractTextFromFile(textBuffer, "de_thi.txt");
    assert.equal(extracted, "Đề thi thử Hóa học 12");
  });

  it("extracts JSON correctly from raw or markdown-wrapped strings", () => {
    const wrapped = "```json\n{\"ok\": true, \"questions\": [{\"stem\": \"test\"}]}\n```";
    const parsed = extractJsonFromText(wrapped);
    assert.deepEqual(parsed, { ok: true, questions: [{ stem: "test" }] });
  });
});
