import crypto from "crypto";
import nodemailer from "nodemailer";
import { prisma } from "./prisma";
import { logStructuredEvent } from "./observability";
import { getJwtSecret } from "./auth-shared";
import {
  appendEmailToEmergencyLockUrl,
  buildNewDeviceAlertEmailHtml,
  buildPasswordResetOtpEmailHtml,
  buildRegisterOtpEmailHtml,
  escapeHtml,
} from "./mailer-templates";

export {
  appendEmailToEmergencyLockUrl,
  buildNewDeviceAlertEmailHtml,
  buildPasswordResetOtpEmailHtml,
  buildRegisterOtpEmailHtml,
  escapeHtml,
};

/**
 * CHEMVERSE VN — DỊCH VỤ EMAIL GMAIL SMTP + HỘP THƯ GMAIL GIẢ LẬP IN-APP
 * Đảm bảo gửi mã OTP 6 số (Đăng ký & Quên mật khẩu) và Cảnh báo Thiết bị lạ
 * vừa qua SMTP thực tế (nếu cấu hình App Password), vừa lưu trực tiếp vào
 * bảng SimulatedEmail để hiển thị ngay tức khắc trên góc màn hình khi kiểm thử.
 */

export const SIM_REG_COOKIE_NAME = "chemverse_sim_reg";
const SIM_REG_TTL_MS = 10 * 60 * 1000;

/**
 * Ký cookie HMAC-SHA256 phạm vi hẹp (10 phút) cho luồng đăng ký chưa đăng nhập
 * để người dùng chỉ đọc được REGISTER_OTP của chính email vừa đăng ký.
 */
export function signSimRegInboxCookie(email: string): string {
  const normalizedEmail = email.trim().toLowerCase();
  const payload = {
    email: normalizedEmail,
    exp: Date.now() + SIM_REG_TTL_MS,
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sigB64 = crypto
    .createHmac("sha256", getJwtSecret())
    .update(payloadB64)
    .digest("base64url");
  return `${payloadB64}.${sigB64}`;
}

/**
 * Xác thực chữ ký HMAC-SHA256 và thời hạn 10 phút của cookie `chemverse_sim_reg`.
 */
export function verifySimRegInboxCookie(token: string): { email: string } | null {
  if (!token || typeof token !== "string") {
    return null;
  }

  const parts = token.split(".");
  if (parts.length !== 2) {
    return null;
  }

  const [payloadB64, sigB64] = parts;
  if (!payloadB64 || !sigB64) {
    return null;
  }

  try {
    const expectedSigB64 = crypto
      .createHmac("sha256", getJwtSecret())
      .update(payloadB64)
      .digest("base64url");

    const actualBuf = Buffer.from(sigB64, "utf8");
    const expectedBuf = Buffer.from(expectedSigB64, "utf8");
    if (actualBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(actualBuf, expectedBuf)) {
      return null;
    }

    const parsed = JSON.parse(Buffer.from(payloadB64, "base64url").toString("utf8")) as {
      email?: unknown;
      exp?: unknown;
    };

    if (
      typeof parsed?.email !== "string" ||
      !parsed.email.trim() ||
      typeof parsed?.exp !== "number" ||
      !Number.isFinite(parsed.exp)
    ) {
      return null;
    }

    if (Date.now() >= parsed.exp) {
      return null;
    }

    return { email: parsed.email.trim().toLowerCase() };
  } catch {
    return null;
  }
}

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || "smtp.gmail.com",
  port: Number(process.env.SMTP_PORT || 587),
  secure: false,
  connectionTimeout: 10_000,
  greetingTimeout: 10_000,
  socketTimeout: 15_000,
  auth: {
    user: process.env.SMTP_USER || "chemverse.vn.lab@gmail.com",
    pass: process.env.SMTP_PASS || "",
  },
});

export function isSimulatedSmtp(): boolean {
  return (
    !process.env.SMTP_PASS ||
    process.env.SMTP_PASS === "simulated-app-password-for-local-testing"
  );
}

/**
 * Kiểm tra xem Hộp thư Giả lập In-App có được phép hiển thị và lưu OTP rõ hay không.
 * Ở môi trường Production, mặc định khóa hoàn toàn trừ khi bật tường minh `ALLOW_SIMULATED_EMAIL="true"`.
 */
export function isSimulatedInboxAllowed(): boolean {
  if (process.env.NODE_ENV === "production" && process.env.ALLOW_SIMULATED_EMAIL !== "true") {
    return false;
  }
  return isSimulatedSmtp();
}

export function redactOtpForSimulatedStorage(params: {
  subject: string;
  htmlContent: string;
  otpCodeDisplay?: string;
  category: "REGISTER_OTP" | "RESET_PASSWORD_OTP" | "SECURITY_NEW_DEVICE_ALERT";
}): {
  otpCodeDisplay: null;
  subject: string;
  htmlContent: string;
} {
  let safeSubject = params.subject;
  let safeHtml = params.htmlContent;

  const rawOtp = params.otpCodeDisplay?.trim();
  if (rawOtp) {
    const escapedOtp = escapeHtml(rawOtp);
    safeSubject = safeSubject.split(rawOtp).join("******");
    safeHtml = safeHtml.split(rawOtp).join("******");
    if (escapedOtp !== rawOtp) {
      safeHtml = safeHtml.split(escapedOtp).join("******");
    }
  }

  if (params.category === "REGISTER_OTP" || params.category === "RESET_PASSWORD_OTP") {
    safeSubject = safeSubject.replace(/(?<!#)\b\d{6}\b/g, "******");
    safeHtml = safeHtml.replace(/(?<!#)\b\d{6}\b/g, "******");
  }

  return {
    otpCodeDisplay: null,
    subject: safeSubject,
    htmlContent: safeHtml,
  };
}

/**
 * Gửi email qua Gmail SMTP thật nếu đã cấu hình mật khẩu ứng dụng.
 */
export async function sendSmtpEmailIfConfigured(params: {
  to: string;
  subject: string;
  html: string;
  replyTo?: string;
}): Promise<boolean> {
  if (isSimulatedSmtp()) {
    return false;
  }

  try {
    const senderUser = process.env.SMTP_USER || "chemverse.vn.lab@gmail.com";
    const fromHeader =
      process.env.MAIL_FROM && process.env.MAIL_FROM.includes(senderUser)
        ? process.env.MAIL_FROM
        : `ChemVerse VN <${senderUser}>`;

    await transporter.sendMail({
      from: fromHeader,
      to: params.to,
      replyTo: params.replyTo,
      subject: params.subject,
      html: params.html,
    });
    return true;
  } catch (err) {
    logStructuredEvent("warn", "mailer_smtp_fallback_in_app", {
      error: err instanceof Error ? err.message : String(err),
    });
    return false;
  }
}

const EMERGENCY_LOCK_TOKEN_PARAM_PATTERN =
  /(\/auth\/emergency-lock\?[^"'\s<>]*?(?:^|[?&])token=)[^&"'\s<>]+/gi;

/**
 * Che toàn bộ plaintext `emergencyLockToken` trước khi lưu vào bảng `SimulatedEmail`
 * để tránh rò rỉ token khóa tài khoản khẩn cấp qua CSDL hoặc giao diện đọc log.
 */
export function redactEmergencyLockTokenInUrl(url: string): string {
  try {
    const parsed = new URL(url);
    if (parsed.searchParams.has("token")) {
      parsed.searchParams.set("token", "[REDACTED]");
    }
    return parsed.toString();
  } catch {
    return url.replace(/([?&]token=)[^&#\s]+/gi, "$1[REDACTED]");
  }
}

export function redactEmergencyLockTokensInHtml(html: string): string {
  return html
    .replace(EMERGENCY_LOCK_TOKEN_PARAM_PATTERN, "$1[REDACTED]")
    .replace(/(emergency-lock\?[^"'\s<>]*?token=)[^&"'\s<>]+/gi, "$1[REDACTED]");
}

export async function dispatchChemVerseEmail(params: {
  userId?: string;
  toEmail: string;
  subject: string;
  category: "REGISTER_OTP" | "RESET_PASSWORD_OTP" | "SECURITY_NEW_DEVICE_ALERT";
  otpCodeDisplay?: string;
  htmlContent: string;
  deviceMeta?: {
    newDevice: string;
    browser: string;
    os: string;
    ipAddress: string;
    revokedDevice?: string;
    loginTime: string;
    emergencyLockUrl?: string;
  };
}) {
  const normalizedToEmail = params.toEmail.toLowerCase().trim();
  const normalizedDeviceMeta = params.deviceMeta
    ? {
        ...params.deviceMeta,
        ...(params.deviceMeta.emergencyLockUrl
          ? {
              emergencyLockUrl: redactEmergencyLockTokenInUrl(
                appendEmailToEmergencyLockUrl(
                  params.deviceMeta.emergencyLockUrl,
                  normalizedToEmail
                )
              ),
            }
          : {}),
      }
    : undefined;

  const allowSimulated = isSimulatedInboxAllowed();
  const isOtpCategory =
    params.category === "REGISTER_OTP" || params.category === "RESET_PASSWORD_OTP";

  // 1. Khi hộp thư giả lập bị tắt (VD: Production), bỏ qua ghi bảng SimulatedEmail cho OTP
  // để tránh lưu bản ghi dư thừa; vẫn giữ SECURITY_NEW_DEVICE_ALERT làm audit trail (đã che token).
  let simulatedMail = null;
  if (allowSimulated || !isOtpCategory) {
    const redactedStorage = allowSimulated
      ? null
      : redactOtpForSimulatedStorage({
          subject: params.subject,
          htmlContent: params.htmlContent,
          otpCodeDisplay: params.otpCodeDisplay,
          category: params.category,
        });

    const storedHtmlContent = redactEmergencyLockTokensInHtml(
      redactedStorage ? redactedStorage.htmlContent : params.htmlContent
    );

    simulatedMail = await prisma.simulatedEmail.create({
      data: {
        userId: params.userId ?? null,
        toEmail: normalizedToEmail,
        subject: redactedStorage ? redactedStorage.subject : params.subject,
        category: params.category,
        otpCodeDisplay: redactedStorage ? null : (params.otpCodeDisplay ?? null),
        htmlContent: storedHtmlContent,
        deviceMetaJson: normalizedDeviceMeta ? JSON.stringify(normalizedDeviceMeta) : null,
        isRead: false,
      },
    });
  }

  // 2. Gửi email nội dung gốc (không che OTP / emergencyLockToken) qua Gmail SMTP thực tế nếu đã cấu hình
  await sendSmtpEmailIfConfigured({
    to: normalizedToEmail,
    subject: params.subject,
    html: params.htmlContent,
  });

  return simulatedMail;
}
