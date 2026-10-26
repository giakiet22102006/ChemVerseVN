import { NextRequest, NextResponse } from "next/server";
import { VerificationTokenType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  isValidGmailAddress,
  MAX_OTP_ATTEMPTS,
  normalizeGmail,
  verifyOtpHashTimingSafe,
} from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const rawEmail = String(body.email || "");
    const otpCode = String(body.otpCode || "").trim();

    if (!isValidGmailAddress(rawEmail)) {
      return NextResponse.json(
        { ok: false, code: "GMAIL_REQUIRED", error: "Địa chỉ email phải có định dạng @gmail.com hợp lệ." },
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

    if (!user) {
      return NextResponse.json(
        { ok: false, code: "USER_NOT_FOUND", error: "Không tìm thấy tài khoản đăng ký với Gmail này." },
        { status: 404 }
      );
    }

    if (user.isEmailVerified) {
      return NextResponse.json({
        ok: true,
        alreadyVerified: true,
        message: "Tài khoản Gmail đã được xác thực trước đó. Bạn có thể đăng nhập ngay.",
        redirectTo: `/auth/login?verified=1&email=${encodeURIComponent(email)}`,
      });
    }

    const tokenRecord = await prisma.verificationToken.findFirst({
      where: {
        userId: user.id,
        type: VerificationTokenType.REGISTER_VERIFY,
      },
      orderBy: { createdAt: "desc" },
    });

    if (!tokenRecord) {
      return NextResponse.json(
        {
          ok: false,
          code: "TOKEN_NOT_FOUND",
          error: "Không tìm thấy mã OTP hợp lệ hoặc mã đã bị hủy. Vui lòng nhấn 'Gửi lại mã OTP'.",
        },
        { status: 400 }
      );
    }

    if (tokenRecord.attempts >= MAX_OTP_ATTEMPTS) {
      await prisma.verificationToken.delete({ where: { id: tokenRecord.id } });
      return NextResponse.json(
        {
          ok: false,
          code: "OTP_MAX_ATTEMPTS",
          error: "Bạn đã nhập sai quá 5 lần cho phép. Mã OTP đã bị hủy để chống dò mã, vui lòng yêu cầu mã mới.",
          remainingAttempts: 0,
        },
        { status: 429 }
      );
    }

    if (tokenRecord.expiresAt.getTime() < Date.now()) {
      await prisma.verificationToken.delete({ where: { id: tokenRecord.id } });
      return NextResponse.json(
        {
          ok: false,
          code: "OTP_EXPIRED",
          error: "Mã OTP đã hết hạn (quá 5 phút). Vui lòng nhấn 'Gửi lại mã OTP' để nhận mã mới.",
        },
        { status: 400 }
      );
    }

    const isMatch = verifyOtpHashTimingSafe(otpCode, tokenRecord.otpCodeHash);
    if (!isMatch) {
      const updated = await prisma.verificationToken.update({
        where: { id: tokenRecord.id },
        data: { attempts: { increment: 1 } },
      });

      const remaining = Math.max(0, MAX_OTP_ATTEMPTS - updated.attempts);
      if (remaining === 0) {
        await prisma.verificationToken.delete({ where: { id: tokenRecord.id } });
        return NextResponse.json(
          {
            ok: false,
            code: "OTP_MAX_ATTEMPTS",
            error: "Nhập sai 5/5 lần! Mã OTP hiện tại đã bị vô hiệu hóa để bảo vệ tài khoản. Vui lòng gửi lại mã mới.",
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

    // Xác thực OTP thành công -> Chuyển isEmailVerified = true và xóa sạch token OTP
    await prisma.$transaction([
      prisma.user.update({
        where: { id: user.id },
        data: { isEmailVerified: true },
      }),
      prisma.verificationToken.deleteMany({
        where: { userId: user.id, type: VerificationTokenType.REGISTER_VERIFY },
      }),
    ]);

    return NextResponse.json({
      ok: true,
      message: "Xác thực Gmail thành công! Tài khoản đã được kích hoạt, vui lòng đăng nhập.",
      redirectTo: `/auth/login?verified=1&email=${encodeURIComponent(email)}`,
    });
  } catch (err) {
    console.error("[POST /api/auth/verify-email] Error:", err);
    return NextResponse.json(
      { ok: false, code: "INTERNAL_ERROR", error: "Lỗi máy chủ khi xác thực mã OTP." },
      { status: 500 }
    );
  }
}
