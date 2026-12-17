import { NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIE_NAME } from "@/lib/auth";
import { validateActiveChemSession } from "@/lib/session-guard";
import { apiErrorResponse } from "@/lib/api-error";

export const dynamic = "force-dynamic";

const TERMINAL_INVALID_SESSION_CODES = new Set([
  "USER_NOT_FOUND",
  "EMAIL_NOT_VERIFIED",
  "INVALID_OR_EXPIRED_TOKEN",
  "SESSION_LOGGED_OUT",
]);

/**
 * SESSION HEARTBEAT:
 * Kiểm tra `token.sessionId === user.activeSessionId`.
 * Nếu phát hiện tài khoản đã đăng nhập trên thiết bị khác hoặc bị khóa,
 * trả về ngay thông tin thiết bị chiếm quyền để khóa màn hình phía thiết bị cũ.
 */
export async function GET(req: NextRequest) {
  try {
    const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;

    if (!token) {
      return NextResponse.json({
        ok: true,
        authenticated: false,
        valid: false,
        code: "NO_ACTIVE_COOKIE",
      });
    }

    const check = await validateActiveChemSession(token);

    if (!check.valid) {
      const isSecurityConflict =
        check.code === "SESSION_REVOKED_CONCURRENT_LOGIN" || check.code === "ACCOUNT_LOCKED";

      const response = NextResponse.json(
        {
          ok: false,
          authenticated: false,
          valid: false,
          code: check.code,
          error: check.message,
          conflict: check.conflict ?? null,
        },
        { status: isSecurityConflict ? 401 : 200 }
      );

      if (TERMINAL_INVALID_SESSION_CODES.has(check.code)) {
        response.cookies.delete(SESSION_COOKIE_NAME);
      }

      return response;
    }

    return NextResponse.json({
      ok: true,
      authenticated: true,
      valid: true,
      user: check.user,
      session: {
        sessionId: check.session.sessionId,
        deviceFingerprint: check.session.deviceFingerprint,
      },
      serverTime: new Date().toISOString(),
    });
  } catch (err) {
    return apiErrorResponse(
      err,
      { route: "GET /api/auth/session/heartbeat" },
      "Lỗi máy chủ khi kiểm tra trạng thái phiên đăng nhập."
    );
  }
}
