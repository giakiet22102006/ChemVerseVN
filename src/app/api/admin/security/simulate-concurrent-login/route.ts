import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { SessionStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { formatVietnamDateTime, signEmergencyLockToken } from "@/lib/auth";
import { buildNewDeviceAlertEmailHtml, dispatchChemVerseEmail } from "@/lib/mailer";
import { broadcastUserSessionRevocation, buildConcurrentLoginAlertMessage } from "@/lib/session-events";
import { requireAuthenticatedApi } from "@/lib/session-guard";
import { captureServerException } from "@/lib/observability";

export const dynamic = "force-dynamic";

/**
 * POST /api/admin/security/simulate-concurrent-login
 * Mô phỏng đăng nhập từ thiết bị lạ thứ 2 để kiểm chứng trực tiếp:
 * 1. Chuyển phiên cũ thành REVOKED_BY_NEW_DEVICE
 * 2. Cập nhật activeSessionId mới vào User
 * 3. Bắn tín hiệu Realtime SSE đá văng thiết bị cũ -> Kích hoạt Modal cảnh báo đỏ Phenolphthalein
 * 4. Tự động gửi Email cảnh báo bảo mật về Gmail & Hộp thư giả lập In-App
 */
export async function POST(req: NextRequest) {
  const auth = await requireAuthenticatedApi(req, ["ADMIN"]);
  if (!auth.ok) {
    return auth.response;
  }

  try {
    const body = await req.json().catch(() => ({}));
    const requestedTargetUserId = body.targetUserId ? String(body.targetUserId).trim() : "";
    const rawTargetEmail = body.targetEmail || body.email;
    const requestedTargetEmail = rawTargetEmail ? String(rawTargetEmail).toLowerCase().trim() : "";
    const allowSelf = body.allowSelf === true;

    if (!requestedTargetUserId && !requestedTargetEmail && !allowSelf) {
      return NextResponse.json(
        {
          ok: false,
          code: "TARGET_REQUIRED",
          error:
            "Vui lòng chỉ định targetUserId hoặc email người dùng mục tiêu (hoặc truyền allowSelf: true) để tránh tự ngắt phiên Admin.",
        },
        { status: 400 }
      );
    }

    const user = requestedTargetUserId
      ? await prisma.user.findUnique({ where: { id: requestedTargetUserId } })
      : requestedTargetEmail
      ? await prisma.user.findUnique({ where: { email: requestedTargetEmail } })
      : await prisma.user.findUnique({ where: { id: auth.user.id } });

    if (!user) {
      return NextResponse.json(
        { ok: false, error: "Không tìm thấy tài khoản cần mô phỏng." },
        { status: 404 }
      );
    }

    if (user.id === auth.user.id && !allowSelf) {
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

    // Thiết lập thông số thiết bị giả lập thứ 2 (Intruder Device)
    const simulatedDeviceName =
      body.deviceName || "iPhone 16 Pro Max — Apple Safari 18.2";
    const simulatedBrowser = body.browser || "Apple Safari 18.2 (Mobile)";
    const simulatedOs = body.os || "iOS 18.2";
    const simulatedIp = body.ipAddress || "113.161.45.22 (TP. Hồ Chí Minh)";
    const simulatedFingerprint = `iOS 18.2 | Safari 18.2 | ${simulatedIp} [FP:SIM-INTRUDER-99]`;

    const now = new Date();
    const loginTimeStr = formatVietnamDateTime(now);
    const newSessionId = `sim-intruder-${crypto.randomUUID().slice(0, 18)}`;

    // Tìm phiên cũ nếu có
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

    // Thực hiện giao dịch nguyên tử đá phiên cũ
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

    // Tạo thông điệp cảnh báo bảo mật
    const alertMessage = buildConcurrentLoginAlertMessage({
      deviceName: simulatedDeviceName,
      browser: simulatedBrowser,
      ipAddress: simulatedIp,
      loginTime: loginTimeStr,
    });

    // Bắn realtime SSE tới client thiết bị cũ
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

    // Gửi email cảnh báo bảo mật về Gmail (và lưu vào SimulatedEmail)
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
      message: `Đã mô phỏng thành công thiết bị thứ 2 đăng nhập vào tài khoản ${user.email}. Phiên cũ đã bị đá văng và email cảnh báo đỏ đã được gửi!`,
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
      route: "POST /api/admin/security/simulate-concurrent-login",
    });
    return NextResponse.json(
      { ok: false, error: "Lỗi máy chủ khi thực hiện mô phỏng đăng nhập lạ." },
      { status: 500 }
    );
  }
}
