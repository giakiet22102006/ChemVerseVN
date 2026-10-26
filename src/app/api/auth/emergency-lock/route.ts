import { NextRequest, NextResponse } from "next/server";
import { SessionStatus, VerificationTokenType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  formatVietnamDateTime,
  generateSixDigitOtp,
  hashOtpCode,
  OTP_EXPIRY_MINUTES,
  SESSION_COOKIE_NAME,
  verifyEmergencyLockToken,
} from "@/lib/auth";
import { buildPasswordResetOtpEmailHtml, dispatchChemVerseEmail } from "@/lib/mailer";
import { broadcastUserSessionRevocation } from "@/lib/session-events";

/**
 * Xử lý nút "Khóa tài khoản & Đổi mật khẩu khẩn cấp" từ Email Cảnh báo Thiết bị Lạ:
 * 1. Xác thực chữ ký số của emergencyLockToken
 * 2. Lập tức xóa activeSessionId, đánh dấu isLocked = true, ngắt kết nối thiết bị lạ qua SSE
 * 3. Sinh mã OTP 6 số PASSWORD_RESET gửi về Gmail chính chủ để đổi mật khẩu mở khóa ngay
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const token = String(body.token || "").trim();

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
    if (!user) {
      return NextResponse.json(
        { ok: false, code: "USER_NOT_FOUND", error: "Không tìm thấy tài khoản cần bảo vệ." },
        { status: 404 }
      );
    }

    const now = new Date();
    const lockTimeStr = formatVietnamDateTime(now);
    const otpCode = generateSixDigitOtp();
    const otpCodeHash = hashOtpCode(otpCode);
    const expiresAt = new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000);

    await prisma.$transaction([
      prisma.user.update({
        where: { id: user.id },
        data: {
          isLocked: true,
          activeSessionId: null,
          activeDeviceFingerprint: null,
        },
      }),
      prisma.sessionLog.updateMany({
        where: {
          userId: user.id,
          status: SessionStatus.ACTIVE,
        },
        data: {
          status: SessionStatus.REVOKED_BY_NEW_DEVICE,
          logoutAt: now,
          revokedByDevice: "CHỦ TÀI KHOẢN KÍCH HOẠT KHÓA KHẨN CẤP TỪ GMAIL",
        },
      }),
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
    console.error("[POST /api/auth/emergency-lock] Error:", err);
    return NextResponse.json(
      { ok: false, code: "INTERNAL_ERROR", error: "Lỗi máy chủ khi khóa khẩn cấp tài khoản." },
      { status: 500 }
    );
  }
}
