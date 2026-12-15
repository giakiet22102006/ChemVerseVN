import { NextRequest, NextResponse } from "next/server";
import { VerificationTokenType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { apiErrorResponse } from "@/lib/api-error";
import {
  isValidGmailAddress,
  MAX_OTP_ATTEMPTS,
  normalizeGmail,
  verifyOtpHashTimingSafe,
} from "@/lib/auth";
import { SIM_REG_COOKIE_NAME } from "@/lib/mailer";

const GENERIC_INVALID_OTP_RESPONSE = () =>
  NextResponse.json(
    {
      ok: false,
      code: "INVALID_OTP",
      error: "Mã OTP không hợp lệ hoặc đã hết hạn. Vui lòng kiểm tra lại hoặc yêu cầu gửi mã mới.",
    },
    { status: 400 }
  );

async function handleFailedOtpAttempt(tokenId: string): Promise<NextResponse> {
  const attemptUpdate = await prisma.verificationToken.updateMany({
    where: {
      id: tokenId,
      attempts: { lt: MAX_OTP_ATTEMPTS },
    },
    data: { attempts: { increment: 1 } },
  });

  if (attemptUpdate.count === 0) {
    await prisma.verificationToken.deleteMany({ where: { id: tokenId } });
    return NextResponse.json(
      {
        ok: false,
        code: "OTP_MAX_ATTEMPTS",
        error:
          "Bạn đã nhập sai quá 5 lần cho phép. Mã OTP đã bị hủy để chống dò mã, vui lòng yêu cầu mã mới.",
        remainingAttempts: 0,
      },
      { status: 429 }
    );
  }

  const refreshed = await prisma.verificationToken.findUnique({
    where: { id: tokenId },
    select: { attempts: true },
  });
  const currentAttempts = refreshed?.attempts ?? MAX_OTP_ATTEMPTS;
  const remaining = Math.max(0, MAX_OTP_ATTEMPTS - currentAttempts);
  if (remaining === 0) {
    await prisma.verificationToken.deleteMany({ where: { id: tokenId } });
    return NextResponse.json(
      {
        ok: false,
        code: "OTP_MAX_ATTEMPTS",
        error:
          "Nhập sai 5/5 lần! Mã OTP hiện tại đã bị vô hiệu hóa để bảo vệ tài khoản. Vui lòng gửi lại mã mới.",
        remainingAttempts: 0,
      },
      { status: 429 }
    );
  }

  return NextResponse.json(
    {
      ok: false,
      code: "INVALID_OTP",
      error: `Mã OTP không chính xác. Bạn còn ${remaining}/${MAX_OTP_ATTEMPTS} lần thử.`,
      remainingAttempts: remaining,
    },
    { status: 400 }
  );
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const rawEmail = String(body.email || "");
    const otpCode = String(body.otpCode || "").trim();

    if (!isValidGmailAddress(rawEmail)) {
      return NextResponse.json(
        {
          ok: false,
          code: "GMAIL_REQUIRED",
          error: "Địa chỉ email phải có định dạng @gmail.com hợp lệ.",
        },
        { status: 400 }
      );
    }

    if (!/^\d{6}$/.test(otpCode)) {
      return NextResponse.json(
        { ok: false, code: "INVALID_OTP_FORMAT", error: "Mã OTP phải gồm đúng 6 chữ số." },
        { status: 400 }
      );
    }

    const email = normalizeGmail(rawEmail);
    const user = await prisma.user.findUnique({ where: { email } });

    // Chống Account Enumeration: không trả về 404 USER_NOT_FOUND
    if (!user || user.isEmailVerified) {
      return GENERIC_INVALID_OTP_RESPONSE();
    }

    const tokenRecord = await prisma.verificationToken.findFirst({
      where: {
        userId: user.id,
        type: VerificationTokenType.REGISTER_VERIFY,
      },
      orderBy: { createdAt: "desc" },
    });

    if (!tokenRecord) {
      return GENERIC_INVALID_OTP_RESPONSE();
    }

    if (tokenRecord.attempts >= MAX_OTP_ATTEMPTS) {
      await prisma.verificationToken.deleteMany({ where: { id: tokenRecord.id } });
      return NextResponse.json(
        {
          ok: false,
          code: "OTP_MAX_ATTEMPTS",
          error:
            "Bạn đã nhập sai quá 5 lần cho phép. Mã OTP đã bị hủy để chống dò mã, vui lòng yêu cầu mã mới.",
          remainingAttempts: 0,
        },
        { status: 429 }
      );
    }

    if (tokenRecord.expiresAt.getTime() < Date.now()) {
      await prisma.verificationToken.deleteMany({ where: { id: tokenRecord.id } });
      return GENERIC_INVALID_OTP_RESPONSE();
    }

    if (!verifyOtpHashTimingSafe(otpCode, tokenRecord.otpCodeHash)) {
      return handleFailedOtpAttempt(tokenRecord.id);
    }

    try {
      await prisma.$transaction(async (tx) => {
        const consumed = await tx.verificationToken.deleteMany({
          where: {
            id: tokenRecord.id,
            attempts: { lt: MAX_OTP_ATTEMPTS },
            expiresAt: { gt: new Date() },
          },
        });
        if (consumed.count === 0) {
          throw new Error("OTP_CONSUMED_OR_LOCKED");
        }
        await tx.user.update({
          where: { id: user.id },
          data: { isEmailVerified: true },
        });
        await tx.verificationToken.deleteMany({
          where: { userId: user.id, type: VerificationTokenType.REGISTER_VERIFY },
        });
      });
    } catch (txErr) {
      if (txErr instanceof Error && txErr.message === "OTP_CONSUMED_OR_LOCKED") {
        return NextResponse.json(
          {
            ok: false,
            code: "OTP_MAX_ATTEMPTS",
            error: "Mã OTP đã hết hạn, đã được sử dụng hoặc vượt quá số lần thử cho phép.",
            remainingAttempts: 0,
          },
          { status: 429 }
        );
      }
      throw txErr;
    }

    const response = NextResponse.json({
      ok: true,
      message: "Xác thực Gmail thành công! Tài khoản đã được kích hoạt, vui lòng đăng nhập.",
      redirectTo: `/auth/login?verified=1&email=${encodeURIComponent(email)}`,
    });
    response.cookies.delete(SIM_REG_COOKIE_NAME);
    return response;
  } catch (err) {
    return apiErrorResponse(
      err,
      { route: "POST /api/auth/verify-email" },
      "Lỗi máy chủ khi xác thực mã OTP."
    );
  }
}
