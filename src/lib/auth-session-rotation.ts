import { SessionStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  formatVietnamDateTime,
  getCanonicalAppUrl,
  type ParsedDeviceMetadata,
  signEmergencyLockToken,
} from "@/lib/auth";
import { buildNewDeviceAlertEmailHtml, dispatchChemVerseEmail } from "@/lib/mailer";
import {
  broadcastUserSessionRevocation,
  buildConcurrentLoginAlertMessage,
} from "@/lib/session-events";

export interface RotateSingleDeviceSessionParams {
  user: {
    id: string;
    email: string;
    fullName: string;
    activeSessionId: string | null;
    activeDeviceFingerprint: string | null;
  };
  deviceMeta: ParsedDeviceMetadata;
  newSessionId: string;
  now?: Date;
  isGoogleLogin?: boolean;
  markEmailVerified?: boolean;
  replacePasswordHash?: string;
  overrideFullName?: string;
  clearVerificationTokens?: boolean;
}

export interface RotateSingleDeviceSessionResult {
  hadPreviousActiveSession: boolean;
  loginTimeStr: string;
}

/**
 * Luân chuyển phiên đăng nhập duy nhất (Single-Device Session Lock) dùng chung cho
 * cả đăng nhập mật khẩu (`POST /api/auth/login`) và Google OAuth (`POST /api/auth/google`).
 * - Ghi đè `activeSessionId` và đánh dấu các phiên ACTIVE cũ là `REVOKED_BY_NEW_DEVICE` trong 1 `$transaction`.
 * - Nếu có thiết bị cũ đang hoạt động: phát SSE kick-out tức thời và gửi email cảnh báo kèm link khóa khẩn cấp
 *   dùng canonical APP_URL (không tin cậy `req.nextUrl.origin`).
 */
export async function rotateSingleDeviceSession(
  params: RotateSingleDeviceSessionParams
): Promise<RotateSingleDeviceSessionResult> {
  const {
    user,
    deviceMeta,
    newSessionId,
    isGoogleLogin = false,
    markEmailVerified = false,
    replacePasswordHash,
    overrideFullName,
    clearVerificationTokens = false,
  } = params;
  const now = params.now ?? new Date();
  const loginTimeStr = formatVietnamDateTime(now);
  const hadPreviousActiveSession = Boolean(
    user.activeSessionId && user.activeSessionId !== newSessionId
  );

  let revokedDeviceDescription: string | undefined;
  if (hadPreviousActiveSession && user.activeSessionId) {
    const previousActiveSessionLog = await prisma.sessionLog.findFirst({
      where: {
        userId: user.id,
        status: SessionStatus.ACTIVE,
      },
      orderBy: { loginAt: "desc" },
    });

    if (previousActiveSessionLog) {
      revokedDeviceDescription = `${previousActiveSessionLog.deviceName} (${previousActiveSessionLog.os} • IP: ${previousActiveSessionLog.ipAddress})`;
    } else if (user.activeDeviceFingerprint) {
      revokedDeviceDescription = user.activeDeviceFingerprint;
    } else {
      revokedDeviceDescription = "Thiết bị phiên trước";
    }
  }

  const newDeviceSummary = `${deviceMeta.deviceName} | ${deviceMeta.browser} | IP: ${deviceMeta.ipAddress}`;

  await prisma.$transaction([
    prisma.sessionLog.updateMany({
      where: {
        userId: user.id,
        status: SessionStatus.ACTIVE,
      },
      data: {
        status: SessionStatus.REVOKED_BY_NEW_DEVICE,
        logoutAt: now,
        alertSent: true,
        revokedByDevice: newDeviceSummary,
      },
    }),
    prisma.sessionLog.create({
      data: {
        userId: user.id,
        sessionId: newSessionId,
        deviceName: deviceMeta.deviceName,
        browser: deviceMeta.browser,
        os: deviceMeta.os,
        ipAddress: deviceMeta.ipAddress,
        loginAt: now,
        status: SessionStatus.ACTIVE,
        alertSent: hadPreviousActiveSession,
      },
    }),
    prisma.user.update({
      where: { id: user.id },
      data: {
        ...(markEmailVerified ? { isEmailVerified: true } : {}),
        ...(replacePasswordHash ? { passwordHash: replacePasswordHash } : {}),
        ...(overrideFullName ? { fullName: overrideFullName } : {}),
        activeSessionId: newSessionId,
        activeDeviceFingerprint: deviceMeta.deviceFingerprint,
      },
    }),
    ...(clearVerificationTokens
      ? [
          prisma.verificationToken.deleteMany({
            where: { userId: user.id },
          }),
        ]
      : []),
  ]);

  if (hadPreviousActiveSession) {
    const alertMessage = buildConcurrentLoginAlertMessage({
      deviceName: deviceMeta.deviceName,
      browser: deviceMeta.browser,
      ipAddress: deviceMeta.ipAddress,
      loginTime: loginTimeStr,
    });

    broadcastUserSessionRevocation(
      user.id,
      {
        reason: "REVOKED_BY_NEW_DEVICE",
        userId: user.id,
        deviceName: deviceMeta.deviceName,
        browser: deviceMeta.browser,
        os: deviceMeta.os,
        ipAddress: deviceMeta.ipAddress,
        loginTime: loginTimeStr,
        alertMessage,
      },
      newSessionId
    );

    const emergencyToken = await signEmergencyLockToken({
      userId: user.id,
      email: user.email,
      triggeredBySessionId: newSessionId,
    });

    const canonicalOrigin = getCanonicalAppUrl();
    const emergencyLockUrl = `${canonicalOrigin}/auth/emergency-lock?token=${encodeURIComponent(
      emergencyToken
    )}&email=${encodeURIComponent(user.email)}`;

    const alertHtml = buildNewDeviceAlertEmailHtml({
      fullName: user.fullName,
      email: user.email,
      newDevice: deviceMeta.deviceName,
      browser: deviceMeta.browser,
      os: deviceMeta.os,
      ipAddress: deviceMeta.ipAddress,
      revokedDevice: revokedDeviceDescription,
      loginTime: loginTimeStr,
      emergencyLockUrl,
    });

    const loginMethodPrefix = isGoogleLogin ? "Đăng nhập Google" : "Đăng nhập";
    await dispatchChemVerseEmail({
      userId: user.id,
      toEmail: user.email,
      subject: `🚨 [CẢNH BÁO BẢO MẬT] ${loginMethodPrefix} từ thiết bị mới (${deviceMeta.browser} - ${deviceMeta.ipAddress})`,
      category: "SECURITY_NEW_DEVICE_ALERT",
      htmlContent: alertHtml,
      deviceMeta: {
        newDevice: deviceMeta.deviceName,
        browser: deviceMeta.browser,
        os: deviceMeta.os,
        ipAddress: deviceMeta.ipAddress,
        revokedDevice: revokedDeviceDescription,
        loginTime: loginTimeStr,
        emergencyLockUrl,
      },
    });
  }

  return {
    hadPreviousActiveSession,
    loginTimeStr,
  };
}
