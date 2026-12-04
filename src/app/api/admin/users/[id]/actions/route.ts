import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { SessionStatus, VerificationTokenType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { captureServerException } from "@/lib/observability";
import {
  formatVietnamDateTime,
  generateSixDigitOtp,
  hashOtpCode,
  OTP_EXPIRY_MINUTES,
} from "@/lib/auth";
import {
  buildPasswordResetOtpEmailHtml,
  buildRegisterOtpEmailHtml,
  dispatchChemVerseEmail,
} from "@/lib/mailer";
import { requireAuthenticatedApi } from "@/lib/session-guard";
import { broadcastUserSessionRevocation } from "@/lib/session-events";

export const dynamic = "force-dynamic";

/**
 * POST /api/admin/users/[id]/actions
 * Thực hiện các hành động bảo mật khẩn cấp:
 * - REVOKE_SESSION: Thu hồi phiên cưỡng bức (Force Logout)
 * - LOCK_USER: Khóa tài khoản
 * - UNLOCK_USER: Mở khóa tài khoản
 * - RESEND_VERIFICATION_OTP: Gửi lại mã OTP xác thực Gmail
 * - SEND_PASSWORD_RESET_OTP: Gửi mã OTP khôi phục mật khẩu qua Gmail
 * - SET_NEW_PASSWORD: Đặt mật khẩu mới trực tiếp bởi Admin
 */
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuthenticatedApi(req, ["ADMIN"]);
  if (!auth.ok) {
    return auth.response;
  }

  const { id } = await params;

  try {
    const body = await req.json();
    const action = String(body.action || "").trim();

    const targetUser = await prisma.user.findUnique({ where: { id } });
    if (!targetUser) {
      return NextResponse.json(
        { ok: false, error: "Không tìm thấy người dùng." },
        { status: 404 }
      );
    }

    if (targetUser.id === auth.user.id && (action === "LOCK_USER" || action === "REVOKE_SESSION")) {
      return NextResponse.json(
        { ok: false, error: "Không thể tự khóa hoặc tự ngắt phiên Admin đang vận hành." },
        { status: 400 }
      );
    }

    const now = new Date();
    const timeStr = formatVietnamDateTime(now);

    // 1. REVOKE_SESSION: Force logout
    if (action === "REVOKE_SESSION") {
      await prisma.$transaction([
        prisma.user.update({
          where: { id: targetUser.id },
          data: {
            activeSessionId: null,
            activeDeviceFingerprint: null,
          },
        }),
        prisma.sessionLog.updateMany({
          where: {
            userId: targetUser.id,
            status: SessionStatus.ACTIVE,
          },
          data: {
            status: SessionStatus.LOGGED_OUT,
            logoutAt: now,
            revokedByDevice: `Admin (${auth.user.email}) thu hồi cưỡng bức (Force Logout)`,
          },
        }),
      ]);

      broadcastUserSessionRevocation(targetUser.id, {
        reason: "ADMIN_FORCE_REVOKE",
        userId: targetUser.id,
        deviceName: "Cổng Quản Trị Hệ Thống (Admin Portal)",
        browser: "Admin Security Console",
        os: "ChemVerse Guard",
        ipAddress: "Admin Action",
        loginTime: timeStr,
        alertMessage: `CẢNH BÁO: Quản trị viên hệ thống đã thu hồi cưỡng bức phiên làm việc của bạn lúc ${timeStr}. Vui lòng đăng nhập lại.`,
      });

      return NextResponse.json({
        ok: true,
        message: `Đã thu hồi phiên đăng nhập của ${targetUser.fullName}. Thiết bị đã bị ngắt kết nối ngay lập tức.`,
      });
    }

    // 2. LOCK_USER
    if (action === "LOCK_USER") {
      await prisma.$transaction([
        prisma.user.update({
          where: { id: targetUser.id },
          data: {
            isLocked: true,
            activeSessionId: null,
            activeDeviceFingerprint: null,
          },
        }),
        prisma.sessionLog.updateMany({
          where: {
            userId: targetUser.id,
            status: SessionStatus.ACTIVE,
          },
          data: {
            status: SessionStatus.REVOKED_BY_NEW_DEVICE,
            logoutAt: now,
            revokedByDevice: `Admin (${auth.user.email}) khóa tài khoản khẩn cấp`,
          },
        }),
      ]);

      broadcastUserSessionRevocation(targetUser.id, {
        reason: "EMERGENCY_ACCOUNT_LOCK",
        userId: targetUser.id,
        deviceName: "Cổng Quản Trị Hệ Thống (Admin Portal)",
        browser: "Admin Security Console",
        os: "ChemVerse Guard",
        ipAddress: "Admin Action",
        loginTime: timeStr,
        alertMessage: `CẢNH BÁO BẢO MẬT: Tài khoản của bạn đã bị Quản trị viên tạm khóa lúc ${timeStr}. Phiên làm việc đã bị ngắt kết nối.`,
      });

      return NextResponse.json({
        ok: true,
        message: `Đã khóa tài khoản của ${targetUser.fullName} và ngắt toàn bộ phiên kết nối.`,
      });
    }

    // 3. UNLOCK_USER
    if (action === "UNLOCK_USER") {
      await prisma.user.update({
        where: { id: targetUser.id },
        data: { isLocked: false },
      });

      return NextResponse.json({
        ok: true,
        message: `Đã mở khóa tài khoản cho ${targetUser.fullName}.`,
      });
    }

    // 4. RESEND_VERIFICATION_OTP
    if (action === "RESEND_VERIFICATION_OTP") {
      const otpCode = generateSixDigitOtp();
      const otpCodeHash = hashOtpCode(otpCode);
      const expiresAt = new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000);

      await prisma.$transaction([
        prisma.verificationToken.deleteMany({
          where: {
            userId: targetUser.id,
            type: VerificationTokenType.REGISTER_VERIFY,
          },
        }),
        prisma.verificationToken.create({
          data: {
            userId: targetUser.id,
            email: targetUser.email,
            otpCodeHash,
            type: VerificationTokenType.REGISTER_VERIFY,
            expiresAt,
            attempts: 0,
          },
        }),
      ]);

      await dispatchChemVerseEmail({
        userId: targetUser.id,
        toEmail: targetUser.email,
        subject: `[ChemVerse VN] Mã OTP Kích Hoạt Tài Khoản Gmail (${otpCode})`,
        category: "REGISTER_OTP",
        otpCodeDisplay: otpCode,
        htmlContent: buildRegisterOtpEmailHtml({
          fullName: targetUser.fullName,
          email: targetUser.email,
          otpCode,
          expiresInMinutes: OTP_EXPIRY_MINUTES,
          roleLabel: targetUser.role === "TEACHER" ? "Giáo viên Hóa học" : `Học sinh Khối ${targetUser.grade}`,
        }),
      });

      return NextResponse.json({
        ok: true,
        message: `Đã phát hành mã OTP mới (${otpCode}) và gửi tới Gmail ${targetUser.email} (đồng thời lưu vào Hộp thư Gmail Giả lập In-App).`,
        otpCode,
      });
    }

    // 5. SEND_PASSWORD_RESET_OTP
    if (action === "SEND_PASSWORD_RESET_OTP") {
      const otpCode = generateSixDigitOtp();
      const otpCodeHash = hashOtpCode(otpCode);
      const expiresAt = new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000);

      await prisma.$transaction([
        prisma.verificationToken.deleteMany({
          where: {
            userId: targetUser.id,
            type: VerificationTokenType.PASSWORD_RESET,
          },
        }),
        prisma.verificationToken.create({
          data: {
            userId: targetUser.id,
            email: targetUser.email,
            otpCodeHash,
            type: VerificationTokenType.PASSWORD_RESET,
            expiresAt,
            attempts: 0,
          },
        }),
      ]);

      await dispatchChemVerseEmail({
        userId: targetUser.id,
        toEmail: targetUser.email,
        subject: `[ChemVerse VN] Mã Khôi Phục Mật Khẩu Gmail (${otpCode})`,
        category: "RESET_PASSWORD_OTP",
        otpCodeDisplay: otpCode,
        htmlContent: buildPasswordResetOtpEmailHtml({
          fullName: targetUser.fullName,
          email: targetUser.email,
          otpCode,
          expiresInMinutes: OTP_EXPIRY_MINUTES,
          isEmergency: false,
        }),
      });

      return NextResponse.json({
        ok: true,
        message: `Đã gửi mã khôi phục mật khẩu (${otpCode}) về Gmail ${targetUser.email}.`,
        otpCode,
      });
    }

    // 6. SET_NEW_PASSWORD (Admin direct password reset)
    if (action === "SET_NEW_PASSWORD") {
      const newPassword = String(body.newPassword || "").trim();
      if (!newPassword || newPassword.length < 6) {
        return NextResponse.json(
          { ok: false, error: "Mật khẩu mới phải có ít nhất 6 ký tự." },
          { status: 400 }
        );
      }

      const passwordHash = await bcrypt.hash(newPassword, 10);

      await prisma.$transaction([
        prisma.user.update({
          where: { id: targetUser.id },
          data: {
            passwordHash,
            activeSessionId: null,
            activeDeviceFingerprint: null,
          },
        }),
        prisma.sessionLog.updateMany({
          where: {
            userId: targetUser.id,
            status: SessionStatus.ACTIVE,
          },
          data: {
            status: SessionStatus.LOGGED_OUT,
            logoutAt: now,
            revokedByDevice: `Admin (${auth.user.email}) đặt lại mật khẩu mới`,
          },
        }),
      ]);

      broadcastUserSessionRevocation(targetUser.id, {
        reason: "ADMIN_FORCE_REVOKE",
        userId: targetUser.id,
        deviceName: "Admin Portal",
        browser: "Security Console",
        os: "ChemVerse Guard",
        ipAddress: "Admin Action",
        loginTime: timeStr,
        alertMessage: "Mật khẩu tài khoản của bạn vừa được Quản trị viên cập nhật lại. Vui lòng đăng nhập bằng mật khẩu mới.",
      });

      return NextResponse.json({
        ok: true,
        message: `Đã cập nhật mật khẩu mới cho tài khoản ${targetUser.fullName}. Các phiên cũ đã được đăng xuất an toàn.`,
      });
    }

    return NextResponse.json({ ok: false, error: "Hành động không hợp lệ." }, { status: 400 });
  } catch (error) {
    void captureServerException(error, { route: "POST /api/admin/users/[id]/actions" });
    return NextResponse.json(
      { ok: false, error: "Lỗi máy chủ khi thực hiện hành động." },
      { status: 500 }
    );
  }
}
