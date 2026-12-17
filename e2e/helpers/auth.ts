import {
  expect,
  request as playwrightRequest,
  type APIRequestContext,
  type APIResponse,
  type Page,
} from "@playwright/test";

export const SESSION_COOKIE_NAME = "chemverse_session";
export const SEED_PASSWORD = process.env.E2E_SEED_PASSWORD || "ChemVerse@2025";

export const SEED_ACCOUNTS = {
  admin: {
    email: "admin.chemverse@gmail.com",
    password: SEED_PASSWORD,
    role: "ADMIN" as const,
    homePath: "/admin-portal/dashboard",
  },
  teacher: {
    email: "gv.hoahoc.thpt@gmail.com",
    password: SEED_PASSWORD,
    role: "TEACHER" as const,
    homePath: "/teacher/dashboard",
  },
  student12: {
    email: "hocsinh12.chemverse@gmail.com",
    password: SEED_PASSWORD,
    role: "STUDENT" as const,
    homePath: "/student/dashboard",
  },
  student12B: {
    email: "thaovy12a1.chemverse@gmail.com",
    password: SEED_PASSWORD,
    role: "STUDENT" as const,
    homePath: "/student/dashboard",
  },
  student11: {
    email: "hocsinh11.chemverse@gmail.com",
    password: SEED_PASSWORD,
    role: "STUDENT" as const,
    homePath: "/student/dashboard",
  },
  student10: {
    email: "hocsinh10.chemverse@gmail.com",
    password: SEED_PASSWORD,
    role: "STUDENT" as const,
    homePath: "/student/dashboard",
  },
} as const;

export interface LoggedInUserSummary {
  id: string;
  email: string;
  fullName: string;
  role: "STUDENT" | "TEACHER" | "ADMIN";
  grade: number;
  textbookSeries: string;
  sessionId: string;
  deviceFingerprint: string;
}

export interface ApiLoginResult {
  token: string;
  authHeaders: Record<string, string>;
  user: LoggedInUserSummary;
  redirectTo: string;
  kickedPreviousDevice: boolean;
}

export interface AuthedApiClient {
  context: APIRequestContext;
  token: string;
  authHeaders: Record<string, string>;
  user: LoggedInUserSummary;
  dispose: () => Promise<void>;
}

export function extractSessionTokenFromResponse(response: APIResponse): string {
  const cookieHeaders = response
    .headersArray()
    .filter((h) => h.name.toLowerCase() === "set-cookie")
    .map((h) => h.value);

  for (const rawCookie of cookieHeaders) {
    const match = rawCookie.match(
      new RegExp(`(?:^|;\\s*)${SESSION_COOKIE_NAME}=([^;]+)`)
    );
    if (match?.[1]) {
      return match[1];
    }
  }

  throw new Error(
    `Missing ${SESSION_COOKIE_NAME} Set-Cookie header in /api/auth/login response.`
  );
}

/**
 * Logs in through the real /auth/login UI form and optionally waits for
 * navigation to the expected role portal URL.
 */
export async function loginViaUi(
  page: Page,
  email: string,
  password: string = SEED_PASSWORD,
  expectedUrl?: RegExp | string
): Promise<void> {
  await page.goto("/auth/login", { waitUntil: "domcontentloaded" });
  await page.locator("#login-email").fill(email);
  await page.locator("#login-password").fill(password);

  const [loginRes] = await Promise.all([
    page.waitForResponse(
      (res) =>
        res.url().includes("/api/auth/login") &&
        res.request().method() === "POST"
    ),
    page.locator('form button[type="submit"]').click(),
  ]);

  if (loginRes.status() !== 200) {
    const errText = await loginRes.text().catch(() => "");
    expect(
      loginRes.status(),
      `UI login failed for ${email}: ${errText}`
    ).toBe(200);
  }

  if (expectedUrl) {
    await page.waitForURL(expectedUrl, { timeout: 20_000 });
  }
}

/**
 * Authenticates via POST /api/auth/login using an existing Playwright
 * APIRequestContext and returns both the raw JWT and explicit Cookie/Bearer
 * headers so HTTP calls work reliably even when the server sets Secure cookies
 * under NODE_ENV=production over http://127.0.0.1:3000.
 */
export async function loginApiContext(
  request: APIRequestContext,
  email: string,
  password: string = SEED_PASSWORD,
  deviceLabel = "Playwright E2E Client"
): Promise<ApiLoginResult> {
  const response = await request.post("/api/auth/login", {
    data: {
      email,
      password,
      deviceInfo: {
        deviceName: deviceLabel,
        browser: "Chromium E2E",
        os: "CI Runner",
        fingerprint: `e2e-${email}-${Date.now()}`,
      },
    },
  });

  const body = (await response.json()) as {
    ok?: boolean;
    error?: string;
    redirectTo?: string;
    kickedPreviousDevice?: boolean;
    user?: LoggedInUserSummary;
  };

  expect(
    response.status(),
    `Login failed for ${email}: ${body.error ?? "unknown error"}`
  ).toBe(200);
  expect(body.ok).toBe(true);
  expect(body.user).toBeTruthy();

  const token = extractSessionTokenFromResponse(response);
  const authHeaders: Record<string, string> = {
    Cookie: `${SESSION_COOKIE_NAME}=${token}`,
    Authorization: `Bearer ${token}`,
  };

  return {
    token,
    authHeaders,
    user: body.user!,
    redirectTo: body.redirectTo ?? "/",
    kickedPreviousDevice: Boolean(body.kickedPreviousDevice),
  };
}

/**
 * Creates a dedicated authenticated APIRequestContext bound to a single user
 * session so multi-role tests (student + teacher + admin) stay completely isolated.
 */
export async function createAuthedApiClient(
  baseURL: string,
  email: string,
  password: string = SEED_PASSWORD,
  deviceLabel?: string
): Promise<AuthedApiClient> {
  const bootstrapCtx = await playwrightRequest.newContext({ baseURL });
  try {
    const login = await loginApiContext(
      bootstrapCtx,
      email,
      password,
      deviceLabel
    );
    const authedCtx = await playwrightRequest.newContext({
      baseURL,
      extraHTTPHeaders: login.authHeaders,
    });

    return {
      context: authedCtx,
      token: login.token,
      authHeaders: login.authHeaders,
      user: login.user,
      dispose: async () => {
        await authedCtx.dispose();
      },
    };
  } finally {
    await bootstrapCtx.dispose();
  }
}

/**
 * Ensures a user locked during a test is always unlocked in a `finally` block.
 */
export async function unlockUserAsAdmin(
  adminContext: APIRequestContext,
  userId: string
): Promise<void> {
  const res = await adminContext.put(`/api/admin/users/${userId}`, {
    data: { isLocked: false },
  });
  if (!res.ok()) {
    const text = await res.text().catch(() => "");
    throw new Error(
      `Failed to unlock user ${userId} during cleanup (HTTP ${res.status()}): ${text}`
    );
  }
}

/**
 * Safely deletes a draft lesson created during CMS E2E testing if UI cleanup did not run.
 */
export async function deleteLessonAsAdmin(
  adminContext: APIRequestContext,
  lessonId: string
): Promise<void> {
  const res = await adminContext.delete(`/api/admin/lessons/${lessonId}`);
  if (!res.ok() && res.status() !== 404) {
    const text = await res.text().catch(() => "");
    throw new Error(
      `Failed to delete lesson ${lessonId} during cleanup (HTTP ${res.status()}): ${text}`
    );
  }
}

/**
 * Safely deletes any contact inquiries matching a unique email query during cleanup.
 */
export async function cleanupContactsByQuery(
  adminContext: APIRequestContext,
  query: string
): Promise<void> {
  const listRes = await adminContext.get(
    `/api/admin/contacts?status=ALL&q=${encodeURIComponent(query)}&limit=50`
  );
  if (!listRes.ok()) return;
  const json = (await listRes.json()) as {
    ok?: boolean;
    inquiries?: Array<{ id: string }>;
  };
  for (const item of json.inquiries ?? []) {
    await adminContext.delete(`/api/admin/contacts/${item.id}`);
  }
}
