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

test("checkAiRateLimit enforces distributed rate limit cap per user", async () => {
  const testUserId = `rate-limit-test-${Date.now()}`;
  for (let i = 0; i < 3; i++) {
    const res = await checkAiRateLimit(testUserId, 3, 60_000);
    assert.equal(res.allowed, true);
  }
  const blocked = await checkAiRateLimit(testUserId, 3, 60_000);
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

  // Override Prisma delegate getters (Proxy) tạm thời để unit test chạy độc lập trong CI không cần DATABASE_URL
  let mockSubmission: { id: string } | null = null;
  let mockHiddenAssignment: { id: string } | null = null;

  const prismaAny = prisma as unknown as Record<string, unknown>;
  const overrides: Record<string, unknown> = {
    exam: {
      findFirst: async () => ({
        id: "exam-mock-1",
        code: "THPT2025-MOCK",
        title: "Đề minh họa THPT 2025",
      }),
    },
    examSubmission: {
      findFirst: async () => mockSubmission,
    },
    classroomAssignment: {
      findFirst: async () => mockHiddenAssignment,
    },
    classroom: {
      findUnique: async () => ({
        id: "classroom-mock-1",
        name: "12A1 Hóa Học",
        teacherId: "owner-teacher-id",
        assignments: [],
        members: [],
      }),
    },
  };

  const originalDescriptors = new Map<string, PropertyDescriptor | undefined>();
  for (const [key, mockDelegate] of Object.entries(overrides)) {
    originalDescriptors.set(key, Object.getOwnPropertyDescriptor(prismaAny, key));
    Object.defineProperty(prismaAny, key, {
      value: mockDelegate,
      configurable: true,
      writable: true,
    });
  }

  try {
    // 1. Anti-cheat: học sinh chưa nộp bài không bao giờ được xem đáp án
    const examGuardRes = await executeAiTool(
      "get_reviewed_exam_question",
      { examIdOrCode: "THPT2025-MOCK", questionNumber: 1 },
      { id: "student-without-submission", role: "STUDENT" },
      actions
    );
    assert.equal(examGuardRes.correctOption, undefined);
    assert.equal(examGuardRes.blocked, true);

    // 2. Anti-cheat: đã nộp bài nhưng giáo viên bật ẩn đáp án sau khi nộp
    mockSubmission = { id: "sub-mock-1" };
    mockHiddenAssignment = { id: "assign-mock-1" };
    const hiddenGuardRes = await executeAiTool(
      "get_reviewed_exam_question",
      { examIdOrCode: "THPT2025-MOCK", questionNumber: 1 },
      { id: "student-with-hidden-assignment", role: "STUDENT" },
      actions
    );
    assert.equal(hiddenGuardRes.correctOption, undefined);
    assert.equal(hiddenGuardRes.blocked, true);

    // 3. Anti-IDOR: giáo viên khác cố đọc dữ liệu lớp của owner-teacher-id phải bị chặn
    const idorRes = await executeAiTool(
      "get_classroom_student_performance",
      { classroomId: "classroom-mock-1" },
      { id: "attacker-teacher-id", role: "TEACHER" },
      actions
    );
    assert.equal(idorRes.error, "FORBIDDEN_CLASSROOM_ACCESS");
  } finally {
    for (const [key, desc] of originalDescriptors.entries()) {
      if (desc) {
        Object.defineProperty(prismaAny, key, desc);
      } else {
        delete prismaAny[key];
      }
    }
  }
});
