import { NextRequest, NextResponse } from "next/server";
import { VerificationTokenType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { captureServerException } from "@/lib/observability";
import {
  generateSixDigitOtp,
  hashOtpCode,
  isValidGmailAddress,
  isValidStandardEmail,
  normalizeGmail,
  OTP_EXPIRY_MINUTES,
} from "@/lib/auth";
import { buildPasswordResetOtpEmailHtml, dispatchChemVerseEmail } from "@/lib/mailer";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const rawEmail = String(body.email || "");

    if (!isValidGmailAddress(rawEmail) && !isValidStandardEmail(rawEmail)) {
      return NextResponse.json(
        {
          ok: false,
          code: "GMAIL_REQUIRED",
          error: "Vui lòng nhập đúng địa chỉ email hợp lệ đã đăng ký.",
        },
        { status: 400 }
      );
    }

    const email = normalizeGmail(rawEmail);
    const user = await prisma.user.findUnique({ where: { email } });

    if (!user) {
      return NextResponse.json(
        {
          ok: false,
          code: "ACCOUNT_NOT_FOUND",
          error: "Không tìm thấy tài khoản nào được đăng ký với địa chỉ @gmail.com này.",
        },
        { status: 404 }
      );
    }

    // Chống spam gửi mã khôi phục liên tục (tối thiểu 60 giây giữa các lần yêu cầu)
    const latestResetToken = await prisma.verificationToken.findFirst({
      where: {
        userId: user.id,
        type: VerificationTokenType.PASSWORD_RESET,
      },
      orderBy: { createdAt: "desc" },
    });

    if (latestResetToken && Date.now() - latestResetToken.createdAt.getTime() < 60_000) {
      const waitSec = Math.ceil(
        (60_000 - (Date.now() - latestResetToken.createdAt.getTime())) / 1000
      );
      return NextResponse.json(
        {
          ok: false,
          code: "RESET_COOLDOWN",
          error: `Vui lòng đợi ${waitSec} giây trước khi yêu cầu mã khôi phục mật khẩu mới.`,
          retryAfterSeconds: waitSec,
        },
        { status: 429 }
      );
    }

    const otpCode = generateSixDigitOtp();
    const otpCodeHash = hashOtpCode(otpCode);
    const expiresAt = new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000);

    await prisma.$transaction([
      prisma.verificationToken.deleteMany({
        where: {
          userId: user.id,
          type: VerificationTokenType.PASSWORD_RESET,
        },
      }),
      prisma.verificationToken.create({
        data: {
          userId: user.id,
          email: user.email,
          otpCodeHash,
          type: VerificationTokenType.PASSWORD_RESET,
          expiresAt,
          attempts: 0,
        },
      }),
    ]);

    const htmlContent = buildPasswordResetOtpEmailHtml({
      fullName: user.fullName,
      email: user.email,
      otpCode,
      expiresInMinutes: OTP_EXPIRY_MINUTES,
    });

    await dispatchChemVerseEmail({
      userId: user.id,
      toEmail: user.email,
      subject: `[ChemVerse VN] Mã Khôi Phục Mật Khẩu 6 Số (${otpCode})`,
      category: "RESET_PASSWORD_OTP",
      otpCodeDisplay: otpCode,
      htmlContent,
    });

    return NextResponse.json({
      ok: true,
      message: `Mã khôi phục 6 chữ số đã được gửi tới hộp thư Gmail ${user.email}. Mã có hiệu lực trong ${OTP_EXPIRY_MINUTES} phút.`,
      email: user.email,
      expiresInSeconds: OTP_EXPIRY_MINUTES * 60,
      redirectTo: `/auth/reset-password?email=${encodeURIComponent(user.email)}`,
    });
  } catch (err) {
    void captureServerException(err, { route: "POST /api/auth/forgot-password" });
    return NextResponse.json(
      { ok: false, code: "INTERNAL_ERROR", error: "Lỗi máy chủ khi yêu cầu khôi phục mật khẩu." },
      { status: 500 }
    );
  }
}
