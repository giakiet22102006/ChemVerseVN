import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { Prisma, SessionStatus, VerificationTokenType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { captureServerException } from "@/lib/observability";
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

/**
 * Xử lý nút "Khóa tài khoản & Đổi mật khẩu khẩn cấp" từ Email Cảnh báo Thiết bị Lạ:
 * 1. Xác thực chữ ký số của emergencyLockToken và chống phát lại (single-use + vô hiệu hóa sau khi đổi mật khẩu)
 * 2. Lập tức xóa activeSessionId, đánh dấu isLocked = true, ngắt kết nối thiết bị lạ qua SSE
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

    const tokenDigest = crypto.createHash("sha256").update(token).digest("hex");
    const fallbackSentinelSessionId = `emlock-used-${tokenDigest.slice(0, 32)}`;
    const tokenIatSec = (verified as EmergencyLockPayload & { iat?: number }).iat;

    const [triggeredSessionLog, existingSentinelLog, pwResetAuditLog] = await Promise.all([
      verified.triggeredBySessionId
        ? prisma.sessionLog.findUnique({
            where: { sessionId: verified.triggeredBySessionId },
          })
        : Promise.resolve(null),
      prisma.sessionLog.findUnique({
        where: { sessionId: fallbackSentinelSessionId },
      }),
      prisma.sessionLog.findUnique({
        where: { sessionId: `pwreset-${user.id}` },
      }),
    ]);

    if (triggeredSessionLog && triggeredSessionLog.userId !== user.id) {
      return NextResponse.json(
        { ok: false, code: "INVALID_EMERGENCY_TOKEN", error: "Liên kết khóa khẩn cấp không khớp tài khoản." },
        { status: 401 }
      );
    }

    // Chặn phát lại nếu token này đã dùng 1 lần trước đó
    if (
      existingSentinelLog ||
      triggeredSessionLog?.revokedByDevice?.includes(EMERGENCY_LOCK_USED_MARKER)
    ) {
      return NextResponse.json(
        {
          ok: false,
          code: "EMERGENCY_TOKEN_ALREADY_USED",
          error: "Liên kết khóa khẩn cấp này đã được sử dụng trước đó và không thể kích hoạt lại.",
        },
        { status: 401 }
      );
    }

    // Chặn phát lại token cũ sinh trước lần đổi mật khẩu gần nhất
    const issuedAtMs = triggeredSessionLog
      ? triggeredSessionLog.loginAt.getTime()
      : (tokenIatSec ?? 0) * 1000;
    if (pwResetAuditLog?.logoutAt && pwResetAuditLog.logoutAt.getTime() > issuedAtMs) {
      return NextResponse.json(
        {
          ok: false,
          code: "EMERGENCY_TOKEN_INVALIDATED",
          error: "Liên kết khóa khẩn cấp đã hết hiệu lực do tài khoản vừa được đặt lại mật khẩu.",
        },
        { status: 401 }
      );
    }

    const now = new Date();
    const lockTimeStr = formatVietnamDateTime(now);
    const otpCode = generateSixDigitOtp();
    const otpCodeHash = hashOtpCode(otpCode);
    const expiresAt = new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000);
    const lockReasonText = `CHỦ TÀI KHOẢN KÍCH HOẠT KHÓA KHẨN CẤP TỪ GMAIL ${EMERGENCY_LOCK_USED_MARKER}`;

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
              ipAddress: req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "127.0.0.1",
              loginAt: now,
              logoutAt: now,
              status: SessionStatus.LOGGED_OUT,
              alertSent: true,
              revokedByDevice: lockReasonText,
            },
          });
        }

        await tx.user.update({
          where: { id: user.id },
          data: {
            isLocked: true,
            activeSessionId: null,
            activeDeviceFingerprint: null,
          },
        });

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
      const isDuplicateSentinel =
        txErr instanceof Prisma.PrismaClientKnownRequestError && txErr.code === "P2002";
      if (isDuplicateSentinel || (txErr instanceof Error && txErr.message === "EMERGENCY_TOKEN_ALREADY_USED")) {
        return NextResponse.json(
          {
            ok: false,
            code: "EMERGENCY_TOKEN_ALREADY_USED",
            error: "Liên kết khóa khẩn cấp này đã được sử dụng trước đó và không thể kích hoạt lại.",
          },
          { status: 401 }
        );
      }
      throw txErr;
    }

    // Ngắt tức thời phiên của thiết bị lạ đang chiếm quyền trên trình duyệt
    broadcastUserSessionRevocation(user.id, {
      reason: "EMERGENCY_ACCOUNT_LOCK",
      userId: user.id,
      deviceName: "Khóa Tài Khoản Khẩn Cấp từ Gmail",
      browser: "Gmail Security Action",
      os: "ChemVerse Shield",
      ipAddress: req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "127.0.0.1",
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
    void captureServerException(err, { route: "POST /api/auth/emergency-lock" });
    return NextResponse.json(
      { ok: false, code: "INTERNAL_ERROR", error: "Lỗi máy chủ khi khóa khẩn cấp tài khoản." },
      { status: 500 }
    );
  }
}
