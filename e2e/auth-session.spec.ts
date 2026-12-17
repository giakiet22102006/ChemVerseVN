import crypto from "crypto";
import { PrismaClient, VerificationTokenType } from "@prisma/client";
import { SignJWT } from "jose";
import { expect, test } from "@playwright/test";
import {
  createAuthedApiClient,
  loginViaUi,
  SEED_ACCOUNTS,
  SEED_PASSWORD,
  SESSION_COOKIE_NAME,
  unlockUserAsAdmin,
} from "./helpers/auth";

const DEV_FALLBACK_JWT_SECRET =
  "chemverse-vn-molecular-lab-dev-fallback-key-2025-only-for-local-testing";

function getSigningSecret(): Uint8Array {
  const secret = process.env.JWT_SECRET?.trim() || DEV_FALLBACK_JWT_SECRET;
  return new TextEncoder().encode(secret);
}

test.describe("Auth, RBAC, Single-Session Kickout & Admin Lock", () => {
  test("unauthenticated visit to /student/dashboard redirects to /auth/login", async ({
    browser,
    baseURL,
  }) => {
    const context = await browser.newContext({ baseURL });
    const page = await context.newPage();

    try {
      await page.goto("/student/dashboard", { waitUntil: "domcontentloaded" });
      await expect(page).toHaveURL(
        /\/auth\/login\?callbackUrl=%2Fstudent%2Fdashboard/
      );
      await expect(page.locator("#login-email")).toBeVisible();
      await expect(page.locator("#login-password")).toBeVisible();
    } finally {
      await context.close();
    }
  });

  test("role logins land on STUDENT, TEACHER, and ADMIN dashboards", async ({
    browser,
    baseURL,
  }) => {
    const roleCases = [
      {
        account: SEED_ACCOUNTS.student12,
        expectedUrl: /\/student\/dashboard/,
      },
      {
        account: SEED_ACCOUNTS.teacher,
        expectedUrl: /\/teacher\/dashboard/,
      },
      {
        account: SEED_ACCOUNTS.admin,
        expectedUrl: /\/admin-portal\/dashboard/,
      },
    ] as const;

    for (const { account, expectedUrl } of roleCases) {
      const context = await browser.newContext({ baseURL });
      const page = await context.newPage();

      try {
        await loginViaUi(page, account.email, account.password, expectedUrl);
        await expect(page).toHaveURL(expectedUrl);

        const validation = await page.evaluate(async () => {
          const res = await fetch("/api/auth/session/validate", {
            cache: "no-store",
          });
          return {
            status: res.status,
            body: (await res.json()) as {
              ok?: boolean;
              valid?: boolean;
              user?: { email?: string; role?: string };
            },
          };
        });

        expect(validation.status).toBe(200);
        expect(validation.body.ok).toBe(true);
        expect(validation.body.valid).toBe(true);
        expect(validation.body.user?.email).toBe(account.email);
        expect(validation.body.user?.role).toBe(account.role);
      } finally {
        await context.close();
      }
    }
  });

  test("Single-Session Kickout revokes Context 1 when same student logs in on Context 2", async ({
    browser,
    request,
    baseURL,
  }) => {
    const context1 = await browser.newContext({ baseURL });
    const context2 = await browser.newContext({ baseURL });
    const page1 = await context1.newPage();
    const page2 = await context2.newPage();

    try {
      await loginViaUi(
        page1,
        SEED_ACCOUNTS.student12B.email,
        SEED_ACCOUNTS.student12B.password,
        /\/student\/dashboard/
      );

      const ctx1Cookies = await context1.cookies();
      const ctx1Token = ctx1Cookies.find(
        (cookie) => cookie.name === SESSION_COOKIE_NAME
      )?.value;
      expect(ctx1Token, "Context 1 must have an active session cookie").toBeTruthy();

      const beforeKick = await page1.evaluate(async () => {
        const res = await fetch("/api/auth/session/validate", {
          cache: "no-store",
        });
        return {
          status: res.status,
          body: (await res.json()) as { ok?: boolean; valid?: boolean },
        };
      });
      expect(beforeKick.status).toBe(200);
      expect(beforeKick.body.valid).toBe(true);

      await loginViaUi(
        page2,
        SEED_ACCOUNTS.student12B.email,
        SEED_ACCOUNTS.student12B.password,
        /\/student\/dashboard/
      );

      const ctx2Validation = await page2.evaluate(async () => {
        const res = await fetch("/api/auth/session/validate", {
          cache: "no-store",
        });
        return {
          status: res.status,
          body: (await res.json()) as { ok?: boolean; valid?: boolean },
        };
      });
      expect(ctx2Validation.status).toBe(200);
      expect(ctx2Validation.body.valid).toBe(true);

      // Verify server strictly revokes Context 1's old JWT even after SSE auto-clears page1's cookie
      const revokedTokenRes = await request.get("/api/auth/session/validate", {
        headers: {
          Cookie: `${SESSION_COOKIE_NAME}=${ctx1Token}`,
        },
      });
      const revokedTokenBody = (await revokedTokenRes.json()) as {
        ok?: boolean;
        valid?: boolean;
        code?: string;
      };
      expect(revokedTokenRes.status()).toBe(401);
      expect(revokedTokenBody.ok).toBe(false);
      expect(revokedTokenBody.valid).toBe(false);
      expect(revokedTokenBody.code).toBe("SESSION_REVOKED_CONCURRENT_LOGIN");

      // Verify Context 1 receives the realtime SSE lockdown modal and cannot validate anymore
      await expect(page1.getByRole("alertdialog")).toBeVisible({
        timeout: 15_000,
      });

      const afterKick = await page1.evaluate(async () => {
        const res = await fetch("/api/auth/session/validate", {
          cache: "no-store",
        });
        return {
          status: res.status,
          body: (await res.json()) as {
            ok?: boolean;
            valid?: boolean;
            code?: string;
          },
        };
      });

      expect(afterKick.status).toBe(401);
      expect(afterKick.body.ok).toBe(false);
      expect(afterKick.body.valid).toBe(false);
      expect([
        "SESSION_REVOKED_CONCURRENT_LOGIN",
        "MISSING_TOKEN",
      ]).toContain(afterKick.body.code);
    } finally {
      await context1.close();
      await context2.close();
    }
  });

  test("Admin Lock blocks reset-password and emergency-lock with HTTP 403 and unlocks cleanly", async ({
    request,
    baseURL,
  }) => {
    const resolvedBaseURL = baseURL || "http://127.0.0.1:3000";
    const adminClient = await createAuthedApiClient(
      resolvedBaseURL,
      SEED_ACCOUNTS.admin.email,
      SEED_ACCOUNTS.admin.password,
      "E2E Admin Lock Client"
    );
    const prisma = new PrismaClient();

    let lockedUserId: string | null = null;
    let createdResetTokenId: string | null = null;

    try {
      const usersRes = await adminClient.context.get(
        `/api/admin/users?search=${encodeURIComponent(SEED_ACCOUNTS.student10.email)}`
      );
      expect(usersRes.status()).toBe(200);
      const usersJson = (await usersRes.json()) as {
        ok?: boolean;
        users?: Array<{ id: string; email: string }>;
      };
      const targetStudent = usersJson.users?.find(
        (u) => u.email.toLowerCase() === SEED_ACCOUNTS.student10.email
      );
      expect(targetStudent, "Seeded student10 account must exist").toBeTruthy();
      lockedUserId = targetStudent!.id;

      // 1. Admin locks the test student account
      const lockRes = await adminClient.context.put(
        `/api/admin/users/${lockedUserId}`,
        {
          data: { isLocked: true },
        }
      );
      expect(lockRes.status()).toBe(200);
      const lockJson = (await lockRes.json()) as {
        ok?: boolean;
        user?: { isLocked?: boolean; lockedByAdmin?: boolean };
      };
      expect(lockJson.ok).toBe(true);
      expect(lockJson.user?.isLocked).toBe(true);
      expect(lockJson.user?.lockedByAdmin).toBe(true);

      // 2. Direct login while admin-locked must be rejected with 403
      const blockedLoginRes = await request.post("/api/auth/login", {
        data: {
          email: SEED_ACCOUNTS.student10.email,
          password: SEED_PASSWORD,
        },
      });
      expect(blockedLoginRes.status()).toBe(403);
      const blockedLoginJson = (await blockedLoginRes.json()) as {
        ok?: boolean;
        code?: string;
      };
      expect(blockedLoginJson.ok).toBe(false);
      expect(blockedLoginJson.code).toBe("ACCOUNT_LOCKED");

      // 3. Even with a valid PASSWORD_RESET OTP, reset-password must return 403 ADMIN_LOCKED
      const knownOtp = "654321";
      const otpCodeHash = crypto
        .createHash("sha256")
        .update(knownOtp)
        .digest("hex");
      const tokenRow = await prisma.verificationToken.create({
        data: {
          userId: lockedUserId,
          email: SEED_ACCOUNTS.student10.email,
          otpCodeHash,
          type: VerificationTokenType.PASSWORD_RESET,
          expiresAt: new Date(Date.now() + 5 * 60 * 1000),
          attempts: 0,
        },
        select: { id: true },
      });
      createdResetTokenId = tokenRow.id;

      const resetRes = await request.post("/api/auth/reset-password", {
        data: {
          email: SEED_ACCOUNTS.student10.email,
          otpCode: knownOtp,
          newPassword: "AttemptReset@2025",
        },
      });
      expect(resetRes.status()).toBe(403);
      const resetJson = (await resetRes.json()) as {
        ok?: boolean;
        code?: string;
      };
      expect(resetJson.ok).toBe(false);
      expect(resetJson.code).toBe("ADMIN_LOCKED");

      // 4. Even with a valid signed emergencyLockToken, emergency-lock must return 403 ACCOUNT_LOCKED_BY_ADMIN
      const emergencyToken = await new SignJWT({
        purpose: "EMERGENCY_LOCK",
        userId: lockedUserId,
        email: SEED_ACCOUNTS.student10.email,
        triggeredBySessionId: `e2e-admin-lock-check-${Date.now()}`,
      })
        .setProtectedHeader({ alg: "HS256" })
        .setIssuedAt()
        .setExpirationTime("24h")
        .sign(getSigningSecret());

      const emergencyRes = await request.post("/api/auth/emergency-lock", {
        data: { token: emergencyToken },
      });
      expect(emergencyRes.status()).toBe(403);
      const emergencyJson = (await emergencyRes.json()) as {
        ok?: boolean;
        code?: string;
      };
      expect(emergencyJson.ok).toBe(false);
      expect(emergencyJson.code).toBe("ACCOUNT_LOCKED_BY_ADMIN");
    } finally {
      if (createdResetTokenId) {
        await prisma.verificationToken
          .deleteMany({ where: { id: createdResetTokenId } })
          .catch(() => {});
      }
      if (lockedUserId) {
        await unlockUserAsAdmin(adminClient.context, lockedUserId);
      }
      await prisma.$disconnect();
      await adminClient.dispose();
    }
  });
});
