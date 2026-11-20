import test from "node:test";
import assert from "node:assert/strict";
import { sanitizeInternalHref, executeAiTool, type AiActionChip } from "../src/lib/ai-tools";
import { checkAiRateLimit } from "../src/lib/gemini";
import { prisma } from "../src/lib/prisma";

test("sanitizeInternalHref enforces role prefixes and blocks XSS / open redirect", () => {
  // Valid internal paths
  assert.equal(sanitizeInternalHref("/student/learn/ester-lipid", "STUDENT"), "/student/learn/ester-lipid");
  assert.equal(sanitizeInternalHref("  /tools/periodic-table  ", "STUDENT"), "/tools/periodic-table");
  assert.equal(sanitizeInternalHref("/teacher/classrooms/abc", "TEACHER"), "/teacher/classrooms/abc");
  assert.equal(sanitizeInternalHref("/student/virtual-lab", "ADMIN"), "/student/virtual-lab");

  // Role isolation
  assert.equal(sanitizeInternalHref("/teacher/dashboard", "STUDENT"), null);
  assert.equal(sanitizeInternalHref("/api/teacher/analytics", "TEACHER"), null);

  // Open redirect & XSS payloads
  assert.equal(sanitizeInternalHref("//evil.com/phish", "STUDENT"), null);
  assert.equal(sanitizeInternalHref("https://evil.com", "TEACHER"), null);
  assert.equal(sanitizeInternalHref("javascript:alert(1)", "STUDENT"), null);
  assert.equal(sanitizeInternalHref("/student/learn?x=javascript:alert(1)", "STUDENT"), null);
  assert.equal(sanitizeInternalHref("/student/\\evil", "STUDENT"), null);
  assert.equal(sanitizeInternalHref("data:text/html,<script>alert(1)</script>", "ADMIN"), null);
});

test("checkAiRateLimit enforces sliding window cap per user", () => {
  const testUserId = `rate-limit-test-${Date.now()}`;
  for (let i = 0; i < 3; i++) {
    const res = checkAiRateLimit(testUserId, 3, 60_000);
    assert.equal(res.allowed, true);
  }
  const blocked = checkAiRateLimit(testUserId, 3, 60_000);
  assert.equal(blocked.allowed, false);
  assert.ok(typeof blocked.retryAfterSeconds === "number" && blocked.retryAfterSeconds > 0);
});

test("executeAiTool blocks STUDENT from calling teacher-only tools", async () => {
  const actions: AiActionChip[] = [];
  const studentActor = { id: "fake-student", role: "STUDENT" as const };

  for (const toolName of [
    "get_teacher_classrooms",
    "get_classroom_analytics_summary",
    "get_classroom_student_performance",
    "get_curriculum_topics_and_lessons",
  ]) {
    const out = await executeAiTool(toolName, {}, studentActor, actions);
    assert.equal(out.error, "FORBIDDEN_ROLE_TOOL_ACCESS");
  }
});

test("executeAiTool recommend_app_actions filters unsafe links and caps at 4 chips", async () => {
  const actions: AiActionChip[] = [];
  const studentActor = { id: "fake-student", role: "STUDENT" as const };

  const res = await executeAiTool(
    "recommend_app_actions",
    {
      actions: [
        { label: "XSS", href: "javascript:alert(1)", type: "tool" },
        { label: "Teacher Secret", href: "/teacher/dashboard", type: "classroom" },
        { label: "Bài Ester", href: "/student/learn/ester", type: "lesson" },
        { label: "Bài Ester Duplicate", href: "/student/learn/ester", type: "lesson" },
        { label: "Virtual Lab", href: "/student/virtual-lab", type: "lab" },
        { label: "Molecular 3D", href: "/student/molecular-3d", type: "tool" },
        { label: "Reaction Chains", href: "/student/reaction-chains", type: "tool" },
        { label: "Extra 5th", href: "/student/ai-tutor", type: "tool" },
      ],
    },
    studentActor,
    actions
  );

  assert.equal(res.acceptedCount, 4);
  assert.equal(actions.length, 4);
  assert.deepEqual(
    actions.map((a) => a.href),
    [
      "/student/learn/ester",
      "/student/virtual-lab",
      "/student/molecular-3d",
      "/student/reaction-chains",
    ]
  );
});

test("executeAiTool anti-cheat blocks unsubmitted exam question answers and anti-IDOR blocks cross-teacher classroom", async () => {
  const actions: AiActionChip[] = [];

  // 1. Anti-cheat: non-existent submission for student on real or fake exam must never leak correctOption
  const examGuardRes = await executeAiTool(
    "get_reviewed_exam_question",
    { examId: "cmvpcs858000hm8acqq8m1vxe", questionNumber: 1 },
    { id: "non-existent-student-id", role: "STUDENT" },
    actions
  );
  assert.equal(examGuardRes.correctOption, undefined);
  assert.ok(examGuardRes.blocked === true || typeof examGuardRes.error === "string");

  // 2. Anti-IDOR: another teacher trying to read classroom cmwejzaou000cjv085be1640d
  const idorRes = await executeAiTool(
    "get_classroom_student_performance",
    { classroomId: "cmwejzaou000cjv085be1640d" },
    { id: "attacker-teacher-id", role: "TEACHER" },
    actions
  );
  assert.ok(typeof idorRes.error === "string" && idorRes.error.length > 0);
});

test.after(async () => {
  await prisma.$disconnect();
});
