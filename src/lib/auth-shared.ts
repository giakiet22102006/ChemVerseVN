/**
 * CHEMVERSE VN — EDGE & CLIENT SAFE AUTH CONSTANTS + WEBCRYPTO JWT VERIFIER
 * Tách biệt hoàn toàn khỏi Node.js `crypto` để chạy siêu nhẹ trên Next.js Edge Middleware
 * và Client Components mà không kéo theo polyfill dư thừa.
 */

export const SESSION_COOKIE_NAME = "chemverse_session";
export const OTP_EXPIRY_MINUTES = 5;
export const MAX_OTP_ATTEMPTS = 5;

export const GMAIL_ONLY_REGEX = /^[a-zA-Z0-9._%+-]+@gmail\.com$/i;
const EMAIL_LOCAL_PART_REGEX = /^[a-zA-Z0-9._%+-]+$/;
const EMAIL_DOMAIN_LABEL_REGEX = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i;
const EMAIL_TLD_REGEX = /^[a-z]{2,63}$/i;

export type ChemUserRole = "STUDENT" | "TEACHER" | "ADMIN";

export interface ChemSessionPayload {
  userId: string;
  email: string;
  fullName: string;
  role: ChemUserRole;
  grade: number;
  sessionId: string;
  deviceFingerprint: string;
  exp?: number;
  iat?: number;
}

export function normalizeGmail(email: string): string {
  return String(email || "").trim().toLowerCase();
}

function isValidEmailLocalAndDomainSyntax(normalizedEmail: string): {
  ok: boolean;
  localPart: string;
  domainPart: string;
} {
  const parts = normalizedEmail.split("@");
  if (parts.length !== 2) {
    return { ok: false, localPart: "", domainPart: "" };
  }
  const [localPart, domainPart] = parts;

  if (
    !localPart ||
    localPart.length > 64 ||
    !EMAIL_LOCAL_PART_REGEX.test(localPart) ||
    localPart.startsWith(".") ||
    localPart.endsWith(".") ||
    localPart.includes("..")
  ) {
    return { ok: false, localPart: "", domainPart: "" };
  }

  if (
    !domainPart ||
    domainPart.length < 3 ||
    domainPart.length > 253 ||
    domainPart.startsWith(".") ||
    domainPart.endsWith(".") ||
    domainPart.includes("..")
  ) {
    return { ok: false, localPart: "", domainPart: "" };
  }

  const labels = domainPart.split(".");
  if (labels.length < 2) {
    return { ok: false, localPart: "", domainPart: "" };
  }
  for (const label of labels) {
    if (!EMAIL_DOMAIN_LABEL_REGEX.test(label)) {
      return { ok: false, localPart: "", domainPart: "" };
    }
  }
  if (!EMAIL_TLD_REGEX.test(labels[labels.length - 1])) {
    return { ok: false, localPart: "", domainPart: "" };
  }

  return { ok: true, localPart, domainPart };
}

export function isValidStandardEmail(email: string): boolean {
  const normalized = normalizeGmail(email);
  return isValidEmailLocalAndDomainSyntax(normalized).ok;
}

function parseConfiguredEmailDomains(rawAllowedDomains?: string): string[] {
  const raw = (rawAllowedDomains ?? process.env.ALLOWED_EMAIL_DOMAINS ?? "").trim();
  if (!raw) {
    return [];
  }
  return raw
    .split(",")
    .map((entry) => entry.trim().toLowerCase().replace(/^@+/, ""))
    .filter(Boolean);
}

export function getAllowedEmailDomainsLabel(rawAllowedDomains?: string): string {
  const configured = parseConfiguredEmailDomains(rawAllowedDomains);
  if (configured.length === 0) {
    return "@gmail.com";
  }
  if (configured.includes("*")) {
    return "mọi địa chỉ email hợp lệ";
  }
  return configured.map((entry) => `@${entry}`).join(", ");
}

export function isValidGmailAddress(email: string, rawAllowedDomains?: string): boolean {
  const normalized = normalizeGmail(email);
  const parsed = isValidEmailLocalAndDomainSyntax(normalized);
  if (!parsed.ok) {
    return false;
  }

  const configured = parseConfiguredEmailDomains(rawAllowedDomains);
  if (configured.length === 0) {
    return GMAIL_ONLY_REGEX.test(normalized) && parsed.domainPart === "gmail.com";
  }

  if (configured.includes("*")) {
    return true;
  }

  const { domainPart } = parsed;
  for (const rule of configured) {
    if (rule.startsWith("*.")) {
      const suffix = rule.slice(1); // ".edu.vn"
      if (domainPart.endsWith(suffix) && domainPart.length > suffix.length) {
        return true;
      }
      continue;
    }
    if (rule.startsWith(".")) {
      if (domainPart.endsWith(rule) && domainPart.length > rule.length) {
        return true;
      }
      continue;
    }
    // Exact domain match OR subdomain match when rule is a multi-tenant suffix like "edu.vn"
    if (domainPart === rule || domainPart.endsWith(`.${rule}`)) {
      return true;
    }
  }

  return false;
}

export function getPortalHomeByRole(role: ChemUserRole): string {
  switch (role) {
    case "ADMIN":
      return "/admin-portal/dashboard";
    case "TEACHER":
      return "/teacher/dashboard";
    case "STUDENT":
    default:
      return "/student/dashboard";
  }
}

function base64UrlToUint8Array(base64Url: string): Uint8Array {
  const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
  const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

const PLACEHOLDER_JWT_SECRET_PATTERN =
  /^(replace[_-]?with|change[_-]?me|placeholder|your[_-]?secret|dev[_-]?secret|test[_-]?secret|secret|example)/i;

export function isPlaceholderJwtSecret(secret: string): boolean {
  const trimmed = secret.trim();
  if (trimmed.length < 16) return true;
  if (PLACEHOLDER_JWT_SECRET_PATTERN.test(trimmed)) return true;
  const lower = trimmed.toLowerCase();
  return (
    lower.includes("replace_with") ||
    lower.includes("change-me") ||
    lower.includes("dev-fallback") ||
    lower.includes("placeholder")
  );
}

/**
 * Single source of truth for JWT signing/verification secret (Edge + Node safe).
 * Fails hard in production if JWT_SECRET is missing, too short, or a placeholder.
 */
export function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET?.trim();
  if (!secret) {
    if (process.env.NODE_ENV === "production") {
      throw new Error(
        "FATAL SECURITY CONFIGURATION: JWT_SECRET environment variable is required in production!"
      );
    }
    return "chemverse-vn-molecular-lab-dev-fallback-key-2025-only-for-local-testing";
  }
  if (process.env.NODE_ENV === "production" && isPlaceholderJwtSecret(secret)) {
    throw new Error(
      "FATAL SECURITY CONFIGURATION: JWT_SECRET must not use a placeholder or weak value in production!"
    );
  }
  return secret;
}

export async function verifyChemSessionTokenEdge(
  token: string
): Promise<ChemSessionPayload | null> {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    const [headerB64, payloadB64, signatureB64] = parts;

    // Enforce HS256 algorithm to prevent alg confusion / alg:none downgrade attacks
    const headerJson = new TextDecoder().decode(base64UrlToUint8Array(headerB64));
    const header = JSON.parse(headerJson) as { alg?: unknown };
    if (header?.alg !== "HS256") return null;

    const secret = getJwtSecret();
    const encoder = new TextEncoder();

    const cryptoKey = await globalThis.crypto.subtle.importKey(
      "raw",
      encoder.encode(secret),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["verify"]
    );

    const signatureBytes = base64UrlToUint8Array(signatureB64);
    const dataBytes = encoder.encode(`${headerB64}.${payloadB64}`);

    const isValidSig = await globalThis.crypto.subtle.verify(
      "HMAC",
      cryptoKey,
      signatureBytes.buffer as ArrayBuffer,
      dataBytes
    );
    if (!isValidSig) return null;

    const payloadJson = new TextDecoder().decode(base64UrlToUint8Array(payloadB64));
    const payload = JSON.parse(payloadJson) as ChemSessionPayload;

    if (payload.exp && Date.now() / 1000 >= payload.exp) {
      return null;
    }

    if (!payload.userId || !payload.sessionId || !payload.role || !payload.email) {
      return null;
    }

    return payload;
  } catch {
    return null;
  }
}
