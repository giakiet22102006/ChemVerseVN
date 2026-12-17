import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import { VerificationTokenType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { apiErrorResponse } from "@/lib/api-error";
import {
  ChemUserRole,
  extractDeviceMetadata,
  generateSixDigitOtp,
  getPortalHomeByRole,
  hashOtpCode,
  isValidGmailAddress,
  isValidStandardEmail,
  normalizeGmail,
  OTP_EXPIRY_MINUTES,
  SESSION_COOKIE_NAME,
  signChemSessionToken,
} from "@/lib/auth";
import {
  buildRegisterOtpEmailHtml,
  dispatchChemVerseEmail,
  isSimulatedInboxAllowed,
  signSimRegInboxCookie,
  SIM_REG_COOKIE_NAME,
} from "@/lib/mailer";
import { rotateSingleDeviceSession } from "@/lib/auth-session-rotation";
import { evaluateDistributedRateLimit } from "@/lib/redis";

async function handleUnverifiedLoginResponse(user: {
  id: string;
  email: string;
  fullName: string;
  role: string;
  grade: number;
}): Promise<NextResponse> {
  const existingToken = await prisma.verificationToken.findFirst({
    where: {
      userId: user.id,
      type: VerificationTokenType.REGISTER_VERIFY,
      expiresAt: { gt: new Date() },
    },
    orderBy: { createdAt: "desc" },
  });

  if (!existingToken) {
    const otpCode = generateSixDigitOtp();
    const otpCodeHash = hashOtpCode(otpCode);
    const expiresAt = new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000);

    await prisma.$transaction([
      prisma.verificationToken.deleteMany({
        where: { userId: user.id, type: VerificationTokenType.REGISTER_VERIFY },
      }),
      prisma.verificationToken.create({
        data: {
          userId: user.id,
          email: user.email,
          otpCodeHash,
          type: VerificationTokenType.REGISTER_VERIFY,
          expiresAt,
          attempts: 0,
        },
      }),
    ]);

    await dispatchChemVerseEmail({
      userId: user.id,
      toEmail: user.email,
      subject: `[ChemVerse VN] Mã OTP Kích Hoạt Tài Khoản Gmail (${otpCode})`,
      category: "REGISTER_OTP",
      otpCodeDisplay: otpCode,
      htmlContent: buildRegisterOtpEmailHtml({
        fullName: user.fullName,
        email: user.email,
        otpCode,
        expiresInMinutes: OTP_EXPIRY_MINUTES,
        roleLabel: user.role === "TEACHER" ? "Giáo viên" : `Học sinh Khối ${user.grade}`,
      }),
    });
  }

  const unverifiedResponse = NextResponse.json(
    {
      ok: false,
      code: "EMAIL_NOT_VERIFIED",
      error:
        "Tài khoản Gmail chưa xác thực mã OTP. Hệ thống đã gửi mã OTP 6 số, vui lòng xác thực để đăng nhập.",
      email: user.email,
      redirectTo: `/auth/verify-email?email=${encodeURIComponent(user.email)}`,
    },
    { status: 403 }
  );

  if (isSimulatedInboxAllowed()) {
    unverifiedResponse.cookies.set(SIM_REG_COOKIE_NAME, signSimRegInboxCookie(user.email), {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 600,
    });
  }

  return unverifiedResponse;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const rawEmail = String(body.email || "");
    const password = String(body.password || "");
    const clientDevice = body.deviceInfo || {};

    if (!isValidGmailAddress(rawEmail) && !isValidStandardEmail(rawEmail)) {
      return NextResponse.json(
        {
          ok: false,
          code: "GMAIL_REQUIRED",
          error: "Vui lòng nhập địa chỉ email hợp lệ (VD: @gmail.com hoặc email trường học .edu.vn).",
        },
        { status: 400 }
      );
    }

    if (!password) {
      return NextResponse.json(
        { ok: false, code: "PASSWORD_REQUIRED", error: "Vui lòng nhập mật khẩu." },
        { status: 400 }
      );
    }

    const email = normalizeGmail(rawEmail);
    const emailHash = crypto.createHash("sha256").update(email).digest("hex");
    const emailRateDecision = await evaluateDistributedRateLimit({
      bucketKey: `login:email:${emailHash}`,
      limit: 10,
      windowSeconds: 300,
    });
    if (!emailRateDecision.allowed) {
      return NextResponse.json(
        {
          ok: false,
          code: "RATE_LIMIT_EXCEEDED",
          error: `Bạn đã thử đăng nhập quá nhiều lần cho tài khoản này. Vui lòng thử lại sau ${emailRateDecision.resetSeconds} giây.`,
        },
        {
          status: 429,
          headers: { "Retry-After": String(emailRateDecision.resetSeconds) },
        }
      );
    }

    const user = await prisma.user.findUnique({ where: { email } });

    if (!user) {
      return NextResponse.json(
        {
          ok: false,
          code: "INVALID_CREDENTIALS",
          error: "Tài khoản Gmail hoặc mật khẩu không chính xác.",
        },
        { status: 401 }
      );
    }

    const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
    if (!isPasswordValid) {
      return NextResponse.json(
        {
          ok: false,
          code: "INVALID_CREDENTIALS",
          error: "Tài khoản Gmail hoặc mật khẩu không chính xác.",
        },
        { status: 401 }
      );
    }

    if (user.isLocked) {
      return NextResponse.json(
        {
          ok: false,
          code: "ACCOUNT_LOCKED",
          error: user.lockedByAdmin
            ? "Tài khoản đã bị Quản trị viên tạm khóa. Vui lòng liên hệ Quản trị viên để được mở khóa."
            : "Tài khoản đang ở trạng thái KHÓA BẢO MẬT KHẨN CẤP. Vui lòng sử dụng chức năng 'Quên mật khẩu' để xác thực OTP Gmail và mở khóa tài khoản.",
          email: user.email,
        },
        { status: 403 }
      );
    }

    if (!user.isEmailVerified) {
      return handleUnverifiedLoginResponse(user);
    }

    const deviceMeta = extractDeviceMetadata({
      userAgent: req.headers.get("user-agent"),
      forwardedFor: req.headers.get("x-forwarded-for"),
      realIp: req.headers.get("x-real-ip"),
      clientFingerprint: clientDevice.fingerprint,
      clientDeviceName: clientDevice.deviceName,
      clientBrowser: clientDevice.browser,
      clientOs: clientDevice.os,
    });

    const newSessionId = crypto.randomUUID();
    const { hadPreviousActiveSession } = await rotateSingleDeviceSession({
      user,
      deviceMeta,
      newSessionId,
      isGoogleLogin: false,
    });

    const role = user.role as ChemUserRole;
    const jwtToken = await signChemSessionToken({
      userId: user.id,
      email: user.email,
      fullName: user.fullName,
      role,
      grade: user.grade,
      sessionId: newSessionId,
      deviceFingerprint: deviceMeta.deviceFingerprint,
    });

    const redirectTo = getPortalHomeByRole(role);

    const response = NextResponse.json({
      ok: true,
      message: hadPreviousActiveSession
        ? "Đăng nhập thành công! Phiên làm việc trên thiết bị cũ đã bị ngắt và cảnh báo bảo mật đã được gửi về Gmail."
        : "Đăng nhập thành công vào hệ thống ChemVerse VN!",
      kickedPreviousDevice: hadPreviousActiveSession,
      redirectTo,
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        role,
        grade: user.grade,
        textbookSeries: user.textbookSeries,
        sessionId: newSessionId,
        deviceFingerprint: deviceMeta.deviceFingerprint,
      },
    });

    response.cookies.set(SESSION_COOKIE_NAME, jwtToken, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24,
    });

    return response;
  } catch (err) {
    return apiErrorResponse(
      err,
      { route: "POST /api/auth/login" },
      "Lỗi máy chủ khi xử lý đăng nhập."
    );
  }
}
