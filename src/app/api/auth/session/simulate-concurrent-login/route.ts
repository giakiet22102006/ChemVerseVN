import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { SessionStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  formatVietnamDateTime,
  SESSION_COOKIE_NAME,
  signEmergencyLockToken,
  verifyChemSessionToken,
} from "@/lib/auth";
import { buildNewDeviceAlertEmailHtml, dispatchChemVerseEmail } from "@/lib/mailer";
import {
  broadcastUserSessionRevocation,
  buildConcurrentLoginAlertMessage,
} from "@/lib/session-events";

export const dynamic = "force-dynamic";

/**
 * POST /api/auth/session/simulate-concurrent-login
 * Cho phép người dùng đang đăng nhập (hoặc tester) mô phỏng tức thì thiết bị thứ 2
 * đăng nhập vào tài khoản để kiểm chứng cơ chế bảo mật Single-Device Session Lock:
 * 1. Đổi activeSessionId của user sang sessionId mới
 * 2. Đánh dấu phiên cũ thành REVOKED_BY_NEW_DEVICE
 * 3. Bắn realtime SSE tới client cũ -> Hiện modal cảnh báo đỏ Phenolphthalein tức thời
 * 4. Tự động gửi Email Cảnh báo Bảo mật tới Gmail & Hộp thư In-App Preview
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const cookieToken = req.cookies.get(SESSION_COOKIE_NAME)?.value;
    const authHeader = req.headers.get("authorization");
    const bearerToken = authHeader?.startsWith("Bearer ") ? authHeader.slice(7).trim() : null;
    const rawToken = cookieToken || bearerToken;

    // BẢO MẬT: Bắt buộc người dùng phải đăng nhập để mô phỏng thiết bị thứ 2.
    // Chống kẻ tấn công từ chối dịch vụ (DoS) đá văng phiên của người khác mà không có quyền.
    if (!rawToken) {
      return NextResponse.json(
        { ok: false, error: "Vui lòng đăng nhập để kiểm thử cơ chế phát hiện thiết bị thứ 2." },
        { status: 401 }
      );
    }

    const decoded = await verifyChemSessionToken(rawToken);
    if (!decoded?.userId) {
      return NextResponse.json(
        { ok: false, error: "Phiên làm việc không hợp lệ hoặc đã hết hạn." },
        { status: 401 }
      );
    }

    // Người dùng chỉ được phép mô phỏng trên chính tài khoản của mình (trừ khi là ADMIN)
    let targetUserId = decoded.userId;
    if (decoded.role === "ADMIN" && (body.targetUserId || body.email)) {
      if (body.targetUserId) {
        targetUserId = String(body.targetUserId);
      } else if (body.email) {
        const u = await prisma.user.findUnique({ where: { email: String(body.email).toLowerCase().trim() } });
        if (u) targetUserId = u.id;
      }
    }

    if (!targetUserId) {
      return NextResponse.json(
        { ok: false, error: "Không tìm thấy tài khoản để mô phỏng đăng nhập thiết bị 2." },
        { status: 404 }
      );
    }

    const user = await prisma.user.findUnique({ where: { id: targetUserId } });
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
    )}`;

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
    console.error("[POST /api/auth/session/simulate-concurrent-login] Error:", error);
    return NextResponse.json(
      { ok: false, error: "Lỗi máy chủ khi thực hiện mô phỏng đăng nhập lạ." },
      { status: 500 }
    );
  }
}
