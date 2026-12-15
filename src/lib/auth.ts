import { SignJWT, jwtVerify } from "jose";
import crypto from "crypto";
import {
  type ChemSessionPayload,
  type ChemUserRole,
  GMAIL_ONLY_REGEX,
  MAX_OTP_ATTEMPTS,
  OTP_EXPIRY_MINUTES,
  SESSION_COOKIE_NAME,
  getAllowedEmailDomainsLabel,
  getJwtSecret,
  getPortalHomeByRole,
  isValidGmailAddress,
  isValidStandardEmail,
  normalizeGmail,
} from "./auth-shared";

export {
  type ChemSessionPayload,
  type ChemUserRole,
  GMAIL_ONLY_REGEX,
  MAX_OTP_ATTEMPTS,
  OTP_EXPIRY_MINUTES,
  SESSION_COOKIE_NAME,
  getAllowedEmailDomainsLabel,
  getJwtSecret,
  getPortalHomeByRole,
  isValidGmailAddress,
  isValidStandardEmail,
  normalizeGmail,
};

function getJwtSecretKey(): Uint8Array {
  return new TextEncoder().encode(getJwtSecret());
}

export interface EmergencyLockPayload {
  purpose: "EMERGENCY_LOCK";
  userId: string;
  email: string;
  triggeredBySessionId: string;
}

export interface ParsedDeviceMetadata {
  deviceName: string;
  browser: string;
  os: string;
  ipAddress: string;
  deviceFingerprint: string;
}

export function generateSixDigitOtp(): string {
  // Sinh mã OTP 6 chữ số ngẫu nhiên an toàn mật mã học (100000 -> 999999)
  return crypto.randomInt(100000, 1000000).toString();
}

export function hashOtpCode(otpCode: string): string {
  return crypto.createHash("sha256").update(otpCode.trim()).digest("hex");
}

export function verifyOtpHashTimingSafe(inputOtp: string, expectedSha256Hex: string): boolean {
  const actualHex = hashOtpCode(inputOtp);
  const actualBuf = Buffer.from(actualHex, "utf8");
  const expectedBuf = Buffer.from(expectedSha256Hex, "utf8");
  if (actualBuf.length !== expectedBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(actualBuf, expectedBuf);
}

/**
 * Xác thực mã mời Giáo viên (TEACHER_INVITE_CODE) theo kiểu fail-closed và chống timing attack.
 * Nếu biến môi trường TEACHER_INVITE_CODE chưa cấu hình hoặc rỗng -> luôn từ chối (false).
 */
export function verifyTeacherInviteCode(inputCode: string | undefined | null): boolean {
  const expected = (process.env.TEACHER_INVITE_CODE || "").trim();
  const provided = typeof inputCode === "string" ? inputCode.trim() : "";
  if (!expected || !provided) {
    return false;
  }
  const actualDigest = crypto.createHash("sha256").update(provided, "utf8").digest();
  const expectedDigest = crypto.createHash("sha256").update(expected, "utf8").digest();
  return crypto.timingSafeEqual(actualDigest, expectedDigest);
}

/**
 * Trả về origin chuẩn hóa của ứng dụng từ biến môi trường (không tin cậy req.nextUrl.origin / Host header).
 */
export function getCanonicalAppUrl(): string {
  const raw = (
    process.env.APP_URL ||
    process.env.NEXT_PUBLIC_APP_URL ||
    "https://chem-verse-vn.vercel.app"
  ).trim();
  return raw.replace(/\/+$/, "");
}

export async function signChemSessionToken(payload: ChemSessionPayload): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("24h")
    .sign(getJwtSecretKey());
}

export async function verifyChemSessionToken(token: string): Promise<ChemSessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecretKey());
    if (!payload.userId || !payload.sessionId || !payload.role || !payload.email) {
      return null;
    }
    return payload as unknown as ChemSessionPayload;
  } catch {
    return null;
  }
}

export async function signEmergencyLockToken(
  payload: Omit<EmergencyLockPayload, "purpose">
): Promise<string> {
  return new SignJWT({
    purpose: "EMERGENCY_LOCK",
    ...payload,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("24h")
    .sign(getJwtSecretKey());
}

export async function verifyEmergencyLockToken(token: string): Promise<EmergencyLockPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecretKey());
    if (payload.purpose !== "EMERGENCY_LOCK" || !payload.userId || !payload.email) {
      return null;
    }
    return payload as unknown as EmergencyLockPayload;
  } catch {
    return null;
  }
}

export function formatVietnamDateTime(date: Date = new Date()): string {
  try {
    return new Intl.DateTimeFormat("vi-VN", {
      timeZone: "Asia/Ho_Chi_Minh",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour12: false,
    }).format(date);
  } catch {
    return date.toISOString();
  }
}

function detectOsFromUserAgent(ua: string): string {
  if (/Windows NT 10\.0/i.test(ua)) return "Windows 10/11";
  if (/Windows NT/i.test(ua)) return "Windows";
  if (/iPhone|iPad|iPod/i.test(ua)) {
    const match = ua.match(/OS (\d+[_\d]*)/i);
    return match ? `iOS ${match[1].replace(/_/g, ".")}` : "iOS";
  }
  if (/Android/i.test(ua)) {
    const match = ua.match(/Android (\d+(?:\.\d+)?)/i);
    return match ? `Android ${match[1]}` : "Android";
  }
  if (/Mac OS X/i.test(ua)) return "macOS";
  if (/Linux/i.test(ua)) return "Linux";
  return "Unknown OS";
}

function detectBrowserFromUserAgent(ua: string): string {
  const edgMatch = ua.match(/Edg\/(\d+)/i);
  if (edgMatch) return `Microsoft Edge ${edgMatch[1]}`;

  const oprMatch = ua.match(/OPR\/(\d+)/i);
  if (oprMatch) return `Opera ${oprMatch[1]}`;

  const chromeMatch = ua.match(/Chrome\/(\d+)/i);
  if (chromeMatch) return `Google Chrome ${chromeMatch[1]}`;

  const firefoxMatch = ua.match(/Firefox\/(\d+)/i);
  if (firefoxMatch) return `Mozilla Firefox ${firefoxMatch[1]}`;

  const safariMatch = ua.match(/Version\/(\d+(?:\.\d+)?).*Safari/i);
  if (safariMatch) return `Apple Safari ${safariMatch[1]}`;

  return "Trình duyệt Web";
}

function normalizeClientIp(forwardedFor: string | null, realIp: string | null): string {
  const realTrimmed = realIp?.trim();
  const forwardedParts = forwardedFor
    ? forwardedFor
        .split(",")
        .map((part) => part.trim())
        .filter(Boolean)
    : [];
  const rawIp = realTrimmed || forwardedParts[forwardedParts.length - 1] || "127.0.0.1";
  return rawIp === "::1" || rawIp === "::ffff:127.0.0.1" ? "127.0.0.1" : rawIp.slice(0, 64);
}

/**
 * Thu thập và phân tích thông tin thiết bị (Device, Browser, OS, IP, Fingerprint)
 * kết hợp dữ liệu từ Client & HTTP Headers để phục vụ Single-Device Session Guard.
 */
export function extractDeviceMetadata(params: {
  userAgent: string | null;
  forwardedFor: string | null;
  realIp: string | null;
  clientFingerprint?: string;
  clientDeviceName?: string;
  clientBrowser?: string;
  clientOs?: string;
}): ParsedDeviceMetadata {
  const ua = params.userAgent || "Unknown User-Agent";
  const ipAddress = normalizeClientIp(params.forwardedFor, params.realIp);
  const detectedOs = detectOsFromUserAgent(ua);
  const detectedBrowser = detectBrowserFromUserAgent(ua);

  const os = (params.clientOs?.trim() || detectedOs).slice(0, 64);
  const browser = (params.clientBrowser?.trim() || detectedBrowser).slice(0, 64);

  const isMobile = /Mobile|Android|iPhone|iPad/i.test(ua);
  const formFactor = isMobile ? "Thiết bị Di động" : "Máy tính Desktop";
  const deviceName = (
    params.clientDeviceName?.trim() || `${os} (${formFactor}) — ${browser}`
  ).slice(0, 120);

  const rawFingerprintSeed = params.clientFingerprint?.trim()
    ? `${params.clientFingerprint.trim()}|${os}|${browser}|${ipAddress}`
    : `${ua}|${os}|${browser}|${ipAddress}`;

  const fpHash = crypto
    .createHash("sha256")
    .update(rawFingerprintSeed)
    .digest("hex")
    .slice(0, 16)
    .toUpperCase();

  const deviceFingerprint = `${os} | ${browser} | ${ipAddress} [FP:${fpHash}]`;

  return {
    deviceName,
    browser,
    os,
    ipAddress,
    deviceFingerprint,
  };
}
