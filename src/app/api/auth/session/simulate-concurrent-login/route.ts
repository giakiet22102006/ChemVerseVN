import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { SessionStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { captureServerException } from "@/lib/observability";
import {
  formatVietnamDateTime,
  signEmergencyLockToken,
} from "@/lib/auth";
import { buildNewDeviceAlertEmailHtml, dispatchChemVerseEmail } from "@/lib/mailer";
import {
  broadcastUserSessionRevocation,
  buildConcurrentLoginAlertMessage,
} from "@/lib/session-events";
import { requireAuthenticatedApi } from "@/lib/session-guard";

export const dynamic = "force-dynamic";

/**
 * POST /api/auth/session/simulate-concurrent-login
 * Cho phép người dùng đang đăng nhập (cùng phiên ACTIVE hợp lệ trên DB) mô phỏng tức thì thiết bị thứ 2
 * đăng nhập vào tài khoản để kiểm chứng cơ chế bảo mật Single-Device Session Lock.
 */
export async function POST(req: NextRequest) {
  try {
    // Bắt buộc kiểm tra phiên live trên DB (`user.activeSessionId === decoded.sessionId && !user.isLocked`)
    // để token JWT cũ đã bị thu hồi không thể trả đũa đá văng phiên đang hoạt động.
    const auth = await requireAuthenticatedApi(req);
    if (!auth.ok) {
      return auth.response;
    }

    const body = await req.json().catch(() => ({}));
    const requestedTargetUserId = body.targetUserId ? String(body.targetUserId).trim() : "";
    const rawTargetEmail = body.targetEmail || body.email;
    const requestedTargetEmail = rawTargetEmail ? String(rawTargetEmail).toLowerCase().trim() : "";
    const allowSelf = body.allowSelf === true;

    let targetUser = null;

    if (auth.user.role === "ADMIN") {
      if (requestedTargetUserId) {
        targetUser = await prisma.user.findUnique({ where: { id: requestedTargetUserId } });
      } else if (requestedTargetEmail) {
        targetUser = await prisma.user.findUnique({ where: { email: requestedTargetEmail } });
      } else if (allowSelf) {
        targetUser = await prisma.user.findUnique({ where: { id: auth.user.id } });
      } else {
        return NextResponse.json(
          {
            ok: false,
            code: "TARGET_REQUIRED_FOR_ADMIN",
            error:
              "Quản trị viên vui lòng chỉ định targetEmail/targetUserId khác hoặc truyền allowSelf: true để tránh tự ngắt phiên Admin.",
          },
          { status: 400 }
        );
      }

      if (!targetUser) {
        return NextResponse.json(
          { ok: false, error: "Không tìm thấy tài khoản để mô phỏng đăng nhập thiết bị 2." },
          { status: 404 }
        );
      }

      if (targetUser.id === auth.user.id && !allowSelf) {
        return NextResponse.json(
          {
            ok: false,
            code: "SELF_SIMULATION_GUARD",
            error:
              "Không tự ngắt phiên Quản trị viên đang hoạt động trừ khi truyền allowSelf: true.",
          },
          { status: 400 }
        );
      }
    } else {
      const targetsDifferentUser =
        (requestedTargetUserId && requestedTargetUserId !== auth.user.id) ||
        (requestedTargetEmail && requestedTargetEmail !== auth.user.email.toLowerCase());

      if (targetsDifferentUser) {
        return NextResponse.json(
          { ok: false, error: "Bạn không có quyền mô phỏng đăng nhập trên tài khoản khác." },
          { status: 403 }
        );
      }

      targetUser = await prisma.user.findUnique({ where: { id: auth.user.id } });
    }

    const user = targetUser;
    if (!user) {
      return NextResponse.json(
        { ok: false, error: "Tài khoản không tồn tại trong hệ thống." },
        { status: 404 }
      );
    }

    const simulatedDeviceName =
      body.deviceName || "iPhone 16 Pro Max — Apple Safari 18.2";
    const simulatedBrowser = body.browser || "Apple Safari 18.2 (Mobile)";
    const simulatedOs = body.os || "iOS 18.2";
    const simulatedIp = body.ipAddress || "113.161.45.22 (TP. Hồ Chí Minh)";
    const simulatedFingerprint = `iOS 18.2 | Safari 18.2 | ${simulatedIp} [FP:SIM-CONCURRENT-${Date.now()}]`;

    const now = new Date();
    const loginTimeStr = formatVietnamDateTime(now);
    const newSessionId = `sim-intruder-${crypto.randomUUID().slice(0, 18)}`;

    const previousActiveLog = user.activeSessionId
      ? await prisma.sessionLog.findFirst({
          where: {
            userId: user.id,
            status: SessionStatus.ACTIVE,
          },
          orderBy: { loginAt: "desc" },
        })
      : null;

    const revokedSummary = previousActiveLog
      ? `${previousActiveLog.deviceName} (${previousActiveLog.browser} • IP: ${previousActiveLog.ipAddress})`
      : user.activeDeviceFingerprint || "Thiết bị phiên trước đó";

    const newDeviceSummary = `${simulatedDeviceName} | ${simulatedBrowser} | IP: ${simulatedIp}`;

    // Thực hiện giao dịch nguyên tử đá văng thiết bị cũ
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
          deviceName: simulatedDeviceName,
          browser: simulatedBrowser,
          os: simulatedOs,
          ipAddress: simulatedIp,
          loginAt: now,
          status: SessionStatus.ACTIVE,
          alertSent: true,
        },
      }),
      prisma.user.update({
        where: { id: user.id },
        data: {
          activeSessionId: newSessionId,
          activeDeviceFingerprint: simulatedFingerprint,
        },
      }),
    ]);

    // Tạo thông điệp cảnh báo bảo mật chuẩn
    const alertMessage = buildConcurrentLoginAlertMessage({
      deviceName: simulatedDeviceName,
      browser: simulatedBrowser,
      ipAddress: simulatedIp,
      loginTime: loginTimeStr,
    });

    // Bắn realtime SSE tới toàn bộ client cũ của user này
    broadcastUserSessionRevocation(
      user.id,
      {
        reason: "REVOKED_BY_NEW_DEVICE",
        userId: user.id,
        deviceName: simulatedDeviceName,
        browser: simulatedBrowser,
        os: simulatedOs,
        ipAddress: simulatedIp,
        loginTime: loginTimeStr,
        alertMessage,
      },
      newSessionId
    );

    // Tạo link khóa khẩn cấp
    const emergencyToken = await signEmergencyLockToken({
      userId: user.id,
      email: user.email,
      triggeredBySessionId: newSessionId,
    });

    const origin = req.nextUrl.origin || "http://localhost:3000";
    const emergencyLockUrl = `${origin}/auth/emergency-lock?token=${encodeURIComponent(
      emergencyToken
    )}&email=${encodeURIComponent(user.email)}`;

    // Gửi email cảnh báo bảo mật về Gmail & In-App Simulator
    const simulatedMail = await dispatchChemVerseEmail({
      userId: user.id,
      toEmail: user.email,
      subject: `🚨 [CẢNH BÁO BẢO MẬT] Đăng nhập thiết bị lạ trên ChemVerse VN (${user.email})`,
      category: "SECURITY_NEW_DEVICE_ALERT",
      htmlContent: buildNewDeviceAlertEmailHtml({
        fullName: user.fullName,
        email: user.email,
        newDevice: simulatedDeviceName,
        browser: simulatedBrowser,
        os: simulatedOs,
        ipAddress: simulatedIp,
        revokedDevice: revokedSummary,
        loginTime: loginTimeStr,
        emergencyLockUrl,
      }),
      deviceMeta: {
        newDevice: simulatedDeviceName,
        browser: simulatedBrowser,
        os: simulatedOs,
        ipAddress: simulatedIp,
        revokedDevice: revokedSummary,
        loginTime: loginTimeStr,
        emergencyLockUrl,
      },
    });

    return NextResponse.json({
      ok: true,
      message: `Đã kích hoạt mô phỏng thiết bị thứ 2 đăng nhập (${simulatedDeviceName}). Thiết bị 1 sẽ nhận cảnh báo đỏ tức thì và email cảnh báo đã gửi về ${user.email}!`,
      simulation: {
        targetUser: {
          id: user.id,
          email: user.email,
          fullName: user.fullName,
        },
        intruderDevice: simulatedDeviceName,
        ip: simulatedIp,
        revokedSession: revokedSummary,
        newSessionId,
        alertSent: true,
        emailId: simulatedMail.id,
      },
    });
  } catch (error) {
    void captureServerException(error, {
      route: "POST /api/auth/session/simulate-concurrent-login",
    });
    return NextResponse.json(
      { ok: false, error: "Lỗi máy chủ khi thực hiện mô phỏng đăng nhập lạ." },
      { status: 500 }
    );
  }
}
