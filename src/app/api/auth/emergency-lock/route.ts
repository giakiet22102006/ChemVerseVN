import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { Prisma, SessionStatus, VerificationTokenType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { apiErrorResponse } from "@/lib/api-error";
import {
  EmergencyLockPayload,
  formatVietnamDateTime,
  generateSixDigitOtp,
  hashOtpCode,
  OTP_EXPIRY_MINUTES,
  SESSION_COOKIE_NAME,
  verifyEmergencyLockToken,
} from "@/lib/auth";
import { buildPasswordResetOtpEmailHtml, dispatchChemVerseEmail } from "@/lib/mailer";
import { broadcastUserSessionRevocation } from "@/lib/session-events";

const EMERGENCY_LOCK_USED_MARKER = "[EMERGENCY_LOCK_USED]";

function getSafeRequestIp(req: NextRequest): string {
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

async function validateEmergencyLockPreconditions(
  userId: string,
  triggeredBySessionId: string | undefined,
  fallbackSentinelSessionId: string,
  tokenIatSec: number | undefined
): Promise<
  | {
      ok: true;
      triggeredSessionLog: { id: string; userId: string; loginAt: Date; logoutAt: Date | null } | null;
    }
  | { ok: false; response: NextResponse }
> {
  const [triggeredSessionLog, existingSentinelLog, pwResetAuditLog] = await Promise.all([
    triggeredBySessionId
      ? prisma.sessionLog.findUnique({
          where: { sessionId: triggeredBySessionId },
        })
      : Promise.resolve(null),
    prisma.sessionLog.findUnique({
      where: { sessionId: fallbackSentinelSessionId },
    }),
    prisma.sessionLog.findUnique({
      where: { sessionId: `pwreset-${userId}` },
    }),
  ]);

  if (triggeredSessionLog && triggeredSessionLog.userId !== userId) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          ok: false,
          code: "INVALID_EMERGENCY_TOKEN",
          error: "Liên kết khóa khẩn cấp không khớp tài khoản.",
        },
        { status: 401 }
      ),
    };
  }

  if (
    existingSentinelLog ||
    triggeredSessionLog?.revokedByDevice?.includes(EMERGENCY_LOCK_USED_MARKER)
  ) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          ok: false,
          code: "EMERGENCY_TOKEN_ALREADY_USED",
          error: "Liên kết khóa khẩn cấp này đã được sử dụng trước đó và không thể kích hoạt lại.",
        },
        { status: 401 }
      ),
    };
  }

  const issuedAtMs = triggeredSessionLog
    ? triggeredSessionLog.loginAt.getTime()
    : (tokenIatSec ?? 0) * 1000;
  if (pwResetAuditLog?.logoutAt && pwResetAuditLog.logoutAt.getTime() > issuedAtMs) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          ok: false,
          code: "EMERGENCY_TOKEN_INVALIDATED",
          error: "Liên kết khóa khẩn cấp đã hết hiệu lực do tài khoản vừa được đặt lại mật khẩu.",
        },
        { status: 401 }
      ),
    };
  }

  return { ok: true, triggeredSessionLog };
}

/**
 * Xử lý nút "Khóa tài khoản & Đổi mật khẩu khẩn cấp" từ Email Cảnh báo Thiết bị Lạ:
 * 1. Xác thực chữ ký số của emergencyLockToken và chống phát lại (single-use + vô hiệu hóa sau khi đổi mật khẩu)
 * 2. Lập tức xóa activeSessionId, đánh dấu isLocked = true, lockedByAdmin = false, ngắt kết nối thiết bị lạ qua SSE
 * 3. Sinh mã OTP 6 số PASSWORD_RESET gửi về Gmail chính chủ để đổi mật khẩu mở khóa ngay
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    const token = String(body?.token || "").trim();

    if (!token) {
      return NextResponse.json(
        { ok: false, code: "MISSING_TOKEN", error: "Thiếu mã thông báo khóa khẩn cấp." },
        { status: 400 }
      );
    }

    const verified = await verifyEmergencyLockToken(token);
    if (!verified) {
      return NextResponse.json(
        {
          ok: false,
          code: "INVALID_EMERGENCY_TOKEN",
          error: "Liên kết khóa khẩn cấp không hợp lệ hoặc đã hết hạn (quá 24 giờ).",
        },
        { status: 401 }
      );
    }

    const user = await prisma.user.findUnique({ where: { id: verified.userId } });
    if (!user || user.email.toLowerCase() !== verified.email.toLowerCase()) {
      return NextResponse.json(
        { ok: false, code: "USER_NOT_FOUND", error: "Không tìm thấy tài khoản cần bảo vệ." },
        { status: 404 }
      );
    }

    if (user.isLocked && user.lockedByAdmin) {
      return NextResponse.json(
        {
          ok: false,
          code: "ACCOUNT_LOCKED_BY_ADMIN",
          error:
            "Tài khoản này đang bị Quản trị viên khóa và không thể kích hoạt luồng khóa khẩn cấp tự mở khóa. Vui lòng liên hệ Quản trị viên.",
        },
        { status: 403 }
      );
    }

    const tokenDigest = crypto.createHash("sha256").update(token).digest("hex");
    const fallbackSentinelSessionId = `emlock-used-${tokenDigest.slice(0, 32)}`;
    const tokenIatSec = (verified as EmergencyLockPayload & { iat?: number }).iat;

    const precondition = await validateEmergencyLockPreconditions(
      user.id,
      verified.triggeredBySessionId,
      fallbackSentinelSessionId,
      tokenIatSec
    );
    if (!precondition.ok) {
      return precondition.response;
    }
    const { triggeredSessionLog } = precondition;

    const now = new Date();
    const lockTimeStr = formatVietnamDateTime(now);
    const otpCode = generateSixDigitOtp();
    const otpCodeHash = hashOtpCode(otpCode);
    const expiresAt = new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000);
    const lockReasonText = `CHỦ TÀI KHOẢN KÍCH HOẠT KHÓA KHẨN CẤP TỪ GMAIL ${EMERGENCY_LOCK_USED_MARKER}`;
    const clientIp = getSafeRequestIp(req);

    try {
      await prisma.$transaction(async (tx) => {
        if (triggeredSessionLog) {
          const marked = await tx.sessionLog.updateMany({
            where: {
              id: triggeredSessionLog.id,
              userId: user.id,
              OR: [
                { revokedByDevice: null },
                { NOT: { revokedByDevice: { contains: EMERGENCY_LOCK_USED_MARKER } } },
              ],
            },
            data: {
              status: SessionStatus.REVOKED_BY_NEW_DEVICE,
              logoutAt: triggeredSessionLog.logoutAt ?? now,
              revokedByDevice: lockReasonText,
            },
          });
          if (marked.count === 0) {
            throw new Error("EMERGENCY_TOKEN_ALREADY_USED");
          }
        } else {
          await tx.sessionLog.create({
            data: {
              userId: user.id,
              sessionId: fallbackSentinelSessionId,
              deviceName: "Emergency Lock Audit",
              browser: "Security Lock Engine",
              os: "ChemVerse Shield",
              ipAddress: clientIp,
              loginAt: now,
              logoutAt: now,
              status: SessionStatus.LOGGED_OUT,
              alertSent: true,
              revokedByDevice: lockReasonText,
            },
          });
        }

        const lockUpdate = await tx.user.updateMany({
          where: { id: user.id, lockedByAdmin: false },
          data: {
            isLocked: true,
            lockedByAdmin: false,
            activeSessionId: null,
            activeDeviceFingerprint: null,
          },
        });
        if (lockUpdate.count === 0) {
          throw new Error("ACCOUNT_LOCKED_BY_ADMIN");
        }

        await tx.sessionLog.updateMany({
          where: {
            userId: user.id,
            status: SessionStatus.ACTIVE,
          },
          data: {
            status: SessionStatus.REVOKED_BY_NEW_DEVICE,
            logoutAt: now,
            revokedByDevice: lockReasonText,
          },
        });

        await tx.verificationToken.deleteMany({
          where: {
            userId: user.id,
            type: VerificationTokenType.PASSWORD_RESET,
          },
        });

        await tx.verificationToken.create({
          data: {
            userId: user.id,
            email: user.email,
            otpCodeHash,
            type: VerificationTokenType.PASSWORD_RESET,
            expiresAt,
            attempts: 0,
          },
        });
      });
    } catch (txErr) {
      if (txErr instanceof Error && txErr.message === "ACCOUNT_LOCKED_BY_ADMIN") {
        return NextResponse.json(
          {
            ok: false,
            code: "ACCOUNT_LOCKED_BY_ADMIN",
            error:
              "Tài khoản này đang bị Quản trị viên khóa và không thể kích hoạt luồng khóa khẩn cấp tự mở khóa. Vui lòng liên hệ Quản trị viên.",
          },
          { status: 403 }
        );
      }
      const isDuplicateSentinel =
        txErr instanceof Prisma.PrismaClientKnownRequestError && txErr.code === "P2002";
      if (
        isDuplicateSentinel ||
        (txErr instanceof Error && txErr.message === "EMERGENCY_TOKEN_ALREADY_USED")
      ) {
        return NextResponse.json(
          {
            ok: false,
            code: "EMERGENCY_TOKEN_ALREADY_USED",
            error:
              "Liên kết khóa khẩn cấp này đã được sử dụng trước đó và không thể kích hoạt lại.",
          },
          { status: 401 }
        );
      }
      throw txErr;
    }

    broadcastUserSessionRevocation(user.id, {
      reason: "EMERGENCY_ACCOUNT_LOCK",
      userId: user.id,
      deviceName: "Khóa Tài Khoản Khẩn Cấp từ Gmail",
      browser: "Gmail Security Action",
      os: "ChemVerse Shield",
      ipAddress: clientIp,
      loginTime: lockTimeStr,
      alertMessage: `CẢNH BÁO BẢO MẬT: Chủ sở hữu Gmail vừa kích hoạt KHÓA TÀI KHOẢN KHẨN CẤP lúc ${lockTimeStr}. Mọi phiên đăng nhập hiện tại lập tức bị vô hiệu hóa!`,
    });

    await dispatchChemVerseEmail({
      userId: user.id,
      toEmail: user.email,
      subject: `🚨 [KHẨN CẤP] Đã Khóa Phiên Lạ — Mã OTP Đổi Mật Khẩu (${otpCode})`,
      category: "RESET_PASSWORD_OTP",
      otpCodeDisplay: otpCode,
      htmlContent: buildPasswordResetOtpEmailHtml({
        fullName: user.fullName,
        email: user.email,
        otpCode,
        expiresInMinutes: OTP_EXPIRY_MINUTES,
        isEmergency: true,
      }),
    });

    const response = NextResponse.json({
      ok: true,
      email: user.email,
      message:
        "Đã khóa khẩn cấp tài khoản, đá văng thiết bị lạ và gửi mã OTP 6 số khôi phục mật khẩu về hộp thư Gmail của bạn!",
      redirectTo: `/auth/reset-password?email=${encodeURIComponent(user.email)}&emergency=1`,
    });

    response.cookies.delete(SESSION_COOKIE_NAME);
    return response;
  } catch (err) {
    return apiErrorResponse(
      err,
      { route: "POST /api/auth/emergency-lock" },
      "Lỗi máy chủ khi khóa khẩn cấp tài khoản."
    );
  }
}
