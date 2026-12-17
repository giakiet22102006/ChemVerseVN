/**
 * Offloads live exam proctoring camera snapshots from PostgreSQL to Vercel Blob Object Storage
 * via native REST PUT (zero external SDKs), with strict MIME/byte validation and bounded
 * local-dev inline fallback so live student exam heartbeats never stall or bloat Neon DB.
 */

import { logStructuredEvent } from "./observability";

export const MAX_SNAPSHOT_BYTES = 200 * 1024; // 200 KB hard ceiling
export const MAX_INLINE_FALLBACK_BYTES = 80 * 1024; // 80 KB fallback cap when Blob is unavailable

const DATA_URL_IMAGE_REGEX =
  /^data:image\/(webp|jpeg|jpg|png);base64,([A-Za-z0-9+/=]+)$/;

const BLOB_API_BASE_URL = "https://blob.vercel-storage.com";
const BLOB_UPLOAD_TIMEOUT_MS = 4000;

export interface StoreProctorSnapshotInput {
  snapshotBase64: string;
  classroomId: string;
  studentId: string;
}

export type ProctorSnapshotStorageKind =
  | "vercel-blob"
  | "inline-fallback"
  | "dropped";

export type StoreProctorSnapshotResult =
  | {
      ok: true;
      url: string | null;
      storage: ProctorSnapshotStorageKind;
      byteLength: number;
    }
  | {
      ok: false;
      reason: string;
    };

function sanitizePathSegment(segment: string, fallback: string): string {
  const cleaned = segment.trim().replace(/[\\/]+/g, "_");
  if (!cleaned || cleaned === "." || cleaned === "..") {
    return fallback;
  }
  return encodeURIComponent(cleaned);
}

function isAllowedVercelBlobHost(hostname: string): boolean {
  const lower = hostname.toLowerCase();
  return (
    lower === "blob.vercel-storage.com" ||
    lower.endsWith(".public.blob.vercel-storage.com") ||
    lower.endsWith(".blob.vercel-storage.com")
  );
}

export function validateHttpsBlobUrl(candidate: string): string | null {
  if (candidate.length > 2048 || /[<>"'\s]/.test(candidate)) {
    return null;
  }
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== "https:") return null;
    if (parsed.username || parsed.password) return null;
    if (!parsed.hostname || !isAllowedVercelBlobHost(parsed.hostname)) return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

/**
 * Computes exact decoded byte count directly from base64 length + padding
 * BEFORE allocating a heap Buffer, preventing OOM / GC spikes from huge strings.
 */
function computeValidatedBase64Bytes(base64Payload: string): number | null {
  const len = base64Payload.length;
  if (len < 4 || len % 4 !== 0) {
    return null;
  }

  const firstPadIndex = base64Payload.indexOf("=");
  let padding = 0;
  if (firstPadIndex !== -1) {
    if (firstPadIndex < len - 2) {
      return null;
    }
    if (firstPadIndex === len - 2 && base64Payload[len - 1] !== "=") {
      return null;
    }
    padding = len - firstPadIndex;
  }

  const decodedBytes = (len * 3) / 4 - padding;
  return decodedBytes > 0 ? decodedBytes : null;
}

async function uploadSnapshotToVercelBlob(params: {
  blobToken: string;
  classroomId: string;
  studentId: string;
  ext: string;
  binaryBuffer: Buffer;
}): Promise<string | null> {
  const { blobToken, classroomId, studentId, ext, binaryBuffer } = params;
  const safeClassroom = sanitizePathSegment(classroomId || "", "classroom");
  const safeStudent = sanitizePathSegment(studentId || "", "student");
  const targetUrl = `${BLOB_API_BASE_URL}/proctoring/${safeClassroom}/${safeStudent}.${ext}`;

  try {
    const response = await fetch(targetUrl, {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${blobToken}`,
        "x-api-version": "7",
        "x-vercel-blob-access": "private",
        "x-content-type": `image/${ext}`,
        "x-add-random-suffix": "0",
        "x-allow-overwrite": "1",
        "x-cache-control-max-age": "60",
      },
      body: new Uint8Array(binaryBuffer),
      signal: AbortSignal.timeout(BLOB_UPLOAD_TIMEOUT_MS),
    });

    if (!response.ok) {
      logStructuredEvent("warn", "proctor_snapshot_blob_upload_non_2xx", {
        status: response.status,
      });
      return null;
    }

    const json = (await response.json()) as { url?: unknown };
    return typeof json?.url === "string" ? validateHttpsBlobUrl(json.url) : null;
  } catch (err) {
    // Fail-open to bounded inline fallback or graceful drop so student's exam heartbeat succeeds
    logStructuredEvent("warn", "proctor_snapshot_blob_upload_failed", {
      error: err instanceof Error ? err.message : String(err),
    });
    return null;
  }
}

export async function storeProctorSnapshot(
  input: StoreProctorSnapshotInput
): Promise<StoreProctorSnapshotResult> {
  const { snapshotBase64, classroomId, studentId } = input;

  if (typeof snapshotBase64 !== "string") {
    return { ok: false, reason: "INVALID_SNAPSHOT_TYPE" };
  }

  const trimmed = snapshotBase64.trim();
  if (!trimmed) {
    return { ok: false, reason: "EMPTY_SNAPSHOT_PAYLOAD" };
  }

  // Reject all client-supplied http(s) URLs to prevent SSRF / arbitrary URL injection
  if (/^https?:\/\//i.test(trimmed)) {
    return { ok: false, reason: "INVALID_SNAPSHOT_URL" };
  }

  const match = DATA_URL_IMAGE_REGEX.exec(trimmed);
  if (!match) {
    return { ok: false, reason: "INVALID_SNAPSHOT_MIME_OR_BASE64" };
  }

  const rawExt = match[1].toLowerCase();
  const base64Body = match[2];

  const estimatedBytes = computeValidatedBase64Bytes(base64Body);
  if (estimatedBytes === null) {
    return { ok: false, reason: "MALFORMED_BASE64_PAYLOAD" };
  }

  if (estimatedBytes > MAX_SNAPSHOT_BYTES) {
    return {
      ok: false,
      reason: `SNAPSHOT_EXCEEDS_MAX_BYTES_${MAX_SNAPSHOT_BYTES}`,
    };
  }

  const binaryBuffer = Buffer.from(base64Body, "base64");
  const byteLength = binaryBuffer.byteLength;

  if (byteLength === 0 || byteLength > MAX_SNAPSHOT_BYTES) {
    return {
      ok: false,
      reason: `SNAPSHOT_EXCEEDS_MAX_BYTES_${MAX_SNAPSHOT_BYTES}`,
    };
  }

  const ext = rawExt === "jpg" ? "jpeg" : rawExt;
  const blobToken = process.env.BLOB_READ_WRITE_TOKEN?.trim();

  if (blobToken) {
    const uploadedUrl = await uploadSnapshotToVercelBlob({
      blobToken,
      classroomId,
      studentId,
      ext,
      binaryBuffer,
    });
    if (uploadedUrl) {
      return {
        ok: true,
        url: uploadedUrl,
        storage: "vercel-blob",
        byteLength,
      };
    }
  }

  if (byteLength <= MAX_INLINE_FALLBACK_BYTES) {
    return {
      ok: true,
      url: trimmed,
      storage: "inline-fallback",
      byteLength,
    };
  }

  return {
    ok: true,
    url: null,
    storage: "dropped",
    byteLength,
  };
}

export interface DeleteProctorSnapshotsResult {
  ok: boolean;
  deleted: number;
}

/**
 * Deletes one or more Vercel Blob proctoring snapshots via native REST POST /delete.
 * Only allowlisted Vercel Blob HTTPS URLs are forwarded; errors are logged and never thrown.
 */
export async function deleteProctorSnapshots(
  urls: string[]
): Promise<DeleteProctorSnapshotsResult> {
  const validUrls = Array.from(
    new Set(
      urls
        .filter((u): u is string => typeof u === "string")
        .map((u) => validateHttpsBlobUrl(u.trim()))
        .filter((u): u is string => Boolean(u))
    )
  );

  if (validUrls.length === 0) {
    return { ok: true, deleted: 0 };
  }

  const blobToken = process.env.BLOB_READ_WRITE_TOKEN?.trim();
  if (!blobToken) {
    return { ok: false, deleted: 0 };
  }

  try {
    const response = await fetch(`${BLOB_API_BASE_URL}/delete`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${blobToken}`,
        "x-api-version": "7",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ urls: validUrls }),
      signal: AbortSignal.timeout(BLOB_UPLOAD_TIMEOUT_MS),
    });

    if (!response.ok) {
      logStructuredEvent("warn", "proctor_snapshot_blob_delete_non_2xx", {
        status: response.status,
        count: validUrls.length,
      });
      return { ok: false, deleted: 0 };
    }

    return { ok: true, deleted: validUrls.length };
  } catch (err) {
    logStructuredEvent("warn", "proctor_snapshot_blob_delete_failed", {
      count: validUrls.length,
      error: err instanceof Error ? err.message : String(err),
    });
    return { ok: false, deleted: 0 };
  }
}

/**
 * Fetches an allowlisted Vercel Blob snapshot stream with Bearer auth so both
 * Private and Public Vercel Blob stores can be proxied securely to authorized teachers.
 */
export async function fetchProctorSnapshotStream(url: string): Promise<Response | null> {
  const validUrl = validateHttpsBlobUrl(url.trim());
  if (!validUrl) {
    return null;
  }

  const blobToken = process.env.BLOB_READ_WRITE_TOKEN?.trim();
  const headers: Record<string, string> = {};
  if (blobToken) {
    headers.Authorization = `Bearer ${blobToken}`;
  }

  try {
    const response = await fetch(validUrl, {
      method: "GET",
      headers,
      signal: AbortSignal.timeout(BLOB_UPLOAD_TIMEOUT_MS),
    });

    if (!response.ok) {
      logStructuredEvent("warn", "proctor_snapshot_blob_fetch_non_2xx", {
        status: response.status,
      });
      return null;
    }

    return response;
  } catch (err) {
    logStructuredEvent("warn", "proctor_snapshot_blob_fetch_failed", {
      error: err instanceof Error ? err.message : String(err),
    });
    return null;
  }
}
