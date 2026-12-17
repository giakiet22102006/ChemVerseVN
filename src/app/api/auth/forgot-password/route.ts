import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { VerificationTokenType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { apiErrorResponse } from "@/lib/api-error";
import { evaluateDistributedRateLimit } from "@/lib/redis";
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
    const neutralSuccessPayload = {
      ok: true,
      message: `Nếu địa chỉ email ${email} đã được đăng ký, mã khôi phục 6 chữ số đã được gửi tới hộp thư của bạn. Mã có hiệu lực trong ${OTP_EXPIRY_MINUTES} phút.`,
      email,
      expiresInSeconds: OTP_EXPIRY_MINUTES * 60,
      redirectTo: `/auth/reset-password?email=${encodeURIComponent(email)}`,
    };

    // Chống Account Enumeration: áp dụng cooldown Redis theo sha256(email) TRƯỚC khi truy vấn DB
    // và luôn trả về 200 trung tính để không phân biệt email đã đăng ký hay chưa.
    const emailHash = crypto.createHash("sha256").update(email).digest("hex");
    const cooldownDecision = await evaluateDistributedRateLimit({
      bucketKey: `otp-cooldown:forgot:${emailHash}`,
      limit: 1,
      windowSeconds: 60,
    });
    if (!cooldownDecision.allowed) {
      return NextResponse.json(neutralSuccessPayload);
    }

    const user = await prisma.user.findUnique({ where: { email } });

    // Chống Account Enumeration: luôn trả về 200 trung tính nếu email chưa đăng ký
    if (!user) {
      return NextResponse.json(neutralSuccessPayload);
    }

    // Chống spam gửi mã khôi phục liên tục (tối thiểu 60 giây giữa các lần yêu cầu) — trả 200 trung tính
    const latestResetToken = await prisma.verificationToken.findFirst({
      where: {
        userId: user.id,
        type: VerificationTokenType.PASSWORD_RESET,
      },
      orderBy: { createdAt: "desc" },
    });

    if (latestResetToken && Date.now() - latestResetToken.createdAt.getTime() < 60_000) {
      return NextResponse.json(neutralSuccessPayload);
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

    return NextResponse.json(neutralSuccessPayload);
  } catch (err) {
    return apiErrorResponse(
      err,
      { route: "POST /api/auth/forgot-password" },
      "Lỗi máy chủ khi yêu cầu khôi phục mật khẩu."
    );
  }
}
