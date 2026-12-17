import { describe, it, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { NextRequest } from "next/server";
import {
  SESSION_COOKIE_NAME,
  verifyChemSessionTokenEdge,
} from "../src/lib/auth-shared";
import { signChemSessionToken, signEmergencyLockToken } from "../src/lib/auth";
import { middleware } from "../src/middleware";
import { resetRedisFallbackStoresForTests } from "../src/lib/redis";
import { checkAiRateLimit } from "../src/lib/gemini";
import { createExamWithUniqueCode } from "../src/lib/exam-code";
import { pruneExpiredOperationalRecords } from "../src/lib/retention";
import { dispatchChemVerseEmail } from "../src/lib/mailer";
import { prisma } from "../src/lib/prisma";
import { POST as loginPost } from "../src/app/api/auth/login/route";
import { POST as emergencyLockPost } from "../src/app/api/auth/emergency-lock/route";
import { POST as resetPasswordPost } from "../src/app/api/auth/reset-password/route";
import { POST as googlePost } from "../src/app/api/auth/google/route";
import { POST as forgotPasswordPost } from "../src/app/api/auth/forgot-password/route";
import { POST as resendOtpPost } from "../src/app/api/auth/resend-otp/route";
import { POST as verifyEmailPost } from "../src/app/api/auth/verify-email/route";
import { GET as sessionStreamGet, maxDuration as streamMaxDuration } from "../src/app/api/auth/session/stream/route";
import { GET as sessionHeartbeatGet } from "../src/app/api/auth/session/heartbeat/route";
import { GET as sessionValidateGet } from "../src/app/api/auth/session/validate/route";
import { POST as generateExamPost } from "../src/app/api/ai/generate-exam/route";
import { POST as uploadExamPost } from "../src/app/api/teacher/upload-exam/route";

describe("Milestone 1 — School NAT Rate Limits, Auth Security, Serverless SSE, AI & Retention", () => {
  const originalFetch = globalThis.fetch;
  const prevNodeEnv = process.env.NODE_ENV;
  const prevAllowSim = process.env.ALLOW_SIMULATED_EMAIL;
  const prevSmtpPass = process.env.SMTP_PASS;
  const prevGoogleClientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
  const prevJwtSecret = process.env.JWT_SECRET;

  // Save original prisma methods we may stub
  const origUserFindUnique = prisma.user.findUnique;
  const origUserUpdate = prisma.user.update;
  const origSessionLogFindUnique = prisma.sessionLog.findUnique;
  const origSessionLogFindFirst = prisma.sessionLog.findFirst;
  const origSessionLogUpdateMany = prisma.sessionLog.updateMany;
  const origSessionLogCreate = prisma.sessionLog.create;
  const origSessionLogDeleteMany = prisma.sessionLog.deleteMany;
  const origVerifTokenFindFirst = prisma.verificationToken.findFirst;
  const origVerifTokenUpdateMany = prisma.verificationToken.updateMany;
  const origVerifTokenFindUnique = prisma.verificationToken.findUnique;
  const origVerifTokenDeleteMany = prisma.verificationToken.deleteMany;
  const origSimEmailCreate = prisma.simulatedEmail.create;
  const origSimEmailDeleteMany = prisma.simulatedEmail.deleteMany;
  const origProctorDeleteMany = prisma.liveProctorSession.deleteMany;
  const origTransaction = prisma.$transaction;

  beforeEach(() => {
    resetRedisFallbackStoresForTests();
    globalThis.fetch = originalFetch;
    process.env.JWT_SECRET =
      "milestone1-test-secret-key-0123456789abcdef0123456789abcdef";
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    resetRedisFallbackStoresForTests();

    const env = process.env as Record<string, string | undefined>;
    if (prevNodeEnv === undefined) delete env.NODE_ENV;
    else env.NODE_ENV = prevNodeEnv;

    if (prevAllowSim === undefined) delete env.ALLOW_SIMULATED_EMAIL;
    else env.ALLOW_SIMULATED_EMAIL = prevAllowSim;

    if (prevSmtpPass === undefined) delete env.SMTP_PASS;
    else env.SMTP_PASS = prevSmtpPass;

    if (prevGoogleClientId === undefined) delete env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
    else env.NEXT_PUBLIC_GOOGLE_CLIENT_ID = prevGoogleClientId;

    if (prevJwtSecret === undefined) delete env.JWT_SECRET;
    else env.JWT_SECRET = prevJwtSecret;

    // Restore prisma methods
    (prisma.user as unknown as Record<string, unknown>).findUnique = origUserFindUnique;
    (prisma.user as unknown as Record<string, unknown>).update = origUserUpdate;
    (prisma.sessionLog as unknown as Record<string, unknown>).findUnique = origSessionLogFindUnique;
    (prisma.sessionLog as unknown as Record<string, unknown>).findFirst = origSessionLogFindFirst;
    (prisma.sessionLog as unknown as Record<string, unknown>).updateMany = origSessionLogUpdateMany;
    (prisma.sessionLog as unknown as Record<string, unknown>).create = origSessionLogCreate;
    (prisma.sessionLog as unknown as Record<string, unknown>).deleteMany = origSessionLogDeleteMany;
    (prisma.verificationToken as unknown as Record<string, unknown>).findFirst = origVerifTokenFindFirst;
    (prisma.verificationToken as unknown as Record<string, unknown>).updateMany = origVerifTokenUpdateMany;
    (prisma.verificationToken as unknown as Record<string, unknown>).findUnique = origVerifTokenFindUnique;
    (prisma.verificationToken as unknown as Record<string, unknown>).deleteMany = origVerifTokenDeleteMany;
    (prisma.simulatedEmail as unknown as Record<string, unknown>).create = origSimEmailCreate;
    (prisma.simulatedEmail as unknown as Record<string, unknown>).deleteMany = origSimEmailDeleteMany;
    (prisma.liveProctorSession as unknown as Record<string, unknown>).deleteMany = origProctorDeleteMany;
    (prisma as unknown as Record<string, unknown>).$transaction = origTransaction;
  });

  describe("1. P0-1 School NAT Isolation, Specialized Buckets & Edge JWT Alg Enforcement", () => {
    it("enforces header.alg === HS256 in verifyChemSessionTokenEdge", async () => {
      const validToken = await signChemSessionToken({
        userId: "user-hs256",
        email: "student@gmail.com",
        fullName: "HS256 Student",
        role: "STUDENT",
        grade: 12,
        sessionId: "sess-1",
        deviceFingerprint: "fp-1",
      });
      const verified = await verifyChemSessionTokenEdge(validToken);
      assert.ok(verified);
      assert.equal(verified.userId, "user-hs256");

      // Forge header with alg: "none" and valid HMAC signature over forged header
      const [, payloadB64] = validToken.split(".");
      const forgedHeaderB64 = Buffer.from(JSON.stringify({ alg: "none", typ: "JWT" })).toString(
        "base64url"
      );
      const forgedSig = crypto
        .createHmac("sha256", process.env.JWT_SECRET!)
        .update(`${forgedHeaderB64}.${payloadB64}`)
        .digest("base64url");
      const forgedToken = `${forgedHeaderB64}.${payloadB64}.${forgedSig}`;
      assert.equal(await verifyChemSessionTokenEdge(forgedToken), null);
    });

    it("isolates 40 authenticated students behind a single school NAT IP without triggering 429", async () => {
      const schoolNatIp = "203.113.50.10";
      const tokens = await Promise.all(
        Array.from({ length: 40 }, (_, i) =>
          signChemSessionToken({
            userId: `nat-student-${i}`,
            email: `student${i}@gmail.com`,
            fullName: `Student ${i}`,
            role: "STUDENT",
            grade: 12,
            sessionId: `sess-nat-${i}`,
            deviceFingerprint: `fp-${i}`,
          })
        )
      );

      // 40 users * 6 requests = 240 requests > 180 IP limit, yet every user has own 180/min bucket
      for (let round = 0; round < 6; round++) {
        for (let i = 0; i < 40; i++) {
          const req = new NextRequest("https://chem-verse-vn.vercel.app/api/student/profile", {
            method: "GET",
            headers: {
              "x-real-ip": schoolNatIp,
              cookie: `${SESSION_COOKIE_NAME}=${tokens[i]}`,
            },
          });
          const res = await middleware(req);
          assert.notEqual(res.status, 429, `Student ${i} round ${round} must not be rate limited`);
          assert.equal(res.headers.get("RateLimit-Limit"), "180");
        }
      }
    });

    it("applies 300/min proctor snapshot bucket, 15/min join user bucket, and rate-limit headers on MCP rewrite", async () => {
      const teacherToken = await signChemSessionToken({
        userId: "teacher-proctor-1",
        email: "teacher@gmail.com",
        fullName: "Teacher Proctor",
        role: "TEACHER",
        grade: 12,
        sessionId: "sess-t1",
        deviceFingerprint: "fp-t1",
      });

      const proctorReq = new NextRequest(
        "https://chem-verse-vn.vercel.app/api/classrooms/cls-12a1/proctoring/snapshot",
        {
          method: "GET",
          headers: {
            "x-real-ip": "203.113.50.20",
            cookie: `${SESSION_COOKIE_NAME}=${teacherToken}`,
          },
        }
      );
      const proctorRes = await middleware(proctorReq);
      assert.equal(proctorRes.headers.get("RateLimit-Limit"), "300");

      const joinReq = new NextRequest("https://chem-verse-vn.vercel.app/api/classrooms/join", {
        method: "POST",
        headers: {
          "x-real-ip": "203.113.50.20",
          cookie: `${SESSION_COOKIE_NAME}=${teacherToken}`,
        },
      });
      const joinRes = await middleware(joinReq);
      assert.equal(joinRes.headers.get("RateLimit-Limit"), "15");

      const mcpReq = new NextRequest("https://chem-verse-vn.vercel.app/.well-known/mcp", {
        method: "GET",
        headers: { "x-real-ip": "203.113.50.21" },
      });
      const mcpRes = await middleware(mcpReq);
      assert.equal(mcpRes.headers.get("RateLimit-Limit"), "180");
      assert.ok(mcpRes.headers.get("RateLimit-Remaining"));
    });
  });

  describe("2. P0-3 Dual-Layer Login Limit, Admin Lock Bypass 403 + TOCTOU & OAuth Pre-Account Takeover", () => {
    it("enforces per-email brute-force guard (10/5m) in POST /api/auth/login without blocking other students on same NAT IP", async () => {
      (prisma.user as unknown as Record<string, unknown>).findUnique = async () => null;

      for (let i = 0; i < 10; i++) {
        const req = new NextRequest("https://chem-verse-vn.vercel.app/api/auth/login", {
          method: "POST",
          headers: { "content-type": "application/json", "x-real-ip": "203.113.50.30" },
          body: JSON.stringify({ email: "target@gmail.com", password: "wrongpassword" }),
        });
        const res = await loginPost(req);
        assert.equal(res.status, 401);
      }

      // 11th attempt on same email -> 429
      const blockedReq = new NextRequest("https://chem-verse-vn.vercel.app/api/auth/login", {
        method: "POST",
        headers: { "content-type": "application/json", "x-real-ip": "203.113.50.30" },
        body: JSON.stringify({ email: "target@gmail.com", password: "wrongpassword" }),
      });
      const blockedRes = await loginPost(blockedReq);
      assert.equal(blockedRes.status, 429);
      assert.ok(blockedRes.headers.get("Retry-After"));

      // Another student on same NAT IP is NOT blocked
      const otherStudentReq = new NextRequest("https://chem-verse-vn.vercel.app/api/auth/login", {
        method: "POST",
        headers: { "content-type": "application/json", "x-real-ip": "203.113.50.30" },
        body: JSON.stringify({ email: "otherstudent@gmail.com", password: "wrongpassword" }),
      });
      const otherStudentRes = await loginPost(otherStudentReq);
      assert.equal(otherStudentRes.status, 401);
    });

    it("blocks emergency-lock immediately with 403 ACCOUNT_LOCKED_BY_ADMIN when lockedByAdmin is true", async () => {
      const emergencyToken = await signEmergencyLockToken({
        userId: "u-admin-locked",
        email: "locked@gmail.com",
        triggeredBySessionId: "sess-bad",
      });

      let txCalled = false;
      (prisma.user as unknown as Record<string, unknown>).findUnique = async () => ({
        id: "u-admin-locked",
        email: "locked@gmail.com",
        fullName: "Locked Student",
        isLocked: true,
        lockedByAdmin: true,
      });
      (prisma as unknown as Record<string, unknown>).$transaction = async () => {
        txCalled = true;
      };

      const req = new NextRequest("https://chem-verse-vn.vercel.app/api/auth/emergency-lock", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ token: emergencyToken }),
      });
      const res = await emergencyLockPost(req);
      assert.equal(res.status, 403);
      const body = await res.json();
      assert.equal(body.code, "ACCOUNT_LOCKED_BY_ADMIN");
      assert.equal(txCalled, false, "Transaction must not run when account is locked by admin");
    });

    it("enforces TOCTOU lockedByAdmin: false guard inside emergency-lock transaction", async () => {
      const emergencyToken = await signEmergencyLockToken({
        userId: "u-toctou",
        email: "toctou@gmail.com",
        triggeredBySessionId: "sess-toctou",
      });

      (prisma.user as unknown as Record<string, unknown>).findUnique = async () => ({
        id: "u-toctou",
        email: "toctou@gmail.com",
        fullName: "TOCTOU User",
        isLocked: false,
        lockedByAdmin: false,
      });
      (prisma.sessionLog as unknown as Record<string, unknown>).findUnique = async () => null;
      (prisma as unknown as Record<string, unknown>).$transaction = async (
        fn: (tx: unknown) => Promise<unknown>
      ) => {
        const fakeTx = {
          sessionLog: {
            create: async () => ({}),
            updateMany: async () => ({ count: 1 }),
          },
          user: {
            // Simulate admin locking user right before updateMany runs
            updateMany: async (args: { where: Record<string, unknown> }) => {
              assert.equal(args.where.lockedByAdmin, false);
              return { count: 0 };
            },
          },
          verificationToken: {
            deleteMany: async () => ({ count: 0 }),
            create: async () => ({}),
          },
        };
        return fn(fakeTx);
      };

      const req = new NextRequest("https://chem-verse-vn.vercel.app/api/auth/emergency-lock", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ token: emergencyToken }),
      });
      const res = await emergencyLockPost(req);
      assert.equal(res.status, 403);
      const body = await res.json();
      assert.equal(body.code, "ACCOUNT_LOCKED_BY_ADMIN");
    });

    it("mitigates OAuth pre-account takeover by rotating passwordHash, updating fullName, deleting tokens, and requiring finite exp", async () => {
      process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID = "test-google-client-id";

      // 1. Missing exp in Google ID token must be rejected with 401
      globalThis.fetch = (async () =>
        new Response(
          JSON.stringify({
            aud: "test-google-client-id",
            email: "victim@gmail.com",
            email_verified: "true",
            name: "Real Victim",
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        )) as typeof fetch;

      const noExpReq = new NextRequest("https://chem-verse-vn.vercel.app/api/auth/google", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ credential: "fake-id-token-no-exp" }),
      });
      const noExpRes = await googlePost(noExpReq);
      assert.equal(noExpRes.status, 401);

      // 2. Valid Google ID token on existing UNVERIFIED account rotates password & deletes OTP tokens
      const futureExp = Math.floor(Date.now() / 1000) + 3600;
      globalThis.fetch = (async () =>
        new Response(
          JSON.stringify({
            aud: "test-google-client-id",
            exp: String(futureExp),
            email: "victim@gmail.com",
            email_verified: "true",
            name: "Real Victim Name",
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        )) as typeof fetch;

      const attackerHash = "$2a$10$attackerOldPasswordHashValue0000000000000000000000";
      (prisma.user as unknown as Record<string, unknown>).findUnique = async () => ({
        id: "u-victim",
        email: "victim@gmail.com",
        fullName: "Attacker Fake Name",
        passwordHash: attackerHash,
        role: "STUDENT",
        grade: 12,
        textbookSeries: "KNTT",
        isEmailVerified: false,
        isLocked: false,
        lockedByAdmin: false,
        activeSessionId: null,
        activeDeviceFingerprint: null,
      });

      let capturedUserUpdateData: Record<string, unknown> | null = null;
      let verificationTokensDeleted = false;

      (prisma.sessionLog as unknown as Record<string, unknown>).updateMany = async () => ({ count: 0 });
      (prisma.sessionLog as unknown as Record<string, unknown>).create = async () => ({});
      (prisma.user as unknown as Record<string, unknown>).update = async (args: {
        data: Record<string, unknown>;
      }) => {
        capturedUserUpdateData = args.data;
        return {};
      };
      (prisma.verificationToken as unknown as Record<string, unknown>).deleteMany = async () => {
        verificationTokensDeleted = true;
        return { count: 1 };
      };
      (prisma as unknown as Record<string, unknown>).$transaction = async (ops: Promise<unknown>[]) =>
        Promise.all(ops);

      const oauthReq = new NextRequest("https://chem-verse-vn.vercel.app/api/auth/google", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ credential: "valid-id-token" }),
      });
      const oauthRes = await googlePost(oauthReq);
      assert.equal(oauthRes.status, 200);
      assert.ok(capturedUserUpdateData);
      const updated = capturedUserUpdateData as Record<string, unknown>;
      assert.equal(updated.isEmailVerified, true);
      assert.equal(updated.fullName, "Real Victim Name");
      assert.equal(typeof updated.passwordHash, "string");
      assert.notEqual(updated.passwordHash, attackerHash);
      assert.equal(verificationTokensDeleted, true);
    });
  });

  describe("3. P1-2 Serverless SSE & Terminal Cookie Deletion", () => {
    it("exports maxDuration = 60 and deletes session cookie on terminal invalid codes across stream/heartbeat/validate", async () => {
      assert.equal(streamMaxDuration, 60);

      const validJwt = await signChemSessionToken({
        userId: "deleted-user-id",
        email: "deleted@gmail.com",
        fullName: "Deleted User",
        role: "STUDENT",
        grade: 12,
        sessionId: "sess-del",
        deviceFingerprint: "fp-del",
      });

      // Simulate user deleted from DB -> USER_NOT_FOUND terminal error
      (prisma.user as unknown as Record<string, unknown>).findUnique = async () => null;

      for (const [label, handler, url] of [
        ["stream", sessionStreamGet, "https://chem-verse-vn.vercel.app/api/auth/session/stream"],
        ["heartbeat", sessionHeartbeatGet, "https://chem-verse-vn.vercel.app/api/auth/session/heartbeat"],
        ["validate", sessionValidateGet, "https://chem-verse-vn.vercel.app/api/auth/session/validate"],
      ] as const) {
        const req = new NextRequest(url, {
          headers: { cookie: `${SESSION_COOKIE_NAME}=${validJwt}` },
        });
        const res = await handler(req);
        const setCookie = res.headers.get("set-cookie") || "";
        assert.ok(
          setCookie.includes(`${SESSION_COOKIE_NAME}=`) &&
            (setCookie.includes("Max-Age=0") || setCookie.includes("Expires=Thu, 01 Jan 1970")),
          `${label} must clear ${SESSION_COOKIE_NAME} cookie on terminal USER_NOT_FOUND`
        );
      }

      const sseSource = fs.readFileSync(
        path.join(process.cwd(), "src/app/api/auth/session/stream/route.ts"),
        "utf8"
      );
      assert.ok(sseSource.includes("retry: 5000"));
      assert.ok(sseSource.includes('sendEvent("recycle"'));
    });
  });

  describe("4. P1-3 Anti-Enumeration, Mailer Skip, AI Rate Limits, Exam Code Retry & Retention Safety", () => {
    it("returns 200 neutral on repeated forgot-password / resend-otp and unified 400 INVALID_OTP on verify-email / reset-password", async () => {
      (prisma.user as unknown as Record<string, unknown>).findUnique = async () => null;

      // Repeated forgot-password hits pre-lookup cooldown and returns 200 neutral (never 429)
      for (let i = 0; i < 3; i++) {
        const req = new NextRequest("https://chem-verse-vn.vercel.app/api/auth/forgot-password", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ email: "enum-test@gmail.com" }),
        });
        const res = await forgotPasswordPost(req);
        assert.equal(res.status, 200);
      }

      // Repeated resend-otp hits pre-lookup cooldown and returns 200 neutral (never 429)
      for (let i = 0; i < 3; i++) {
        const req = new NextRequest("https://chem-verse-vn.vercel.app/api/auth/resend-otp", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ email: "enum-test@gmail.com", type: "REGISTER_VERIFY" }),
        });
        const res = await resendOtpPost(req);
        assert.equal(res.status, 200);
      }

      // Failed OTP on verify-email & reset-password returns unified 400 INVALID_OTP without remainingAttempts
      (prisma.user as unknown as Record<string, unknown>).findUnique = async () => ({
        id: "u-otp",
        email: "otp-user@gmail.com",
        isEmailVerified: false,
        lockedByAdmin: false,
      });
      (prisma.verificationToken as unknown as Record<string, unknown>).findFirst = async () => ({
        id: "tok-1",
        userId: "u-otp",
        otpCodeHash: "0000000000000000000000000000000000000000000000000000000000000000",
        attempts: 4,
        expiresAt: new Date(Date.now() + 60_000),
      });
      (prisma.verificationToken as unknown as Record<string, unknown>).updateMany = async () => ({
        count: 1,
      });
      (prisma.verificationToken as unknown as Record<string, unknown>).findUnique = async () => ({
        attempts: 5,
      });
      (prisma.verificationToken as unknown as Record<string, unknown>).deleteMany = async () => ({
        count: 1,
      });

      const verifyRes = await verifyEmailPost(
        new NextRequest("https://chem-verse-vn.vercel.app/api/auth/verify-email", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ email: "otp-user@gmail.com", otpCode: "123456" }),
        })
      );
      assert.equal(verifyRes.status, 400);
      const verifyBody = await verifyRes.json();
      assert.equal(verifyBody.code, "INVALID_OTP");
      assert.equal("remainingAttempts" in verifyBody, false);

      const resetRes = await resetPasswordPost(
        new NextRequest("https://chem-verse-vn.vercel.app/api/auth/reset-password", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            email: "otp-user@gmail.com",
            otpCode: "123456",
            newPassword: "NewStrongPassword123!",
          }),
        })
      );
      assert.equal(resetRes.status, 400);
      const resetBody = await resetRes.json();
      assert.equal(resetBody.code, "INVALID_OTP");
      assert.equal("remainingAttempts" in resetBody, false);
    });

    it("skips writing REGISTER_OTP / RESET_PASSWORD_OTP to SimulatedEmail when simulated inbox is disabled", async () => {
      const env = process.env as Record<string, string | undefined>;
      env.NODE_ENV = "production";
      delete env.ALLOW_SIMULATED_EMAIL;
      delete env.SMTP_PASS;

      const createdCategories: string[] = [];
      (prisma.simulatedEmail as unknown as Record<string, unknown>).create = async (args: {
        data: { category: string };
      }) => {
        createdCategories.push(args.data.category);
        return { id: "sim-1" };
      };

      await dispatchChemVerseEmail({
        toEmail: "prod@gmail.com",
        subject: "OTP 123456",
        category: "REGISTER_OTP",
        otpCodeDisplay: "123456",
        htmlContent: "<p>123456</p>",
      });
      assert.deepEqual(createdCategories, []);

      await dispatchChemVerseEmail({
        toEmail: "prod@gmail.com",
        subject: "New Device Alert",
        category: "SECURITY_NEW_DEVICE_ALERT",
        htmlContent: "<p>Alert</p>",
      });
      assert.deepEqual(createdCategories, ["SECURITY_NEW_DEVICE_ALERT"]);
    });

    it("scopes AI rate limits, validates generate-exam / upload-exam payloads, and retries P2002 exam codes", async () => {
      // Scoped AI rate limits do not interfere with default bucket
      for (let i = 0; i < 2; i++) {
        assert.equal((await checkAiRateLimit("teacher-ai-1", 2, 60_000, "generate-exam")).allowed, true);
      }
      assert.equal((await checkAiRateLimit("teacher-ai-1", 2, 60_000, "generate-exam")).allowed, false);
      assert.equal((await checkAiRateLimit("teacher-ai-1", 2, 60_000, "parse-exam")).allowed, true);

      // Auth setup for route validation tests
      const teacherJwt = await signChemSessionToken({
        userId: "teacher-val-1",
        email: "teacher.val@gmail.com",
        fullName: "Teacher Val",
        role: "TEACHER",
        grade: 12,
        sessionId: "sess-tv1",
        deviceFingerprint: "fp-tv1",
      });
      (prisma.user as unknown as Record<string, unknown>).findUnique = async () => ({
        id: "teacher-val-1",
        email: "teacher.val@gmail.com",
        fullName: "Teacher Val",
        role: "TEACHER",
        grade: 12,
        textbookSeries: "KNTT",
        isEmailVerified: true,
        isLocked: false,
        lockedByAdmin: false,
        activeSessionId: "sess-tv1",
        activeDeviceFingerprint: "fp-tv1",
      });

      const longTopicRes = await generateExamPost(
        new NextRequest("https://chem-verse-vn.vercel.app/api/ai/generate-exam", {
          method: "POST",
          headers: {
            "content-type": "application/json",
            cookie: `${SESSION_COOKIE_NAME}=${teacherJwt}`,
          },
          body: JSON.stringify({ grade: 12, topic: "A".repeat(301) }),
        })
      );
      assert.equal(longTopicRes.status, 400);

      const oversizedParseRes = await uploadExamPost(
        new NextRequest("https://chem-verse-vn.vercel.app/api/teacher/upload-exam", {
          method: "POST",
          headers: {
            "content-type": "application/json",
            cookie: `${SESSION_COOKIE_NAME}=${teacherJwt}`,
          },
          body: JSON.stringify({ action: "parse", rawText: "X".repeat(100_001) }),
        })
      );
      assert.equal(oversizedParseRes.status, 413);

      // Collision-safe exam code retry on P2002
      let attempts = 0;
      const created = await createExamWithUniqueCode("CV-2026", async (code) => {
        attempts += 1;
        if (attempts < 3) {
          throw { code: "P2002", meta: { target: ["code"] } };
        }
        return { id: "exam-ok", code };
      });
      assert.equal(attempts, 3);
      assert.ok(created.code.startsWith("CV-2026-"));
    });

    it("prunes expired operational records safely while preserving CONTACT_INQUIRY, ACTIVE, and pwreset-*", async () => {
      const capturedQueries: Record<string, unknown[]> = {
        verificationToken: [],
        simulatedEmail: [],
        sessionLog: [],
        liveProctorSession: [],
      };

      (prisma.verificationToken as unknown as Record<string, unknown>).deleteMany = async (
        args: unknown
      ) => {
        capturedQueries.verificationToken.push(args);
        return { count: 2 };
      };
      (prisma.simulatedEmail as unknown as Record<string, unknown>).deleteMany = async (
        args: unknown
      ) => {
        capturedQueries.simulatedEmail.push(args);
        return { count: 3 };
      };
      (prisma.sessionLog as unknown as Record<string, unknown>).deleteMany = async (
        args: unknown
      ) => {
        capturedQueries.sessionLog.push(args);
        return { count: 4 };
      };
      (prisma.liveProctorSession as unknown as Record<string, unknown>).deleteMany = async (
        args: unknown
      ) => {
        capturedQueries.liveProctorSession.push(args);
        return { count: 1 };
      };

      const firstRun = await pruneExpiredOperationalRecords();
      assert.equal(firstRun.skipped, false);
      assert.equal(firstRun.deletedVerificationTokens, 2);
      assert.equal(firstRun.deletedSessionLogs, 4);
      assert.equal(firstRun.deletedProctorSessions, 1);

      // Verify CONTACT_INQUIRY is never targeted
      const simQueriesJson = JSON.stringify(capturedQueries.simulatedEmail);
      assert.equal(simQueriesJson.includes("CONTACT_INQUIRY"), false);
      assert.ok(simQueriesJson.includes("REGISTER_OTP"));
      assert.ok(simQueriesJson.includes("SECURITY_NEW_DEVICE_ALERT"));

      // Verify SessionLog preserves ACTIVE, pwreset-*, and emlock-used-* within 48h
      const sessionQueryJson = JSON.stringify(capturedQueries.sessionLog[0]);
      assert.ok(sessionQueryJson.includes('"not":"ACTIVE"'));
      assert.ok(sessionQueryJson.includes("pwreset-"));
      assert.ok(sessionQueryJson.includes("emlock-used-"));

      // Verify LiveProctorSession preserves ACTIVE
      const proctorQueryJson = JSON.stringify(capturedQueries.liveProctorSession[0]);
      assert.ok(proctorQueryJson.includes('"not":"ACTIVE"'));

      // Verify 6-hour throttle skips immediate second call
      const secondRun = await pruneExpiredOperationalRecords();
      assert.equal(secondRun.skipped, true);
    });
  });
});
