import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import { Role, SessionStatus, TextbookSeries } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { logStructuredEvent } from "@/lib/observability";
import { apiErrorResponse } from "@/lib/api-error";
import {
  ChemUserRole,
  extractDeviceMetadata,
  getAllowedEmailDomainsLabel,
  getPortalHomeByRole,
  isValidGmailAddress,
  normalizeGmail,
  SESSION_COOKIE_NAME,
  signChemSessionToken,
  verifyTeacherInviteCode,
} from "@/lib/auth";
import { rotateSingleDeviceSession } from "@/lib/auth-session-rotation";

const GOOGLE_FETCH_TIMEOUT_MS = 10_000;

interface GoogleVerifiedIdentity {
  email: string | null;
  name: string;
}

function isMatchingGoogleAudience(
  payload: Record<string, unknown>,
  expectedClientId: string
): boolean {
  return payload?.aud === expectedClientId || payload?.azp === expectedClientId;
}

function isGoogleEmailVerified(value: unknown): boolean {
  return value === true || value === "true";
}

function extractVerifiedUserInfo(
  tokenInfo: Record<string, unknown>,
  info: Record<string, unknown>,
  fallbackName: string
): GoogleVerifiedIdentity {
  const tokenEmail =
    typeof tokenInfo?.email === "string" ? tokenInfo.email.toLowerCase() : null;
  const infoEmail = typeof info?.email === "string" ? info.email.toLowerCase() : null;
  const emailMatchesToken = !tokenEmail || !infoEmail || tokenEmail === infoEmail;
  const verified = emailMatchesToken && Boolean(infoEmail) && isGoogleEmailVerified(info.email_verified);

  return {
    email: verified ? infoEmail : null,
    name: !fallbackName && info.name ? String(info.name) : fallbackName,
  };
}

async function verifyGoogleAccessToken(
  accessToken: string,
  expectedClientId: string,
  fallbackName: string
): Promise<GoogleVerifiedIdentity> {
  try {
    const tokenInfoRes = await fetch(
      `https://oauth2.googleapis.com/tokeninfo?access_token=${encodeURIComponent(accessToken)}`,
      { signal: AbortSignal.timeout(GOOGLE_FETCH_TIMEOUT_MS) }
    );
    if (!tokenInfoRes.ok) {
      return { email: null, name: fallbackName };
    }

    const tokenInfo = (await tokenInfoRes.json()) as Record<string, unknown>;
    const expiresIn = Number(tokenInfo?.expires_in ?? 0);
    if (
      !isMatchingGoogleAudience(tokenInfo, expectedClientId) ||
      !Number.isFinite(expiresIn) ||
      expiresIn <= 0
    ) {
      return { email: null, name: fallbackName };
    }

    const userInfoRes = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
      headers: { Authorization: `Bearer ${accessToken}` },
      signal: AbortSignal.timeout(GOOGLE_FETCH_TIMEOUT_MS),
    });
    if (!userInfoRes.ok) {
      return { email: null, name: fallbackName };
    }

    const info = (await userInfoRes.json()) as Record<string, unknown>;
    return extractVerifiedUserInfo(tokenInfo, info, fallbackName);
  } catch (e) {
    logStructuredEvent("warn", "google_userinfo_warning", {
      error: e instanceof Error ? e.message : String(e),
    });
    return { email: null, name: fallbackName };
  }
}

async function verifyGoogleIdToken(
  credential: string,
  expectedClientId: string,
  fallbackName: string
): Promise<GoogleVerifiedIdentity> {
  try {
    const verifyRes = await fetch(
      `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`,
      { signal: AbortSignal.timeout(GOOGLE_FETCH_TIMEOUT_MS) }
    );
    if (!verifyRes.ok) {
      return { email: null, name: fallbackName };
    }

    const payload = await verifyRes.json();
    const audMatch =
      payload?.aud === expectedClientId || payload?.azp === expectedClientId;
    const expSeconds = Number(payload?.exp);
    const notExpired = Number.isFinite(expSeconds) && expSeconds * 1000 > Date.now();
    const isVerified = payload.email_verified === "true" || payload.email_verified === true;

    if (!audMatch || !notExpired) {
      return { email: null, name: fallbackName };
    }

    return {
      email: payload.email && isVerified ? String(payload.email).toLowerCase() : null,
      name: !fallbackName && payload.name ? String(payload.name) : fallbackName,
    };
  } catch (e) {
    logStructuredEvent("warn", "google_oauth_token_verification_warning", {
      error: e instanceof Error ? e.message : String(e),
    });
    return { email: null, name: fallbackName };
  }
}

function resolveTextbookSeries(rawSeries: string): TextbookSeries {
  if (rawSeries === "CTST") return TextbookSeries.CTST;
  if (rawSeries === "CD") return TextbookSeries.CD;
  return TextbookSeries.KNTT;
}

function resolveRegistrationRole(
  requestedRole: string,
  teacherInviteCode: string
): { ok: true; role: Role } | { ok: false; response: NextResponse } {
  if (requestedRole === "ADMIN") {
    return {
      ok: false,
      response: NextResponse.json(
        {
          ok: false,
          code: "FORBIDDEN_ROLE",
          error: "Không thể tự đăng ký vai trò Quản trị viên qua Google OAuth.",
        },
        { status: 403 }
      ),
    };
  }

  if (requestedRole === "TEACHER") {
    if (!verifyTeacherInviteCode(teacherInviteCode)) {
      return {
        ok: false,
        response: NextResponse.json(
          {
            ok: false,
            code: "INVALID_TEACHER_INVITE_CODE",
            error:
              "Mã mời Giáo viên không hợp lệ hoặc tính năng tự đăng ký Giáo viên đang đóng. Vui lòng liên hệ Quản trị viên.",
          },
          { status: 403 }
        ),
      };
    }
    return { ok: true, role: Role.TEACHER };
  }

  return { ok: true, role: Role.STUDENT };
}

async function resolveGoogleIdentity(params: {
  accessToken: string | null;
  credential: string | null;
  expectedClientId: string;
  providedName: string;
}): Promise<GoogleVerifiedIdentity> {
  let identity: GoogleVerifiedIdentity = { email: null, name: params.providedName };
  if (params.accessToken) {
    identity = await verifyGoogleAccessToken(
      params.accessToken,
      params.expectedClientId,
      identity.name
    );
  }
  if (!identity.email && params.credential) {
    identity = await verifyGoogleIdToken(
      params.credential,
      params.expectedClientId,
      identity.name
    );
  }
  return identity;
}

async function createGoogleUserWithInitialSession(params: {
  email: string;
  defaultName: string;
  role: Role;
  grade: number;
  textbookSeries: TextbookSeries;
  newSessionId: string;
  now: Date;
  deviceMeta: ReturnType<typeof extractDeviceMetadata>;
}) {
  const randomSecret = crypto.randomBytes(32).toString("hex");
  const passwordHash = await bcrypt.hash(randomSecret, 10);

  return prisma.$transaction(async (tx) => {
    const created = await tx.user.create({
      data: {
        email: params.email,
        fullName: params.defaultName,
        passwordHash,
        role: params.role,
        grade: params.grade,
        textbookSeries: params.textbookSeries,
        isEmailVerified: true,
        isLocked: false,
        lockedByAdmin: false,
        activeSessionId: params.newSessionId,
        activeDeviceFingerprint: params.deviceMeta.deviceFingerprint,
      },
    });

    await tx.sessionLog.create({
      data: {
        userId: created.id,
        sessionId: params.newSessionId,
        deviceName: params.deviceMeta.deviceName,
        browser: params.deviceMeta.browser,
        os: params.deviceMeta.os,
        ipAddress: params.deviceMeta.ipAddress,
        loginAt: params.now,
        status: SessionStatus.ACTIVE,
        alertSent: false,
      },
    });

    return created;
  });
}

function parseGoogleAuthBody(body: Record<string, unknown>) {
  const clientDevice =
    body.deviceInfo && typeof body.deviceInfo === "object"
      ? (body.deviceInfo as Record<string, string | undefined>)
      : {};
  const requestedGrade = Number(body.grade || 12);
  return {
    providedName: String(body.fullName || body.name || "").trim(),
    requestedRole: String(body.role || "STUDENT").toUpperCase(),
    teacherInviteCode: typeof body.teacherInviteCode === "string" ? body.teacherInviteCode : "",
    safeGrade: [10, 11, 12].includes(requestedGrade) ? requestedGrade : 12,
    safeSeries: resolveTextbookSeries(String(body.textbookSeries || "KNTT").toUpperCase()),
    clientDevice,
    credential: typeof body.credential === "string" ? body.credential : null,
    accessToken: typeof body.accessToken === "string" ? body.accessToken : null,
  };
}

/**
 * Xử lý Đăng Nhập / Đăng Ký bằng Google (Google OAuth & Google One-Tap)
 * Đảm bảo: Chỉ chấp nhận @gmail.com, bảo vệ vai trò Giáo viên bằng mã mời,
 * và cơ chế khóa phiên 1 thiết bị (Single-Device Session Lock).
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

    const body = (await req.json()) as Record<string, unknown>;
    const {
      providedName,
      requestedRole,
      teacherInviteCode,
      safeGrade,
      safeSeries,
      clientDevice,
      credential,
      accessToken,
    } = parseGoogleAuthBody(body);

    const identity = await resolveGoogleIdentity({
      accessToken,
      credential,
      expectedClientId,
      providedName,
    });

    if (!identity.email) {
      return NextResponse.json(
        {
          ok: false,
          code: "INVALID_GOOGLE_TOKEN",
          error: "Xác thực tài khoản Google thất bại: Token không hợp lệ hoặc sai Google Client ID.",
        },
        { status: 401 }
      );
    }

    if (!isValidGmailAddress(identity.email)) {
      return NextResponse.json(
        {
          ok: false,
          code: "GMAIL_REQUIRED",
          error: `Hệ thống ChemVerse VN hiện chấp nhận tài khoản Google thuộc miền: ${getAllowedEmailDomainsLabel()}.`,
        },
        { status: 400 }
      );
    }

    const email = normalizeGmail(identity.email);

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
    const newSessionId = crypto.randomUUID();

    let user = await prisma.user.findUnique({ where: { email } });
    let isNewUser = false;

    if (!user) {
      const roleCheck = resolveRegistrationRole(requestedRole, teacherInviteCode);
      if (!roleCheck.ok) {
        return roleCheck.response;
      }

      isNewUser = true;
      user = await createGoogleUserWithInitialSession({
        email,
        defaultName: identity.name || email.split("@")[0] || "Người dùng Google",
        role: roleCheck.role,
        grade: safeGrade,
        textbookSeries: safeSeries,
        newSessionId,
        now,
        deviceMeta,
      });
    } else {
      if (user.isLocked) {
        return NextResponse.json(
          {
            ok: false,
            code: "ACCOUNT_LOCKED",
            error: user.lockedByAdmin
              ? "Tài khoản đã bị Quản trị viên tạm khóa. Vui lòng liên hệ Quản trị viên để được mở khóa."
              : "Tài khoản này đang bị KHÓA BẢO MẬT khẩn cấp. Vui lòng mở khóa qua email hoặc liên hệ quản trị viên.",
          },
          { status: 403 }
        );
      }

      // Chống OAuth Pre-Account Takeover: nếu tài khoản đăng ký bằng mật khẩu chưa xác thực email,
      // xoay vòng passwordHash ngẫu nhiên, cập nhật tên chính chủ từ Google và xóa toàn bộ OTP chờ xử lý.
      const isUnverifiedPreTakeoverRisk = !user.isEmailVerified;
      const rotatedPasswordHash = isUnverifiedPreTakeoverRisk
        ? await bcrypt.hash(crypto.randomBytes(32).toString("hex"), 10)
        : undefined;
      const sanitizedGoogleName = identity.name.trim();
      const overrideFullName =
        isUnverifiedPreTakeoverRisk && sanitizedGoogleName ? sanitizedGoogleName : undefined;

      await rotateSingleDeviceSession({
        user,
        deviceMeta,
        newSessionId,
        now,
        isGoogleLogin: true,
        markEmailVerified: true,
        replacePasswordHash: rotatedPasswordHash,
        overrideFullName,
        clearVerificationTokens: isUnverifiedPreTakeoverRisk,
      });

      if (overrideFullName) {
        user = { ...user, fullName: overrideFullName };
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
      maxAge: 60 * 60 * 24,
    });

    return response;
  } catch (err) {
    return apiErrorResponse(
      err,
      { route: "POST /api/auth/google" },
      "Lỗi máy chủ khi xử lý đăng nhập Google."
    );
  }
}
