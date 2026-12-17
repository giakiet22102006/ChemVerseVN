import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import {
  deleteProctorSnapshots,
  fetchProctorSnapshotStream,
  storeProctorSnapshot,
} from "../src/lib/proctor-storage";
import {
  buildExamSubmissionScopeWhere,
  computeServerAttemptTiming,
  EXAM_SUBMIT_GRACE_SECONDS,
} from "../src/lib/student-exam-access";
import {
  filterSubmissionsForAssignment,
  type GradebookSubmissionInput,
} from "../src/lib/classroom-helpers/gradebook";
import { buildExamDraftStorageKey } from "../src/app/student/exam/[id]/_hooks/useExamDraftStorage";
import {
  sanitizeNestedSnapshot,
  serializeBoundedJson,
  truncateString,
} from "../src/lib/payload-bounds";

function makeBase64DataUrl(mime: string, byteSize: number): string {
  const buf = Buffer.alloc(byteSize, 0xcd);
  return `data:${mime};base64,${buf.toString("base64")}`;
}

test("Milestone 1 (P0-2) — Proctor Storage Hardening & Blob Lifecycle", async (t) => {
  const originalToken = process.env.BLOB_READ_WRITE_TOKEN;
  const originalFetch = globalThis.fetch;

  t.afterEach(() => {
    if (originalToken === undefined) {
      delete process.env.BLOB_READ_WRITE_TOKEN;
    } else {
      process.env.BLOB_READ_WRITE_TOKEN = originalToken;
    }
    globalThis.fetch = originalFetch;
  });

  await t.test("rejects all client-supplied http(s) URLs (no passthrough)", async () => {
    const httpsBlob = await storeProctorSnapshot({
      snapshotBase64:
        "https://abc.public.blob.vercel-storage.com/proctoring/cls-1/stu-1.webp",
      classroomId: "cls-1",
      studentId: "stu-1",
    });
    assert.equal(httpsBlob.ok, false);
    if (!httpsBlob.ok) {
      assert.equal(httpsBlob.reason, "INVALID_SNAPSHOT_URL");
    }

    const externalHttps = await storeProctorSnapshot({
      snapshotBase64: "https://evil.example.com/tracker.png",
      classroomId: "cls-1",
      studentId: "stu-1",
    });
    assert.equal(externalHttps.ok, false);
    if (!externalHttps.ok) {
      assert.equal(externalHttps.reason, "INVALID_SNAPSHOT_URL");
    }
  });

  await t.test("uploads with fixed key, x-add-random-suffix=0, and x-allow-overwrite=1", async () => {
    process.env.BLOB_READ_WRITE_TOKEN = "vercel_blob_rw_m1_token";

    let capturedUrl = "";
    let capturedHeaders: Record<string, string> = {};

    globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
      capturedUrl = String(input);
      capturedHeaders = (init?.headers as Record<string, string>) || {};
      return new Response(
        JSON.stringify({
          url: "https://store.blob.vercel-storage.com/proctoring/cls-9/stu-7.jpeg",
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    }) as typeof fetch;

    const payload = makeBase64DataUrl("image/jpeg", 24 * 1024);
    const res = await storeProctorSnapshot({
      snapshotBase64: payload,
      classroomId: "cls-9",
      studentId: "stu-7",
    });

    assert.equal(res.ok, true);
    assert.equal(
      capturedUrl,
      "https://blob.vercel-storage.com/proctoring/cls-9/stu-7.jpeg"
    );
    assert.equal(capturedHeaders["x-add-random-suffix"], "0");
    assert.equal(capturedHeaders["x-allow-overwrite"], "1");
    assert.equal(capturedHeaders["x-api-version"], "7");
    assert.equal(capturedHeaders["x-vercel-blob-access"], "private");
  });

  await t.test("deleteProctorSnapshots calls POST /delete only for allowlisted Blob URLs", async () => {
    process.env.BLOB_READ_WRITE_TOKEN = "vercel_blob_rw_delete_token";

    let calledUrl = "";
    let calledMethod = "";
    let calledHeaders: Record<string, string> = {};
    let calledBody = "";

    globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
      calledUrl = String(input);
      calledMethod = init?.method || "";
      calledHeaders = (init?.headers as Record<string, string>) || {};
      calledBody = String(init?.body || "");
      return new Response(null, { status: 200 });
    }) as typeof fetch;

    const validUrl =
      "https://store1.blob.vercel-storage.com/proctoring/cls-1/stu-1.jpeg";
    const result = await deleteProctorSnapshots([
      validUrl,
      validUrl, // duplicate should be deduped
      "https://evil.example.com/not-a-blob.jpeg",
      "data:image/jpeg;base64,AAAA",
    ]);

    assert.equal(result.ok, true);
    assert.equal(result.deleted, 1);
    assert.equal(calledUrl, "https://blob.vercel-storage.com/delete");
    assert.equal(calledMethod, "POST");
    assert.equal(calledHeaders.Authorization, "Bearer vercel_blob_rw_delete_token");
    assert.equal(calledHeaders["x-api-version"], "7");
    assert.deepEqual(JSON.parse(calledBody), { urls: [validUrl] });
  });

  await t.test("fetchProctorSnapshotStream validates URL and sends Bearer token", async () => {
    process.env.BLOB_READ_WRITE_TOKEN = "vercel_blob_rw_read_token";

    let capturedHeaders: Record<string, string> = {};
    globalThis.fetch = (async (_input: string | URL | Request, init?: RequestInit) => {
      capturedHeaders = (init?.headers as Record<string, string>) || {};
      return new Response(new Uint8Array([0xff, 0xd8, 0xff]), {
        status: 200,
        headers: { "Content-Type": "image/jpeg" },
      });
    }) as typeof fetch;

    const rejected = await fetchProctorSnapshotStream("https://evil.example.com/a.jpg");
    assert.equal(rejected, null);

    const streamRes = await fetchProctorSnapshotStream(
      "https://store1.blob.vercel-storage.com/proctoring/cls-1/stu-1.jpeg"
    );
    assert.ok(streamRes);
    assert.equal(streamRes.status, 200);
    assert.equal(capturedHeaders.Authorization, "Bearer vercel_blob_rw_read_token");
  });
});

test("Milestone 1 (P1-1) — Server Timer, Assignment Scoping, Draft Isolation & Gradebook", async (t) => {
  await t.test("computeServerAttemptTiming enforces server clock and 60s grace window", () => {
    assert.equal(EXAM_SUBMIT_GRACE_SECONDS, 60);
    const startedAt = new Date("2026-12-17T08:00:00.000Z");
    const expiresAt = new Date("2026-12-17T08:50:00.000Z");

    const midExam = computeServerAttemptTiming({
      startedAt,
      expiresAt,
      now: new Date("2026-12-17T08:20:00.000Z"),
    });
    assert.equal(midExam.elapsedSeconds, 1200);
    assert.equal(midExam.remainingSeconds, 1800);
    assert.equal(midExam.isExpired, false);
    assert.equal(midExam.isBeyondGrace, false);

    // 45s past expiresAt: expired, but still inside 60s auto-submit grace window
    const withinGrace = computeServerAttemptTiming({
      startedAt,
      expiresAt,
      now: new Date("2026-12-17T08:50:45.000Z"),
    });
    assert.equal(withinGrace.elapsedSeconds, 3045);
    assert.equal(withinGrace.remainingSeconds, 0);
    assert.equal(withinGrace.isExpired, true);
    assert.equal(withinGrace.isBeyondGrace, false);

    // 90s past expiresAt: beyond grace window
    const beyondGrace = computeServerAttemptTiming({
      startedAt,
      expiresAt,
      now: new Date("2026-12-17T08:51:30.000Z"),
    });
    assert.equal(beyondGrace.isExpired, true);
    assert.equal(beyondGrace.isBeyondGrace, true);
  });

  await t.test("buildExamSubmissionScopeWhere isolates assignment attempts vs self-practice", () => {
    assert.deepEqual(
      buildExamSubmissionScopeWhere({
        examId: "exam-1",
        userId: "user-1",
        assignmentId: "asg-1",
      }),
      { examId: "exam-1", userId: "user-1", assignmentId: "asg-1" }
    );

    assert.deepEqual(
      buildExamSubmissionScopeWhere({
        examId: "exam-1",
        userId: "user-1",
        assignmentId: null,
      }),
      { examId: "exam-1", userId: "user-1", assignmentId: null }
    );
  });

  await t.test("gradebook filterSubmissionsForAssignment prioritizes assignmentId with legacy fallback", () => {
    const joinedAt = new Date("2026-12-10T00:00:00.000Z").getTime();
    const baseSub = (overrides: Partial<GradebookSubmissionInput>): GradebookSubmissionInput => ({
      id: "sub-1",
      userId: "stu-1",
      examId: "exam-1",
      assignmentId: null,
      part1Score: 4,
      part2Score: 3,
      part3Score: 1,
      totalScore: 8,
      timeSpentSeconds: 900,
      submittedAt: new Date("2026-12-12T00:00:00.000Z"),
      ...overrides,
    });

    const explicitSub = baseSub({ id: "sub-explicit", assignmentId: "asg-A", totalScore: 9.25 });
    const otherAsgSub = baseSub({ id: "sub-other", assignmentId: "asg-B", totalScore: 10 });
    const legacyAfterJoin = baseSub({ id: "sub-legacy-after", assignmentId: null, totalScore: 7.5 });
    const legacyBeforeJoin = baseSub({
      id: "sub-legacy-before",
      assignmentId: null,
      totalScore: 9.5,
      submittedAt: new Date("2026-12-01T00:00:00.000Z"),
    });

    // Prioritizes explicit assignmentId match and excludes other assignments & legacy
    const matchedExplicit = filterSubmissionsForAssignment(
      [explicitSub, otherAsgSub, legacyAfterJoin, legacyBeforeJoin],
      { assignmentId: "asg-A", joinedAtMs: joinedAt, isTeacherOwnedExam: false }
    );
    assert.deepEqual(
      matchedExplicit.map((s) => s.id),
      ["sub-explicit"]
    );

    // Falls back to legacy (assignmentId === null && submittedAt >= joinedAt) when no explicit match exists
    const matchedLegacy = filterSubmissionsForAssignment(
      [otherAsgSub, legacyAfterJoin, legacyBeforeJoin],
      { assignmentId: "asg-A", joinedAtMs: joinedAt, isTeacherOwnedExam: false }
    );
    assert.deepEqual(
      matchedLegacy.map((s) => s.id),
      ["sub-legacy-after"]
    );
  });

  await t.test("buildExamDraftStorageKey namespaces by userId, examId, and assignmentId", () => {
    assert.equal(
      buildExamDraftStorageKey({ userId: "u1", examId: "e1", assignmentId: "asg1" }),
      "chemverse_exam_draft_u1_e1_asg1"
    );
    assert.equal(
      buildExamDraftStorageKey({ userId: "u1", examId: "e1", assignmentId: null }),
      "chemverse_exam_draft_u1_e1_practice"
    );
    assert.notEqual(
      buildExamDraftStorageKey({ userId: "u1", examId: "e1", assignmentId: "asg1" }),
      buildExamDraftStorageKey({ userId: "u2", examId: "e1", assignmentId: "asg1" })
    );
  });
});

test("Milestone 1 — Route Contracts, DISQUALIFIED Protection, AI Tutor Block & Payload Bounds", async (t) => {
  const rootDir = process.cwd();

  await t.test("proctoring snapshot proxy route exists and enforces auth + private cache headers", () => {
    const proxyPath = path.join(
      rootDir,
      "src/app/api/classrooms/[id]/proctoring/snapshot/route.ts"
    );
    assert.equal(existsSync(proxyPath), true);
    const src = readFileSync(proxyPath, "utf8");
    assert.match(src, /requireAuthenticatedApi\(req,\s*\["TEACHER",\s*"ADMIN"\]\)/);
    assert.match(src, /fetchProctorSnapshotStream/);
    assert.match(src, /private, max-age=15, must-revalidate/);

    const proctoringRoute = readFileSync(
      path.join(rootDir, "src/app/api/classrooms/[id]/proctoring/route.ts"),
      "utf8"
    );
    assert.match(proctoringRoute, /\/proctoring\/snapshot\?sessionId=/);
    assert.match(proctoringRoute, /MAX_PROCTOR_POST_BYTES\s*=\s*300\s*\*\s*1024/);
    assert.match(proctoringRoute, /status:\s*413/);
    assert.match(proctoringRoute, /deleteProctorSnapshots/);
    assert.match(proctoringRoute, /scheduleBackgroundTask/);
  });

  await t.test("exam submit route protects DISQUALIFIED sessions, bounds payloads, and deletes Blob snapshots", () => {
    const submitSrc = readFileSync(
      path.join(rootDir, "src/app/api/student/exams/[id]/submit/route.ts"),
      "utf8"
    );
    assert.match(submitSrc, /MAX_ANSWERS_JSON_BYTES\s*=\s*65_536/);
    assert.match(submitSrc, /MAX_PROCTORING_LOG_JSON_BYTES\s*=\s*32_768/);
    assert.match(submitSrc, /status:\s*413/);
    assert.match(submitSrc, /scopedAssignmentId\s*\?\?\s*"practice"/);
    assert.match(submitSrc, /status:\s*\{\s*notIn:\s*\["SUBMITTED",\s*"DISQUALIFIED"\]\s*\}/);
    assert.match(submitSrc, /createdAt:\s*\{\s*gte:\s*new Date\(attemptStartedAt\.getTime\(\)\s*-\s*60_000\)\s*\}/);
    assert.match(submitSrc, /latestSnapshot:\s*null/);
    assert.match(submitSrc, /scheduleBackgroundTask\(\(\)\s*=>\s*deleteProctorSnapshots/);
  });

  await t.test("AI tutor route blocks all 3 modes (chat, redox, reaction-chain) during active exam", () => {
    const aiTutorSrc = readFileSync(
      path.join(rootDir, "src/app/api/student/ai-tutor/route.ts"),
      "utf8"
    );
    const postIdx = aiTutorSrc.indexOf("export async function POST");
    assert.ok(postIdx > 0, "POST handler must exist");
    const postSrc = aiTutorSrc.slice(postIdx);

    const examBlockIdx = postSrc.indexOf("AI_TUTOR_BLOCKED_DURING_EXAM");
    const redoxIdx = postSrc.indexOf('mode === "redox"');
    const chainIdx = postSrc.indexOf('mode === "reaction-chain"');
    const chatIdx = postSrc.indexOf("askSocraticChemistryTutor(");

    assert.ok(examBlockIdx > 0, "AI_TUTOR_BLOCKED_DURING_EXAM must exist");
    assert.ok(redoxIdx > examBlockIdx, "exam block must run before redox mode");
    assert.ok(chainIdx > examBlockIdx, "exam block must run before reaction-chain mode");
    assert.ok(chatIdx > examBlockIdx, "exam block must run before chat mode");
    assert.match(aiTutorSrc, /prisma\.examAttempt\.findFirst/);
    assert.match(aiTutorSrc, /prisma\.liveProctorSession\.findFirst/);
    assert.match(aiTutorSrc, /sanitizeNestedSnapshot/);
    assert.match(aiTutorSrc, /MAX_PAGE_CONTEXT_JSON_BYTES\s*=\s*8192/);
    assert.match(aiTutorSrc, /MAX_EQUATION_LENGTH\s*=\s*300/);
    assert.match(aiTutorSrc, /MAX_COMPOUND_LENGTH\s*=\s*100/);
  });

  await t.test("client load reduction intervals and assignmentId links are configured", () => {
    const guardSrc = readFileSync(
      path.join(rootDir, "src/components/security/ExamProctorGuard.tsx"),
      "utf8"
    );
    assert.match(guardSrc, /15_000/);
    assert.match(guardSrc, /20_000/);
    assert.match(guardSrc, /skipSnapshot:\s*true/);

    const proctorHookSrc = readFileSync(
      path.join(rootDir, "src/app/teacher/classrooms/[id]/_hooks/useProctoring.ts"),
      "utf8"
    );
    assert.match(proctorHookSrc, /8_000/);
    assert.match(proctorHookSrc, /document\.visibilityState\s*!==\s*"visible"/);

    for (const relPath of [
      "src/app/student/classrooms/_components/ClassroomTabsPanel.tsx",
      "src/app/teacher/classrooms/[id]/_components/AssignmentsTab.tsx",
      "src/components/classroom/manager/ClassroomAssignmentsTab.tsx",
    ]) {
      const linkSrc = readFileSync(path.join(rootDir, relPath), "utf8");
      assert.match(linkSrc, /&assignmentId=\$\{asg\.id\}/, `${relPath} must pass assignmentId`);
    }
  });

  await t.test("payload bounds helpers enforce exact byte limits and sanitize nested objects", () => {
    const hugeAnswers = { part1: { "1": "A".repeat(70_000) } };
    assert.equal(serializeBoundedJson(hugeAnswers, 65_536).ok, false);

    const smallAnswers = { part1: { "1": "A" } };
    assert.equal(serializeBoundedJson(smallAnswers, 65_536).ok, true);

    const nested = {
      a: { b: { c: { d: "too-deep" } } },
      longStr: "x".repeat(400),
      __proto__: { polluted: true },
    };
    const sanitized = sanitizeNestedSnapshot(nested) as Record<string, unknown>;
    assert.equal((sanitized.longStr as string).length, 200);
    assert.equal(Object.prototype.hasOwnProperty.call(sanitized, "__proto__"), false);
    assert.equal(truncateString("  Fe + HCl  ", 4), "Fe +");
  });
});
