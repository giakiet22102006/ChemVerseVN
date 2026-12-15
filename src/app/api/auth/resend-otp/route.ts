import { NextRequest, NextResponse } from "next/server";
import { VerificationTokenType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { apiErrorResponse } from "@/lib/api-error";
import {
  generateSixDigitOtp,
  hashOtpCode,
  isValidGmailAddress,
  normalizeGmail,
  OTP_EXPIRY_MINUTES,
} from "@/lib/auth";
import {
  buildPasswordResetOtpEmailHtml,
  buildRegisterOtpEmailHtml,
  dispatchChemVerseEmail,
  signSimRegInboxCookie,
  SIM_REG_COOKIE_NAME,
} from "@/lib/mailer";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const rawEmail = String(body.email || "");
    const rawType = String(body.type || "REGISTER_VERIFY").toUpperCase();

    if (!isValidGmailAddress(rawEmail)) {
      return NextResponse.json(
        {
          ok: false,
          code: "GMAIL_REQUIRED",
          error: "Địa chỉ email phải có đuôi @gmail.com hợp lệ.",
        },
        { status: 400 }
      );
    }

    const email = normalizeGmail(rawEmail);
    const tokenType: VerificationTokenType =
      rawType === "PASSWORD_RESET"
        ? VerificationTokenType.PASSWORD_RESET
        : VerificationTokenType.REGISTER_VERIFY;

    const neutralPayload = {
      ok: true,
      message: `Nếu địa chỉ Gmail ${email} hợp lệ và đủ điều kiện, mã OTP 6 chữ số mới đã được gửi tới hộp thư của bạn (hiệu lực trong ${OTP_EXPIRY_MINUTES} phút).`,
      expiresInSeconds: OTP_EXPIRY_MINUTES * 60,
    };

    const user = await prisma.user.findUnique({ where: { email } });
    // Chống Account Enumeration: không tiết lộ email chưa tồn tại hoặc đã xác thực
    if (!user || (tokenType === VerificationTokenType.REGISTER_VERIFY && user.isEmailVerified)) {
      return NextResponse.json(neutralPayload);
    }

    // Chống spam gửi lại liên tục (cách nhau tối thiểu 15 giây)
    const latestToken = await prisma.verificationToken.findFirst({
      where: { userId: user.id, type: tokenType },
      orderBy: { createdAt: "desc" },
    });

    if (latestToken && Date.now() - latestToken.createdAt.getTime() < 15_000) {
      const waitSec = Math.ceil((15_000 - (Date.now() - latestToken.createdAt.getTime())) / 1000);
      return NextResponse.json(
        {
          ok: false,
          code: "RESEND_COOLDOWN",
          error: `Vui lòng đợi ${waitSec} giây trước khi yêu cầu gửi lại mã OTP mới.`,
        },
        { status: 429 }
      );
    }

    const otpCode = generateSixDigitOtp();
    const otpCodeHash = hashOtpCode(otpCode);
    const expiresAt = new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000);

    await prisma.$transaction([
      prisma.verificationToken.deleteMany({
        where: { userId: user.id, type: tokenType },
      }),
      prisma.verificationToken.create({
        data: {
          userId: user.id,
          email: user.email,
          otpCodeHash,
          type: tokenType,
          expiresAt,
          attempts: 0,
        },
      }),
    ]);

    if (tokenType === VerificationTokenType.REGISTER_VERIFY) {
      const htmlContent = buildRegisterOtpEmailHtml({
        fullName: user.fullName,
        email: user.email,
        otpCode,
        expiresInMinutes: OTP_EXPIRY_MINUTES,
        roleLabel:
          user.role === "TEACHER" ? "Giáo viên Hóa THPT" : `Học sinh Khối ${user.grade}`,
      });

      await dispatchChemVerseEmail({
        userId: user.id,
        toEmail: user.email,
        subject: `[ChemVerse VN] Cấp Lại Mã OTP Kích Hoạt Tài Khoản (${otpCode})`,
        category: "REGISTER_OTP",
        otpCodeDisplay: otpCode,
        htmlContent,
      });
    } else {
      const htmlContent = buildPasswordResetOtpEmailHtml({
        fullName: user.fullName,
        email: user.email,
        otpCode,
        expiresInMinutes: OTP_EXPIRY_MINUTES,
      });

      await dispatchChemVerseEmail({
        userId: user.id,
        toEmail: user.email,
        subject: `[ChemVerse VN] Cấp Lại Mã Khôi Phục Mật Khẩu (${otpCode})`,
        category: "RESET_PASSWORD_OTP",
        otpCodeDisplay: otpCode,
        htmlContent,
      });
    }

    const response = NextResponse.json(neutralPayload);

    if (!user.isEmailVerified && tokenType === VerificationTokenType.REGISTER_VERIFY) {
      response.cookies.set(SIM_REG_COOKIE_NAME, signSimRegInboxCookie(user.email), {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: 600,
      });
    }

    return response;
  } catch (err) {
    return apiErrorResponse(
      err,
      { route: "POST /api/auth/resend-otp" },
      "Lỗi máy chủ khi gửi lại mã OTP."
    );
  }
}
