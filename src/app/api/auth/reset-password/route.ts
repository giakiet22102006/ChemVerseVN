import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { SessionStatus, VerificationTokenType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { captureServerException } from "@/lib/observability";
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
        {
          ok: false,
          code: "WEAK_PASSWORD",
          error: "Mật khẩu mới phải có tối thiểu 8 ký tự.",
        },
        { status: 400 }
      );
    }

    const email = normalizeGmail(rawEmail);
    const user = await prisma.user.findUnique({ where: { email } });

    if (!user) {
      return NextResponse.json(
        { ok: false, code: "ACCOUNT_NOT_FOUND", error: "Không tìm thấy tài khoản tương ứng." },
        { status: 404 }
      );
    }

    const tokenRecord = await prisma.verificationToken.findFirst({
      where: {
        userId: user.id,
        type: VerificationTokenType.PASSWORD_RESET,
      },
      orderBy: { createdAt: "desc" },
    });

    if (!tokenRecord) {
      return NextResponse.json(
        {
          ok: false,
          code: "TOKEN_NOT_FOUND",
          error: "Không tìm thấy mã khôi phục hợp lệ hoặc mã đã bị hủy do nhập sai quá số lần quy định.",
        },
        { status: 400 }
      );
    }

    // Giới hạn nhập sai tối đa 5 lần (Chống Brute-Force)
    if (tokenRecord.attempts >= MAX_OTP_ATTEMPTS) {
      await prisma.verificationToken.deleteMany({ where: { id: tokenRecord.id } });
      return NextResponse.json(
        {
          ok: false,
          code: "OTP_MAX_ATTEMPTS",
          error: "Bạn đã nhập sai quá 5 lần! Mã khôi phục đã bị hủy để chống dò mã brute-force. Vui lòng yêu cầu mã mới.",
          remainingAttempts: 0,
        },
        { status: 429 }
      );
    }

    if (tokenRecord.expiresAt.getTime() < Date.now()) {
      await prisma.verificationToken.deleteMany({ where: { id: tokenRecord.id } });
      return NextResponse.json(
        {
          ok: false,
          code: "OTP_EXPIRED",
          error: "Mã khôi phục đã hết hạn (quá 5 phút). Vui lòng yêu cầu gửi lại mã mới.",
        },
        { status: 400 }
      );
    }

    const isOtpValid = verifyOtpHashTimingSafe(otpCode, tokenRecord.otpCodeHash);
    if (!isOtpValid) {
      const attemptUpdate = await prisma.verificationToken.updateMany({
        where: {
          id: tokenRecord.id,
          attempts: { lt: MAX_OTP_ATTEMPTS },
        },
        data: { attempts: { increment: 1 } },
      });

      if (attemptUpdate.count === 0) {
        await prisma.verificationToken.deleteMany({ where: { id: tokenRecord.id } });
        return NextResponse.json(
          {
            ok: false,
            code: "OTP_MAX_ATTEMPTS",
            error: "Bạn đã nhập sai quá 5 lần! Mã khôi phục đã bị hủy để chống dò mã brute-force. Vui lòng yêu cầu mã mới.",
            remainingAttempts: 0,
          },
          { status: 429 }
        );
      }

      const refreshed = await prisma.verificationToken.findUnique({
        where: { id: tokenRecord.id },
        select: { attempts: true },
      });
      const currentAttempts = refreshed?.attempts ?? MAX_OTP_ATTEMPTS;
      const remaining = Math.max(0, MAX_OTP_ATTEMPTS - currentAttempts);
      if (remaining === 0) {
        await prisma.verificationToken.deleteMany({ where: { id: tokenRecord.id } });
        return NextResponse.json(
          {
            ok: false,
            code: "OTP_MAX_ATTEMPTS",
            error: "Nhập sai 5/5 lần! Hệ thống đã khóa mã khôi phục này để chống tấn công brute-force. Vui lòng yêu cầu mã mới.",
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

    // Đổi mật khẩu thành công -> Tiêu thụ OTP nguyên tử + Xóa activeSessionId để đăng xuất MỌI thiết bị
    const newPasswordHash = await bcrypt.hash(newPassword, 10);
    const now = new Date();
    const timeStr = formatVietnamDateTime(now);
    const clientIp = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "127.0.0.1";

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

        // Lưu mốc thời gian đổi mật khẩu để vô hiệu hóa toàn bộ link khóa khẩn cấp phát hành trước thời điểm này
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

    // Phát tín hiệu Realtime SSE ngắt ngay mọi trình duyệt đang mở của tài khoản này
    broadcastUserSessionRevocation(user.id, {
      reason: "PASSWORD_RESET_GLOBAL_LOGOUT",
      userId: user.id,
      deviceName: "Trung tâm Khôi phục Mật khẩu Gmail",
      browser: "Security Reset Protocol",
      os: "ChemVerse Core",
      ipAddress: req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "127.0.0.1",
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
    void captureServerException(err, { route: "POST /api/auth/reset-password" });
    return NextResponse.json(
      { ok: false, code: "INTERNAL_ERROR", error: "Lỗi máy chủ khi đặt lại mật khẩu." },
      { status: 500 }
    );
  }
}
