import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import { SessionStatus, VerificationTokenType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { captureServerException } from "@/lib/observability";
import {
  ChemUserRole,
  extractDeviceMetadata,
  formatVietnamDateTime,
  generateSixDigitOtp,
  getPortalHomeByRole,
  hashOtpCode,
  isValidGmailAddress,
  isValidStandardEmail,
  normalizeGmail,
  OTP_EXPIRY_MINUTES,
  SESSION_COOKIE_NAME,
  signChemSessionToken,
  signEmergencyLockToken,
} from "@/lib/auth";
import {
  buildNewDeviceAlertEmailHtml,
  buildRegisterOtpEmailHtml,
  dispatchChemVerseEmail,
  signSimRegInboxCookie,
  SIM_REG_COOKIE_NAME,
} from "@/lib/mailer";
import {
  broadcastUserSessionRevocation,
  buildConcurrentLoginAlertMessage,
} from "@/lib/session-events";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const rawEmail = String(body.email || "");
    const password = String(body.password || "");
    const clientDevice = body.deviceInfo || {};

    if (!isValidGmailAddress(rawEmail) && !isValidStandardEmail(rawEmail)) {
      return NextResponse.json(
        {
          ok: false,
          code: "GMAIL_REQUIRED",
          error: "Vui lòng nhập địa chỉ email hợp lệ (VD: @gmail.com hoặc email trường học .edu.vn).",
        },
        { status: 400 }
      );
    }

    if (!password) {
      return NextResponse.json(
        { ok: false, code: "PASSWORD_REQUIRED", error: "Vui lòng nhập mật khẩu." },
        { status: 400 }
      );
    }

    const email = normalizeGmail(rawEmail);
    const user = await prisma.user.findUnique({ where: { email } });

    if (!user) {
      return NextResponse.json(
        {
          ok: false,
          code: "INVALID_CREDENTIALS",
          error: "Tài khoản Gmail hoặc mật khẩu không chính xác.",
        },
        { status: 401 }
      );
    }

    const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
    if (!isPasswordValid) {
      return NextResponse.json(
        {
          ok: false,
          code: "INVALID_CREDENTIALS",
          error: "Tài khoản Gmail hoặc mật khẩu không chính xác.",
        },
        { status: 401 }
      );
    }

    // Kiểm tra trạng thái Khóa tài khoản bảo mật
    if (user.isLocked) {
      return NextResponse.json(
        {
          ok: false,
          code: "ACCOUNT_LOCKED",
          error:
            "Tài khoản đang ở trạng thái KHÓA BẢO MẬT KHẨN CẤP. Vui lòng sử dụng chức năng 'Quên mật khẩu' để xác thực OTP Gmail và mở khóa tài khoản.",
          email: user.email,
        },
        { status: 403 }
      );
    }

    // Bắt buộc isEmailVerified === true mới cho phép đăng nhập
    if (!user.isEmailVerified) {
      const existingToken = await prisma.verificationToken.findFirst({
        where: {
          userId: user.id,
          type: VerificationTokenType.REGISTER_VERIFY,
          expiresAt: { gt: new Date() },
        },
        orderBy: { createdAt: "desc" },
      });

      if (!existingToken) {
        const otpCode = generateSixDigitOtp();
        const otpCodeHash = hashOtpCode(otpCode);
        const expiresAt = new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000);

        await prisma.$transaction([
          prisma.verificationToken.deleteMany({
            where: { userId: user.id, type: VerificationTokenType.REGISTER_VERIFY },
          }),
          prisma.verificationToken.create({
            data: {
              userId: user.id,
              email: user.email,
              otpCodeHash,
              type: VerificationTokenType.REGISTER_VERIFY,
              expiresAt,
              attempts: 0,
            },
          }),
        ]);

        await dispatchChemVerseEmail({
          userId: user.id,
          toEmail: user.email,
          subject: `[ChemVerse VN] Mã OTP Kích Hoạt Tài Khoản Gmail (${otpCode})`,
          category: "REGISTER_OTP",
          otpCodeDisplay: otpCode,
          htmlContent: buildRegisterOtpEmailHtml({
            fullName: user.fullName,
            email: user.email,
            otpCode,
            expiresInMinutes: OTP_EXPIRY_MINUTES,
            roleLabel: user.role === "TEACHER" ? "Giáo viên" : `Học sinh Khối ${user.grade}`,
          }),
        });
      }

      const unverifiedResponse = NextResponse.json(
        {
          ok: false,
          code: "EMAIL_NOT_VERIFIED",
          error: "Tài khoản Gmail chưa xác thực mã OTP. Hệ thống đã gửi mã OTP 6 số, vui lòng xác thực để đăng nhập.",
          email: user.email,
          redirectTo: `/auth/verify-email?email=${encodeURIComponent(user.email)}`,
        },
        { status: 403 }
      );

      unverifiedResponse.cookies.set(SIM_REG_COOKIE_NAME, signSimRegInboxCookie(user.email), {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: 600,
      });

      return unverifiedResponse;
    }

    // Thu thập thông tin thiết bị đăng nhập mới (Fingerprint, Browser, OS, IP)
    const deviceMeta = extractDeviceMetadata({
      userAgent: req.headers.get("user-agent"),
      forwardedFor: req.headers.get("x-forwarded-for"),
      realIp: req.headers.get("x-real-ip"),
      clientFingerprint: clientDevice.fingerprint,
      clientDeviceName: clientDevice.deviceName,
      clientBrowser: clientDevice.browser,
      clientOs: clientDevice.os,
    });

    const now = new Date();
    const loginTimeStr = formatVietnamDateTime(now);
    const newSessionId = crypto.randomUUID();
    const hadPreviousActiveSession = Boolean(user.activeSessionId);

    // Lấy thông tin phiên ACTIVE cũ (nếu có) để ghi nhật ký và đưa vào email cảnh báo
    const previousActiveSessionLog = user.activeSessionId
      ? await prisma.sessionLog.findFirst({
          where: {
            userId: user.id,
            status: SessionStatus.ACTIVE,
          },
          orderBy: { loginAt: "desc" },
        })
      : null;

    const revokedDeviceDescription =
      previousActiveSessionLog
        ? `${previousActiveSessionLog.deviceName} (${previousActiveSessionLog.os} • IP: ${previousActiveSessionLog.ipAddress})`
        : user.activeDeviceFingerprint || undefined;

    const newDeviceSummary = `${deviceMeta.deviceName} | ${deviceMeta.browser} | IP: ${deviceMeta.ipAddress}`;

    // Giao dịch nguyên tử (Atomic Transaction):
    // 1. Đánh dấu mọi phiên ACTIVE trước đó thành REVOKED_BY_NEW_DEVICE
    // 2. Tạo bản ghi SessionLog mới cho phiên vừa đăng nhập
    // 3. Ghi đè user.activeSessionId = newSessionId (Single-Device Lock)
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
          activeSessionId: newSessionId,
          activeDeviceFingerprint: deviceMeta.deviceFingerprint,
        },
      }),
    ]);

    // Nếu trước đó đang có thiết bị khác giữ phiên hoạt động:
    // -> Phát tín hiệu Realtime SSE đá văng thiết bị cũ + Gửi Email Cảnh báo Bảo mật kèm nút Khóa khẩn cấp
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

      const origin = req.nextUrl.origin || "http://localhost:3000";
      const emergencyLockUrl = `${origin}/auth/emergency-lock?token=${encodeURIComponent(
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

      await dispatchChemVerseEmail({
        userId: user.id,
        toEmail: user.email,
        subject: `🚨 [CẢNH BÁO BẢO MẬT] Đăng nhập từ thiết bị mới (${deviceMeta.browser} - ${deviceMeta.ipAddress})`,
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

    const role = user.role as ChemUserRole;
    const jwtToken = await signChemSessionToken({
      userId: user.id,
      email: user.email,
      fullName: user.fullName,
      role,
      grade: user.grade,
      sessionId: newSessionId,
      deviceFingerprint: deviceMeta.deviceFingerprint,
    });

    const redirectTo = getPortalHomeByRole(role);

    const response = NextResponse.json({
      ok: true,
      message: hadPreviousActiveSession
        ? "Đăng nhập thành công! Phiên làm việc trên thiết bị cũ đã bị ngắt và cảnh báo bảo mật đã được gửi về Gmail."
        : "Đăng nhập thành công vào hệ thống ChemVerse VN!",
      kickedPreviousDevice: hadPreviousActiveSession,
      redirectTo,
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        role,
        grade: user.grade,
        textbookSeries: user.textbookSeries,
        sessionId: newSessionId,
        deviceFingerprint: deviceMeta.deviceFingerprint,
      },
    });

    response.cookies.set(SESSION_COOKIE_NAME, jwtToken, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24, // 24 giờ
    });

    return response;
  } catch (err) {
    void captureServerException(err, { route: "POST /api/auth/login" });
    return NextResponse.json(
      { ok: false, code: "INTERNAL_ERROR", error: "Lỗi máy chủ khi xử lý đăng nhập." },
      { status: 500 }
    );
  }
}
