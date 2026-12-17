import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import {
  MAX_INLINE_FALLBACK_BYTES,
  MAX_SNAPSHOT_BYTES,
  storeProctorSnapshot,
} from "../src/lib/proctor-storage";
import {
  captureServerException,
  logStructuredEvent,
  parseSentryDsn,
  scrubSensitiveData,
} from "../src/lib/observability";
import { onRequestError, register } from "../src/instrumentation";

function makeBase64DataUrl(mime: string, byteSize: number): string {
  const buf = Buffer.alloc(byteSize, 0xab);
  return `data:${mime};base64,${buf.toString("base64")}`;
}

test("Phase 2 — Proctoring Snapshot Storage (src/lib/proctor-storage.ts)", async (t) => {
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

  await t.test("rejects invalid MIME types and malformed base64 payloads", async () => {
    delete process.env.BLOB_READ_WRITE_TOKEN;

    const svgAttempt = makeBase64DataUrl("image/svg+xml", 128);
    const resSvg = await storeProctorSnapshot({
      snapshotBase64: svgAttempt,
      classroomId: "cls-1",
      studentId: "stu-1",
    });
    assert.equal(resSvg.ok, false);

    const htmlAttempt = "data:text/html;base64,PHNjcmlwdD5hbGVydCgxKTwvc2NyaXB0Pg==";
    const resHtml = await storeProctorSnapshot({
      snapshotBase64: htmlAttempt,
      classroomId: "cls-1",
      studentId: "stu-1",
    });
    assert.equal(resHtml.ok, false);

    const badPadding = "data:image/webp;base64,abc";
    const resBadPad = await storeProctorSnapshot({
      snapshotBase64: badPadding,
      classroomId: "cls-1",
      studentId: "stu-1",
    });
    assert.equal(resBadPad.ok, false);
  });

  await t.test("rejects snapshots exceeding MAX_SNAPSHOT_BYTES (>200KB)", async () => {
    const oversized = makeBase64DataUrl("image/jpeg", MAX_SNAPSHOT_BYTES + 1024);
    const res = await storeProctorSnapshot({
      snapshotBase64: oversized,
      classroomId: "cls-12a1",
      studentId: "stu-99",
    });
    assert.equal(res.ok, false);
    if (!res.ok) {
      assert.match(res.reason, /MAX_BYTES/);
    }
  });

  await t.test("uploads binary snapshot via Vercel Blob PUT when BLOB_READ_WRITE_TOKEN is set", async () => {
    process.env.BLOB_READ_WRITE_TOKEN = "vercel_blob_rw_test_token_123";

    let capturedUrl = "";
    let capturedInit: RequestInit | undefined;

    globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
      capturedUrl = String(input);
      capturedInit = init;
      return new Response(
        JSON.stringify({
          url: "https://example.public.blob.vercel-storage.com/proctoring/cls-12a1/stu-01.webp",
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    }) as typeof fetch;

    const payload = makeBase64DataUrl("image/webp", 120 * 1024);
    const res = await storeProctorSnapshot({
      snapshotBase64: payload,
      classroomId: "cls-12a1",
      studentId: "stu-01",
    });

    assert.equal(res.ok, true);
    if (res.ok) {
      assert.equal(res.storage, "vercel-blob");
      assert.equal(
        res.url,
        "https://example.public.blob.vercel-storage.com/proctoring/cls-12a1/stu-01.webp"
      );
      assert.equal(res.byteLength, 120 * 1024);
    }

    assert.equal(
      capturedUrl,
      "https://blob.vercel-storage.com/proctoring/cls-12a1/stu-01.webp"
    );
    assert.equal(capturedInit?.method, "PUT");
    const headers = capturedInit?.headers as Record<string, string>;
    assert.equal(headers.Authorization, "Bearer vercel_blob_rw_test_token_123");
    assert.equal(headers["x-api-version"], "7");
    assert.equal(headers["x-content-type"], "image/webp");
    assert.equal(headers["x-add-random-suffix"], "0");
    assert.equal(headers["x-allow-overwrite"], "1");
    assert.equal(headers["x-cache-control-max-age"], "60");
    assert.ok(capturedInit?.body instanceof Uint8Array);
    assert.equal((capturedInit?.body as Uint8Array).byteLength, 120 * 1024);
  });

  await t.test("drops >80KB snapshot gracefully (url: null) without failing when token is unset", async () => {
    delete process.env.BLOB_READ_WRITE_TOKEN;

    const mediumSnapshot = makeBase64DataUrl(
      "image/jpeg",
      MAX_INLINE_FALLBACK_BYTES + 4096
    );
    const res = await storeProctorSnapshot({
      snapshotBase64: mediumSnapshot,
      classroomId: "cls-12a1",
      studentId: "stu-02",
    });

    assert.equal(res.ok, true);
    if (res.ok) {
      assert.equal(res.url, null);
      assert.equal(res.storage, "dropped");
    }
  });

  await t.test("allows <=80KB inline fallback when token is unset or Blob upload fails", async () => {
    delete process.env.BLOB_READ_WRITE_TOKEN;

    const smallSnapshot = makeBase64DataUrl("image/png", 32 * 1024);
    const res = await storeProctorSnapshot({
      snapshotBase64: smallSnapshot,
      classroomId: "cls-12a1",
      studentId: "stu-03",
    });

    assert.equal(res.ok, true);
    if (res.ok) {
      assert.equal(res.storage, "inline-fallback");
      assert.equal(res.url, smallSnapshot);
      assert.equal(res.byteLength, 32 * 1024);
    }

    // Also verify client-supplied https:// URLs are rejected (no passthrough)
    const passthrough = await storeProctorSnapshot({
      snapshotBase64:
        "https://store123.public.blob.vercel-storage.com/proctoring/cls-12a1/stu-03.png",
      classroomId: "cls-12a1",
      studentId: "stu-03",
    });
    assert.equal(passthrough.ok, false);
    if (!passthrough.ok) {
      assert.equal(passthrough.reason, "INVALID_SNAPSHOT_URL");
    }
  });

  await t.test("proctoring route uses storeProctorSnapshot and never slices raw base64 into eventsLog", () => {
    const routeSource = readFileSync(
      path.join(process.cwd(), "src/app/api/classrooms/[id]/proctoring/route.ts"),
      "utf8"
    );
    assert.match(routeSource, /storeProctorSnapshot/);
    assert.doesNotMatch(routeSource, /snapshotBase64\.slice\(0,\s*300\)/);
    assert.match(routeSource, /hasSnapshot:\s*Boolean\(storedUrl\)/);
  });
});

test("Phase 2 — Observability, Sentry Envelope & Instrumentation", async (t) => {
  const originalSentryDsn = process.env.SENTRY_DSN;
  const originalPublicDsn = process.env.NEXT_PUBLIC_SENTRY_DSN;
  const originalFetch = globalThis.fetch;

  t.afterEach(() => {
    if (originalSentryDsn === undefined) {
      delete process.env.SENTRY_DSN;
    } else {
      process.env.SENTRY_DSN = originalSentryDsn;
    }
    if (originalPublicDsn === undefined) {
      delete process.env.NEXT_PUBLIC_SENTRY_DSN;
    } else {
      process.env.NEXT_PUBLIC_SENTRY_DSN = originalPublicDsn;
    }
    globalThis.fetch = originalFetch;
  });

  await t.test("parseSentryDsn handles valid and invalid DSN strings", () => {
    const valid = parseSentryDsn(
      "https://abc123publicKey@o450000.ingest.us.sentry.io/987654321"
    );
    assert.ok(valid);
    assert.equal(valid.publicKey, "abc123publicKey");
    assert.equal(valid.host, "o450000.ingest.us.sentry.io");
    assert.equal(valid.projectId, "987654321");
    assert.equal(
      valid.envelopeUrl,
      "https://o450000.ingest.us.sentry.io/api/987654321/envelope/?sentry_key=abc123publicKey&sentry_version=7"
    );

    assert.equal(parseSentryDsn(""), null);
    assert.equal(parseSentryDsn("not-a-valid-url"), null);
    assert.equal(parseSentryDsn("http://abc@o450.ingest.sentry.io/123"), null);
    assert.equal(parseSentryDsn("https://o450.ingest.sentry.io/123"), null);
    assert.equal(parseSentryDsn("https://abc@o450.ingest.sentry.io/"), null);
  });

  await t.test("scrubSensitiveData redacts password, otp, secret, token, cookie, and authorization keys", () => {
    const raw = {
      email: "student@gmail.com",
      password: "SuperSecretPassword123!",
      passwordHash: "$2a$10$hashvalue",
      otpCode: "849201",
      resetToken: "jwt-reset-token",
      clientSecret: "top-secret",
      nested: {
        Cookie: "chemverse_session=eyJhbGciOi...",
        Authorization: "Bearer eyJhbGciOiJIUzI1NiJ9.payload.sig",
        safeField: "chemistry-grade-12",
      },
      requestPath: "/api/auth/verify?otp=123456&email=student@gmail.com",
    };

    const scrubbed = scrubSensitiveData(raw) as Record<string, unknown>;
    assert.equal(scrubbed.email, "student@gmail.com");
    assert.equal(scrubbed.password, "[REDACTED]");
    assert.equal(scrubbed.passwordHash, "[REDACTED]");
    assert.equal(scrubbed.otpCode, "[REDACTED]");
    assert.equal(scrubbed.resetToken, "[REDACTED]");
    assert.equal(scrubbed.clientSecret, "[REDACTED]");

    const nested = scrubbed.nested as Record<string, unknown>;
    assert.equal(nested.Cookie, "[REDACTED]");
    assert.equal(nested.Authorization, "[REDACTED]");
    assert.equal(nested.safeField, "chemistry-grade-12");
    assert.equal(
      scrubbed.requestPath,
      "/api/auth/verify?otp=[REDACTED]&email=student@gmail.com"
    );

    const record = logStructuredEvent("info", "unit_test_event", {
      userToken: "secret-123",
      classroomId: "cls-1",
    });
    assert.equal(record.service, "chemverse-vn");
    assert.deepEqual(record.meta, {
      userToken: "[REDACTED]",
      classroomId: "cls-1",
    });
  });

  await t.test("captureServerException and instrumentation onRequestError send scrubbed Sentry HTTP Envelope", async () => {
    process.env.SENTRY_DSN =
      "https://pubKey999@o12345.ingest.sentry.io/424242";

    let envelopeEndpoint = "";
    let envelopeHeaders: Record<string, string> = {};
    let envelopeBody = "";

    globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
      envelopeEndpoint = String(input);
      envelopeHeaders = (init?.headers as Record<string, string>) || {};
      envelopeBody = String(init?.body || "");
      return new Response(JSON.stringify({ id: "evt-ok" }), { status: 200 });
    }) as typeof fetch;

    register();

    const boom = new Error("Database query timeout on exam submission");
    await onRequestError(
      boom,
      {
        path: "/api/exams/submit?token=leak_me_not",
        method: "POST",
        headers: {
          cookie: "session_token=super_secret_cookie",
          "user-agent": "ChemVerseTest/1.0",
        },
      },
      {
        routerKind: "App Router",
        routePath: "/api/exams/submit",
        routeType: "route",
      }
    );

    assert.equal(
      envelopeEndpoint,
      "https://o12345.ingest.sentry.io/api/424242/envelope/?sentry_key=pubKey999&sentry_version=7"
    );
    assert.equal(
      envelopeHeaders["Content-Type"],
      "application/x-sentry-envelope"
    );

    const lines = envelopeBody.split("\n");
    assert.equal(lines.length, 3);
    const eventJson = JSON.parse(lines[2]) as {
      exception: { values: Array<{ value: string }> };
      extra: {
        path: string;
        headers: Record<string, string>;
        routePath: string;
        routerKind: string;
      };
    };
    assert.equal(
      eventJson.exception.values[0].value,
      "Database query timeout on exam submission"
    );
    assert.equal(
      eventJson.extra.path,
      "/api/exams/submit?token=[REDACTED]"
    );
    assert.equal(eventJson.extra.headers.cookie, "[REDACTED]");
    assert.equal(eventJson.extra.routePath, "/api/exams/submit");
    assert.equal(eventJson.extra.routerKind, "App Router");

    // Also ensure captureServerException never throws when fetch rejects
    globalThis.fetch = (async () => {
      throw new Error("Network unreachable");
    }) as typeof fetch;

    const failedSend = await captureServerException(new Error("Safe error"));
    assert.equal(failedSend.logged, true);
    assert.equal(failedSend.sentToSentry, false);
  });
});

test("Phase 2 — Prisma Baseline Migration & Global Error Boundary", async (t) => {
  const rootDir = process.cwd();

  await t.test("migration_lock.toml and all Prisma migration.sql files cover all Prisma models cleanly", () => {
    const migrationsDir = path.join(rootDir, "prisma/migrations");
    const lockPath = path.join(migrationsDir, "migration_lock.toml");
    const schemaPath = path.join(rootDir, "prisma/schema.prisma");

    assert.equal(existsSync(lockPath), true, "migration_lock.toml must exist");

    const lockContent = readFileSync(lockPath, "utf8");
    assert.match(lockContent, /provider\s*=\s*"postgresql"/);

    const migrationSqlPaths = readdirSync(migrationsDir, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => path.join(migrationsDir, entry.name, "migration.sql"))
      .filter((p) => existsSync(p))
      .sort();

    assert.ok(migrationSqlPaths.length >= 1, "at least one migration.sql must exist");

    const allSqlContents: string[] = [];
    for (const sqlPath of migrationSqlPaths) {
      const sqlContent = readFileSync(sqlPath, "utf8");
      assert.equal(
        sqlContent.charCodeAt(0) !== 0xfeff,
        true,
        `${path.basename(path.dirname(sqlPath))}/migration.sql must not contain UTF-8 BOM`
      );
      allSqlContents.push(sqlContent);
    }
    const combinedSql = allSqlContents.join("\n");

    const schemaContent = readFileSync(schemaPath, "utf8");
    const modelNames = Array.from(
      schemaContent.matchAll(/^model\s+([A-Za-z0-9_]+)\s*\{/gm),
      (m) => m[1]
    );
    assert.ok(
      modelNames.length >= 12,
      `Expected at least 12 Prisma models, found ${modelNames.length}`
    );

    for (const modelName of modelNames) {
      assert.match(
        combinedSql,
        new RegExp(`CREATE TABLE "${modelName}"\\s*\\(`),
        `Prisma migrations must include CREATE TABLE "${modelName}"`
      );
    }

    const pkg = JSON.parse(
      readFileSync(path.join(rootDir, "package.json"), "utf8")
    ) as { scripts?: Record<string, string> };
    assert.equal(pkg.scripts?.["db:migrate:deploy"], "prisma migrate deploy");
    assert.equal(pkg.scripts?.["db:migrate:status"], "prisma migrate status");
    assert.equal(pkg.scripts?.["lint"], "eslint src tests");
  });

  await t.test("global-error.tsx defines light-themed client error boundary with recovery actions", () => {
    const globalErrorSource = readFileSync(
      path.join(rootDir, "src/app/global-error.tsx"),
      "utf8"
    );
    assert.match(globalErrorSource, /^"use client";/);
    // global-error nằm ngoài root layout (không có globals.css) nên phải inline hex của
    // Vibrant Lab Studio: nền canvas #F8FAFC và accent #2563EB.
    assert.match(globalErrorSource, /#F8FAFC/);
    assert.match(globalErrorSource, /#2563EB/);
    // Không còn dùng bảng màu dark-neon cũ.
    assert.doesNotMatch(globalErrorSource, /#0A0F1D|#00F5D4/i);
    assert.match(globalErrorSource, /Thử tải lại/);
    assert.match(globalErrorSource, /Về trang chủ/);
    assert.match(globalErrorSource, /reset\(\)/);
  });
});
