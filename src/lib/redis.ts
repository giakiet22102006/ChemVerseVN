/**
 * CHEMVERSE VN — SERVERLESS / EDGE DISTRIBUTED REDIS PRIMITIVES (UPSTASH REST)
 * - Zero external npm dependencies: uses Web-standard `fetch` + `AbortSignal.timeout(2500)`
 *   so it runs identically in Next.js Edge Middleware and Node.js Serverless Functions.
 * - Fail-open architecture: if `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN`
 *   are unset or Upstash is unreachable, seamlessly falls back to bounded in-memory Maps
 *   so live school exams never crash.
 */

import type { SessionRevokedPayload } from "./session-events";
import { logStructuredEvent } from "./observability";

const REDIS_TIMEOUT_MS = 2500;
const MAX_MEMORY_RATE_LIMIT_BUCKETS = 2000;
const MAX_MEMORY_REVOCATION_ENTRIES = 1000;
const DEFAULT_REVOCATION_TTL_SECONDS = 900; // 15 minutes cross-Lambda revocation window

export interface UpstashPipelineItem<T = unknown> {
  result?: T;
  error?: string;
}

export interface RateLimitParams {
  bucketKey: string;
  limit: number;
  windowSeconds: number;
}

export interface RateLimitDecision {
  allowed: boolean;
  limit: number;
  remaining: number;
  resetSeconds: number;
  source: "redis" | "memory";
}

interface MemoryRateLimitBucket {
  count: number;
  resetAt: number;
}

interface StoredRevocationRecord {
  payload: SessionRevokedPayload;
  exceptSessionId?: string;
  revokedSessionId?: string;
  recordedAt: number;
}

interface MemoryRevocationEntry {
  record: StoredRevocationRecord;
  expiresAt: number;
}

const globalForChemVerseRedis = globalThis as unknown as {
  __chemverseRateLimitStore?: Map<string, MemoryRateLimitBucket>;
  __chemverseRevocationStore?: Map<string, MemoryRevocationEntry>;
};

function getMemoryRateLimitStore(): Map<string, MemoryRateLimitBucket> {
  if (!globalForChemVerseRedis.__chemverseRateLimitStore) {
    globalForChemVerseRedis.__chemverseRateLimitStore = new Map();
  }
  return globalForChemVerseRedis.__chemverseRateLimitStore;
}

function getMemoryRevocationStore(): Map<string, MemoryRevocationEntry> {
  if (!globalForChemVerseRedis.__chemverseRevocationStore) {
    globalForChemVerseRedis.__chemverseRevocationStore = new Map();
  }
  return globalForChemVerseRedis.__chemverseRevocationStore;
}

function getRedisConfig(): { url: string; token: string } | null {
  const rawUrl =
    process.env.UPSTASH_REDIS_REST_URL?.trim() ||
    process.env.KV_REST_API_URL?.trim();
  const token =
    process.env.UPSTASH_REDIS_REST_TOKEN?.trim() ||
    process.env.KV_REST_API_TOKEN?.trim();
  if (!rawUrl || !token) {
    return null;
  }
  const url = rawUrl.replace(/\/+$/, "");
  if (!url.startsWith("http://") && !url.startsWith("https://")) {
    return null;
  }
  return { url, token };
}

/**
 * Returns `true` when valid Upstash Redis REST credentials are present in `process.env`.
 */
export function isRedisConfigured(): boolean {
  return getRedisConfig() !== null;
}

/**
 * Executes an Upstash Redis REST `/pipeline` request with a strict 2500ms timeout.
 * Never throws: returns `null` if unconfigured, timed out, HTTP non-2xx, or malformed.
 */
export async function executeRedisPipeline(
  commands: Array<Array<string | number>>
): Promise<UpstashPipelineItem[] | null> {
  const config = getRedisConfig();
  if (!config || commands.length === 0) {
    return null;
  }

  try {
    const res = await fetch(`${config.url}/pipeline`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${config.token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(commands),
      cache: "no-store",
      signal: AbortSignal.timeout(REDIS_TIMEOUT_MS),
    });

    if (!res.ok) {
      return null;
    }

    const data: unknown = await res.json();
    if (!Array.isArray(data)) {
      return null;
    }

    const items = data as UpstashPipelineItem[];
    if (items.some((item) => typeof item !== "object" || item === null || Boolean(item.error))) {
      return null;
    }

    return items;
  } catch (err) {
    logStructuredEvent("warn", "redis_pipeline_request_failed", {
      commandCount: commands.length,
      error: err instanceof Error ? err.message : String(err),
    });
    return null;
  }
}

function evaluateMemoryRateLimit(params: RateLimitParams): RateLimitDecision {
  const { bucketKey, limit } = params;
  const windowSeconds = Math.max(1, Math.floor(params.windowSeconds));
  const windowMs = windowSeconds * 1000;
  const now = Date.now();
  const store = getMemoryRateLimitStore();

  // Keep memory strictly bounded against spoofed-IP churn when Redis is offline:
  // 1) sweep expired buckets, 2) evict oldest FIFO keys if still at capacity.
  if (store.size >= MAX_MEMORY_RATE_LIMIT_BUCKETS && !store.has(bucketKey)) {
    for (const [key, bucket] of store.entries()) {
      if (bucket.resetAt <= now) {
        store.delete(key);
      }
    }
    while (store.size >= MAX_MEMORY_RATE_LIMIT_BUCKETS) {
      const oldestKey = store.keys().next().value;
      if (oldestKey === undefined) break;
      store.delete(oldestKey);
    }
  }

  let bucket = store.get(bucketKey);
  if (!bucket || bucket.resetAt <= now) {
    bucket = { count: 0, resetAt: now + windowMs };
  }

  bucket.count += 1;
  store.set(bucketKey, bucket);

  const remaining = Math.max(0, limit - bucket.count);
  const resetSeconds = Math.max(1, Math.ceil((bucket.resetAt - now) / 1000));

  return {
    allowed: bucket.count <= limit,
    limit,
    remaining,
    resetSeconds,
    source: "memory",
  };
}

/**
 * Distributed fixed/TTL rate limiter backed by Upstash Redis REST pipeline (`INCR` + `TTL` + conditional `EXPIRE`).
 * Automatically falls back to a bounded in-memory `Map` when Redis is unset or unreachable.
 */
export async function evaluateDistributedRateLimit(
  params: RateLimitParams
): Promise<RateLimitDecision> {
  const windowSeconds = Math.max(1, Math.floor(params.windowSeconds));
  const limit = Math.max(1, Math.floor(params.limit));

  if (isRedisConfigured()) {
    const redisKey = `chemverse:ratelimit:${params.bucketKey}`;
    const pipelineRes = await executeRedisPipeline([
      ["INCR", redisKey],
      ["TTL", redisKey],
    ]);

    if (pipelineRes && pipelineRes.length >= 1) {
      const count = Number(pipelineRes[0]?.result);
      const ttl = pipelineRes.length >= 2 ? Number(pipelineRes[1]?.result) : -1;

      if (Number.isFinite(count) && count >= 1) {
        let resetSeconds = windowSeconds;
        if (count === 1 || !Number.isFinite(ttl) || ttl <= 0) {
          await executeRedisPipeline([["EXPIRE", redisKey, windowSeconds]]);
          resetSeconds = windowSeconds;
        } else {
          resetSeconds = Math.max(1, Math.ceil(ttl));
        }

        return {
          allowed: count <= limit,
          limit,
          remaining: Math.max(0, limit - count),
          resetSeconds,
          source: "redis",
        };
      }
    }
  }

  return evaluateMemoryRateLimit({
    bucketKey: params.bucketKey,
    limit,
    windowSeconds,
  });
}

function putMemoryRevocation(key: string, record: StoredRevocationRecord, ttlSeconds: number): void {
  const now = Date.now();
  const store = getMemoryRevocationStore();

  if (store.size >= MAX_MEMORY_REVOCATION_ENTRIES && !store.has(key)) {
    for (const [k, entry] of store.entries()) {
      if (entry.expiresAt <= now) {
        store.delete(k);
      }
    }
    while (store.size >= MAX_MEMORY_REVOCATION_ENTRIES) {
      const oldestKey = store.keys().next().value;
      if (oldestKey === undefined) break;
      store.delete(oldestKey);
    }
  }

  store.set(key, {
    record,
    expiresAt: now + ttlSeconds * 1000,
  });
}

function getMemoryRevocation(key: string): StoredRevocationRecord | null {
  const store = getMemoryRevocationStore();
  const entry = store.get(key);
  if (!entry) return null;
  if (entry.expiresAt <= Date.now()) {
    store.delete(key);
    return null;
  }
  return entry.record;
}

function parseStoredRevocation(raw: unknown): StoredRevocationRecord | null {
  if (!raw || typeof raw !== "string") {
    return null;
  }
  try {
    const parsed = JSON.parse(raw) as Partial<StoredRevocationRecord> & Partial<SessionRevokedPayload>;
    if (!parsed || typeof parsed !== "object") {
      return null;
    }

    if (parsed.payload && typeof parsed.payload === "object") {
      return {
        payload: parsed.payload,
        exceptSessionId: parsed.exceptSessionId ?? parsed.payload.exceptSessionId,
        revokedSessionId: parsed.revokedSessionId ?? parsed.payload.revokedSessionId,
        recordedAt: typeof parsed.recordedAt === "number" ? parsed.recordedAt : Date.now(),
      };
    }

    if (typeof parsed.userId === "string" && typeof parsed.reason === "string") {
      const directPayload = parsed as SessionRevokedPayload;
      return {
        payload: directPayload,
        exceptSessionId: directPayload.exceptSessionId,
        revokedSessionId: directPayload.revokedSessionId,
        recordedAt: Date.now(),
      };
    }

    return null;
  } catch (err) {
    logStructuredEvent("warn", "redis_revocation_parse_failed", {
      error: err instanceof Error ? err.message : String(err),
    });
    return null;
  }
}

function matchRevocationForSession(
  record: StoredRevocationRecord | null,
  sessionId: string
): SessionRevokedPayload | null {
  if (!record) return null;

  // Never revoke the newly authenticated session that triggered concurrent-login kickout
  if (record.exceptSessionId && record.exceptSessionId === sessionId) {
    return null;
  }

  // If this record targeted a single specific sessionId, ignore other sessions
  if (record.revokedSessionId && record.revokedSessionId !== sessionId) {
    return null;
  }

  return {
    ...record.payload,
    revokedSessionId: sessionId,
  };
}

/**
 * Records a session revocation event in Upstash Redis (plus bounded local fallback)
 * so concurrent Serverless / Lambda instances serving SSE can kick out older devices within seconds.
 */
export async function recordDistributedSessionRevocation(
  userId: string,
  payload: SessionRevokedPayload,
  ttlSeconds: number = DEFAULT_REVOCATION_TTL_SECONDS
): Promise<boolean> {
  if (!userId) return false;

  const ttl = Math.max(1, Math.floor(ttlSeconds));
  const exceptSessionId = payload.exceptSessionId;
  const targetSessionId = payload.revokedSessionId;

  const record: StoredRevocationRecord = {
    payload,
    exceptSessionId,
    revokedSessionId: targetSessionId,
    recordedAt: Date.now(),
  };

  const specificOrAllKey = `chemverse:revoked:${userId}:${targetSessionId || "all"}`;
  const userLatestKey = `chemverse:user-revocation:${userId}`;

  putMemoryRevocation(specificOrAllKey, record, ttl);
  if (!targetSessionId) {
    putMemoryRevocation(userLatestKey, record, ttl);
  }

  if (!isRedisConfigured()) {
    return false;
  }

  const serialized = JSON.stringify(record);
  const commands: Array<Array<string | number>> = targetSessionId
    ? [["SET", specificOrAllKey, serialized, "EX", ttl]]
    : [
        ["SET", userLatestKey, serialized, "EX", ttl],
        ["SET", specificOrAllKey, serialized, "EX", ttl],
      ];

  const res = await executeRedisPipeline(commands);
  return res !== null;
}

/**
 * Checks whether `(userId, sessionId)` has been revoked by a newer login, password reset,
 * emergency lock, or admin action across distributed Serverless instances.
 */
export async function checkDistributedSessionRevocation(
  userId: string,
  sessionId: string
): Promise<SessionRevokedPayload | null> {
  if (!userId || !sessionId) {
    return null;
  }

  const specificKey = `chemverse:revoked:${userId}:${sessionId}`;
  const userLatestKey = `chemverse:user-revocation:${userId}`;
  const allKey = `chemverse:revoked:${userId}:all`;

  if (isRedisConfigured()) {
    const res = await executeRedisPipeline([
      ["GET", specificKey],
      ["GET", userLatestKey],
      ["GET", allKey],
    ]);

    if (res && res.length >= 3) {
      const specificMatch = matchRevocationForSession(
        parseStoredRevocation(res[0]?.result),
        sessionId
      );
      if (specificMatch) return specificMatch;

      const latestMatch = matchRevocationForSession(
        parseStoredRevocation(res[1]?.result),
        sessionId
      );
      if (latestMatch) return latestMatch;

      const allMatch = matchRevocationForSession(
        parseStoredRevocation(res[2]?.result),
        sessionId
      );
      if (allMatch) return allMatch;

      return null;
    }
  }

  return (
    matchRevocationForSession(getMemoryRevocation(specificKey), sessionId) ??
    matchRevocationForSession(getMemoryRevocation(userLatestKey), sessionId) ??
    matchRevocationForSession(getMemoryRevocation(allKey), sessionId)
  );
}

/**
 * Clears in-memory fallback stores (for isolated deterministic unit tests).
 */
export function resetRedisFallbackStoresForTests(): void {
  getMemoryRateLimitStore().clear();
  getMemoryRevocationStore().clear();
}
