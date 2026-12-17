import { describe, it, afterEach } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { SignJWT } from "jose";
import { NextRequest } from "next/server";
import {
  getJwtSecret,
  isPlaceholderJwtSecret,
  verifyChemSessionTokenEdge,
} from "../src/lib/auth-shared";
import {
  getCanonicalAppUrl,
  signChemSessionToken,
  verifyTeacherInviteCode,
} from "../src/lib/auth";
import { apiErrorResponse } from "../src/lib/api-error";
import {
  redactEmergencyLockTokenInUrl,
  redactEmergencyLockTokensInHtml,
} from "../src/lib/mailer";
import { extractClientIp, middleware } from "../src/middleware";
import { resetRedisFallbackStoresForTests } from "../src/lib/redis";

describe("Auth & Security Audit Regression Suite", () => {
  const prevNodeEnv = process.env.NODE_ENV;
  const prevJwtSecret = process.env.JWT_SECRET;
  const prevTeacherCode = process.env.TEACHER_INVITE_CODE;
  const prevAppUrl = process.env.APP_URL;
  const prevPublicAppUrl = process.env.NEXT_PUBLIC_APP_URL;

  afterEach(() => {
    const env = process.env as Record<string, string | undefined>;
    if (prevNodeEnv === undefined) delete env.NODE_ENV;
    else env.NODE_ENV = prevNodeEnv;

    if (prevJwtSecret === undefined) delete env.JWT_SECRET;
    else env.JWT_SECRET = prevJwtSecret;

    if (prevTeacherCode === undefined) delete env.TEACHER_INVITE_CODE;
    else env.TEACHER_INVITE_CODE = prevTeacherCode;

    if (prevAppUrl === undefined) delete env.APP_URL;
    else env.APP_URL = prevAppUrl;

    if (prevPublicAppUrl === undefined) delete env.NEXT_PUBLIC_APP_URL;
    else env.NEXT_PUBLIC_APP_URL = prevPublicAppUrl;

    resetRedisFallbackStoresForTests();
  });

  describe("1. JWT Secret Production Fail-Hard & Single Source of Truth", () => {
    it("fails hard in production when JWT_SECRET is missing or a placeholder", () => {
      const env = process.env as Record<string, string | undefined>;
      env.NODE_ENV = "production";

      delete env.JWT_SECRET;
      assert.throws(() => getJwtSecret(), /JWT_SECRET/);

      env.JWT_SECRET = "REPLACE_WITH_64_CHAR_RANDOM_SECRET";
      assert.equal(isPlaceholderJwtSecret(env.JWT_SECRET), true);
      assert.throws(() => getJwtSecret(), /placeholder|weak/i);

      env.JWT_SECRET = "short-key";
      assert.throws(() => getJwtSecret(), /placeholder|weak/i);

      env.JWT_SECRET = "a9f8e7d6c5b4a392817263544536271890abcdef1234567890abcdef12345678";
      assert.equal(getJwtSecret(), env.JWT_SECRET);
    });

    it("verifies valid HS256 tokens and rejects expired, non-HS256, incomplete, or prod-misconfigured tokens in verifyChemSessionTokenEdge", async () => {
      const env = process.env as Record<string, string | undefined>;
      const validSecret = "edge-jwt-test-secret-0123456789abcdef0123456789abcdef";
      env.JWT_SECRET = validSecret;
      env.NODE_ENV = "test";

      const validToken = await signChemSessionToken({
        userId: "u-edge-1",
        email: "student.edge@gmail.com",
        fullName: "Edge Student",
        role: "STUDENT",
        grade: 12,
        sessionId: "sess-edge-1",
        deviceFingerprint: "fp-edge-1",
      });

      const verified = await verifyChemSessionTokenEdge(validToken);
      assert.ok(verified);
      assert.equal(verified.userId, "u-edge-1");
      assert.equal(verified.sessionId, "sess-edge-1");
      assert.equal(verified.role, "STUDENT");
      assert.equal(verified.email, "student.edge@gmail.com");

      // Reject HS384 (alg enforcement: HS256 only)
      const secretBytes = new TextEncoder().encode(validSecret);
      const hs384Token = await new SignJWT({
        userId: "u-edge-1",
        email: "student.edge@gmail.com",
        role: "STUDENT",
        sessionId: "sess-edge-1",
      })
        .setProtectedHeader({ alg: "HS384" })
        .setIssuedAt()
        .setExpirationTime("1h")
        .sign(secretBytes);
      assert.equal(await verifyChemSessionTokenEdge(hs384Token), null);

      // Reject expired HS256 token
      const expiredToken = await new SignJWT({
        userId: "u-edge-1",
        email: "student.edge@gmail.com",
        role: "STUDENT",
        sessionId: "sess-edge-1",
      })
        .setProtectedHeader({ alg: "HS256" })
        .setIssuedAt(Math.floor(Date.now() / 1000) - 7200)
        .setExpirationTime(Math.floor(Date.now() / 1000) - 60)
        .sign(secretBytes);
      assert.equal(await verifyChemSessionTokenEdge(expiredToken), null);

      // Reject token missing required claims or with invalid role
      const missingClaimToken = await new SignJWT({
        userId: "u-edge-1",
        email: "student.edge@gmail.com",
        role: "STUDENT",
      })
        .setProtectedHeader({ alg: "HS256" })
        .setIssuedAt()
        .setExpirationTime("1h")
        .sign(secretBytes);
      assert.equal(await verifyChemSessionTokenEdge(missingClaimToken), null);

      const badRoleToken = await new SignJWT({
        userId: "u-edge-1",
        email: "student.edge@gmail.com",
        role: "SUPERADMIN",
        sessionId: "sess-edge-1",
      })
        .setProtectedHeader({ alg: "HS256" })
        .setIssuedAt()
        .setExpirationTime("1h")
        .sign(secretBytes);
      assert.equal(await verifyChemSessionTokenEdge(badRoleToken), null);

      // Fail-closed in production when JWT_SECRET is missing or placeholder
      env.NODE_ENV = "production";
      delete env.JWT_SECRET;
      assert.equal(await verifyChemSessionTokenEdge(validToken), null);

      env.JWT_SECRET = "REPLACE_WITH_64_CHAR_RANDOM_SECRET";
      assert.equal(await verifyChemSessionTokenEdge(validToken), null);
    });
  });

  describe("2. Teacher Invite Code Gate (Fail-Closed Timing-Safe)", () => {
    it("fails closed when TEACHER_INVITE_CODE is unset or empty", () => {
      delete process.env.TEACHER_INVITE_CODE;
      assert.equal(verifyTeacherInviteCode("ANY-CODE"), false);
      assert.equal(verifyTeacherInviteCode(""), false);

      process.env.TEACHER_INVITE_CODE = "   ";
      assert.equal(verifyTeacherInviteCode("   "), false);
    });

    it("accepts only exact invite code match and rejects mismatches", () => {
      process.env.TEACHER_INVITE_CODE = "CHEMVERSE-TEACHER-2026";
      assert.equal(verifyTeacherInviteCode("CHEMVERSE-TEACHER-2026"), true);
      assert.equal(verifyTeacherInviteCode("  CHEMVERSE-TEACHER-2026  "), true);
      assert.equal(verifyTeacherInviteCode("chemverse-teacher-2026"), false);
      assert.equal(verifyTeacherInviteCode("WRONG-CODE"), false);
      assert.equal(verifyTeacherInviteCode(null), false);
    });
  });

  describe("3. Canonical App URL & Emergency Lock Token Redaction", () => {
    it("resolves canonical APP_URL without trailing slash", () => {
      process.env.APP_URL = "https://chemverse.edu.vn///";
      assert.equal(getCanonicalAppUrl(), "https://chemverse.edu.vn");

      delete process.env.APP_URL;
      process.env.NEXT_PUBLIC_APP_URL = "https://app.chemverse.vn/";
      assert.equal(getCanonicalAppUrl(), "https://app.chemverse.vn");
    });

    it("redacts plaintext emergencyLockToken from URLs and SimulatedEmail HTML", () => {
      const rawUrl =
        "https://chem-verse-vn.vercel.app/auth/emergency-lock?token=eyJhbGciOiJIUzI1NiJ9.payload.sig&email=hs%40gmail.com";
      const safeUrl = redactEmergencyLockTokenInUrl(rawUrl);
      assert.equal(safeUrl.includes("eyJhbGciOiJIUzI1NiJ9"), false);
      assert.ok(safeUrl.includes("REDACTED"));
      assert.ok(safeUrl.includes("email=hs%40gmail.com"));

      const rawHtml = `<a href="${rawUrl}">Khóa khẩn cấp</a>`;
      const safeHtml = redactEmergencyLockTokensInHtml(rawHtml);
      assert.equal(safeHtml.includes("eyJhbGciOiJIUzI1NiJ9"), false);
      assert.ok(safeHtml.includes("[REDACTED]"));
    });
  });

  describe("4. Sanitized API Error Response Helper", () => {
    it("never leaks raw error.message to HTTP clients", async () => {
      const sensitiveError = new Error(
        "PrismaClientKnownRequestError: password=supersecret_db_pass on table User"
      );
      const res = apiErrorResponse(
        sensitiveError,
        { route: "GET /api/test" },
        "Lỗi máy chủ nội bộ."
      );
      assert.equal(res.status, 500);
      const body = await res.json();
      assert.equal(body.ok, false);
      assert.equal(body.code, "INTERNAL_ERROR");
      assert.equal(body.error, "Lỗi máy chủ nội bộ.");
      assert.equal(JSON.stringify(body).includes("supersecret_db_pass"), false);
    });
  });

  describe("5. Middleware Hardening (IP Extraction, Error Shape, Strict Rate Limits, Docs)", () => {
    it("resists spoofed leftmost X-Forwarded-For and prefers trusted proxy headers", () => {
      const spoofedReq = new NextRequest("https://chem-verse-vn.vercel.app/api/health", {
        headers: {
          "x-forwarded-for": "1.2.3.4, 5.6.7.8, 203.113.10.99",
        },
      });
      assert.equal(extractClientIp(spoofedReq), "203.113.10.99");

      const vercelReq = new NextRequest("https://chem-verse-vn.vercel.app/api/health", {
        headers: {
          "x-forwarded-for": "1.2.3.4",
          "x-vercel-forwarded-for": "118.70.12.34",
        },
      });
      assert.equal(extractClientIp(vercelReq), "118.70.12.34");
    });

    it("includes ok: false and error alongside RFC 7807 fields on 401/429 responses", async () => {
      const req = new NextRequest("https://chem-verse-vn.vercel.app/api/admin/dashboard");
      const res = await middleware(req);
      assert.equal(res.status, 401);
      const body = await res.json();
      assert.equal(body.ok, false);
      assert.equal(typeof body.error, "string");
      assert.equal(body.error, body.detail);
      assert.equal(body.status, 401);
      assert.equal(body.code, "MISSING_TOKEN");
    });

    it("applies 80 req/min school-NAT limit to /api/auth/google and strict 20 req/min to /api/auth/emergency-lock and unauthenticated /api/classrooms/join", async () => {
      const expectations: Array<{ routePath: string; expectedLimit: string }> = [
        { routePath: "/api/auth/google", expectedLimit: "80" },
        { routePath: "/api/auth/emergency-lock", expectedLimit: "20" },
        { routePath: "/api/classrooms/join", expectedLimit: "20" },
      ];
      for (const { routePath, expectedLimit } of expectations) {
        const req = new NextRequest(`https://chem-verse-vn.vercel.app${routePath}`, {
          method: "POST",
          headers: { "x-real-ip": "198.51.100.10" },
        });
        const res = await middleware(req);
        assert.equal(
          res.headers.get("RateLimit-Limit"),
          expectedLimit,
          `${routePath} must enforce ${expectedLimit} req/min limit`
        );
      }
    });

    it("serves updated 180 req/min rate limit in /docs Markdown negotiation", async () => {
      const req = new NextRequest("https://chem-verse-vn.vercel.app/docs", {
        headers: { accept: "text/markdown" },
      });
      const res = await middleware(req);
      assert.equal(res.status, 200);
      const text = await res.text();
      assert.ok(text.includes("180 req/min"), "Docs must advertise 180 req/min");
      assert.equal(text.includes("120 req/min"), false, "Stale 120 req/min drift must be removed");
    });
  });

  describe("6. Prisma Schema, Migration DDL & Static Security Invariants", () => {
    it("defines lockedByAdmin, drops 3 redundant indexes, and adds 10 performance indexes", () => {
      const schema = fs.readFileSync(path.join(process.cwd(), "prisma/schema.prisma"), "utf-8");
      const migrationPath = path.join(
        process.cwd(),
        "prisma/migrations/20261215000000_audit_indexes_and_lock_flag/migration.sql"
      );
      assert.ok(fs.existsSync(migrationPath), "Migration SQL file must exist");
      const migrationSql = fs.readFileSync(migrationPath, "utf-8");

      assert.ok(schema.includes("lockedByAdmin           Boolean        @default(false)"));
      assert.equal(schema.includes("@@index([email])"), false);
      assert.equal(schema.includes("@@index([sessionId])"), false);
      assert.equal(schema.includes("@@index([classCode])"), false);

      for (const expectedIdx of [
        "@@index([createdById])",
        "@@index([topicId])",
        "@@index([examId, userId, submittedAt])",
        "@@index([submittedAt])",
        "@@index([status, loginAt])",
        "@@index([classroomId, status, updatedAt])",
        "@@index([classroomId, studentId])",
        "@@index([userId])",
        "@@index([category, createdAt])",
        "@@index([authorId])",
      ]) {
        assert.ok(schema.includes(expectedIdx), `Missing schema index: ${expectedIdx}`);
      }

      assert.ok(
        migrationSql.includes(
          'ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "lockedByAdmin" BOOLEAN NOT NULL DEFAULT false;'
        )
      );
      assert.ok(migrationSql.includes('DROP INDEX IF EXISTS "User_email_idx";'));
      assert.ok(migrationSql.includes('DROP INDEX IF EXISTS "SessionLog_sessionId_idx";'));
      assert.ok(migrationSql.includes('DROP INDEX IF EXISTS "Classroom_classCode_idx";'));
    });

    it("deletes all 3 dead routes and enforces ADMIN-only lesson edits & SSE DB polling guard", () => {
      const deadRoutes = [
        "src/app/api/auth/session/simulate-concurrent-login/route.ts",
        "src/app/api/admin/security/route.ts",
        "src/app/api/admin/security/simulate-concurrent-login/route.ts",
      ];
      for (const rel of deadRoutes) {
        assert.equal(
          fs.existsSync(path.join(process.cwd(), rel)),
          false,
          `Dead route must be deleted: ${rel}`
        );
      }

      const lessonsPage = fs.readFileSync(
        path.join(process.cwd(), "src/app/teacher/lessons/page.tsx"),
        "utf-8"
      );
      assert.equal(lessonsPage.includes("updateLessonAction"), false);

      const adminLessonsRoute = fs.readFileSync(
        path.join(process.cwd(), "src/app/api/admin/lessons/route.ts"),
        "utf-8"
      );
      assert.ok(adminLessonsRoute.includes('requireAuthenticatedApi(req, ["ADMIN"])'));

      const sseRoute = fs.readFileSync(
        path.join(process.cwd(), "src/app/api/auth/session/stream/route.ts"),
        "utf-8"
      );
      assert.ok(sseRoute.includes("dbCheckInFlight"));
      assert.equal(sseRoute.includes("3000"), false);
    });
  });
});
