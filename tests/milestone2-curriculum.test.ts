import assert from "node:assert/strict";
import test from "node:test";
import { CURRICULUM_TOPICS, VALID_TOPIC_CODES } from "../prisma/seed-data-topics";
import { NEW_CURRICULUM_LESSONS, STANDALONE_TOPIC_MCQS } from "../prisma/seed-data-lessons";
import {
  EXAM2_META,
  EXAM2_PART1_QUESTIONS,
  EXAM2_PART2_QUESTIONS,
  EXAM2_PART3_QUESTIONS,
  type ExamPart1QuestionSeed,
  type ExamPart2QuestionSeed,
  type ExamPart3QuestionSeed,
} from "../prisma/seed-exam2";
import {
  EXAM3_META,
  EXAM3_PART1_QUESTIONS,
  EXAM3_PART2_QUESTIONS,
  EXAM3_PART3_QUESTIONS,
} from "../prisma/seed-exam3-grade10-11";
import {
  EXAM4_META,
  EXAM4_PART1_QUESTIONS,
  EXAM4_PART2_QUESTIONS,
  EXAM4_PART3_QUESTIONS,
} from "../prisma/seed-exam4-grade12";
import { evaluateCurriculumCliGuard } from "../prisma/seed-curriculum";
import { resolveSimType, type SimType } from "../src/app/student/learn/[slug]/_data/types";

function assertMoet2025ExamStructure(params: {
  label: string;
  part1: readonly ExamPart1QuestionSeed[];
  part2: readonly ExamPart2QuestionSeed[];
  part3: readonly ExamPart3QuestionSeed[];
}) {
  const { label, part1, part2, part3 } = params;

  assert.equal(part1.length, 18, `${label}: Part 1 must have 18 MULTIPLE_CHOICE questions`);
  assert.equal(part2.length, 4, `${label}: Part 2 must have 4 TRUE_FALSE_GROUP questions`);
  assert.equal(part3.length, 6, `${label}: Part 3 must have 6 SHORT_ANSWER questions`);
  assert.equal(part1.length + part2.length + part3.length, 28, `${label}: Total must be 28 questions`);

  // Part 1 order 1..18 + valid options A/B/C/D + valid topicCode
  part1.forEach((q, idx) => {
    assert.equal(q.orderIndex, idx + 1, `${label}: Part 1 orderIndex mismatch at idx ${idx}`);
    assert.ok(VALID_TOPIC_CODES.has(q.topicCode), `${label} Q${q.orderIndex}: invalid topicCode "${q.topicCode}"`);
    assert.ok(q.stem.trim().length > 10, `${label} Q${q.orderIndex}: stem too short`);
    assert.ok(q.explanation.trim().length > 10, `${label} Q${q.orderIndex}: explanation too short`);
    const parsedOptions = JSON.parse(JSON.stringify(q.options)) as Record<string, string>;
    for (const key of ["A", "B", "C", "D"] as const) {
      assert.ok(
        typeof parsedOptions[key] === "string" && parsedOptions[key].trim().length > 0,
        `${label} Q${q.orderIndex}: missing option ${key}`
      );
    }
    assert.ok(
      ["A", "B", "C", "D"].includes(q.correctOption),
      `${label} Q${q.orderIndex}: invalid correctOption "${q.correctOption}"`
    );
  });

  // Part 2 order 19..22 + 4 statements a/b/c/d each + valid topicCode
  part2.forEach((q, idx) => {
    assert.equal(q.orderIndex, 19 + idx, `${label}: Part 2 orderIndex mismatch at idx ${idx}`);
    assert.ok(VALID_TOPIC_CODES.has(q.topicCode), `${label} Q${q.orderIndex}: invalid topicCode "${q.topicCode}"`);
    assert.equal(q.statements.length, 4, `${label} Q${q.orderIndex}: must have 4 statements`);
    const keys = q.statements.map((s) => s.key);
    assert.deepEqual(keys, ["a", "b", "c", "d"], `${label} Q${q.orderIndex}: statements must be keyed a,b,c,d`);
    const parsedStatements = JSON.parse(JSON.stringify(q.statements)) as typeof q.statements;
    for (const st of parsedStatements) {
      assert.equal(typeof st.isTrue, "boolean", `${label} Q${q.orderIndex}${st.key}: isTrue must be boolean`);
      assert.ok(st.text.trim().length > 5, `${label} Q${q.orderIndex}${st.key}: empty statement text`);
      assert.ok(
        st.trapExplanation.trim().length > 5,
        `${label} Q${q.orderIndex}${st.key}: empty trapExplanation`
      );
    }
  });

  // Part 3 order 23..28 + finite numeric shortAnswerValue + valid topicCode
  part3.forEach((q, idx) => {
    assert.equal(q.orderIndex, 23 + idx, `${label}: Part 3 orderIndex mismatch at idx ${idx}`);
    assert.ok(VALID_TOPIC_CODES.has(q.topicCode), `${label} Q${q.orderIndex}: invalid topicCode "${q.topicCode}"`);
    assert.ok(
      Number.isFinite(q.shortAnswerValue),
      `${label} Q${q.orderIndex}: shortAnswerValue must be finite number`
    );
    assert.ok(
      Number.isFinite(q.shortAnswerTolerance) && q.shortAnswerTolerance > 0,
      `${label} Q${q.orderIndex}: shortAnswerTolerance must be positive`
    );
    assert.ok(q.explanation.trim().length > 10, `${label} Q${q.orderIndex}: explanation too short`);
  });
}

test("CURRICULUM_TOPICS defines 13 unique topics with contiguous orderIndex 1..13 by grade", () => {
  assert.equal(CURRICULUM_TOPICS.length, 13);

  const codes = new Set(CURRICULUM_TOPICS.map((t) => t.code));
  assert.equal(codes.size, 13, "All 13 topic codes must be unique");

  const orderIndices = CURRICULUM_TOPICS.map((t) => t.orderIndex);
  assert.deepEqual(
    orderIndices,
    [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13],
    "orderIndex must be strictly 1..13 with zero collisions"
  );

  const grade10 = CURRICULUM_TOPICS.filter((t) => t.grade === 10).map((t) => t.orderIndex);
  const grade11 = CURRICULUM_TOPICS.filter((t) => t.grade === 11).map((t) => t.orderIndex);
  const grade12 = CURRICULUM_TOPICS.filter((t) => t.grade === 12).map((t) => t.orderIndex);

  assert.deepEqual(grade10, [1, 2, 3, 4], "Grade 10 topics must occupy orderIndex 1..4");
  assert.deepEqual(grade11, [5, 6, 7], "Grade 11 topics must occupy orderIndex 5..7");
  assert.deepEqual(grade12, [8, 9, 10, 11, 12, 13], "Grade 12 topics must occupy orderIndex 8..13");

  for (const topic of CURRICULUM_TOPICS) {
    const serialized = JSON.stringify(topic.iupacTerms);
    const parsed = JSON.parse(serialized);
    assert.ok(Array.isArray(parsed) && parsed.length >= 2, `${topic.code}: must have valid iupacTermsJson`);
  }
});

test("NEW_CURRICULUM_LESSONS covers all 9 previously empty topics with expected slugs, simulations, and valid JSON", () => {
  const expectedByTopic: Record<string, { slug: string; sim: SimType }> = {
    "CHEM10-CH1-ATOM": {
      slug: "cau-tao-nguyen-tu-orbital-va-bang-tuan-hoan-lop-10",
      sim: "equilibrium",
    },
    "CHEM10-CH2-BOND": {
      slug: "lien-ket-ion-cong-hoa-tri-va-lien-ket-hydrogen-lop-10",
      sim: "electrolysis",
    },
    "CHEM10-CH4-KINETICS": {
      slug: "toc-do-phan-ung-va-thang-bang-oxi-hoa-khu-lop-10",
      sim: "galvanic",
    },
    "CHEM11-CH1-EQUIL": {
      slug: "can-bang-hoa-hoc-le-chatelier-va-acid-base-lop-11",
      sim: "equilibrium",
    },
    "CHEM11-CH2-NITRO": {
      slug: "nitrogen-ammonia-sulfur-va-hien-tuong-mua-acid-lop-11",
      sim: "electrolysis",
    },
    "CHEM12-CH2-CARB": {
      slug: "carbohydrate-glucose-fructose-tinh-bot-cellulose-lop-12",
      sim: "glucose-tollens",
    },
    "CHEM12-CH3-AMINE": {
      slug: "amine-amino-acid-peptide-va-phan-ung-biuret-protein-lop-12",
      sim: "biuret-protein",
    },
    "CHEM12-CH4-POLY": {
      slug: "polymer-trung-hop-trung-ngung-va-vat-lieu-lop-12",
      sim: "ester-prep",
    },
    "CHEM12-CH5-ELEC": {
      slug: "pin-galvani-va-dien-phan-dung-dich-faraday-lop-12",
      sim: "electrolysis",
    },
  };

  assert.equal(NEW_CURRICULUM_LESSONS.length, 9);
  const seenTopics = new Set<string>();
  const seenSlugs = new Set<string>();

  for (const lesson of NEW_CURRICULUM_LESSONS) {
    assert.ok(VALID_TOPIC_CODES.has(lesson.topicCode), `Unknown topicCode: ${lesson.topicCode}`);
    assert.ok(!seenTopics.has(lesson.topicCode), `Duplicate lesson topicCode: ${lesson.topicCode}`);
    assert.ok(!seenSlugs.has(lesson.slug), `Duplicate lesson slug: ${lesson.slug}`);
    seenTopics.add(lesson.topicCode);
    seenSlugs.add(lesson.slug);

    const expected = expectedByTopic[lesson.topicCode];
    assert.ok(expected, `Unexpected topicCode in NEW_CURRICULUM_LESSONS: ${lesson.topicCode}`);
    assert.equal(lesson.slug, expected.slug, `Slug mismatch for ${lesson.topicCode}`);
    assert.equal(
      resolveSimType(lesson.slug),
      expected.sim,
      `resolveSimType("${lesson.slug}") must return "${expected.sim}"`
    );

    assert.match(lesson.contentMarkdown, /\\ce\{/, `${lesson.slug}: contentMarkdown must include \\ce{...}`);

    const keyEquations = JSON.parse(JSON.stringify(lesson.keyEquations));
    const iupacGlossary = JSON.parse(JSON.stringify(lesson.iupacGlossary));
    const conservationTips = JSON.parse(JSON.stringify(lesson.conservationTips));

    assert.ok(Array.isArray(keyEquations) && keyEquations.length >= 3, `${lesson.slug}: keyEquationsJson invalid`);
    for (const eq of keyEquations) {
      assert.match(eq, /\\ce\{/, `${lesson.slug}: equation must use \\ce{...}: ${eq}`);
    }
    assert.ok(Array.isArray(iupacGlossary) && iupacGlossary.length >= 3, `${lesson.slug}: iupacGlossaryJson invalid`);
    assert.ok(
      Array.isArray(conservationTips) && conservationTips.length >= 2,
      `${lesson.slug}: conservationTipsJson invalid`
    );
  }

  assert.deepEqual(
    [...seenTopics].sort(),
    Object.keys(expectedByTopic).sort(),
    "9 new lessons must cover all 9 previously empty topics"
  );
});

test("STANDALONE_TOPIC_MCQS ensures every one of the 13 topics has >= 3 valid MULTIPLE_CHOICE questions", () => {
  const countsByTopic = new Map<string, number>();

  for (const q of STANDALONE_TOPIC_MCQS) {
    assert.ok(VALID_TOPIC_CODES.has(q.topicCode), `Invalid standalone MCQ topicCode: ${q.topicCode}`);
    assert.ok(["A", "B", "C", "D"].includes(q.correctOption), `Invalid correctOption: ${q.correctOption}`);
    assert.ok(q.stem.trim().length > 10);
    assert.ok(q.explanation.trim().length > 10);
    for (const key of ["A", "B", "C", "D"] as const) {
      assert.ok(q.options[key].trim().length > 0, `Empty option ${key} in ${q.topicCode} #${q.orderIndex}`);
    }
    countsByTopic.set(q.topicCode, (countsByTopic.get(q.topicCode) ?? 0) + 1);
  }

  for (const topic of CURRICULUM_TOPICS) {
    const count = countsByTopic.get(topic.code) ?? 0;
    assert.ok(
      count >= 3,
      `Topic ${topic.code} must have at least 3 standalone MCQ practice questions, found ${count}`
    );
  }
});

test("THPT2025-HOA-002 has 28/28 topicCodes and fixed Q23 Gly-Ala shortAnswerValue = 20.8", () => {
  assert.equal(EXAM2_META.code, "THPT2025-HOA-002");
  assert.equal(EXAM2_META.durationMinutes, 50);
  assert.equal(EXAM2_META.totalScore, 10.0);

  assertMoet2025ExamStructure({
    label: EXAM2_META.code,
    part1: EXAM2_PART1_QUESTIONS,
    part2: EXAM2_PART2_QUESTIONS,
    part3: EXAM2_PART3_QUESTIONS,
  });

  const q23 = EXAM2_PART3_QUESTIONS.find((q) => q.orderIndex === 23);
  assert.ok(q23, "THPT2025-HOA-002 must contain Q23");
  const expectedBySalts = Number((0.1 * 97 + 0.1 * 111).toFixed(1));
  const expectedByMassConservation = Number((14.6 + 0.2 * 40 - 0.1 * 18).toFixed(1));
  assert.equal(expectedBySalts, 20.8);
  assert.equal(expectedByMassConservation, 20.8);
  assert.equal(q23.shortAnswerValue, 20.8);
});

test("THPT2025-HOA-003 (Grade 11, CTST) meets MOET 2025 structure, covers all 7 Grade 10-11 topics, and passes math audit", () => {
  assert.equal(EXAM3_META.code, "THPT2025-HOA-003");
  assert.equal(EXAM3_META.grade, 11);
  assert.equal(EXAM3_META.textbookSeries, "CTST");
  assert.equal(EXAM3_META.durationMinutes, 50);
  assert.equal(EXAM3_META.totalScore, 10.0);

  assertMoet2025ExamStructure({
    label: EXAM3_META.code,
    part1: EXAM3_PART1_QUESTIONS,
    part2: EXAM3_PART2_QUESTIONS,
    part3: EXAM3_PART3_QUESTIONS,
  });

  const grade10And11Codes = new Set(
    CURRICULUM_TOPICS.filter((t) => t.grade === 10 || t.grade === 11).map((t) => t.code)
  );
  const usedCodes = new Set<string>([
    ...EXAM3_PART1_QUESTIONS.map((q) => q.topicCode),
    ...EXAM3_PART2_QUESTIONS.map((q) => q.topicCode),
    ...EXAM3_PART3_QUESTIONS.map((q) => q.topicCode),
  ]);

  for (const code of usedCodes) {
    assert.ok(grade10And11Codes.has(code), `Exam 3 should only reference Grade 10-11 topics, got ${code}`);
  }
  assert.deepEqual(
    [...usedCodes].sort(),
    [...grade10And11Codes].sort(),
    "Exam 3 must cover all 7 Grade 10 & 11 topics"
  );

  // Mathematical audit for Part III (Q23..Q28)
  const byOrder = new Map(EXAM3_PART3_QUESTIONS.map((q) => [q.orderIndex, q.shortAnswerValue]));
  assert.equal(byOrder.get(23), Number(((63 * 73 + 65 * 27) / 100).toFixed(2))); // 63.54
  assert.equal(byOrder.get(24), 945 + 3 * 436 - 6 * 391); // -93
  assert.equal(byOrder.get(25), 3 ** 2); // 9
  assert.equal(byOrder.get(26), Number((1.4 ** 2 / (0.2 * 0.2)).toFixed(6))); // 49
  assert.equal(byOrder.get(27), Number((((24 * 0.8) / 120) * 2 * 0.75 * 98 / 0.98).toFixed(6))); // 24
  assert.equal(byOrder.get(28), Number((((0.025 * 1.0 * 60) / 15.0) * 100).toFixed(6))); // 10
});

test("THPT2025-HOA-004 (Grade 12, KNTT) meets MOET 2025 structure, covers all 13 topics, and passes math audit", () => {
  assert.equal(EXAM4_META.code, "THPT2025-HOA-004");
  assert.equal(EXAM4_META.grade, 12);
  assert.equal(EXAM4_META.textbookSeries, "KNTT");
  assert.equal(EXAM4_META.durationMinutes, 50);
  assert.equal(EXAM4_META.totalScore, 10.0);

  assertMoet2025ExamStructure({
    label: EXAM4_META.code,
    part1: EXAM4_PART1_QUESTIONS,
    part2: EXAM4_PART2_QUESTIONS,
    part3: EXAM4_PART3_QUESTIONS,
  });

  const usedCodes = new Set<string>([
    ...EXAM4_PART1_QUESTIONS.map((q) => q.topicCode),
    ...EXAM4_PART2_QUESTIONS.map((q) => q.topicCode),
    ...EXAM4_PART3_QUESTIONS.map((q) => q.topicCode),
  ]);
  assert.deepEqual(
    [...usedCodes].sort(),
    [...VALID_TOPIC_CODES].sort(),
    "Exam 4 must cover all 13 curriculum topics"
  );

  // Mathematical audit for Part III (Q23..Q28)
  const byOrder = new Map(EXAM4_PART3_QUESTIONS.map((q) => [q.orderIndex, q.shortAnswerValue]));
  assert.equal(byOrder.get(23), Number((((13.2 / 88) / (12.0 / 60)) * 100).toFixed(6))); // 75
  assert.equal(byOrder.get(24), Number((((34.2 / 342) * 4) * 108).toFixed(6))); // 43.2
  assert.equal(byOrder.get(25), Number((17.8 + (17.8 / 89) * 36.5).toFixed(6))); // 25.1
  assert.equal(byOrder.get(26), 31250 / 62.5); // 500
  assert.equal(byOrder.get(27), Number((((3.86 * 2500) / 96500) * 108).toFixed(6))); // 10.8
  assert.equal(byOrder.get(28), Number(((5.4 / 27) * 56).toFixed(6))); // 11.2
});

test("seed-curriculum CLI production guard enforces --apply-production on remote/production DBs unless --dry-run", () => {
  const remoteBlocked = evaluateCurriculumCliGuard({
    argv: [],
    nodeEnv: "development",
    databaseUrl: "postgresql://user:pass@ep-cool-lab.ap-southeast-1.aws.neon.tech/chemverse",
  });
  assert.equal(remoteBlocked.allowed, false);
  assert.equal(remoteBlocked.isRemoteOrProduction, true);

  const prodLocalBlocked = evaluateCurriculumCliGuard({
    argv: [],
    nodeEnv: "production",
    databaseUrl: "postgresql://user:pass@localhost:5432/chemverse",
  });
  assert.equal(prodLocalBlocked.allowed, false);

  const remoteDryRun = evaluateCurriculumCliGuard({
    argv: ["--dry-run"],
    nodeEnv: "production",
    databaseUrl: "postgresql://user:pass@ep-cool-lab.ap-southeast-1.aws.neon.tech/chemverse",
  });
  assert.equal(remoteDryRun.allowed, true);
  assert.equal(remoteDryRun.dryRun, true);

  const remoteExplicitApply = evaluateCurriculumCliGuard({
    argv: ["--apply-production"],
    nodeEnv: "production",
    databaseUrl: "postgresql://user:pass@ep-cool-lab.ap-southeast-1.aws.neon.tech/chemverse",
  });
  assert.equal(remoteExplicitApply.allowed, true);
  assert.equal(remoteExplicitApply.dryRun, false);

  const localDevAllowed = evaluateCurriculumCliGuard({
    argv: [],
    nodeEnv: "development",
    databaseUrl: "postgresql://postgres:postgres@127.0.0.1:5432/chemverse",
  });
  assert.equal(localDevAllowed.allowed, true);
  assert.equal(localDevAllowed.isRemoteOrProduction, false);
});
