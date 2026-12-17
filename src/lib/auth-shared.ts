/**
 * CHEMVERSE VN — EDGE & CLIENT SAFE AUTH CONSTANTS + JOSE WEBCRYPTO JWT VERIFIER
 * Tách biệt hoàn toàn khỏi Node.js `crypto` để chạy siêu nhẹ trên Next.js Edge Middleware
 * và Client Components mà không kéo theo polyfill dư thừa.
 */

import { jwtVerify } from "jose/jwt/verify";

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

const VALID_CHEM_ROLES = new Set<ChemUserRole>(["STUDENT", "TEACHER", "ADMIN"]);

export async function verifyChemSessionTokenEdge(
  token: string
): Promise<ChemSessionPayload | null> {
  try {
    if (!token || typeof token !== "string") {
      return null;
    }

    const secretBytes = new TextEncoder().encode(getJwtSecret());

    // Enforce HS256 via jose WebCrypto verifier (safe across Edge VM realms on Node 20 & 24)
    const { payload } = await jwtVerify(token, secretBytes, {
      algorithms: ["HS256"],
    });

    if (
      typeof payload.userId !== "string" ||
      !payload.userId ||
      typeof payload.sessionId !== "string" ||
      !payload.sessionId ||
      typeof payload.role !== "string" ||
      !VALID_CHEM_ROLES.has(payload.role as ChemUserRole) ||
      typeof payload.email !== "string" ||
      !payload.email
    ) {
      return null;
    }

    return payload as unknown as ChemSessionPayload;
  } catch {
    return null;
  }
}
