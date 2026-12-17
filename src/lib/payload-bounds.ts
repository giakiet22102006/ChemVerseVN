export interface BoundedJsonSuccess {
  ok: true;
  json: string;
  bytes: number;
}

export interface BoundedJsonFailure {
  ok: false;
  bytes: number;
}

export type BoundedJsonResult = BoundedJsonSuccess | BoundedJsonFailure;

export interface SanitizeSnapshotOptions {
  maxDepth?: number;
  maxKeys?: number;
  maxArrayLength?: number;
  maxStringLength?: number;
}

/**
 * Serializes a value to JSON and checks its exact UTF-8 byte length against `maxBytes`.
 * Never throws on circular references or non-serializable values.
 */
export function serializeBoundedJson(value: unknown, maxBytes: number): BoundedJsonResult {
  const limit = Math.max(0, Math.floor(maxBytes));
  let json: string | undefined;
  try {
    json = JSON.stringify(value);
  } catch {
    return { ok: false, bytes: limit + 1 };
  }

  if (typeof json !== "string") {
    json = "null";
  }

  const bytes = Buffer.byteLength(json, "utf8");
  if (bytes > limit) {
    return { ok: false, bytes };
  }
  return { ok: true, json, bytes };
}

/**
 * Coerces an arbitrary input to a trimmed string capped at `maxChars` characters.
 */
export function truncateString(input: unknown, maxChars: number): string {
  if (typeof input !== "string") {
    return "";
  }
  const limit = Math.max(0, Math.floor(maxChars));
  const trimmed = input.trim();
  if (trimmed.length <= limit) {
    return trimmed;
  }
  return trimmed.slice(0, limit);
}

/**
 * Recursively sanitizes untrusted nested JSON snapshots (e.g. client pageContext)
 * by bounding depth, object key counts, array lengths, and string lengths while
 * dropping prototype-pollution keys and circular references.
 */
export function sanitizeNestedSnapshot(
  value: unknown,
  options: SanitizeSnapshotOptions = {}
): unknown {
  const maxDepth = options.maxDepth ?? 3;
  const maxKeys = options.maxKeys ?? 20;
  const maxArrayLength = options.maxArrayLength ?? 12;
  const maxStringLength = options.maxStringLength ?? 200;

  const seen = new WeakSet<object>();

  function walk(node: unknown, depth: number): unknown {
    if (node === null || node === undefined) {
      return null;
    }
    if (typeof node === "string") {
      return truncateString(node, maxStringLength);
    }
    if (typeof node === "number") {
      return Number.isFinite(node) ? node : null;
    }
    if (typeof node === "boolean") {
      return node;
    }
    if (typeof node !== "object") {
      return null;
    }

    if (seen.has(node)) {
      return "[Circular]";
    }
    if (depth >= maxDepth) {
      return Array.isArray(node) ? "[Array]" : "[Object]";
    }

    seen.add(node);
    try {
      if (Array.isArray(node)) {
        const result: unknown[] = [];
        const len = Math.min(node.length, maxArrayLength);
        for (let i = 0; i < len; i += 1) {
          result.push(walk(node[i], depth + 1));
        }
        return result;
      }

      const out: Record<string, unknown> = {};
      const entries = Object.entries(node as Record<string, unknown>);
      let count = 0;
      for (const [rawKey, rawVal] of entries) {
        if (count >= maxKeys) break;
        if (rawKey === "__proto__" || rawKey === "prototype" || rawKey === "constructor") {
          continue;
        }
        const safeKey = truncateString(rawKey, 64);
        if (!safeKey) continue;
        out[safeKey] = walk(rawVal, depth + 1);
        count += 1;
      }
      return out;
    } finally {
      seen.delete(node);
    }
  }

  return walk(value, 0);
}
