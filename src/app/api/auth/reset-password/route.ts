import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { SessionStatus, VerificationTokenType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { apiErrorResponse } from "@/lib/api-error";
import {
  formatVietnamDateTime,
  isValidGmailAddress,
  isValidStandardEmail,
  MAX_OTP_ATTEMPTS,
  normalizeGmail,
  SESSION_COOKIE_NAME,
  verifyOtpHashTimingSafe,
} from "@/lib/auth";
import { broadcastUserSessionRevocation } from "@/lib/session-events";

const GENERIC_INVALID_OTP_RESPONSE = () =>
  NextResponse.json(
    {
      ok: false,
      code: "INVALID_OTP",
      error: "Mã khôi phục không hợp lệ hoặc đã hết hạn. Vui lòng kiểm tra lại hoặc yêu cầu mã mới.",
    },
    { status: 400 }
  );

function getSafeClientIp(req: NextRequest): string {
  const realIp = req.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp.slice(0, 64);
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    const parts = forwarded
      .split(",")
      .map((p) => p.trim())
      .filter(Boolean);
    const rightmost = parts[parts.length - 1];
    if (rightmost) return rightmost.slice(0, 64);
  }
  return "127.0.0.1";
}

async function handleFailedResetOtpAttempt(tokenId: string): Promise<NextResponse> {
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
          "Bạn đã nhập sai quá 5 lần! Mã khôi phục đã bị hủy để chống dò mã brute-force. Vui lòng yêu cầu mã mới.",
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
          "Nhập sai 5/5 lần! Hệ thống đã khóa mã khôi phục này để chống tấn công brute-force. Vui lòng yêu cầu mã mới.",
        remainingAttempts: 0,
      },
      { status: 429 }
    );
  }

  return NextResponse.json(
    {
      ok: false,
      code: "INVALID_OTP",
      error: `Mã khôi phục 6 số không đúng. Bạn còn ${remaining}/${MAX_OTP_ATTEMPTS} lần thử.`,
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
    const newPassword = String(body.newPassword || "");

    if (!isValidGmailAddress(rawEmail) && !isValidStandardEmail(rawEmail)) {
      return NextResponse.json(
        { ok: false, code: "GMAIL_REQUIRED", error: "Địa chỉ email không đúng định dạng hợp lệ." },
        { status: 400 }
      );
    }

    if (!/^\d{6}$/.test(otpCode)) {
      return NextResponse.json(
        { ok: false, code: "INVALID_OTP_FORMAT", error: "Mã khôi phục phải gồm đúng 6 chữ số." },
        { status: 400 }
      );
    }

    if (newPassword.length < 8) {
      return NextResponse.json(
        { ok: false, code: "WEAK_PASSWORD", error: "Mật khẩu mới phải có tối thiểu 8 ký tự." },
        { status: 400 }
      );
    }

    const email = normalizeGmail(rawEmail);
    const user = await prisma.user.findUnique({ where: { email } });

    // Chống Account Enumeration: không trả về 404 ACCOUNT_NOT_FOUND
    if (!user) {
      return GENERIC_INVALID_OTP_RESPONSE();
    }

    const tokenRecord = await prisma.verificationToken.findFirst({
      where: {
        userId: user.id,
        type: VerificationTokenType.PASSWORD_RESET,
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
            "Bạn đã nhập sai quá 5 lần! Mã khôi phục đã bị hủy để chống dò mã brute-force. Vui lòng yêu cầu mã mới.",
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
      return handleFailedResetOtpAttempt(tokenRecord.id);
    }

    // Không cho phép mở khóa tài khoản bị Quản trị viên khóa thông qua luồng Quên mật khẩu
    if (user.lockedByAdmin) {
      return NextResponse.json(
        {
          ok: false,
          code: "ADMIN_LOCKED",
          error:
            "Tài khoản này đang bị Quản trị viên khóa và không thể tự mở khóa qua Quên mật khẩu. Vui lòng liên hệ Quản trị viên.",
        },
        { status: 403 }
      );
    }

    const newPasswordHash = await bcrypt.hash(newPassword, 10);
    const now = new Date();
    const timeStr = formatVietnamDateTime(now);
    const clientIp = getSafeClientIp(req);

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
          data: {
            passwordHash: newPasswordHash,
            activeSessionId: null,
            activeDeviceFingerprint: null,
            isLocked: false,
            lockedByAdmin: false,
            isEmailVerified: true,
          },
        });

        await tx.sessionLog.updateMany({
          where: {
            userId: user.id,
            status: SessionStatus.ACTIVE,
          },
          data: {
            status: SessionStatus.LOGGED_OUT,
            logoutAt: now,
            revokedByDevice: "Đặt lại mật khẩu qua Gmail — Đăng xuất toàn bộ thiết bị",
          },
        });

        await tx.sessionLog.upsert({
          where: { sessionId: `pwreset-${user.id}` },
          update: {
            logoutAt: now,
            ipAddress: clientIp,
            status: SessionStatus.LOGGED_OUT,
            revokedByDevice: "Đặt lại mật khẩu qua Gmail — Đăng xuất toàn bộ thiết bị",
          },
          create: {
            userId: user.id,
            sessionId: `pwreset-${user.id}`,
            deviceName: "Trung tâm Khôi phục Mật khẩu Gmail",
            browser: "Security Reset Protocol",
            os: "ChemVerse Core",
            ipAddress: clientIp,
            loginAt: now,
            logoutAt: now,
            status: SessionStatus.LOGGED_OUT,
            alertSent: true,
            revokedByDevice: "Đặt lại mật khẩu qua Gmail — Đăng xuất toàn bộ thiết bị",
          },
        });

        await tx.verificationToken.deleteMany({
          where: {
            userId: user.id,
            type: VerificationTokenType.PASSWORD_RESET,
          },
        });
      });
    } catch (txErr) {
      if (txErr instanceof Error && txErr.message === "OTP_CONSUMED_OR_LOCKED") {
        return NextResponse.json(
          {
            ok: false,
            code: "OTP_MAX_ATTEMPTS",
            error: "Mã khôi phục đã hết hạn, đã được sử dụng hoặc vượt quá số lần thử cho phép.",
            remainingAttempts: 0,
          },
          { status: 429 }
        );
      }
      throw txErr;
    }

    broadcastUserSessionRevocation(user.id, {
      reason: "PASSWORD_RESET_GLOBAL_LOGOUT",
      userId: user.id,
      deviceName: "Trung tâm Khôi phục Mật khẩu Gmail",
      browser: "Security Reset Protocol",
      os: "ChemVerse Core",
      ipAddress: clientIp,
      loginTime: timeStr,
      alertMessage: `CẢNH BÁO BẢO MẬT: Mật khẩu tài khoản vừa được thay đổi lúc ${timeStr}. Toàn bộ phiên đăng nhập trên mọi thiết bị đã bị đăng xuất tự động.`,
    });

    const response = NextResponse.json({
      ok: true,
      message:
        "Đổi mật khẩu thành công! Toàn bộ thiết bị đang đăng nhập đã bị đăng xuất an toàn. Vui lòng đăng nhập lại bằng mật khẩu mới.",
      redirectTo: `/auth/login?reset=1&email=${encodeURIComponent(user.email)}`,
    });

    response.cookies.delete(SESSION_COOKIE_NAME);
    return response;
  } catch (err) {
    return apiErrorResponse(
      err,
      { route: "POST /api/auth/reset-password" },
      "Lỗi máy chủ khi đặt lại mật khẩu."
    );
  }
}
