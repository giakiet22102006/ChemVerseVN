import test from "node:test";
import assert from "node:assert/strict";
import {
  extractTextFromFile,
  parseExamWithDeterministicRules,
} from "../src/lib/exam-parser/smart-exam-parser";
import {
  buildClassroomGradebookSummary,
  computeClassroomGradebooksBatch,
  selectSubmissionByGradingMethod,
  validateAnnouncementAttachmentUrl,
} from "../src/lib/classroom-helpers";

test("extractTextFromFile rejects legacy .doc extension and OLE2 binary header", async () => {
  const ole2Buffer = Buffer.from([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]);

  await assert.rejects(
    () => extractTextFromFile(ole2Buffer, "de-thi-cu.doc"),
    (err: unknown) => {
      assert.ok(err instanceof Error);
      assert.match(err.message, /\.docx|\.pdf/i);
      return true;
    },
  );

  // Even if renamed to .docx, an OLE2 binary signature must still be rejected
  await assert.rejects(
    () => extractTextFromFile(ole2Buffer, "renamed-legacy.docx"),
    (err: unknown) => {
      assert.ok(err instanceof Error);
      assert.match(err.message, /\.docx|\.pdf/i);
      return true;
    },
  );

  // Valid UTF-8 .txt extraction still succeeds
  const txtContent = "ĐỀ KIỂM TRA HÓA HỌC 12\nCâu 1. Kim loại nào dẫn điện tốt nhất?";
  const extracted = await extractTextFromFile(Buffer.from(txtContent, "utf-8"), "de-thi.txt");
  assert.match(extracted, /Kim loại nào dẫn điện tốt nhất/);
});

test("parseExamWithDeterministicRules does not mis-detect Cd or ABCD as Canh Dieu (CD)", () => {
  const sampleWithCdAndAbcd = `
ĐỀ KIỂM TRA HÓA HỌC 12
PHẦN I. Câu trắc nghiệm nhiều phương án lựa chọn.
Câu 1. Kim loại Cd và hợp chất có trong pin niken-cadmium. Chọn đáp án đúng trong các phương án ABCD:
A. Cd là kim loại kiềm.
B. Cd thuộc nhóm IIB.
C. ABCD là công thức chung.
D. Không có đáp án đúng.
Đáp án: B
`;

  const parsed = parseExamWithDeterministicRules(sampleWithCdAndAbcd);
  assert.equal(parsed.textbookSeries, "KNTT");

  const canhDieuByFullName = parseExamWithDeterministicRules(
    "Đề kiểm tra Hóa học 12 - Bộ sách Cánh Diều\nCâu 1. Ester đơn chức?\nA. CH3COOCH3\nB. HCOOH\nC. CH3OH\nD. C2H5OH\nĐáp án: A",
  );
  assert.equal(canhDieuByFullName.textbookSeries, "CD");

  const canhDieuByLowerPrefix = parseExamWithDeterministicRules(
    "Đề kiểm tra Hóa học 12 - Bộ sách cd\nCâu 1. Ester đơn chức?\nA. CH3COOCH3\nB. HCOOH\nC. CH3OH\nD. C2H5OH\nĐáp án: A",
  );
  assert.equal(canhDieuByLowerPrefix.textbookSeries, "CD");

  const canhDieuByUppercaseTag = parseExamWithDeterministicRules(
    "Hóa học 12 (CD)\nCâu 1. Ester đơn chức?\nA. CH3COOCH3\nB. HCOOH\nC. CH3OH\nD. C2H5OH\nĐáp án: A",
  );
  assert.equal(canhDieuByUppercaseTag.textbookSeries, "CD");
});

test("parseExamWithDeterministicRules tracks missing answer keys in warnings instead of silent defaults", () => {
  const examWithoutKeys = `
ĐỀ THI THỬ HÓA HỌC 12 (KNTT)
Thời gian làm bài: 50 phút

PHẦN I. Câu trắc nghiệm nhiều phương án lựa chọn.
Câu 1. Chất nào sau đây là ester?
A. CH3COOCH3
B. CH3COOH
C. C2H5OH
D. CH3CHO

PHẦN II. Câu trắc nghiệm đúng sai.
Câu 2. Cho kim loại Zn tác dụng với dung dịch HCl loãng dư.
a) Phản ứng giải phóng khí H2.
b) Dung dịch sau phản ứng chứa ZnCl2.
c) Zn bị khử thành Zn2+.
d) Có thể dùng Cu thay Zn để thu được khí H2.

PHẦN III. Câu trắc nghiệm yêu cầu trả lời ngắn.
Câu 3. Phân tử khối của ethyl acetate (CH3COOC2H5) bằng bao nhiêu?
`;

  const parsed = parseExamWithDeterministicRules(examWithoutKeys);
  assert.equal(parsed.ok, true);
  assert.ok(parsed.warnings.length > 0, "Expected parser warnings when answer keys are absent");
  assert.ok(parsed.missingAnswerCount >= 3, `Expected missingAnswerCount >= 3, got ${parsed.missingAnswerCount}`);

  const mcQuestion = parsed.questions.find((q) => q.partNumber === 1);
  assert.ok(mcQuestion, "Expected parsed Part I (partNumber === 1) question");
  assert.equal(mcQuestion.missingAnswerKey, true);
  assert.equal(mcQuestion.correctOption, undefined);

  const tfQuestion = parsed.questions.find((q) => q.partNumber === 2);
  assert.ok(tfQuestion, "Expected parsed Part II (partNumber === 2) question");
  assert.equal(tfQuestion.missingAnswerKey, true);

  const shortQuestion = parsed.questions.find((q) => q.partNumber === 3);
  assert.ok(shortQuestion, "Expected parsed Part III (partNumber === 3) question");
  assert.equal(shortQuestion.missingAnswerKey, true);
  assert.equal(shortQuestion.shortAnswerValue, null);
});

test("selectSubmissionByGradingMethod accurately implements LATEST vs HIGHEST", () => {
  const submissions = [
    {
      id: "sub-1",
      totalScore: 8.5,
      timeSpentSeconds: 900,
      submittedAt: new Date("2026-11-20T08:00:00Z"),
    },
    {
      id: "sub-2",
      totalScore: 8.5,
      timeSpentSeconds: 600,
      submittedAt: new Date("2026-11-21T08:00:00Z"),
    },
    {
      id: "sub-3",
      totalScore: 6.0,
      timeSpentSeconds: 300,
      submittedAt: new Date("2026-11-22T09:30:00Z"),
    },
  ];

  // LATEST picks sub-3 even though its score (6.0) is lower than earlier attempts (8.5)
  const latest = selectSubmissionByGradingMethod(submissions, "LATEST");
  assert.equal(latest?.id, "sub-3");
  assert.equal(latest?.totalScore, 6.0);

  // HIGHEST picks the tied 8.5 score with lower timeSpentSeconds (sub-2: 600s vs sub-1: 900s)
  const highest = selectSubmissionByGradingMethod(submissions, "HIGHEST");
  assert.equal(highest?.id, "sub-2");
  assert.equal(highest?.totalScore, 8.5);

  // Default (null/undefined) behaves like HIGHEST
  const defaultSelected = selectSubmissionByGradingMethod(submissions, undefined);
  assert.equal(defaultSelected?.id, "sub-2");

  // Empty list returns undefined
  assert.equal(selectSubmissionByGradingMethod([], "LATEST"), undefined);
});

test("validateAnnouncementAttachmentUrl rejects XSS schemes and accepts safe URLs", () => {
  const jsUrl = validateAnnouncementAttachmentUrl("javascript:alert(1)");
  assert.equal(jsUrl.ok, false);

  const dataUrl = validateAnnouncementAttachmentUrl("data:text/html,<script>alert(1)</script>");
  assert.equal(dataUrl.ok, false);

  const protoRelative = validateAnnouncementAttachmentUrl("//evil.com/payload.js");
  assert.equal(protoRelative.ok, false);

  const httpsUrl = validateAnnouncementAttachmentUrl("https://chemverse.edu.vn/files/on-tap.pdf");
  assert.deepEqual(httpsUrl, { ok: true, url: "https://chemverse.edu.vn/files/on-tap.pdf" });

  const httpUrl = validateAnnouncementAttachmentUrl("http://localhost:3000/student/learn");
  assert.deepEqual(httpUrl, { ok: true, url: "http://localhost:3000/student/learn" });

  const internalPath = validateAnnouncementAttachmentUrl("/student/virtual-lab");
  assert.deepEqual(internalPath, { ok: true, url: "/student/virtual-lab" });

  const emptyInput = validateAnnouncementAttachmentUrl("   ");
  assert.deepEqual(emptyInput, { ok: true, url: null });
});

test("computeClassroomGradebooksBatch short-circuits on empty input without DB queries", async () => {
  const emptyMap = await computeClassroomGradebooksBatch([]);
  assert.equal(emptyMap.size, 0);

  const blankMap = await computeClassroomGradebooksBatch(["", ""]);
  assert.equal(blankMap.size, 0);
});

test("buildClassroomGradebookSummary computes rankings accurately from a shared batched submission map", () => {
  const dueDate = new Date("2026-11-25T10:00:00Z");
  const startTime = new Date("2026-11-20T08:00:00Z");

  const submissionsByKey = new Map([
    [
      "stu-a::exam-1",
      [
        {
          id: "sub-a1",
          userId: "stu-a",
          examId: "exam-1",
          part1Score: 4,
          part2Score: 3,
          part3Score: 2,
          totalScore: 9.0,
          timeSpentSeconds: 900,
          submittedAt: new Date("2026-11-24T08:00:00Z"),
        },
        {
          id: "sub-a2",
          userId: "stu-a",
          examId: "exam-1",
          part1Score: 3,
          part2Score: 2,
          part3Score: 2,
          totalScore: 7.0,
          timeSpentSeconds: 600,
          submittedAt: new Date("2026-11-26T08:00:00Z"), // late
        },
      ],
    ],
    [
      "stu-b::exam-1",
      [
        {
          id: "sub-b1",
          userId: "stu-b",
          examId: "exam-1",
          part1Score: 4,
          part2Score: 3,
          part3Score: 2,
          totalScore: 9.0,
          timeSpentSeconds: 700,
          submittedAt: new Date("2026-11-24T09:00:00Z"),
        },
      ],
    ],
    [
      "stu-c::exam-1",
      [
        {
          id: "sub-c1",
          userId: "stu-c",
          examId: "exam-1",
          part1Score: 4,
          part2Score: 4,
          part3Score: 2,
          totalScore: 10.0,
          timeSpentSeconds: 500,
          submittedAt: new Date("2026-11-24T07:00:00Z"),
        },
      ],
    ],
  ]);

  const sharedMembers = [
    {
      id: "mem-a",
      studentId: "stu-a",
      status: "APPROVED" as const,
      joinedAt: new Date("2026-11-01T00:00:00Z"),
      student: {
        id: "stu-a",
        fullName: "Nguyen Van A",
        email: "a@example.com",
        grade: 12,
        textbookSeries: "KNTT",
      },
    },
    {
      id: "mem-b",
      studentId: "stu-b",
      status: "APPROVED" as const,
      joinedAt: new Date("2026-11-02T00:00:00Z"),
      student: {
        id: "stu-b",
        fullName: "Tran Thi B",
        email: "b@example.com",
        grade: 12,
        textbookSeries: "KNTT",
      },
    },
    {
      id: "mem-c",
      studentId: "stu-c",
      status: "PENDING" as const,
      joinedAt: new Date("2026-11-03T00:00:00Z"),
      student: {
        id: "stu-c",
        fullName: "Le Van C",
        email: "c@example.com",
        grade: 12,
        textbookSeries: "KNTT",
      },
    },
  ];

  // Classroom 1 uses HIGHEST gradingMethod: stu-b (9.0 in 700s) beats stu-a (9.0 in 900s), both beat PENDING stu-c (10.0)
  const highestSummary = buildClassroomGradebookSummary(
    {
      id: "cls-1",
      name: "Hoa 12A1",
      classCode: "HOA121",
      grade: 12,
      textbookSeries: "KNTT",
      members: sharedMembers,
      assignments: [
        {
          id: "asg-1",
          examId: "exam-1",
          title: "De 1",
          dueDate,
          startTime,
          allowLateSubmission: true,
          showAnswerAfterSubmit: true,
          maxAttempts: 3,
          gradingMethod: "HIGHEST",
          exam: {
            id: "exam-1",
            code: "EX01",
            title: "De thi 01",
            durationMinutes: 50,
            totalScore: 10,
          },
        },
      ],
    },
    submissionsByKey
  );

  assert.deepEqual(
    highestSummary.students.map((s) => ({ id: s.studentId, rank: s.rank, avg: s.averageScore })),
    [
      { id: "stu-b", rank: 1, avg: 9 },
      { id: "stu-a", rank: 2, avg: 9 },
      { id: "stu-c", rank: 3, avg: 10 },
    ]
  );
  assert.equal(highestSummary.classAverageScore, 9);
  assert.equal(highestSummary.approvedMembersCount, 2);
  assert.equal(highestSummary.pendingMembersCount, 1);
  assert.equal(highestSummary.students[1].assignmentGrades[0].attemptsCount, 2);
  assert.equal(highestSummary.students[1].assignmentGrades[0].isLate, false);

  // Classroom 2 shares the same submissionsByKey map but uses LATEST gradingMethod: stu-a gets late 7.0 attempt
  const latestSummary = buildClassroomGradebookSummary(
    {
      id: "cls-2",
      name: "Hoa 12A2",
      classCode: "HOA122",
      grade: 12,
      textbookSeries: "KNTT",
      members: sharedMembers,
      assignments: [
        {
          id: "asg-2",
          examId: "exam-1",
          title: "De 1 (Latest)",
          dueDate,
          startTime,
          allowLateSubmission: true,
          showAnswerAfterSubmit: true,
          maxAttempts: 3,
          gradingMethod: "LATEST",
          exam: {
            id: "exam-1",
            code: "EX01",
            title: "De thi 01",
            durationMinutes: 50,
            totalScore: 10,
          },
        },
      ],
    },
    submissionsByKey
  );

  assert.deepEqual(
    latestSummary.students.map((s) => ({ id: s.studentId, rank: s.rank, avg: s.averageScore })),
    [
      { id: "stu-b", rank: 1, avg: 9 },
      { id: "stu-a", rank: 2, avg: 7 },
      { id: "stu-c", rank: 3, avg: 10 },
    ]
  );
  assert.equal(latestSummary.classAverageScore, 8);
  assert.equal(latestSummary.students[1].assignmentGrades[0].isLate, true);
});
