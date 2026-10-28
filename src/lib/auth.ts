import { SignJWT, jwtVerify } from "jose";
import crypto from "crypto";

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

const JWT_SECRET_KEY = new TextEncoder().encode(getJwtSecret());

export const SESSION_COOKIE_NAME = "chemverse_session";
export const OTP_EXPIRY_MINUTES = 5; // Thời hạn mã OTP đúng 5 phút theo chuẩn bảo mật
export const MAX_OTP_ATTEMPTS = 5;   // Chống brute-force: tối đa 5 lần nhập sai

// Chỉ chấp nhận định dạng địa chỉ @gmail.com hợp lệ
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

export async function signChemSessionToken(payload: ChemSessionPayload): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("24h")
    .sign(JWT_SECRET_KEY);
}

export async function verifyChemSessionToken(token: string): Promise<ChemSessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, JWT_SECRET_KEY);
    if (!payload.userId || !payload.sessionId || !payload.role || !payload.email) {
      return null;
    }
    return payload as unknown as ChemSessionPayload;
  } catch {
    return null;
  }
}

export async function signEmergencyLockToken(payload: Omit<EmergencyLockPayload, "purpose">): Promise<string> {
  return new SignJWT({
    purpose: "EMERGENCY_LOCK",
    ...payload,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("24h")
    .sign(JWT_SECRET_KEY);
}

export async function verifyEmergencyLockToken(token: string): Promise<EmergencyLockPayload | null> {
  try {
    const { payload } = await jwtVerify(token, JWT_SECRET_KEY);
    if (payload.purpose !== "EMERGENCY_LOCK" || !payload.userId || !payload.email) {
      return null;
    }
    return payload as unknown as EmergencyLockPayload;
  } catch {
    return null;
  }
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

  // 1. Địa chỉ IP
  const rawIp =
    params.forwardedFor?.split(",")[0]?.trim() ||
    params.realIp?.trim() ||
    "127.0.0.1";
  const ipAddress = rawIp === "::1" || rawIp === "::ffff:127.0.0.1" ? "127.0.0.1" : rawIp;

  // 2. Nhận diện Hệ điều hành (OS)
  let detectedOs = "Unknown OS";
  if (/Windows NT 10\.0/i.test(ua)) {
    detectedOs = "Windows 10/11";
  } else if (/Windows NT/i.test(ua)) {
    detectedOs = "Windows";
  } else if (/iPhone|iPad|iPod/i.test(ua)) {
    const match = ua.match(/OS (\d+[_\d]*)/i);
    detectedOs = match ? `iOS ${match[1].replace(/_/g, ".")}` : "iOS";
  } else if (/Android/i.test(ua)) {
    const match = ua.match(/Android (\d+(?:\.\d+)?)/i);
    detectedOs = match ? `Android ${match[1]}` : "Android";
  } else if (/Mac OS X/i.test(ua)) {
    detectedOs = "macOS";
  } else if (/Linux/i.test(ua)) {
    detectedOs = "Linux";
  }

  // 3. Nhận diện Trình duyệt (Browser)
  let detectedBrowser = "Trình duyệt Web";
  const edgMatch = ua.match(/Edg\/(\d+)/i);
  const oprMatch = ua.match(/OPR\/(\d+)/i);
  const chromeMatch = ua.match(/Chrome\/(\d+)/i);
  const firefoxMatch = ua.match(/Firefox\/(\d+)/i);
  const safariMatch = ua.match(/Version\/(\d+(?:\.\d+)?).*Safari/i);

  if (edgMatch) {
    detectedBrowser = `Microsoft Edge ${edgMatch[1]}`;
  } else if (oprMatch) {
    detectedBrowser = `Opera ${oprMatch[1]}`;
  } else if (chromeMatch) {
    detectedBrowser = `Google Chrome ${chromeMatch[1]}`;
  } else if (firefoxMatch) {
    detectedBrowser = `Mozilla Firefox ${firefoxMatch[1]}`;
  } else if (safariMatch) {
    detectedBrowser = `Apple Safari ${safariMatch[1]}`;
  }

  const os = (params.clientOs?.trim() || detectedOs).slice(0, 64);
  const browser = (params.clientBrowser?.trim() || detectedBrowser).slice(0, 64);

  const isMobile = /Mobile|Android|iPhone|iPad/i.test(ua);
  const formFactor = isMobile ? "Thiết bị Di động" : "Máy tính Desktop";
  const deviceName = (
    params.clientDeviceName?.trim() || `${os} (${formFactor}) — ${browser}`
  ).slice(0, 120);

  // 4. Dấu vân tay thiết bị (Device Fingerprint)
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
