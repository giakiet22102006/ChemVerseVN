import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import {
  canTeacherAccessExam,
  computeCanViewExamAnswers,
} from "../src/lib/student-exam-access";
import {
  buildClassroomGradebookCsv,
  buildClassroomGradebookSummary,
  type GradebookClassroomInput,
  type GradebookSubmissionInput,
} from "../src/lib/classroom-helpers/gradebook";
import { computeNextProctorState } from "../src/app/api/classrooms/[id]/proctoring/route";
import { reconcileProctoringMetrics } from "../src/app/api/student/exams/[id]/submit/route";
import {
  storeProctorSnapshot,
  validateHttpsBlobUrl,
} from "../src/lib/proctor-storage";
import { checkAiRateLimit, raceWithTimeout } from "../src/lib/gemini";
import * as geminiModule from "../src/lib/gemini";

const ROOT = process.cwd();

function readSrc(relPath: string): string {
  return readFileSync(path.join(ROOT, relPath), "utf8");
}

test("P0-2 — Cross-Teacher IDOR & Draft Exam Answer-Key Leak guards", () => {
  // Draft exam owned by teacher-A
  assert.equal(
    canTeacherAccessExam({
      role: "TEACHER",
      userId: "teacher-B",
      isPublished: false,
      createdById: "teacher-A",
    }),
    false
  );
  assert.equal(
    canTeacherAccessExam({
      role: "TEACHER",
      userId: "teacher-A",
      isPublished: false,
      createdById: "teacher-A",
    }),
    true
  );
  assert.equal(
    canTeacherAccessExam({
      role: "ADMIN",
      userId: "admin-1",
      isPublished: false,
      createdById: "teacher-A",
    }),
    true
  );

  // Answer visibility: only ADMIN, exam owner, or eligible submitted viewer
  assert.equal(
    computeCanViewExamAnswers({
      role: "TEACHER",
      userId: "teacher-B",
      examCreatedById: "teacher-A",
      isRetakeMode: false,
      hasSubmitted: false,
      showAnswerAfterSubmit: true,
    }),
    false
  );
  assert.equal(
    computeCanViewExamAnswers({
      role: "TEACHER",
      userId: "teacher-A",
      examCreatedById: "teacher-A",
      isRetakeMode: false,
      hasSubmitted: false,
      showAnswerAfterSubmit: false,
    }),
    true
  );
  assert.equal(
    computeCanViewExamAnswers({
      role: "ADMIN",
      userId: "admin-1",
      examCreatedById: "teacher-A",
      isRetakeMode: true,
      hasSubmitted: false,
      showAnswerAfterSubmit: false,
    }),
    true
  );
  assert.equal(
    computeCanViewExamAnswers({
      role: "STUDENT",
      userId: "stu-1",
      examCreatedById: "teacher-A",
      isRetakeMode: false,
      hasSubmitted: true,
      showAnswerAfterSubmit: true,
    }),
    true
  );
  assert.equal(
    computeCanViewExamAnswers({
      role: "STUDENT",
      userId: "stu-1",
      examCreatedById: "teacher-A",
      isRetakeMode: false,
      hasSubmitted: true,
      showAnswerAfterSubmit: false,
    }),
    false
  );
  assert.equal(
    computeCanViewExamAnswers({
      role: "STUDENT",
      userId: "stu-1",
      examCreatedById: "teacher-A",
      isRetakeMode: true,
      hasSubmitted: true,
      showAnswerAfterSubmit: true,
    }),
    false
  );

  const assignmentsSrc = readSrc("src/app/api/classrooms/[id]/assignments/route.ts");
  assert.match(assignmentsSrc, /DRAFT_EXAM_FORBIDDEN/);
  assert.match(assignmentsSrc, /!exam\.isPublished\s*&&\s*exam\.createdById\s*!==\s*auth\.user\.id/);
});

test("P0-3 — Gradebook isolates prior submissions before member.joinedAt & neutralizes CSV formula injection", () => {
  const joinedAt = new Date("2026-03-10T00:00:00Z");
  const priorSubDate = new Date("2026-03-01T00:00:00Z");
  const afterJoinSubDate = new Date("2026-03-12T00:00:00Z");

  const classroom: GradebookClassroomInput = {
    id: "cls-1",
    name: "Hoa 12A1",
    classCode: "CHEM12",
    grade: 12,
    textbookSeries: "KNTT",
    teacherId: "teacher-1",
    members: [
      {
        id: "mem-1",
        studentId: "stu-1",
        status: "APPROVED",
        joinedAt,
        student: {
          id: "stu-1",
          fullName: "=CMD|' /C calc'!A0",
          email: "stu1@gmail.com",
          grade: 12,
          textbookSeries: "KNTT",
        },
      },
    ],
    assignments: [
      {
        id: "asg-public",
        examId: "exam-public",
        title: "De Chung",
        dueDate: new Date("2026-03-20T00:00:00Z"),
        startTime: new Date("2026-03-01T00:00:00Z"),
        allowLateSubmission: true,
        showAnswerAfterSubmit: true,
        maxAttempts: 1,
        gradingMethod: "HIGHEST",
        exam: {
          id: "exam-public",
          code: "PUB-01",
          title: "De Chung",
          durationMinutes: 50,
          totalScore: 10,
          createdById: "other-teacher",
        },
      },
      {
        id: "asg-owned",
        examId: "exam-owned",
        title: "De GV Tao",
        dueDate: new Date("2026-03-20T00:00:00Z"),
        startTime: new Date("2026-03-01T00:00:00Z"),
        allowLateSubmission: true,
        showAnswerAfterSubmit: true,
        maxAttempts: 1,
        gradingMethod: "HIGHEST",
        exam: {
          id: "exam-owned",
          code: "OWN-01",
          title: "De GV Tao",
          durationMinutes: 50,
          totalScore: 10,
          createdById: "teacher-1",
        },
      },
    ],
  };

  const submissionsByKey = new Map<string, GradebookSubmissionInput[]>([
    [
      "stu-1::exam-public",
      [
        {
          id: "sub-prior",
          userId: "stu-1",
          examId: "exam-public",
          part1Score: 4.5,
          part2Score: 4.0,
          part3Score: 1.5,
          totalScore: 10,
          timeSpentSeconds: 1200,
          submittedAt: priorSubDate,
        },
      ],
    ],
    [
      "stu-1::exam-owned",
      [
        {
          id: "sub-owned",
          userId: "stu-1",
          examId: "exam-owned",
          part1Score: 4.0,
          part2Score: 3.0,
          part3Score: 1.0,
          totalScore: 8,
          timeSpentSeconds: 1500,
          submittedAt: priorSubDate,
        },
      ],
    ],
  ]);

  const summary = buildClassroomGradebookSummary(classroom, submissionsByKey);
  const stuRow = summary.students[0];
  assert.equal(stuRow.assignmentGrades[0].submitted, false, "Prior public exam submission before joinedAt must be excluded");
  assert.equal(stuRow.assignmentGrades[1].submitted, true, "Teacher-owned exam submission remains visible");

  // After student submits post-join, it IS included
  submissionsByKey.get("stu-1::exam-public")?.push({
    id: "sub-after",
    userId: "stu-1",
    examId: "exam-public",
    part1Score: 3.0,
    part2Score: 2.0,
    part3Score: 1.0,
    totalScore: 6,
    timeSpentSeconds: 1100,
    submittedAt: afterJoinSubDate,
  });
  const summary2 = buildClassroomGradebookSummary(classroom, submissionsByKey);
  assert.equal(summary2.students[0].assignmentGrades[0].submitted, true);
  assert.equal(summary2.students[0].assignmentGrades[0].totalScore, 6);

  // CSV formula injection neutralization
  const csv = buildClassroomGradebookCsv(summary2);
  assert.match(csv, /'=CMD\|' \/C calc'!A0/);
  assert.doesNotMatch(csv, /,=CMD/);

  // Members route guards
  const membersSrc = readSrc("src/app/api/classrooms/[id]/members/route.ts");
  assert.match(membersSrc, /FORCED_ENROLLMENT_BLOCKED/);
  assert.match(membersSrc, /pendingApproval:\s*true/);
});

test("P0-6 — Submit route uses transaction + pg_advisory_xact_lock & reconciles server proctoring metrics", () => {
  const submitSrc = readSrc("src/app/api/student/exams/[id]/submit/route.ts");
  assert.match(submitSrc, /prisma\.\$transaction/);
  assert.match(submitSrc, /pg_advisory_xact_lock\(hashtext\(/);

  // Client spoofs 0 violations & 100 integrity, server saw 4 violations & 55 integrity
  const reconciled = reconcileProctoringMetrics({
    clientViolationsCount: 0,
    clientIntegrityScore: 100,
    serverSessions: [
      { violationsCount: 4, integrityScore: 55 },
      { violationsCount: 2, integrityScore: 80 },
    ],
  });
  assert.equal(reconciled.violationsCount, 4);
  assert.equal(reconciled.integrityScore, 55);
});

test("P1 — Proctoring SESSION_START cannot reset DISQUALIFIED or FORCE_SUBMIT", () => {
  const next = computeNextProctorState({
    existing: {
      status: "DISQUALIFIED",
      teacherAction: "FORCE_SUBMIT",
      examId: "exam-1",
      violationsCount: 5,
      integrityScore: 40,
    },
    incomingStatus: "ACTIVE",
    incomingExamId: "exam-1",
    eventType: "SESSION_START",
    parsedViolations: 0,
    parsedIntegrity: 100,
  });

  assert.equal(next.status, "DISQUALIFIED");
  assert.equal(next.isDisqualifiedLocked, true);
  assert.equal(next.shouldClearTeacherAction, false);
  assert.equal(next.violationsCount, 5);
  assert.equal(next.integrityScore, 40);
});

test("P1 — Proctor snapshot storage rejects arbitrary external HTTPS hosts", async () => {
  assert.equal(validateHttpsBlobUrl("https://evil.example.com/tracker.png"), null);
  assert.equal(
    validateHttpsBlobUrl("https://abc123.public.blob.vercel-storage.com/proctoring/c1/s1.webp"),
    "https://abc123.public.blob.vercel-storage.com/proctoring/c1/s1.webp"
  );

  const rejected = await storeProctorSnapshot({
    snapshotBase64: "https://attacker.com/pixel.png",
    classroomId: "cls-1",
    studentId: "stu-1",
  });
  assert.equal(rejected.ok, false);
  if (!rejected.ok) {
    assert.equal(rejected.reason, "INVALID_SNAPSHOT_URL");
  }
});

test("P1/P2 — Gemini distributed rate limit, AbortSignal propagation, dead export & dead routes removed", async () => {
  // Dead export removed
  assert.equal("SOCRATIC_CHEM_SYSTEM_INSTRUCTION" in geminiModule, false);

  // AbortSignal propagated on timeout
  let aborted = false;
  await assert.rejects(
    raceWithTimeout(
      (signal) =>
        new Promise((_resolve, reject) => {
          signal.addEventListener("abort", () => {
            aborted = true;
            reject(new Error("aborted"));
          });
        }),
      25,
      "TEST_TIMEOUT"
    ),
    /TEST_TIMEOUT/
  );
  assert.equal(aborted, true);

  // Async distributed rate limit
  const uid = `audit-rl-${Date.now()}`;
  const first = await checkAiRateLimit(uid, 2, 60_000);
  const second = await checkAiRateLimit(uid, 2, 60_000);
  const third = await checkAiRateLimit(uid, 2, 60_000);
  assert.equal(first.allowed, true);
  assert.equal(second.allowed, true);
  assert.equal(third.allowed, false);

  // Dead routes deleted
  assert.equal(
    existsSync(path.join(ROOT, "src/app/api/classrooms/[id]/leaderboard/route.ts")),
    false
  );
  assert.equal(
    existsSync(path.join(ROOT, "src/app/api/classrooms/[id]/assignments/[assignmentId]/route.ts")),
    false
  );

  // Lesson route filters unpublished exams & hidden-answer assignments
  const lessonSlugSrc = readSrc("src/app/api/student/lessons/[slug]/route.ts");
  assert.match(lessonSlugSrc, /isPublished:\s*true/);
  assert.match(lessonSlugSrc, /showAnswerAfterSubmit:\s*false/);

  // Upload exam route enforces 10MB cap before arrayBuffer()
  const uploadSrc = readSrc("src/app/api/teacher/upload-exam/route.ts");
  const sizeCheckIdx = uploadSrc.indexOf("MAX_UPLOAD_EXAM_FILE_BYTES");
  const arrayBufIdx = uploadSrc.indexOf("file.arrayBuffer()");
  assert.ok(sizeCheckIdx > 0 && arrayBufIdx > sizeCheckIdx);

  // ChemBattle GET requires auth
  const battleSrc = readSrc("src/app/api/student/chembattle/room/route.ts");
  assert.match(battleSrc, /export async function GET[\s\S]*?requireAuthenticatedApi/);
});
