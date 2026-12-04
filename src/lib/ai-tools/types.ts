export interface AiActionChip {
  label: string;
  href: string;
  type?: "lesson" | "exam" | "lab" | "classroom" | "tool";
}

export interface AiToolActor {
  id: string;
  role: "STUDENT" | "TEACHER" | "ADMIN";
  grade?: number;
  textbookSeries?: string;
  fullName?: string;
}

export interface AiPageContext {
  route?: string;
  entityType?: string;
  entityId?: string;
  title?: string;
  summary?: string;
  clientSnapshot?: Record<string, unknown>;
}

export const VALID_ACTION_TYPES = new Set<NonNullable<AiActionChip["type"]>>([
  "lesson",
  "exam",
  "lab",
  "classroom",
  "tool",
]);

/**
 * Làm sạch đường dẫn điều hướng nội bộ để chống Open Redirect / XSS (javascript:).
 * Chỉ cho phép path tương đối bắt đầu bằng `/` và thuộc whitelist theo vai trò.
 */
export function sanitizeInternalHref(
  href: string,
  role: "STUDENT" | "TEACHER" | "ADMIN"
): string | null {
  if (typeof href !== "string") return null;
  const trimmed = href.trim();
  if (!trimmed.startsWith("/")) return null;
  if (trimmed.startsWith("//") || trimmed.includes("\\")) return null;

  const lower = trimmed.toLowerCase();
  if (
    lower.startsWith("http:") ||
    lower.startsWith("https:") ||
    lower.includes("javascript:") ||
    lower.includes("data:") ||
    lower.includes("vbscript:")
  ) {
    return null;
  }

  // Whitelist prefix theo role
  if (role === "STUDENT") {
    if (trimmed.startsWith("/student/") || trimmed.startsWith("/tools/")) {
      return trimmed;
    }
    return null;
  }

  if (
    trimmed.startsWith("/teacher/") ||
    trimmed.startsWith("/student/") ||
    trimmed.startsWith("/tools/")
  ) {
    return trimmed;
  }

  return null;
}

export function safeParseJson(raw: string | null | undefined): unknown {
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function toOptionalInt(val: unknown): number | undefined {
  if (typeof val === "number" && Number.isFinite(val)) return Math.trunc(val);
  if (typeof val === "string" && val.trim() !== "") {
    const parsed = Number(val);
    if (Number.isFinite(parsed)) return Math.trunc(parsed);
  }
  return undefined;
}
