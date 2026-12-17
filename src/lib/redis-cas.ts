/**
 * CHEMVERSE VN — ATOMIC REDIS JSON CAS PRIMITIVES
 * - Built on top of `executeRedisPipeline` & `isRedisConfigured` from `./redis`.
 * - Uses Redis `SET ... NX EX` for atomic key creation and Lua `EVAL` for
 *   optimistic concurrency control (compare-and-swap on JSON `.version`).
 * - CRITICAL: Lua script strictly returns `"1"` (updated) or `"0"` (conflict/missing)
 *   and NEVER `redis.error_reply`, because `executeRedisPipeline` returns `null`
 *   whenever any pipeline item carries an `.error` field.
 * - Falls back cleanly to a bounded in-memory Map when Upstash Redis is unconfigured.
 */

import { executeRedisPipeline, isRedisConfigured } from "./redis";

const MAX_MEMORY_CAS_ENTRIES = 1000;

interface MemoryCasEntry {
  raw: string;
  expiresAt: number;
}

const globalForCas = globalThis as unknown as {
  __chemverseRedisCasStore?: Map<string, MemoryCasEntry>;
};

function getMemoryCasStore(): Map<string, MemoryCasEntry> {
  if (!globalForCas.__chemverseRedisCasStore) {
    globalForCas.__chemverseRedisCasStore = new Map();
  }
  return globalForCas.__chemverseRedisCasStore;
}

function sweepExpiredMemoryEntries(store: Map<string, MemoryCasEntry>, now: number): void {
  for (const [k, entry] of store.entries()) {
    if (entry.expiresAt <= now) {
      store.delete(k);
    }
  }
}

export const REDIS_CAS_UPDATE_LUA = `
local cur = redis.call("GET", KEYS[1])
if not cur then
  return "0"
end
local ok, decoded = pcall(cjson.decode, cur)
if not ok or type(decoded) ~= "table" or tonumber(decoded.version) ~= tonumber(ARGV[1]) then
  return "0"
end
redis.call("SET", KEYS[1], ARGV[2], "EX", tonumber(ARGV[3]))
return "1"
`.trim();

/**
 * Reads a JSON value from Redis (or in-memory fallback when Redis is unconfigured).
 */
export async function redisGetJson<T>(key: string): Promise<T | null> {
  if (isRedisConfigured()) {
    const res = await executeRedisPipeline([["GET", key]]);
    const raw = res?.[0]?.result;
    if (typeof raw !== "string") {
      return null;
    }
    try {
      return JSON.parse(raw) as T;
    } catch {
      return null;
    }
  }

  const store = getMemoryCasStore();
  const entry = store.get(key);
  if (!entry) return null;
  if (entry.expiresAt <= Date.now()) {
    store.delete(key);
    return null;
  }
  try {
    return JSON.parse(entry.raw) as T;
  } catch {
    return null;
  }
}

/**
 * Atomically creates a JSON key only if it does not already exist (`SET key json EX ttl NX`).
 * Returns `true` if created, `false` if key already existed or write failed.
 */
export async function redisSetJsonNx<T>(
  key: string,
  value: T,
  ttlSeconds: number
): Promise<boolean> {
  const ttl = Math.max(1, Math.floor(ttlSeconds));
  const json = JSON.stringify(value);

  if (isRedisConfigured()) {
    const res = await executeRedisPipeline([["SET", key, json, "EX", ttl, "NX"]]);
    if (!res || res.length === 0) {
      return false;
    }
    return res[0]?.result === "OK";
  }

  const now = Date.now();
  const store = getMemoryCasStore();
  const existing = store.get(key);
  if (existing && existing.expiresAt > now) {
    return false;
  }

  if (store.size >= MAX_MEMORY_CAS_ENTRIES && !store.has(key)) {
    sweepExpiredMemoryEntries(store, now);
    while (store.size >= MAX_MEMORY_CAS_ENTRIES) {
      const oldestKey = store.keys().next().value;
      if (oldestKey === undefined) break;
      store.delete(oldestKey);
    }
  }

  store.set(key, { raw: json, expiresAt: now + ttl * 1000 });
  return true;
}

/**
 * Atomically updates a JSON key iff the currently stored JSON object's `.version`
 * equals `expectedVersion`. Returns `true` on CAS success, `false` on version conflict
 * or missing key.
 */
export async function redisCasUpdateJson(
  key: string,
  expectedVersion: number,
  nextJson: string,
  ttlSeconds: number
): Promise<boolean> {
  const ttl = Math.max(1, Math.floor(ttlSeconds));

  if (isRedisConfigured()) {
    const res = await executeRedisPipeline([
      ["EVAL", REDIS_CAS_UPDATE_LUA, 1, key, expectedVersion, nextJson, ttl],
    ]);
    if (!res || res.length === 0) {
      return false;
    }
    const result = res[0]?.result;
    return result === "1" || result === 1;
  }

  const now = Date.now();
  const store = getMemoryCasStore();
  const existing = store.get(key);
  if (!existing) {
    return false;
  }
  if (existing.expiresAt <= now) {
    store.delete(key);
    return false;
  }

  try {
    const parsed = JSON.parse(existing.raw) as { version?: unknown };
    if (typeof parsed !== "object" || parsed === null || Number(parsed.version) !== expectedVersion) {
      return false;
    }
  } catch {
    return false;
  }

  store.set(key, { raw: nextJson, expiresAt: now + ttl * 1000 });
  return true;
}

export function getMemoryCasStoreSize(): number {
  const store = getMemoryCasStore();
  sweepExpiredMemoryEntries(store, Date.now());
  return store.size;
}

export function resetRedisCasFallbackStoreForTests(): void {
  getMemoryCasStore().clear();
}
