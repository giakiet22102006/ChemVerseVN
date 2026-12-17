import { describe, it, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { NextRequest } from "next/server";
import {
  checkDistributedSessionRevocation,
  evaluateDistributedRateLimit,
  executeRedisPipeline,
  isRedisConfigured,
  recordDistributedSessionRevocation,
  resetRedisFallbackStoresForTests,
} from "../src/lib/redis";
import {
  broadcastUserSessionRevocation,
  subscribeToSessionGuard,
  type SessionRevokedPayload,
} from "../src/lib/session-events";
import { middleware } from "../src/middleware";

describe("Phase 2 — Upstash Redis REST Rate Limiting & Distributed Session Revocation", () => {
  const originalFetch = globalThis.fetch;
  const prevRedisUrl = process.env.UPSTASH_REDIS_REST_URL;
  const prevRedisToken = process.env.UPSTASH_REDIS_REST_TOKEN;
  const prevKvUrl = process.env.KV_REST_API_URL;
  const prevKvToken = process.env.KV_REST_API_TOKEN;

  beforeEach(() => {
    delete process.env.UPSTASH_REDIS_REST_URL;
    delete process.env.UPSTASH_REDIS_REST_TOKEN;
    delete process.env.KV_REST_API_URL;
    delete process.env.KV_REST_API_TOKEN;
    globalThis.fetch = originalFetch;
    resetRedisFallbackStoresForTests();
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    if (prevRedisUrl === undefined) delete process.env.UPSTASH_REDIS_REST_URL;
    else process.env.UPSTASH_REDIS_REST_URL = prevRedisUrl;

    if (prevRedisToken === undefined) delete process.env.UPSTASH_REDIS_REST_TOKEN;
    else process.env.UPSTASH_REDIS_REST_TOKEN = prevRedisToken;

    if (prevKvUrl === undefined) delete process.env.KV_REST_API_URL;
    else process.env.KV_REST_API_URL = prevKvUrl;

    if (prevKvToken === undefined) delete process.env.KV_REST_API_TOKEN;
    else process.env.KV_REST_API_TOKEN = prevKvToken;

    resetRedisFallbackStoresForTests();
  });

  const sampleRevokePayload = (overrides?: Partial<SessionRevokedPayload>): SessionRevokedPayload => ({
    reason: "REVOKED_BY_NEW_DEVICE",
    userId: "student-101",
    deviceName: "Windows PC",
    browser: "Chrome 131",
    os: "Windows 11",
    ipAddress: "203.113.10.20",
    loginTime: "20:00:00 26/11/2026",
    alertMessage: "Tài khoản vừa đăng nhập trên thiết bị mới.",
    ...overrides,
  });

  it("detects Upstash Redis configuration accurately via isRedisConfigured()", () => {
    assert.equal(isRedisConfigured(), false);

    process.env.UPSTASH_REDIS_REST_URL = "https://chemverse-redis.upstash.io/";
    assert.equal(isRedisConfigured(), false);

    process.env.UPSTASH_REDIS_REST_TOKEN = "upstash-secret-token";
    assert.equal(isRedisConfigured(), true);

    process.env.UPSTASH_REDIS_REST_URL = "not-a-valid-http-url";
    assert.equal(isRedisConfigured(), false);

    delete process.env.UPSTASH_REDIS_REST_URL;
    delete process.env.UPSTASH_REDIS_REST_TOKEN;
    process.env.KV_REST_API_URL = "https://chemverse-kv.upstash.io";
    assert.equal(isRedisConfigured(), false);

    process.env.KV_REST_API_TOKEN = "kv-secret-token";
    assert.equal(isRedisConfigured(), true);
  });

  it("enforces bounded in-memory fallback rate limiting when Redis env vars are unset", async () => {
    const first = await evaluateDistributedRateLimit({
      bucketKey: "strict:10.0.0.1:/api/auth/login",
      limit: 3,
      windowSeconds: 60,
    });
    assert.equal(first.source, "memory");
    assert.equal(first.allowed, true);
    assert.equal(first.remaining, 2);
    assert.ok(first.resetSeconds > 0 && first.resetSeconds <= 60);

    const second = await evaluateDistributedRateLimit({
      bucketKey: "strict:10.0.0.1:/api/auth/login",
      limit: 3,
      windowSeconds: 60,
    });
    assert.equal(second.allowed, true);
    assert.equal(second.remaining, 1);

    const third = await evaluateDistributedRateLimit({
      bucketKey: "strict:10.0.0.1:/api/auth/login",
      limit: 3,
      windowSeconds: 60,
    });
    assert.equal(third.allowed, true);
    assert.equal(third.remaining, 0);

    const fourth = await evaluateDistributedRateLimit({
      bucketKey: "strict:10.0.0.1:/api/auth/login",
      limit: 3,
      windowSeconds: 60,
    });
    assert.equal(fourth.source, "memory");
    assert.equal(fourth.allowed, false);
    assert.equal(fourth.remaining, 0);
  });

  it("uses Upstash REST /pipeline (INCR + TTL + conditional EXPIRE) when Redis is configured", async () => {
    process.env.UPSTASH_REDIS_REST_URL = "https://chemverse-vn.upstash.io/";
    process.env.UPSTASH_REDIS_REST_TOKEN = "secret-bearer-token-123";

    const calls: Array<{ url: string; authHeader: string | null; body: unknown }> = [];
    let counter = 0;
    let currentTtl = -1;

    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      const headers = new Headers(init?.headers);
      const commands = JSON.parse(String(init?.body ?? "[]")) as Array<Array<string | number>>;
      calls.push({
        url,
        authHeader: headers.get("authorization"),
        body: commands,
      });

      assert.ok(init?.signal, "Must attach AbortSignal.timeout to Upstash fetch");

      const results = commands.map((cmd) => {
        const op = String(cmd[0]).toUpperCase();
        if (op === "INCR") {
          counter += 1;
          return { result: counter };
        }
        if (op === "TTL") {
          return { result: currentTtl };
        }
        if (op === "EXPIRE") {
          currentTtl = Number(cmd[2]);
          return { result: 1 };
        }
        return { result: "OK" };
      });

      return new Response(JSON.stringify(results), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }) as typeof fetch;

    // 1st hit: INCR=1, TTL=-1 -> triggers conditional EXPIRE pipeline
    const hit1 = await evaluateDistributedRateLimit({
      bucketKey: "strict:192.168.1.5:/api/auth/login",
      limit: 2,
      windowSeconds: 60,
    });
    assert.equal(hit1.source, "redis");
    assert.equal(hit1.allowed, true);
    assert.equal(hit1.remaining, 1);
    assert.equal(hit1.resetSeconds, 60);
    assert.equal(calls.length, 2);
    assert.equal(calls[0].url, "https://chemverse-vn.upstash.io/pipeline");
    assert.equal(calls[0].authHeader, "Bearer secret-bearer-token-123");

    // 2nd hit: INCR=2, TTL=60 -> single pipeline round-trip
    currentTtl = 47;
    const hit2 = await evaluateDistributedRateLimit({
      bucketKey: "strict:192.168.1.5:/api/auth/login",
      limit: 2,
      windowSeconds: 60,
    });
    assert.equal(hit2.source, "redis");
    assert.equal(hit2.allowed, true);
    assert.equal(hit2.remaining, 0);
    assert.equal(hit2.resetSeconds, 47);
    assert.equal(calls.length, 3);

    // 3rd hit: INCR=3 > limit=2 -> blocked
    const hit3 = await evaluateDistributedRateLimit({
      bucketKey: "strict:192.168.1.5:/api/auth/login",
      limit: 2,
      windowSeconds: 60,
    });
    assert.equal(hit3.source, "redis");
    assert.equal(hit3.allowed, false);
    assert.equal(hit3.remaining, 0);
  });

  it("fails open to in-memory Map without throwing when Upstash fetch rejects or returns 500", async () => {
    process.env.UPSTASH_REDIS_REST_URL = "https://unreachable.upstash.io";
    process.env.UPSTASH_REDIS_REST_TOKEN = "token-xyz";

    globalThis.fetch = (async () => {
      throw new TypeError("Network timeout / ECONNREFUSED");
    }) as typeof fetch;

    const pipelineResult = await executeRedisPipeline([["PING"]]);
    assert.equal(pipelineResult, null);

    const decision1 = await evaluateDistributedRateLimit({
      bucketKey: "exam-submit:student-ip",
      limit: 2,
      windowSeconds: 60,
    });
    assert.equal(decision1.source, "memory");
    assert.equal(decision1.allowed, true);
    assert.equal(decision1.remaining, 1);

    // Also test HTTP 503 outage from Upstash
    globalThis.fetch = (async () => {
      return new Response("Service Unavailable", { status: 503 });
    }) as typeof fetch;

    const decision2 = await evaluateDistributedRateLimit({
      bucketKey: "exam-submit:student-ip",
      limit: 2,
      windowSeconds: 60,
    });
    assert.equal(decision2.source, "memory");
    assert.equal(decision2.allowed, true);
    assert.equal(decision2.remaining, 0);

    const decision3 = await evaluateDistributedRateLimit({
      bucketKey: "exam-submit:student-ip",
      limit: 2,
      windowSeconds: 60,
    });
    assert.equal(decision3.source, "memory");
    assert.equal(decision3.allowed, false);
  });

  it("integrates distributed rate limiting in Next.js middleware and returns RFC 9457 429 when exceeded", async () => {
    process.env.UPSTASH_REDIS_REST_URL = "https://chemverse-mw.upstash.io";
    process.env.UPSTASH_REDIS_REST_TOKEN = "mw-token";

    globalThis.fetch = (async () => {
      return new Response(
        JSON.stringify([{ result: 81 }, { result: 42 }]),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    }) as typeof fetch;

    const req = new NextRequest("https://chem-verse-vn.vercel.app/api/auth/login", {
      method: "POST",
      headers: {
        "x-forwarded-for": "113.161.72.15",
        "content-type": "application/json",
      },
      body: JSON.stringify({ email: "test@gmail.com", password: "123" }),
    });

    const res = await middleware(req);
    assert.equal(res.status, 429);
    assert.equal(res.headers.get("RateLimit-Limit"), "80");
    assert.equal(res.headers.get("RateLimit-Remaining"), "0");
    assert.equal(res.headers.get("RateLimit-Reset"), "42");
    assert.equal(res.headers.get("Retry-After"), "42");
    assert.equal(res.headers.get("Vary"), "Accept");

    const problem = await res.json();
    assert.equal(problem.status, 429);
    assert.equal(problem.code, "RATE_LIMIT_EXCEEDED");
    assert.equal(problem.instance, "/api/auth/login");
  });

  it("records and detects distributed session revocation across Lambdas while sparing exceptSessionId", async () => {
    process.env.UPSTASH_REDIS_REST_URL = "https://chemverse-revocation.upstash.io";
    process.env.UPSTASH_REDIS_REST_TOKEN = "revocation-token";

    // Simulate shared Upstash Redis key-value store across two separate Vercel Lambda instances
    const fakeUpstashKv = new Map<string, string>();

    globalThis.fetch = (async (_input: RequestInfo | URL, init?: RequestInit) => {
      const commands = JSON.parse(String(init?.body ?? "[]")) as Array<Array<string | number>>;
      const results = commands.map((cmd) => {
        const op = String(cmd[0]).toUpperCase();
        const key = String(cmd[1] ?? "");
        if (op === "SET") {
          fakeUpstashKv.set(key, String(cmd[2] ?? ""));
          return { result: "OK" };
        }
        if (op === "GET") {
          return { result: fakeUpstashKv.get(key) ?? null };
        }
        return { result: null };
      });

      return new Response(JSON.stringify(results), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }) as typeof fetch;

    // Lambda Instance B: User logs in on a new device (`session-new-B`), with NO local SSE listeners on Instance B
    let localOldRevoked: SessionRevokedPayload | null = null;
    let localNewRevoked = false;

    const unsubOld = subscribeToSessionGuard("student-101", "session-old-A", (p) => {
      localOldRevoked = p;
    });
    const unsubNew = subscribeToSessionGuard("student-101", "session-new-B", () => {
      localNewRevoked = true;
    });

    try {
      broadcastUserSessionRevocation(
        "student-101",
        sampleRevokePayload(),
        "session-new-B"
      );

      // 1. Synchronous single-instance SSE listener fires immediately (<50ms) for old session only
      assert.ok(localOldRevoked, "Old local SSE session must receive revocation immediately");
      assert.equal((localOldRevoked as SessionRevokedPayload).revokedSessionId, "session-old-A");
      assert.equal(localNewRevoked, false, "exceptSessionId must NOT be revoked locally");

      // Flush microtask queue so fire-and-forget Redis pipeline completes
      await new Promise((resolve) => setTimeout(resolve, 20));

      // Clear local fallback store to prove detection comes strictly from Upstash Redis (cross-Lambda)
      resetRedisFallbackStoresForTests();

      // 2. Lambda Instance A checks old session -> REVOKED!
      const crossLambdaOld = await checkDistributedSessionRevocation(
        "student-101",
        "session-old-A"
      );
      assert.ok(crossLambdaOld, "Older session on another Lambda must be detected as revoked");
      assert.equal(crossLambdaOld.reason, "REVOKED_BY_NEW_DEVICE");
      assert.equal(crossLambdaOld.revokedSessionId, "session-old-A");
      assert.equal(crossLambdaOld.ipAddress, "203.113.10.20");

      // 3. Lambda Instance B checks newly logged-in `exceptSessionId` -> NOT REVOKED!
      const crossLambdaNew = await checkDistributedSessionRevocation(
        "student-101",
        "session-new-B"
      );
      assert.equal(
        crossLambdaNew,
        null,
        "Active exceptSessionId ('session-new-B') must NOT be flagged as revoked"
      );

      // 4. Global password reset revocation (no exceptSessionId) revokes EVERY session
      await recordDistributedSessionRevocation(
        "student-101",
        sampleRevokePayload({ reason: "PASSWORD_RESET_GLOBAL_LOGOUT" }),
        600
      );
      resetRedisFallbackStoresForTests();

      const afterReset = await checkDistributedSessionRevocation(
        "student-101",
        "session-new-B"
      );
      assert.ok(afterReset, "Global logout without exceptSessionId must revoke session-new-B");
      assert.equal(afterReset.reason, "PASSWORD_RESET_GLOBAL_LOGOUT");
      assert.equal(afterReset.revokedSessionId, "session-new-B");
    } finally {
      unsubOld();
      unsubNew();
    }
  });
});
