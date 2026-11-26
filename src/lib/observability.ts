/**
 * Zero-dependency structured observability & Sentry HTTP Envelope error reporting.
 * Safe for both Node.js and Edge runtimes (uses Web Fetch + AbortSignal.timeout).
 */

export type LogLevel = "info" | "warn" | "error";

export interface ParsedSentryDsn {
  publicKey: string;
  host: string;
  projectId: string;
  envelopeUrl: string;
}

export interface StructuredLogRecord {
  timestamp: string;
  level: LogLevel;
  service: "chemverse-vn";
  event: string;
  meta?: unknown;
}

export interface CaptureExceptionResult {
  logged: boolean;
  sentToSentry: boolean;
  eventId: string;
}

const SENSITIVE_KEY_PATTERN =
  /password|secret|token|otp|cookie|authorization/i;

const SENSITIVE_QUERY_PARAM_PATTERN =
  /([?&][^=&]*(?:password|secret|token|otp|cookie|authorization)[^=&]*=)[^&#\s]*/gi;

const BEARER_VALUE_PATTERN = /\b(Bearer\s+)[A-Za-z0-9._~+/=-]+/gi;

const SENTRY_ENVELOPE_TIMEOUT_MS = 2500;
const MAX_SCRUB_DEPTH = 8;

/**
 * Parses standard Sentry DSNs (`https://<publicKey>@<host>/<projectId>`).
 * Returns null if the DSN is missing, non-HTTPS, missing credentials, or missing projectId.
 */
export function parseSentryDsn(dsn: string): ParsedSentryDsn | null {
  if (typeof dsn !== "string") {
    return null;
  }

  const trimmed = dsn.trim();
  if (!trimmed) {
    return null;
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  if (parsed.protocol !== "https:") {
    return null;
  }

  const publicKey = decodeURIComponent(parsed.username || "").trim();
  if (!publicKey || !parsed.host) {
    return null;
  }

  const segments = parsed.pathname.split("/").filter(Boolean);
  if (segments.length === 0) {
    return null;
  }

  const projectId = segments[segments.length - 1];
  if (!/^[A-Za-z0-9_-]+$/.test(projectId)) {
    return null;
  }

  const pathPrefix = segments
    .slice(0, -1)
    .map((seg) => `/${encodeURIComponent(seg)}`)
    .join("");

  const envelopeUrl = `https://${parsed.host}${pathPrefix}/api/${encodeURIComponent(
    projectId
  )}/envelope/?sentry_key=${encodeURIComponent(publicKey)}&sentry_version=7`;

  return {
    publicKey,
    host: parsed.host,
    projectId,
    envelopeUrl,
  };
}

function scrubStringValue(value: string): string {
  return value
    .replace(SENSITIVE_QUERY_PARAM_PATTERN, "$1[REDACTED]")
    .replace(BEARER_VALUE_PATTERN, "$1[REDACTED]");
}

function scrubInternal(
  input: unknown,
  seen: WeakSet<object>,
  depth: number
): unknown {
  if (input === null || input === undefined) {
    return input;
  }

  if (typeof input === "string") {
    return scrubStringValue(input);
  }

  if (typeof input !== "object") {
    return input;
  }

  if (input instanceof Date) {
    return input.toISOString();
  }

  if (seen.has(input)) {
    return "[CIRCULAR]";
  }

  if (depth >= MAX_SCRUB_DEPTH) {
    return "[MAX_DEPTH]";
  }

  seen.add(input);

  if (Array.isArray(input)) {
    return input.map((item) => scrubInternal(item, seen, depth + 1));
  }

  if (typeof Headers !== "undefined" && input instanceof Headers) {
    const out: Record<string, string> = {};
    input.forEach((val, key) => {
      out[key] = SENSITIVE_KEY_PATTERN.test(key)
        ? "[REDACTED]"
        : scrubStringValue(val);
    });
    return out;
  }

  if (input instanceof Error) {
    return {
      name: input.name,
      message: scrubStringValue(input.message),
      ...(input.stack ? { stack: scrubStringValue(input.stack) } : {}),
    };
  }

  const output: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(input as Record<string, unknown>)) {
    if (SENSITIVE_KEY_PATTERN.test(key)) {
      output[key] = "[REDACTED]";
    } else {
      output[key] = scrubInternal(val, seen, depth + 1);
    }
  }
  return output;
}

/**
 * Deeply clones & redacts sensitive keys (`password|secret|token|otp|cookie|authorization`)
 * as well as Bearer tokens and query string secrets.
 */
export function scrubSensitiveData<T = unknown>(input: T): unknown {
  return scrubInternal(input, new WeakSet<object>(), 0);
}

/**
 * Outputs single-line structured JSON with ISO timestamp & scrubbed metadata.
 */
export function logStructuredEvent(
  level: LogLevel,
  event: string,
  meta?: Record<string, unknown>
): StructuredLogRecord {
  const record: StructuredLogRecord = {
    timestamp: new Date().toISOString(),
    level,
    service: "chemverse-vn",
    event,
    ...(meta !== undefined ? { meta: scrubSensitiveData(meta) } : {}),
  };

  const serialized = JSON.stringify(record);
  if (level === "error") {
    console.error(serialized);
  } else if (level === "warn") {
    console.warn(serialized);
  } else {
    console.info(serialized);
  }

  return record;
}

function generateEventId(): string {
  if (
    typeof globalThis.crypto !== "undefined" &&
    typeof globalThis.crypto.randomUUID === "function"
  ) {
    return globalThis.crypto.randomUUID().replace(/-/g, "");
  }
  let hex = "";
  for (let i = 0; i < 32; i += 1) {
    hex += Math.floor(Math.random() * 16).toString(16);
  }
  return hex;
}

function parseStackFrames(
  stack: string
): Array<{ filename: string; function?: string; lineno?: number; colno?: number }> {
  const lines = stack
    .split("\n")
    .slice(1, 26)
    .map((line) => line.trim())
    .filter((line) => line.startsWith("at "));

  const frames = lines.map((line) => {
    const withFn = /^at\s+(.+?)\s+\((.+):(\d+):(\d+)\)$/.exec(line);
    if (withFn) {
      return {
        function: withFn[1],
        filename: withFn[2],
        lineno: Number(withFn[3]),
        colno: Number(withFn[4]),
      };
    }
    const bare = /^at\s+(.+):(\d+):(\d+)$/.exec(line);
    if (bare) {
      return {
        filename: bare[1],
        lineno: Number(bare[2]),
        colno: Number(bare[3]),
      };
    }
    return { filename: line };
  });

  // Sentry expects frames ordered oldest-to-newest
  return frames.reverse();
}

/**
 * Logs a scrubbed structured error event AND forwards a Sentry HTTP Envelope
 * when SENTRY_DSN or NEXT_PUBLIC_SENTRY_DSN is valid (2.5s timeout, never throws).
 */
export async function captureServerException(
  err: unknown,
  context?: Record<string, unknown>
): Promise<CaptureExceptionResult> {
  const eventId = generateEventId();
  const isErrorObj = err instanceof Error;
  const errorName = isErrorObj ? err.name || "Error" : "NonErrorException";
  const rawMessage = isErrorObj
    ? err.message
    : typeof err === "string"
      ? err
      : JSON.stringify(scrubSensitiveData(err));
  const scrubbedMessage = scrubStringValue(rawMessage || "Unknown server error");
  const rawStack = isErrorObj && typeof err.stack === "string" ? err.stack : undefined;
  const scrubbedStack = rawStack ? scrubStringValue(rawStack) : undefined;
  const digest =
    err &&
    typeof err === "object" &&
    "digest" in err &&
    typeof (err as { digest?: unknown }).digest === "string"
      ? (err as { digest: string }).digest
      : undefined;

  const scrubbedContext =
    context !== undefined
      ? (scrubSensitiveData(context) as Record<string, unknown>)
      : undefined;

  try {
    logStructuredEvent("error", "server_exception", {
      eventId,
      error: {
        name: errorName,
        message: scrubbedMessage,
        ...(digest ? { digest } : {}),
        ...(scrubbedStack ? { stack: scrubbedStack } : {}),
      },
      ...(scrubbedContext ? { context: scrubbedContext } : {}),
    });
  } catch {
    // Never throw from observability logging
  }

  const rawDsn =
    process.env.SENTRY_DSN?.trim() ||
    process.env.NEXT_PUBLIC_SENTRY_DSN?.trim() ||
    "";
  const parsedDsn = parseSentryDsn(rawDsn);

  if (!parsedDsn) {
    return { logged: true, sentToSentry: false, eventId };
  }

  const sentAt = new Date().toISOString();
  const eventPayload = {
    event_id: eventId,
    timestamp: sentAt,
    platform: "javascript",
    level: "error",
    environment:
      process.env.VERCEL_ENV || process.env.NODE_ENV || "development",
    server_name: "chemverse-vn",
    exception: {
      values: [
        {
          type: errorName,
          value: scrubbedMessage,
          ...(scrubbedStack
            ? { stacktrace: { frames: parseStackFrames(scrubbedStack) } }
            : {}),
        },
      ],
    },
    ...(digest ? { tags: { next_digest: digest } } : {}),
    ...(scrubbedContext ? { extra: scrubbedContext } : {}),
  };

  const envelopeBody = [
    JSON.stringify({ event_id: eventId, sent_at: sentAt, dsn: rawDsn }),
    JSON.stringify({ type: "event", content_type: "application/json" }),
    JSON.stringify(eventPayload),
  ].join("\n");

  try {
    const res = await fetch(parsedDsn.envelopeUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-sentry-envelope",
      },
      body: envelopeBody,
      signal: AbortSignal.timeout(SENTRY_ENVELOPE_TIMEOUT_MS),
    });

    return {
      logged: true,
      sentToSentry: res.ok,
      eventId,
    };
  } catch {
    return {
      logged: true,
      sentToSentry: false,
      eventId,
    };
  }
}
