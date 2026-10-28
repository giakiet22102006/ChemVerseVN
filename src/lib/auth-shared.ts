/**
 * CHEMVERSE VN — EDGE & CLIENT SAFE AUTH CONSTANTS + WEBCRYPTO JWT VERIFIER
 * Tách biệt hoàn toàn khỏi Node.js `crypto` để chạy siêu nhẹ trên Next.js Edge Middleware
 * và Client Components mà không kéo theo polyfill dư thừa.
 */

export const SESSION_COOKIE_NAME = "chemverse_session";
export const OTP_EXPIRY_MINUTES = 5;
export const MAX_OTP_ATTEMPTS = 5;

export const GMAIL_ONLY_REGEX = /^[a-zA-Z0-9._%+-]+@gmail\.com$/i;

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
  return email.trim().toLowerCase();
}

export function isValidGmailAddress(email: string): boolean {
  const normalized = normalizeGmail(email);
  if (!GMAIL_ONLY_REGEX.test(normalized)) {
    return false;
  }
  const [localPart] = normalized.split("@");
  if (!localPart || localPart.startsWith(".") || localPart.endsWith(".") || localPart.includes("..")) {
    return false;
  }
  return true;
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

/**
 * Xác thực chữ ký số HS256 JWT bằng chuẩn WebCrypto (`crypto.subtle`) tương thích 100% Edge Runtime.
 */
function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("FATAL SECURITY CONFIGURATION: JWT_SECRET environment variable is required in production!");
    }
    return "chemverse-vn-molecular-lab-dev-fallback-key-2025-only-for-local-testing";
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
