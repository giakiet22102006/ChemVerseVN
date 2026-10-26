import { NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIE_NAME } from "@/lib/auth";
import { validateActiveChemSession } from "@/lib/session-guard";

export const dynamic = "force-dynamic";

/**
 * SESSION HEARTBEAT (3 giây / lần):
 * Kiểm tra liên tục `token.sessionId === user.activeSessionId`.
 * Nếu phát hiện tài khoản đã đăng nhập trên thiết bị khác hoặc bị khóa,
 * trả về ngay thông tin thiết bị chiếm quyền để khóa màn hình phía thiết bị cũ.
 */
export async function GET(req: NextRequest) {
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

    return NextResponse.json(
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
}
