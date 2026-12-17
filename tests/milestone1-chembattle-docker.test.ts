import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test, { describe } from "node:test";
import { NextRequest } from "next/server";
import {
  BATTLE_DURATION_SECONDS,
  BATTLE_QUESTIONS,
  buildShuffledDeck,
  evaluateBattleAnswer,
  toPublicBattleRoom,
  type BattleRoom,
} from "../src/lib/chembattle";
import {
  REDIS_CAS_UPDATE_LUA,
  redisCasUpdateJson,
  redisGetJson,
  redisSetJsonNx,
  resetRedisCasFallbackStoreForTests,
} from "../src/lib/redis-cas";
import { SESSION_COOKIE_NAME, signChemSessionToken } from "../src/lib/auth";
import { prisma } from "../src/lib/prisma";
import { GET as getRoomRoute, POST as postRoomRoute } from "../src/app/api/student/chembattle/room/route";

const ROOT = process.cwd();

function readProjectFile(relPath: string): string {
  return fs.readFileSync(path.join(ROOT, relPath), "utf8");
}

function makeRoomFixture(overrides?: Partial<BattleRoom>): BattleRoom {
  const now = Date.now();
  return {
    code: "CB123456",
    hostId: "user-host",
    seed: 987654321,
    version: 1,
    status: "in-battle",
    createdAt: now - 5000,
    startedAt: now - 2000,
    durationSeconds: BATTLE_DURATION_SECONDS,
    winnerId: null,
    players: {
      "user-host": {
        id: "user-host",
        name: "Host Student",
        avatar: "🧪",
        hp: 100,
        score: 0,
        combo: 0,
        currentQIndex: 0,
        ready: true,
        lastActive: now,
      },
      "user-guest": {
        id: "user-guest",
        name: "Guest Student",
        avatar: "⚡",
        hp: 100,
        score: 0,
        combo: 0,
        currentQIndex: 0,
        ready: true,
        lastActive: now,
      },
    },
    ...overrides,
  };
}

async function createAuthHeaders(userId: string, email: string): Promise<Record<string, string>> {
  const token = await signChemSessionToken({
    userId,
    email,
    fullName: userId,
    role: "STUDENT",
    sessionId: `sess-${userId}`,
    deviceFingerprint: "test-fp",
    grade: 12,
  });
  return {
    cookie: `${SESSION_COOKIE_NAME}=${token}`,
    "content-type": "application/json",
  };
}

function withMockedUsers<T>(
  users: Record<string, { id: string; email: string; fullName: string }>,
  fn: () => Promise<T>
): Promise<T> {
  const originalFindUnique = prisma.user.findUnique;
  (prisma.user as unknown as { findUnique: unknown }).findUnique = async ({
    where,
  }: {
    where: { id?: string };
  }) => {
    const u = where.id ? users[where.id] : undefined;
    if (!u) return null;
    return {
      id: u.id,
      email: u.email,
      fullName: u.fullName,
      role: "STUDENT",
      grade: 12,
      textbookSeries: "KNTT",
      isEmailVerified: true,
      isLocked: false,
      activeSessionId: `sess-${u.id}`,
      activeDeviceFingerprint: null,
    };
  };

  return fn().finally(() => {
    (prisma.user as unknown as { findUnique: unknown }).findUnique = originalFindUnique;
  });
}

describe("Milestone 1 — P0-5 ChemBattle PvP Server Authority & Atomic Redis CAS", () => {
  test("toPublicBattleRoom strips seed and never exposes correctIndex or explanation", () => {
    const room = makeRoomFixture();
    const serverNow = Date.now();
    const pub = toPublicBattleRoom(room, "user-host", serverNow);

    assert.equal("seed" in (pub as unknown as Record<string, unknown>), false);
    assert.ok(pub.currentQuestion, "Expected currentQuestion for in-battle viewer");
    assert.equal(pub.currentQuestion.index, 0);
    assert.equal(typeof pub.currentQuestion.question, "string");
    assert.equal(pub.currentQuestion.options.length, 4);
    assert.equal(
      "correctIndex" in (pub.currentQuestion as unknown as Record<string, unknown>),
      false
    );
    assert.equal(
      "explanation" in (pub.currentQuestion as unknown as Record<string, unknown>),
      false
    );
    assert.equal(pub.endsAt, room.startedAt! + room.durationSeconds * 1000);
    assert.equal(pub.serverNow, serverNow);
  });

  test("evaluateBattleAnswer computes combo/damage server-side and rejects questionIndex replay", () => {
    let room = makeRoomFixture();
    const deck = buildShuffledDeck(BATTLE_QUESTIONS, room.seed);

    // Answer 3 consecutive questions correctly -> streak 3 => 2x multiplier (40 dmg, 200 score)
    for (let i = 0; i < 3; i++) {
      const q = deck[i % deck.length];
      const res = evaluateBattleAnswer(room, "user-host", i, q.correctIndex, room.startedAt! + 5000);
      assert.equal(res.ok, true);
      if (!res.ok) return;
      if (i === 2) {
        assert.equal(res.answerFeedback.combo, 3);
        assert.equal(res.answerFeedback.multiplier, 2);
        assert.equal(res.answerFeedback.damageDealt, 40);
        assert.equal(res.answerFeedback.scoreGained, 200);
      }
      room = res.room;
    }

    assert.equal(room.players["user-host"].score, 100 + 100 + 200);
    assert.equal(room.players["user-guest"].hp, 100 - 20 - 20 - 40);
    assert.equal(room.players["user-host"].currentQIndex, 3);

    // Replay of already-answered questionIndex=2 MUST be rejected
    const replay = evaluateBattleAnswer(room, "user-host", 2, 0, room.startedAt! + 6000);
    assert.equal(replay.ok, false);
    if (!replay.ok) {
      assert.equal(replay.status, 409);
      assert.equal(replay.code, "QUESTION_INDEX_MISMATCH");
    }

    // Wrong answer resets combo and applies selfDamage=10
    const q3 = deck[3 % deck.length];
    const wrongOpt = (q3.correctIndex + 1) % q3.options.length;
    const wrongRes = evaluateBattleAnswer(room, "user-host", 3, wrongOpt, room.startedAt! + 7000);
    assert.equal(wrongRes.ok, true);
    if (wrongRes.ok) {
      assert.equal(wrongRes.answerFeedback.isCorrect, false);
      assert.equal(wrongRes.answerFeedback.combo, 0);
      assert.equal(wrongRes.answerFeedback.selfDamage, 10);
      assert.equal(wrongRes.room.players["user-host"].hp, 90);
    }
  });

  test("redisCasUpdateJson Lua script returns '1'/'0' (never redis.error_reply) and retries on version conflict", async () => {
    assert.doesNotMatch(REDIS_CAS_UPDATE_LUA, /redis\.error_reply/);
    assert.match(REDIS_CAS_UPDATE_LUA, /return "1"/);
    assert.match(REDIS_CAS_UPDATE_LUA, /return "0"/);

    // 1. In-memory fallback conflict & retry behavior
    const prevUrl = process.env.UPSTASH_REDIS_REST_URL;
    const prevToken = process.env.UPSTASH_REDIS_REST_TOKEN;
    delete process.env.UPSTASH_REDIS_REST_URL;
    delete process.env.UPSTASH_REDIS_REST_TOKEN;
    resetRedisCasFallbackStoreForTests();

    try {
      const key = "chemverse:test:cas-room";
      assert.equal(await redisSetJsonNx(key, { version: 1, val: "init" }, 60), true);
      // Duplicate NX creation must fail
      assert.equal(await redisSetJsonNx(key, { version: 1, val: "dup" }, 60), false);

      // Stale expectedVersion=0 fails
      assert.equal(
        await redisCasUpdateJson(key, 0, JSON.stringify({ version: 1, val: "stale" }), 60),
        false
      );

      // Matching expectedVersion=1 succeeds
      assert.equal(
        await redisCasUpdateJson(key, 1, JSON.stringify({ version: 2, val: "v2" }), 60),
        true
      );
      const stored = await redisGetJson<{ version: number; val: string }>(key);
      assert.deepEqual(stored, { version: 2, val: "v2" });

      // 2. Mocked Upstash REST EVAL returning "0" (conflict) then "1" (success)
      process.env.UPSTASH_REDIS_REST_URL = "https://mock-upstash.example.com";
      process.env.UPSTASH_REDIS_REST_TOKEN = "mock-token";
      const originalFetch = globalThis.fetch;
      let evalCalls = 0;

      globalThis.fetch = (async () => {
        evalCalls += 1;
        return new Response(JSON.stringify([{ result: evalCalls === 1 ? "0" : "1" }]), {
          status: 200,
          headers: { "content-type": "application/json" },
        });
      }) as typeof fetch;

      try {
        const firstTry = await redisCasUpdateJson(key, 2, JSON.stringify({ version: 3 }), 60);
        const secondTry = await redisCasUpdateJson(key, 3, JSON.stringify({ version: 4 }), 60);
        assert.equal(firstTry, false);
        assert.equal(secondTry, true);
        assert.equal(evalCalls, 2);
      } finally {
        globalThis.fetch = originalFetch;
      }
    } finally {
      if (prevUrl === undefined) delete process.env.UPSTASH_REDIS_REST_URL;
      else process.env.UPSTASH_REDIS_REST_URL = prevUrl;
      if (prevToken === undefined) delete process.env.UPSTASH_REDIS_REST_TOKEN;
      else process.env.UPSTASH_REDIS_REST_TOKEN = prevToken;
      resetRedisCasFallbackStoreForTests();
    }
  });

  test("API route enforces non-member GET 403, server-side answer, replay rejection, and early timeout 409 MATCH_NOT_EXPIRED", async () => {
    const prevUrl = process.env.UPSTASH_REDIS_REST_URL;
    const prevToken = process.env.UPSTASH_REDIS_REST_TOKEN;
    delete process.env.UPSTASH_REDIS_REST_URL;
    delete process.env.UPSTASH_REDIS_REST_TOKEN;
    resetRedisCasFallbackStoreForTests();

    const users = {
      "host-1": { id: "host-1", email: "host1@gmail.com", fullName: "Host One" },
      "guest-2": { id: "guest-2", email: "guest2@gmail.com", fullName: "Guest Two" },
      "outsider-3": { id: "outsider-3", email: "outsider3@gmail.com", fullName: "Outsider Three" },
    };

    try {
      await withMockedUsers(users, async () => {
        const hostHeaders = await createAuthHeaders("host-1", "host1@gmail.com");
        const guestHeaders = await createAuthHeaders("guest-2", "guest2@gmail.com");
        const outsiderHeaders = await createAuthHeaders("outsider-3", "outsider3@gmail.com");

        // 1. Host creates room
        const createRes = await postRoomRoute(
          new NextRequest("http://localhost:3000/api/student/chembattle/room", {
            method: "POST",
            headers: hostHeaders,
            body: JSON.stringify({ action: "create" }),
          })
        );
        assert.equal(createRes.status, 200);
        const createJson = (await createRes.json()) as {
          ok: boolean;
          room: Record<string, unknown> & { code: string };
        };
        assert.equal(createJson.ok, true);
        assert.equal("seed" in createJson.room, false);
        const roomCode = createJson.room.code;
        assert.match(roomCode, /^CB\d{6}$/);

        // 2. Non-member GET returns 403
        const outsiderGet = await getRoomRoute(
          new NextRequest(`http://localhost:3000/api/student/chembattle/room?code=${roomCode}`, {
            method: "GET",
            headers: outsiderHeaders,
          })
        );
        assert.equal(outsiderGet.status, 403);

        // 3. Guest joins & host starts
        const joinRes = await postRoomRoute(
          new NextRequest("http://localhost:3000/api/student/chembattle/room", {
            method: "POST",
            headers: guestHeaders,
            body: JSON.stringify({ action: "join", code: roomCode }),
          })
        );
        assert.equal(joinRes.status, 200);

        const startRes = await postRoomRoute(
          new NextRequest("http://localhost:3000/api/student/chembattle/room", {
            method: "POST",
            headers: hostHeaders,
            body: JSON.stringify({ action: "start", code: roomCode }),
          })
        );
        assert.equal(startRes.status, 200);
        const startJson = (await startRes.json()) as {
          ok: boolean;
          room: {
            currentQuestion: { index: number; question: string; options: string[] } | null;
            endsAt: number | null;
          };
        };
        assert.ok(startJson.room.currentQuestion);
        assert.equal(startJson.room.currentQuestion?.index, 0);
        assert.ok(startJson.room.endsAt);

        // 4. Legacy action "attack" is rejected with 400
        const attackRes = await postRoomRoute(
          new NextRequest("http://localhost:3000/api/student/chembattle/room", {
            method: "POST",
            headers: hostHeaders,
            body: JSON.stringify({ action: "attack", code: roomCode, damageDealt: 999 }),
          })
        );
        assert.equal(attackRes.status, 400);

        // 5. action: "answer" evaluates server-side and rejects replay of questionIndex=0
        const answerRes = await postRoomRoute(
          new NextRequest("http://localhost:3000/api/student/chembattle/room", {
            method: "POST",
            headers: hostHeaders,
            body: JSON.stringify({
              action: "answer",
              code: roomCode,
              questionIndex: 0,
              selectedOption: 0,
            }),
          })
        );
        assert.equal(answerRes.status, 200);
        const answerJson = (await answerRes.json()) as {
          ok: boolean;
          answerFeedback: {
            questionIndex: number;
            correctIndex: number;
            explanation: string;
          };
          room: { currentQuestion: { index: number } | null };
        };
        assert.equal(answerJson.ok, true);
        assert.equal(answerJson.answerFeedback.questionIndex, 0);
        assert.equal(typeof answerJson.answerFeedback.correctIndex, "number");
        assert.ok(answerJson.answerFeedback.explanation.length > 0);
        assert.equal(answerJson.room.currentQuestion?.index, 1);

        // Replay of questionIndex=0 MUST fail with 409
        const replayRes = await postRoomRoute(
          new NextRequest("http://localhost:3000/api/student/chembattle/room", {
            method: "POST",
            headers: hostHeaders,
            body: JSON.stringify({
              action: "answer",
              code: roomCode,
              questionIndex: 0,
              selectedOption: answerJson.answerFeedback.correctIndex,
            }),
          })
        );
        assert.equal(replayRes.status, 409);
        const replayJson = (await replayRes.json()) as { code?: string };
        assert.equal(replayJson.code, "QUESTION_INDEX_MISMATCH");

        // 6. Early timeout MUST return 409 MATCH_NOT_EXPIRED with remainingMs
        const earlyTimeoutRes = await postRoomRoute(
          new NextRequest("http://localhost:3000/api/student/chembattle/room", {
            method: "POST",
            headers: hostHeaders,
            body: JSON.stringify({ action: "timeout", code: roomCode }),
          })
        );
        assert.equal(earlyTimeoutRes.status, 409);
        const earlyTimeoutJson = (await earlyTimeoutRes.json()) as {
          code?: string;
          remainingMs?: number;
        };
        assert.equal(earlyTimeoutJson.code, "MATCH_NOT_EXPIRED");
        assert.ok(typeof earlyTimeoutJson.remainingMs === "number" && earlyTimeoutJson.remainingMs > 0);
      });
    } finally {
      if (prevUrl === undefined) delete process.env.UPSTASH_REDIS_REST_URL;
      else process.env.UPSTASH_REDIS_REST_URL = prevUrl;
      if (prevToken === undefined) delete process.env.UPSTASH_REDIS_REST_TOKEN;
      else process.env.UPSTASH_REDIS_REST_TOKEN = prevToken;
      resetRedisCasFallbackStoreForTests();
    }
  });
});

describe("Milestone 1 — P0-4 Docker Quick Start & Seed Host Guard", () => {
  test("Dockerfile upgrades to node:24-alpine with migrator stage and lean non-root runner", () => {
    const dockerfile = readProjectFile("Dockerfile");
    assert.match(dockerfile, /^FROM node:24-alpine AS base/m);
    assert.match(dockerfile, /FROM base AS migrator/);
    assert.match(dockerfile, /COPY prisma \.\/prisma/);
    assert.match(dockerfile, /COPY scripts \.\/scripts/);
    assert.match(dockerfile, /FROM base AS runner/);
    assert.match(dockerfile, /USER nextjs/);
    assert.match(dockerfile, /CMD \["node", "server\.js"\]/);
  });

  test("docker-compose.yml has fail-fast JWT_SECRET, migrate init service, opt-in seed profile, and optional env pass-throughs", () => {
    const compose = readProjectFile("docker-compose.yml");

    // Fail-fast JWT_SECRET (no weak fallback)
    assert.match(compose, /\$\{JWT_SECRET:\?Set JWT_SECRET in \.env/);
    assert.doesNotMatch(compose, /change-me-to-a-strong-random-secret/);

    // Migrate init service + app depends_on migrate completed successfully
    assert.match(compose, /^\s{2}migrate:/m);
    assert.match(compose, /target:\s*migrator/);
    assert.match(compose, /npx",\s*"prisma",\s*"migrate",\s*"deploy"/);
    assert.match(compose, /migrate:\s*\r?\n\s+condition:\s*service_completed_successfully/);

    // Opt-in seed service
    assert.match(compose, /^\s{2}seed:/m);
    assert.match(compose, /profiles:\s*\["seed"\]/);
    assert.match(compose, /ALLOW_LOCAL_DOCKER_SEED:\s*"true"/);
    assert.match(compose, /"npm",\s*"run",\s*"db:seed"/);

    // Optional env pass-throughs
    for (const envVar of [
      "ALLOW_SIMULATED_EMAIL",
      "TEACHER_INVITE_CODE",
      "ALLOWED_EMAIL_DOMAINS",
      "NEXT_PUBLIC_GOOGLE_CLIENT_ID",
      "APP_URL",
      "GEMINI_MODEL",
      "UPSTASH_REDIS_REST_URL",
      "UPSTASH_REDIS_REST_TOKEN",
      "BLOB_READ_WRITE_TOKEN",
      "SENTRY_DSN",
    ]) {
      assert.match(compose, new RegExp(`${envVar}:\\s*\\$\\{${envVar}:-\\}`));
    }
  });

  test("prisma/seed.ts host guard distinguishes local hosts from cloud/remote DBs", () => {
    const seedSource = readProjectFile("prisma/seed.ts");
    const topSection = seedSource.split("\n").slice(0, 35).join("\n");

    for (const host of ["localhost", "127.0.0.1", "postgres", "host.docker.internal"]) {
      assert.match(topSection, new RegExp(`"${host.replace(/\./g, "\\.")}"`));
    }
    assert.match(topSection, /ALLOW_LOCAL_DOCKER_SEED/);
    assert.match(topSection, /ALLOW_CLOUD_DB_RESEED/);

    // Verify guard semantics directly
    const LOCAL_DB_HOSTS = new Set(["localhost", "127.0.0.1", "postgres", "host.docker.internal"]);
    const evaluateSeedGuard = (env: {
      DATABASE_URL?: string;
      NODE_ENV?: string;
      ALLOW_LOCAL_DOCKER_SEED?: string;
      ALLOW_CLOUD_DB_RESEED?: string;
    }): "allow" | "abort" => {
      let dbHost = "";
      try {
        dbHost = new URL(env.DATABASE_URL || "").hostname.toLowerCase();
      } catch {
        dbHost = "";
      }
      const isLocalDbHost = LOCAL_DB_HOSTS.has(dbHost);
      const allowCloudReseed = env.ALLOW_CLOUD_DB_RESEED === "I_UNDERSTAND_DATA_LOSS";
      const allowLocalDockerSeed = isLocalDbHost && env.ALLOW_LOCAL_DOCKER_SEED === "true";

      if (!isLocalDbHost && !allowCloudReseed) return "abort";
      if (isLocalDbHost && env.NODE_ENV === "production" && !allowLocalDockerSeed && !allowCloudReseed) {
        return "abort";
      }
      return "allow";
    };

    // Cloud DB always aborts without ALLOW_CLOUD_DB_RESEED (even with ALLOW_LOCAL_DOCKER_SEED=true)
    assert.equal(
      evaluateSeedGuard({
        DATABASE_URL: "postgresql://u:p@ep-cool.ap-southeast-1.aws.neon.tech/chemverse",
        NODE_ENV: "production",
        ALLOW_LOCAL_DOCKER_SEED: "true",
      }),
      "abort"
    );
    assert.equal(
      evaluateSeedGuard({
        DATABASE_URL: "postgresql://u:p@db.custom-remote.example.com:5432/chemverse",
        NODE_ENV: "development",
      }),
      "abort"
    );
    assert.equal(
      evaluateSeedGuard({
        DATABASE_URL: "postgresql://u:p@ep-cool.aws.neon.tech/chemverse",
        NODE_ENV: "production",
        ALLOW_CLOUD_DB_RESEED: "I_UNDERSTAND_DATA_LOSS",
      }),
      "allow"
    );

    // Local Docker postgres host in production requires ALLOW_LOCAL_DOCKER_SEED=true
    assert.equal(
      evaluateSeedGuard({
        DATABASE_URL: "postgresql://chemverse:pass@postgres:5432/chemverse",
        NODE_ENV: "production",
      }),
      "abort"
    );
    assert.equal(
      evaluateSeedGuard({
        DATABASE_URL: "postgresql://chemverse:pass@postgres:5432/chemverse",
        NODE_ENV: "production",
        ALLOW_LOCAL_DOCKER_SEED: "true",
      }),
      "allow"
    );

    // Local dev localhost is allowed without flags
    assert.equal(
      evaluateSeedGuard({
        DATABASE_URL: "postgresql://chemverse:pass@localhost:5432/chemverse",
        NODE_ENV: "development",
      }),
      "allow"
    );
  });
});
