import crypto from "crypto";
import nodemailer from "nodemailer";
import { prisma } from "./prisma";

/**
 * CHEMVERSE VN — DỊCH VỤ EMAIL GMAIL SMTP + HỘP THƯ GMAIL GIẢ LẬP IN-APP
 * Đảm bảo gửi mã OTP 6 số (Đăng ký & Quên mật khẩu) và Cảnh báo Thiết bị lạ
 * vừa qua SMTP thực tế (nếu cấu hình App Password), vừa lưu trực tiếp vào
 * bảng SimulatedEmail để hiển thị ngay tức khắc trên góc màn hình khi kiểm thử.
 */

export const SIM_REG_COOKIE_NAME = "chemverse_sim_reg";
const SIM_REG_TTL_MS = 10 * 60 * 1000;

function getSimRegSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    if (process.env.NODE_ENV === "production") {
      throw new Error(
        "FATAL SECURITY CONFIGURATION: JWT_SECRET environment variable is required in production!"
      );
    }
    return "chemverse-dev-secret";
  }
  return secret;
}

/**
 * Escape ký tự HTML nhạy cảm trước khi chèn vào template email hoặc SimulatedEmail.
 */
export function escapeHtml(input: string): string {
  return String(input)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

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
    .createHmac("sha256", getSimRegSecret())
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
      .createHmac("sha256", getSimRegSecret())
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

/**
 * Đảm bảo liên kết khóa khẩn cấp luôn mang tham số `&email=...` phục vụ trang xác nhận & khôi phục.
 */
export function appendEmailToEmergencyLockUrl(rawUrl: string, toEmail: string): string {
  const normalizedEmail = toEmail.toLowerCase().trim();
  if (!rawUrl || !normalizedEmail) {
    return rawUrl;
  }
  try {
    const parsed = new URL(rawUrl);
    if (parsed.searchParams.has("email")) {
      return rawUrl;
    }
    const separator = rawUrl.includes("?") ? "&" : "?";
    return `${rawUrl}${separator}email=${encodeURIComponent(normalizedEmail)}`;
  } catch {
    if (/[?&]email=/.test(rawUrl)) {
      return rawUrl;
    }
    const separator = rawUrl.includes("?") ? "&" : "?";
    return `${rawUrl}${separator}email=${encodeURIComponent(normalizedEmail)}`;
  }
}

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || "smtp.gmail.com",
  port: Number(process.env.SMTP_PORT || 587),
  secure: false,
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
    console.warn(
      "[ChemVerse Mailer] SMTP thực tế chưa cấu hình hoặc ngoại tuyến, đã chuyển tiếp an toàn vào In-App Gmail Inbox:",
      err
    );
    return false;
  }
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
              emergencyLockUrl: appendEmailToEmergencyLockUrl(
                params.deviceMeta.emergencyLockUrl,
                normalizedToEmail
              ),
            }
          : {}),
      }
    : undefined;

  const allowSimulated = isSimulatedInboxAllowed();
  const redactedStorage = allowSimulated
    ? null
    : redactOtpForSimulatedStorage({
        subject: params.subject,
        htmlContent: params.htmlContent,
        otpCodeDisplay: params.otpCodeDisplay,
        category: params.category,
      });

  // 1. Lưu vào bảng SimulatedEmail: nếu Production tắt hộp thư giả lập thì che toàn bộ mã OTP plaintext
  const simulatedMail = await prisma.simulatedEmail.create({
    data: {
      userId: params.userId ?? null,
      toEmail: normalizedToEmail,
      subject: redactedStorage ? redactedStorage.subject : params.subject,
      category: params.category,
      otpCodeDisplay: redactedStorage ? null : (params.otpCodeDisplay ?? null),
      htmlContent: redactedStorage ? redactedStorage.htmlContent : params.htmlContent,
      deviceMetaJson: normalizedDeviceMeta ? JSON.stringify(normalizedDeviceMeta) : null,
      isRead: false,
    },
  });

  // 2. Gửi email nội dung gốc (không che OTP) qua Gmail SMTP thực tế nếu đã cấu hình
  await sendSmtpEmailIfConfigured({
    to: normalizedToEmail,
    subject: params.subject,
    html: params.htmlContent,
  });

  return simulatedMail;
}

/**
 * Template HTML Hóa học (Molecular Lab UI) cho Email OTP Xác thực Đăng ký Gmail
 */
export function buildRegisterOtpEmailHtml(params: {
  fullName: string;
  email: string;
  otpCode: string;
  expiresInMinutes: number;
  roleLabel: string;
}): string {
  const safeName = escapeHtml(params.fullName);
  const safeEmail = escapeHtml(params.email);
  const safeOtp = escapeHtml(params.otpCode);
  const safeRoleLabel = escapeHtml(params.roleLabel);

  return `
  <div style="font-family:'Segoe UI',Inter,Roboto,sans-serif;background-color:#0A0F1D;color:#F1F5F9;padding:28px;border-radius:16px;border:1px solid rgba(0,245,212,0.45);max-width:600px;margin:0 auto;">
    <div style="display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid rgba(148,163,184,0.2);padding-bottom:16px;margin-bottom:20px;">
      <div>
        <span style="display:inline-block;background:rgba(0,245,212,0.14);color:#00F5D4;border:1px solid rgba(0,245,212,0.4);padding:4px 10px;border-radius:999px;font-size:11px;font-weight:700;letter-spacing:1px;">
          MOLECULAR SECURITY LAB • CuSO₄·5H₂O
        </span>
        <h2 style="color:#FFFFFF;margin:10px 0 0 0;font-size:20px;">🧪 Xác Thực Tài Khoản Gmail — ChemVerse VN</h2>
      </div>
    </div>

    <p style="font-size:14px;line-height:1.6;color:#CBD5E1;margin:0 0 12px 0;">
      Xin chào <strong style="color:#FFFFFF;">${safeName}</strong> (<span style="color:#00F5D4;">${safeRoleLabel}</span>),
    </p>
    <p style="font-size:14px;line-height:1.6;color:#CBD5E1;margin:0 0 18px 0;">
      Bạn vừa đăng ký tài khoản học tập Hóa học THPT trên <strong>ChemVerse VN</strong> với địa chỉ Gmail <strong>${safeEmail}</strong>. Vui lòng nhập mã xúc tác xác thực OTP 6 chữ số dưới đây để kích hoạt tài khoản:
    </p>

    <div style="text-align:center;margin:24px 0;">
      <div style="display:inline-block;background:#111827;border:2px solid #00F5D4;box-shadow:0 0 24px rgba(0,245,212,0.25);border-radius:14px;padding:16px 32px;">
        <div style="font-size:11px;color:#94A3B8;text-transform:uppercase;letter-spacing:2px;margin-bottom:6px;">MÃ XÁC THỰC OTP (SHA-256 PROTECTED)</div>
        <div style="font-family:'Courier New',monospace;font-size:34px;font-weight:900;letter-spacing:10px;color:#00F5D4;">${safeOtp}</div>
      </div>
    </div>

    <div style="background:rgba(245,158,11,0.1);border-left:4px solid #F59E0B;padding:12px 16px;border-radius:8px;font-size:12.5px;color:#FDE68A;line-height:1.5;">
      <strong>⏱ Thời hạn hiệu lực:</strong> Mã OTP có hiệu lực trong vòng <strong>${params.expiresInMinutes} phút</strong> và chỉ cho phép nhập sai tối đa <strong>5 lần</strong>.<br/>
      Tuyệt đối không chia sẻ mã này cho bất kỳ ai để bảo vệ tài khoản học tập của bạn.
    </div>

    <p style="font-size:11px;color:#64748B;margin-top:20px;border-top:1px solid rgba(148,163,184,0.15);padding-top:12px;">
      ChemVerse VN — Nền tảng Học tập, Ôn tập & Luyện thi Môn Hóa học THPT (GDPT 2018 & Cấu trúc Đề thi 2025).
    </p>
  </div>
  `;
}

/**
 * Template HTML Hóa học cho Email Khôi phục Mật khẩu (Forgot Password / Emergency Reset)
 */
export function buildPasswordResetOtpEmailHtml(params: {
  fullName: string;
  email: string;
  otpCode: string;
  expiresInMinutes: number;
  isEmergency?: boolean;
}): string {
  const accent = params.isEmergency ? "#FF2A85" : "#8B5CF6";
  const badgeText = params.isEmergency
    ? "EMERGENCY ACCOUNT LOCK • KHÔI PHỤC KHẨN CẤP"
    : "PASSWORD RECOVERY LAB • KMnO₄ PROTOCOL";
  const safeName = escapeHtml(params.fullName);
  const safeEmail = escapeHtml(params.email);
  const safeOtp = escapeHtml(params.otpCode);

  return `
  <div style="font-family:'Segoe UI',Inter,Roboto,sans-serif;background-color:#0A0F1D;color:#F1F5F9;padding:28px;border-radius:16px;border:1px solid ${accent};max-width:600px;margin:0 auto;">
    <span style="display:inline-block;background:rgba(139,92,246,0.16);color:${accent};border:1px solid ${accent};padding:4px 10px;border-radius:999px;font-size:11px;font-weight:700;letter-spacing:1px;">
      ${badgeText}
    </span>
    <h2 style="color:#FFFFFF;margin:12px 0 12px 0;font-size:20px;">
      ${params.isEmergency ? "🚨 Tài Khoản Đã Khóa Bảo Vệ — Mã Đổi Mật Khẩu Khẩn Cấp" : "🔐 Mã Khôi Phục Mật Khẩu Gmail — ChemVerse VN"}
    </h2>

    <p style="font-size:14px;line-height:1.6;color:#CBD5E1;">
      Xin chào <strong style="color:#FFFFFF;">${safeName}</strong> (${safeEmail}),
    </p>
    <p style="font-size:14px;line-height:1.6;color:#CBD5E1;">
      ${
        params.isEmergency
          ? "Hệ thống đã lập tức <strong>khóa tạm thời tài khoản và ngắt kết nối toàn bộ thiết bị đang đăng nhập</strong> theo yêu cầu bảo mật khẩn cấp của bạn. Hãy sử dụng mã OTP 6 chữ số dưới đây để đặt mật khẩu mới và mở khóa tài khoản:"
          : "Hệ thống nhận được yêu cầu đặt lại mật khẩu cho tài khoản ChemVerse VN của bạn. Sử dụng mã khôi phục 6 chữ số dưới đây:"
      }
    </p>

    <div style="text-align:center;margin:24px 0;">
      <div style="display:inline-block;background:#111827;border:2px solid ${accent};border-radius:14px;padding:16px 32px;">
        <div style="font-size:11px;color:#94A3B8;text-transform:uppercase;letter-spacing:2px;margin-bottom:6px;">MÃ KHÔI PHỤC 6 SỐ</div>
        <div style="font-family:'Courier New',monospace;font-size:34px;font-weight:900;letter-spacing:10px;color:${accent};">${safeOtp}</div>
      </div>
    </div>

    <div style="background:rgba(255,42,133,0.1);border-left:4px solid #FF2A85;padding:12px 16px;border-radius:8px;font-size:12.5px;color:#FECDD3;line-height:1.5;">
      <strong>🛡 Cơ chế Chống Brute-Force:</strong> Mã có thời hạn <strong>${params.expiresInMinutes} phút</strong> và tự động hủy nếu nhập sai quá <strong>5 lần</strong>. Ngay khi đổi mật khẩu thành công, toàn bộ thiết bị đang đăng nhập sẽ bị đăng xuất tức thời.
    </div>
  </div>
  `;
}

/**
 * Template HTML Cảnh báo Đăng nhập Thiết bị Mới + Nút Khóa Tài Khoản & Đổi Mật Khẩu Khẩn Cấp
 */
export function buildNewDeviceAlertEmailHtml(params: {
  fullName: string;
  email: string;
  newDevice: string;
  browser: string;
  os: string;
  ipAddress: string;
  revokedDevice?: string;
  loginTime: string;
  emergencyLockUrl: string;
}): string {
  const safeName = escapeHtml(params.fullName);
  const safeEmail = escapeHtml(params.email);
  const safeNewDevice = escapeHtml(params.newDevice);
  const safeBrowser = escapeHtml(params.browser);
  const safeOs = escapeHtml(params.os);
  const safeIp = escapeHtml(params.ipAddress);
  const safeLoginTime = escapeHtml(params.loginTime);
  const safeRevokedDevice = params.revokedDevice ? escapeHtml(params.revokedDevice) : "";
  const safeLockUrl = escapeHtml(appendEmailToEmergencyLockUrl(params.emergencyLockUrl, params.email));

  return `
  <div style="font-family:'Segoe UI',Inter,Roboto,sans-serif;background-color:#0A0F1D;color:#F1F5F9;padding:28px;border-radius:16px;border:2px solid #FF2A85;max-width:620px;margin:0 auto;">
    <span style="display:inline-block;background:rgba(255,42,133,0.18);color:#FF2A85;border:1px solid rgba(255,42,133,0.5);padding:4px 12px;border-radius:999px;font-size:11px;font-weight:800;letter-spacing:1px;">
      PHENOLPHTHALEIN RED ALERT • SINGLE-DEVICE SESSION GUARD
    </span>

    <h2 style="color:#FF2A85;margin:12px 0;font-size:20px;">
      🚨 CẢNH BÁO BẢO MẬT: Phát Hiện Đăng Nhập Từ Thiết Bị Mới!
    </h2>

    <p style="font-size:14px;line-height:1.6;color:#E2E8F0;">
      Xin chào <strong>${safeName}</strong> (<strong>${safeEmail}</strong>),
    </p>
    <p style="font-size:14px;line-height:1.6;color:#CBD5E1;">
      Tài khoản ChemVerse VN của bạn vừa được đăng nhập thành công trên một thiết bị khác. Theo chính sách <strong>Single-Device Session Guard</strong> (chỉ cho phép 1 thiết bị hoạt động tại một thời điểm), phiên làm việc cũ đã bị ngắt kết nối ngay lập tức:
    </p>

    <div style="background:#111827;border:1px solid rgba(255,42,133,0.35);border-left:4px solid #FF2A85;border-radius:10px;padding:16px 20px;margin:18px 0;font-size:13px;line-height:1.8;">
      <div><strong style="color:#94A3B8;">• Thiết bị vừa đăng nhập:</strong> <span style="color:#FFFFFF;font-weight:700;">${safeNewDevice}</span></div>
      <div><strong style="color:#94A3B8;">• Trình duyệt / Hệ điều hành:</strong> <span style="color:#00F5D4;">${safeBrowser} (${safeOs})</span></div>
      <div><strong style="color:#94A3B8;">• Địa chỉ IP ghi nhận:</strong> <span style="color:#F59E0B;font-family:monospace;">${safeIp}</span></div>
      <div><strong style="color:#94A3B8;">• Thời gian đăng nhập:</strong> <span style="color:#FFFFFF;">${safeLoginTime}</span></div>
      ${
        safeRevokedDevice
          ? `<div><strong style="color:#94A3B8;">• Phiên cũ đã bị ngắt:</strong> <span style="color:#FDA4AF;">${safeRevokedDevice}</span></div>`
          : ""
      }
    </div>

    <div style="background:rgba(255,42,133,0.12);border:1px solid rgba(255,42,133,0.4);border-radius:12px;padding:18px;text-align:center;margin:22px 0;">
      <p style="margin:0 0 14px 0;font-size:13.5px;color:#FFE4E6;">
        <strong>Không phải bạn thực hiện đăng nhập này?</strong><br/>
        Nếu bạn nghi ngờ mật khẩu bị lộ, hãy nhấn nút dưới đây để lập tức khóa phiên kẻ xâm nhập và đổi mật khẩu khẩn cấp:
      </p>
      <a href="${safeLockUrl}" style="display:inline-block;background:linear-gradient(90deg,#FF2A85,#E11D48);color:#FFFFFF;font-weight:800;font-size:13.5px;text-decoration:none;padding:12px 24px;border-radius:10px;box-shadow:0 6px 20px rgba(255,42,133,0.4);">
        🔒 Khóa tài khoản &amp; Đổi mật khẩu khẩn cấp
      </a>
    </div>

    <p style="font-size:11.5px;color:#64748B;margin-top:16px;">
      Nếu chính bạn vừa chuyển sang thiết bị mới để học tập, bạn có thể yên tâm bỏ qua cảnh báo này.
    </p>
  </div>
  `;
}
