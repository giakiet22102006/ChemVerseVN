import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import { Role, SessionStatus, TextbookSeries } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { captureServerException, logStructuredEvent } from "@/lib/observability";
import {
  ChemUserRole,
  extractDeviceMetadata,
  formatVietnamDateTime,
  getPortalHomeByRole,
  isValidGmailAddress,
  normalizeGmail,
  SESSION_COOKIE_NAME,
  signChemSessionToken,
  signEmergencyLockToken,
} from "@/lib/auth";
import {
  buildNewDeviceAlertEmailHtml,
  dispatchChemVerseEmail,
} from "@/lib/mailer";
import {
  broadcastUserSessionRevocation,
  buildConcurrentLoginAlertMessage,
} from "@/lib/session-events";

/**
 * Xử lý Đăng Nhập / Đăng Ký bằng Google (Google OAuth & Google One-Tap)
 * Phân luồng: Học sinh (Khối 10, 11, 12, Bộ sách KNTT/CTST/CD) hoặc Giáo viên THPT
 * Đảm bảo: Chỉ chấp nhận @gmail.com & cơ chế khóa phiên 1 thiết bị (Single-Device Session Lock)
 */
export async function POST(req: NextRequest) {
  try {
    const expectedClientId = (process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || "").trim();
    if (!expectedClientId) {
      return NextResponse.json(
        {
          ok: false,
          code: "GOOGLE_OAUTH_NOT_CONFIGURED",
          error:
            "Đăng nhập Google chưa được cấu hình (thiếu NEXT_PUBLIC_GOOGLE_CLIENT_ID). Vui lòng sử dụng Email và mật khẩu.",
        },
        { status: 503 }
      );
    }

    const body = await req.json();
    const providedName = String(body.fullName || body.name || "").trim();
    const requestedRole = String(body.role || "STUDENT").toUpperCase();
    const requestedGrade = Number(body.grade || 12);
    const requestedSeries = String(body.textbookSeries || "KNTT").toUpperCase();
    const clientDevice = body.deviceInfo || {};
    const credential = body.credential; // Google ID Token nếu có
    const accessToken = body.accessToken; // Google OAuth2 Access Token nếu có

    let verifiedEmail: string | null = null;
    let verifiedName = providedName;

    // 1. Xác thực qua Google OAuth2 Access Token (Google Account Picker Popup)
    // Bắt buộc kiểm tra `aud` / `azp` qua tokeninfo để tránh nhận token từ ứng dụng Google OAuth khác
    if (accessToken && typeof accessToken === "string") {
      try {
        const tokenInfoRes = await fetch(
          `https://oauth2.googleapis.com/tokeninfo?access_token=${encodeURIComponent(accessToken)}`
        );
        if (tokenInfoRes.ok) {
          const tokenInfo = await tokenInfoRes.json();
          const audMatch =
            tokenInfo?.aud === expectedClientId || tokenInfo?.azp === expectedClientId;
          const expiresIn = Number(tokenInfo?.expires_in ?? 0);

          if (audMatch && Number.isFinite(expiresIn) && expiresIn > 0) {
            const userInfoRes = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
              headers: { Authorization: `Bearer ${accessToken}` },
            });
            if (userInfoRes.ok) {
              const info = await userInfoRes.json();
              const tokenEmail =
                typeof tokenInfo?.email === "string" ? tokenInfo.email.toLowerCase() : null;
              const infoEmail =
                typeof info?.email === "string" ? info.email.toLowerCase() : null;
              const emailMatchesToken = !tokenEmail || !infoEmail || tokenEmail === infoEmail;

              if (
                emailMatchesToken &&
                infoEmail &&
                (info.email_verified === true || info.email_verified === "true")
              ) {
                verifiedEmail = infoEmail;
              }
              if (info.name && !verifiedName) {
                verifiedName = String(info.name);
              }
            }
          }
        }
      } catch (e) {
        logStructuredEvent("warn", "google_userinfo_warning", {
          error: e instanceof Error ? e.message : String(e),
        });
      }
    }

    // 2. Nếu có Google OAuth ID Token (từ Google One-Tap)
    if (!verifiedEmail && credential && typeof credential === "string") {
      try {
        const verifyRes = await fetch(
          `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`
        );
        if (verifyRes.ok) {
          const payload = await verifyRes.json();
          const audMatch =
            payload?.aud === expectedClientId || payload?.azp === expectedClientId;
          const notExpired = !payload?.exp || Number(payload.exp) * 1000 > Date.now();

          if (
            audMatch &&
            notExpired &&
            payload.email &&
            (payload.email_verified === "true" || payload.email_verified === true)
          ) {
            verifiedEmail = String(payload.email).toLowerCase();
          }
          if (audMatch && notExpired && payload.name && !verifiedName) {
            verifiedName = String(payload.name);
          }
        }
      } catch (e) {
        logStructuredEvent("warn", "google_oauth_token_verification_warning", {
          error: e instanceof Error ? e.message : String(e),
        });
      }
    }

    // BẮT BUỘC: Phải có mã token Google hợp lệ đúng Client ID và được Google chứng thực
    if (!verifiedEmail) {
      return NextResponse.json(
        {
          ok: false,
          code: "INVALID_GOOGLE_TOKEN",
          error: "Xác thực tài khoản Google thất bại: Token không hợp lệ hoặc sai Google Client ID.",
        },
        { status: 401 }
      );
    }

    if (!isValidGmailAddress(verifiedEmail)) {
      return NextResponse.json(
        {
          ok: false,
          code: "GMAIL_REQUIRED",
          error: "Hệ thống ChemVerse VN chỉ chấp nhận tài khoản Google có đuôi @gmail.com hợp lệ.",
        },
        { status: 400 }
      );
    }

    const email = normalizeGmail(verifiedEmail);
    const safeRole: Role = requestedRole === "TEACHER" ? Role.TEACHER : Role.STUDENT;
    const safeGrade = [10, 11, 12].includes(requestedGrade) ? requestedGrade : 12;
    const safeSeries: TextbookSeries =
      requestedSeries === "CTST"
        ? TextbookSeries.CTST
        : requestedSeries === "CD"
        ? TextbookSeries.CD
        : TextbookSeries.KNTT;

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

    let user = await prisma.user.findUnique({ where: { email } });
    let isNewUser = false;

    if (!user) {
      // Đăng ký mới bằng Google
      isNewUser = true;
      const defaultName = verifiedName || email.split("@")[0] || "Người dùng Google";
      const randomSecret = crypto.randomBytes(32).toString("hex");
      const passwordHash = await bcrypt.hash(randomSecret, 10);

      user = await prisma.user.create({
        data: {
          email,
          fullName: defaultName,
          passwordHash,
          role: safeRole,
          grade: safeGrade,
          textbookSeries: safeSeries,
          isEmailVerified: true, // Google đã xác thực email
          isLocked: false,
          activeSessionId: newSessionId,
          activeDeviceFingerprint: deviceMeta.deviceFingerprint,
        },
      });

      // Tạo SessionLog ban đầu
      await prisma.sessionLog.create({
        data: {
          userId: user.id,
          sessionId: newSessionId,
          deviceName: deviceMeta.deviceName,
          browser: deviceMeta.browser,
          os: deviceMeta.os,
          ipAddress: deviceMeta.ipAddress,
          loginAt: now,
          status: SessionStatus.ACTIVE,
          alertSent: false,
        },
      });
    } else {
      // Đã có tài khoản: Kiểm tra khóa bảo mật
      if (user.isLocked) {
        return NextResponse.json(
          {
            ok: false,
            code: "ACCOUNT_LOCKED",
            error:
              "Tài khoản Gmail này đang bị KHÓA BẢO MẬT khẩn cấp. Vui lòng mở khóa qua email hoặc liên hệ quản trị viên.",
          },
          { status: 403 }
        );
      }

      // Kích hoạt email nếu trước đó chưa xác thực
      const hadPreviousActiveSession = Boolean(
        user.activeSessionId && user.activeSessionId !== newSessionId
      );

      let revokedDeviceDescription = "Thiết bị phiên trước";
      if (hadPreviousActiveSession && user.activeSessionId) {
        const prevSession = await prisma.sessionLog.findFirst({
          where: { sessionId: user.activeSessionId },
          orderBy: { loginAt: "desc" },
        });
        if (prevSession) {
          revokedDeviceDescription = `${prevSession.browser} trên ${prevSession.os} (IP: ${prevSession.ipAddress})`;
        }
      }

      const newDeviceSummary = `${deviceMeta.browser} - ${deviceMeta.os} (${deviceMeta.ipAddress})`;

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
            isEmailVerified: true,
            activeSessionId: newSessionId,
            activeDeviceFingerprint: deviceMeta.deviceFingerprint,
          },
        }),
      ]);

      // Nếu đá phiên thiết bị cũ, thông báo SSE và gửi cảnh báo bảo mật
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

        const origin = req.nextUrl.origin || "https://chem-verse-vn.vercel.app";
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
          subject: `🚨 [CẢNH BÁO BẢO MẬT] Đăng nhập Google từ thiết bị mới (${deviceMeta.browser} - ${deviceMeta.ipAddress})`,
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
      message: isNewUser
        ? `Đăng ký thành công qua tài khoản Google với vai trò ${
            role === "TEACHER" ? "Giáo viên" : `Học sinh Lớp ${user.grade}`
          }!`
        : "Đăng nhập Google thành công vào hệ thống ChemVerse VN!",
      isNewUser,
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
    void captureServerException(err, { route: "POST /api/auth/google" });
    return NextResponse.json(
      { ok: false, code: "INTERNAL_ERROR", error: "Lỗi máy chủ khi xử lý đăng nhập Google." },
      { status: 500 }
    );
  }
}
