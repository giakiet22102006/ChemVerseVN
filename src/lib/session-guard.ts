import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { prisma } from "./prisma";
import {
  ChemSessionPayload,
  ChemUserRole,
  formatVietnamDateTime,
  SESSION_COOKIE_NAME,
  verifyChemSessionToken,
} from "./auth";
import { buildConcurrentLoginAlertMessage, SessionRevokeReason } from "./session-events";

export interface RevokedConflictDetails {
  reason: SessionRevokeReason;
  deviceName: string;
  browser: string;
  os: string;
  ipAddress: string;
  loginTime: string;
  alertMessage: string;
}

export type SessionValidationResult =
  | {
      valid: true;
      session: ChemSessionPayload;
      user: {
        id: string;
        email: string;
        fullName: string;
        role: ChemUserRole;
        grade: number;
        textbookSeries: string;
        isEmailVerified: boolean;
        isLocked: boolean;
        activeSessionId: string;
        activeDeviceFingerprint: string | null;
      };
    }
  | {
      valid: false;
      status: 401 | 403;
      code:
        | "MISSING_TOKEN"
        | "INVALID_OR_EXPIRED_TOKEN"
        | "USER_NOT_FOUND"
        | "EMAIL_NOT_VERIFIED"
        | "ACCOUNT_LOCKED"
        | "SESSION_REVOKED_CONCURRENT_LOGIN"
        | "SESSION_LOGGED_OUT";
      message: string;
      conflict?: RevokedConflictDetails;
    };

/**
 * Xác thực nghiêm ngặt phiên đăng nhập:
 * 1. Giải mã JWT hợp lệ
 * 2. Đối chiếu trực tiếp với CSDL: `token.sessionId === user.activeSessionId`
 * 3. Kiểm tra trạng thái xác thực Gmail (`isEmailVerified`) và Khóa tài khoản (`isLocked`)
 */
export async function validateActiveChemSession(
  rawToken: string | undefined | null
): Promise<SessionValidationResult> {
  if (!rawToken) {
    return {
      valid: false,
      status: 401,
      code: "MISSING_TOKEN",
      message: "Vui lòng đăng nhập để tiếp tục truy cập hệ thống ChemVerse VN.",
    };
  }

  const session = await verifyChemSessionToken(rawToken);
  if (!session) {
    return {
      valid: false,
      status: 401,
      code: "INVALID_OR_EXPIRED_TOKEN",
      message: "Phiên đăng nhập không hợp lệ hoặc đã hết hạn.",
    };
  }

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: {
      id: true,
      email: true,
      fullName: true,
      role: true,
      grade: true,
      textbookSeries: true,
      isEmailVerified: true,
      isLocked: true,
      activeSessionId: true,
      activeDeviceFingerprint: true,
    },
  });

  if (!user) {
    return {
      valid: false,
      status: 401,
      code: "USER_NOT_FOUND",
      message: "Tài khoản không tồn tại trong hệ thống.",
    };
  }

  if (user.isLocked) {
    const lockTime = formatVietnamDateTime(new Date());
    return {
      valid: false,
      status: 403,
      code: "ACCOUNT_LOCKED",
      message:
        "Tài khoản đã bị khóa bảo mật khẩn cấp. Vui lòng đặt lại mật khẩu qua Gmail hoặc liên hệ Quản trị viên.",
      conflict: {
        reason: "EMERGENCY_ACCOUNT_LOCK",
        deviceName: "Hệ thống Bảo mật ChemVerse VN",
        browser: "Security Lock Engine",
        os: "ChemVerse Core",
        ipAddress: "System Guard",
        loginTime: lockTime,
        alertMessage:
          "CẢNH BÁO BẢO MẬT: Tài khoản của bạn vừa bị KHÓA KHẨN CẤP để bảo vệ an toàn dữ liệu học tập. Mọi phiên đăng nhập hiện tại đã bị ngắt tức thời.",
      },
    };
  }

  if (!user.isEmailVerified) {
    return {
      valid: false,
      status: 403,
      code: "EMAIL_NOT_VERIFIED",
      message: "Tài khoản chưa hoàn tất xác thực OTP Gmail.",
    };
  }

  // ĐỐI CHIẾU CỐT LÕI: token.sessionId === user.activeSessionId
  if (!user.activeSessionId || session.sessionId !== user.activeSessionId) {
    // Truy vấn SessionLog của phiên hiện tại & phiên mới nhất đang ACTIVE để lấy chính xác thông tin thiết bị chiếm quyền
    const [thisSessionLog, latestActiveLog] = await Promise.all([
      prisma.sessionLog.findUnique({
        where: { sessionId: session.sessionId },
      }),
      user.activeSessionId
        ? prisma.sessionLog.findUnique({
            where: { sessionId: user.activeSessionId },
          })
        : null,
    ]);

    // Trường hợp user.activeSessionId bị xóa (do Đổi mật khẩu toàn cục hoặc Admin thu hồi phiên)
    if (!user.activeSessionId && thisSessionLog?.status !== "REVOKED_BY_NEW_DEVICE") {
      const timeStr = formatVietnamDateTime(thisSessionLog?.logoutAt ?? new Date());
      return {
        valid: false,
        status: 401,
        code: "SESSION_REVOKED_CONCURRENT_LOGIN",
        message: "Phiên đăng nhập đã bị thu hồi trên toàn hệ thống (Đổi mật khẩu / Quản trị viên ngắt phiên).",
        conflict: {
          reason: "PASSWORD_RESET_GLOBAL_LOGOUT",
          deviceName: "Thu hồi phiên toàn cục",
          browser: "Security Center",
          os: "ChemVerse Guard",
          ipAddress: "0.0.0.0",
          loginTime: timeStr,
          alertMessage:
            "CẢNH BÁO BẢO MẬT: Mật khẩu tài khoản vừa được thay đổi hoặc Quản trị viên đã thu hồi phiên làm việc. Toàn bộ thiết bị đang đăng nhập đã bị đăng xuất để đảm bảo an toàn.",
        },
      };
    }

    const intruderDevice =
      latestActiveLog?.deviceName ||
      thisSessionLog?.revokedByDevice ||
      user.activeDeviceFingerprint ||
      "Thiết bị mới không xác định";
    const intruderBrowser = latestActiveLog?.browser || "Trình duyệt mới";
    const intruderOs = latestActiveLog?.os || "Hệ điều hành khác";
    const intruderIp = latestActiveLog?.ipAddress || "Không rõ IP";
    const loginTime = formatVietnamDateTime(
      latestActiveLog?.loginAt ?? thisSessionLog?.logoutAt ?? new Date()
    );

    const alertMessage = buildConcurrentLoginAlertMessage({
      deviceName: intruderDevice,
      browser: intruderBrowser,
      ipAddress: intruderIp,
      loginTime,
    });

    return {
      valid: false,
      status: 401,
      code: "SESSION_REVOKED_CONCURRENT_LOGIN",
      message: alertMessage,
      conflict: {
        reason: "REVOKED_BY_NEW_DEVICE",
        deviceName: intruderDevice,
        browser: intruderBrowser,
        os: intruderOs,
        ipAddress: intruderIp,
        loginTime,
        alertMessage,
      },
    };
  }

  return {
    valid: true,
    session,
    user: {
      ...user,
      role: user.role as ChemUserRole,
      activeSessionId: user.activeSessionId,
    },
  };
}

/**
 * Helper dùng cho toàn bộ API Routes: Bắt buộc đối chiếu `token.sessionId === user.activeSessionId`
 * và kiểm tra phân quyền Role (`STUDENT` | `TEACHER` | `ADMIN`).
 */
export async function requireAuthenticatedApi(
  req: NextRequest,
  allowedRoles?: ChemUserRole[]
): Promise<
  | {
      ok: true;
      session: ChemSessionPayload;
      user: Extract<SessionValidationResult, { valid: true }>["user"];
    }
  | {
      ok: false;
      response: NextResponse;
    }
> {
  const cookieToken = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  const authHeader = req.headers.get("authorization");
  const bearerToken = authHeader?.startsWith("Bearer ") ? authHeader.slice(7).trim() : null;
  const token = cookieToken || bearerToken;

  const check = await validateActiveChemSession(token);
  if (!check.valid) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          ok: false,
          code: check.code,
          error: check.message,
          conflict: check.conflict ?? null,
        },
        { status: check.status }
      ),
    };
  }

  if (allowedRoles && allowedRoles.length > 0 && !allowedRoles.includes(check.user.role)) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          ok: false,
          code: "FORBIDDEN_ROLE",
          error: `Truy cập bị từ chối: Tài khoản thuộc phân luồng ${check.user.role}, không có quyền truy cập tài nguyên dành cho [${allowedRoles.join(", ")}].`,
        },
        { status: 403 }
      ),
    };
  }

  return {
    ok: true,
    session: check.session,
    user: check.user,
  };
}

/**
 * Helper dùng cho Server Components (Pages / Layouts) để lấy User phiên hợp lệ hiện tại.
 */
export async function getServerActiveSession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  return validateActiveChemSession(token);
}
