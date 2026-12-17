import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { SessionStatus, VerificationTokenType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { apiErrorResponse } from "@/lib/api-error";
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

interface TargetUserSummary {
  id: string;
  email: string;
  fullName: string;
  role: string;
  grade: number;
}

async function handleRevokeSession(
  targetUser: TargetUserSummary,
  adminEmail: string,
  now: Date,
  timeStr: string
): Promise<NextResponse> {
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
        revokedByDevice: `Admin (${adminEmail}) thu hồi cưỡng bức (Force Logout)`,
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

async function handleLockUser(
  targetUser: TargetUserSummary,
  adminEmail: string,
  now: Date,
  timeStr: string
): Promise<NextResponse> {
  const lockNote = `Admin (${adminEmail}) khóa tài khoản khẩn cấp`;
  await prisma.$transaction([
    prisma.user.update({
      where: { id: targetUser.id },
      data: {
        isLocked: true,
        lockedByAdmin: true,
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
        revokedByDevice: lockNote,
      },
    }),
    prisma.verificationToken.deleteMany({
      where: { userId: targetUser.id },
    }),
    prisma.sessionLog.upsert({
      where: { sessionId: `pwreset-${targetUser.id}` },
      update: {
        loginAt: now,
        logoutAt: now,
        ipAddress: "Admin Action",
        status: SessionStatus.LOGGED_OUT,
        revokedByDevice: lockNote,
      },
      create: {
        userId: targetUser.id,
        sessionId: `pwreset-${targetUser.id}`,
        deviceName: "Admin Portal",
        browser: "Security Console",
        os: "ChemVerse Guard",
        ipAddress: "Admin Action",
        loginAt: now,
        logoutAt: now,
        status: SessionStatus.LOGGED_OUT,
        alertSent: true,
        revokedByDevice: lockNote,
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

async function handleUnlockUser(targetUser: TargetUserSummary): Promise<NextResponse> {
  await prisma.user.update({
    where: { id: targetUser.id },
    data: { isLocked: false, lockedByAdmin: false },
  });

  return NextResponse.json({
    ok: true,
    message: `Đã mở khóa tài khoản cho ${targetUser.fullName}.`,
  });
}

async function handleSendOtp(
  targetUser: TargetUserSummary,
  tokenType: VerificationTokenType
): Promise<NextResponse> {
  const otpCode = generateSixDigitOtp();
  const otpCodeHash = hashOtpCode(otpCode);
  const expiresAt = new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000);

  await prisma.$transaction([
    prisma.verificationToken.deleteMany({
      where: {
        userId: targetUser.id,
        type: tokenType,
      },
    }),
    prisma.verificationToken.create({
      data: {
        userId: targetUser.id,
        email: targetUser.email,
        otpCodeHash,
        type: tokenType,
        expiresAt,
        attempts: 0,
      },
    }),
  ]);

  if (tokenType === VerificationTokenType.REGISTER_VERIFY) {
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
        roleLabel:
          targetUser.role === "TEACHER"
            ? "Giáo viên Hóa học"
            : `Học sinh Khối ${targetUser.grade}`,
      }),
    });

    return NextResponse.json({
      ok: true,
      message: `Đã phát hành mã OTP kích hoạt mới và gửi tới Gmail ${targetUser.email}.`,
    });
  }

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
    message: `Đã gửi mã khôi phục mật khẩu mới về Gmail ${targetUser.email}.`,
  });
}

async function handleSetNewPassword(
  targetUser: TargetUserSummary,
  adminEmail: string,
  rawNewPassword: unknown,
  now: Date,
  timeStr: string
): Promise<NextResponse> {
  const newPassword = String(rawNewPassword || "").trim();
  if (!newPassword || newPassword.length < 8) {
    return NextResponse.json(
      { ok: false, error: "Mật khẩu mới phải có ít nhất 8 ký tự." },
      { status: 400 }
    );
  }

  const passwordHash = await bcrypt.hash(newPassword, 10);
  const auditNote = `Admin (${adminEmail}) đặt lại mật khẩu mới`;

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
        revokedByDevice: auditNote,
      },
    }),
    // Vô hiệu hóa toàn bộ emergencyLockToken cũ đã phát hành trước khi Admin đổi mật khẩu
    prisma.sessionLog.upsert({
      where: { sessionId: `pwreset-${targetUser.id}` },
      update: {
        loginAt: now,
        logoutAt: now,
        ipAddress: "Admin Action",
        status: SessionStatus.LOGGED_OUT,
        revokedByDevice: auditNote,
      },
      create: {
        userId: targetUser.id,
        sessionId: `pwreset-${targetUser.id}`,
        deviceName: "Admin Portal",
        browser: "Security Console",
        os: "ChemVerse Guard",
        ipAddress: "Admin Action",
        loginAt: now,
        logoutAt: now,
        status: SessionStatus.LOGGED_OUT,
        alertSent: true,
        revokedByDevice: auditNote,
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
    alertMessage:
      "Mật khẩu tài khoản của bạn vừa được Quản trị viên cập nhật lại. Vui lòng đăng nhập bằng mật khẩu mới.",
  });

  return NextResponse.json({
    ok: true,
    message: `Đã cập nhật mật khẩu mới cho tài khoản ${targetUser.fullName}. Các phiên cũ đã được đăng xuất an toàn.`,
  });
}

/**
 * POST /api/admin/users/[id]/actions
 * Thực hiện các hành động bảo mật khẩn cấp bởi Quản trị viên.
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

    const targetUser = await prisma.user.findUnique({
      where: { id },
      select: { id: true, email: true, fullName: true, role: true, grade: true },
    });
    if (!targetUser) {
      return NextResponse.json(
        { ok: false, error: "Không tìm thấy người dùng." },
        { status: 404 }
      );
    }

    if (
      targetUser.id === auth.user.id &&
      (action === "LOCK_USER" || action === "REVOKE_SESSION")
    ) {
      return NextResponse.json(
        { ok: false, error: "Không thể tự khóa hoặc tự ngắt phiên Admin đang vận hành." },
        { status: 400 }
      );
    }

    const now = new Date();
    const timeStr = formatVietnamDateTime(now);

    switch (action) {
      case "REVOKE_SESSION":
        return handleRevokeSession(targetUser, auth.user.email, now, timeStr);
      case "LOCK_USER":
        return handleLockUser(targetUser, auth.user.email, now, timeStr);
      case "UNLOCK_USER":
        return handleUnlockUser(targetUser);
      case "RESEND_VERIFICATION_OTP":
        return handleSendOtp(targetUser, VerificationTokenType.REGISTER_VERIFY);
      case "SEND_PASSWORD_RESET_OTP":
        return handleSendOtp(targetUser, VerificationTokenType.PASSWORD_RESET);
      case "SET_NEW_PASSWORD":
        return handleSetNewPassword(
          targetUser,
          auth.user.email,
          body.newPassword,
          now,
          timeStr
        );
      default:
        return NextResponse.json({ ok: false, error: "Hành động không hợp lệ." }, { status: 400 });
    }
  } catch (error) {
    return apiErrorResponse(
      error,
      { route: "POST /api/admin/users/[id]/actions" },
      "Lỗi máy chủ khi thực hiện hành động."
    );
  }
}
