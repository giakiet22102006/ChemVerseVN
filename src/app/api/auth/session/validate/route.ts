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

export async function GET(req: NextRequest) {
  try {
    const cookieToken = req.cookies.get(SESSION_COOKIE_NAME)?.value;
    const authHeader = req.headers.get("authorization");
    const bearerToken = authHeader?.startsWith("Bearer ") ? authHeader.slice(7).trim() : null;
    const token = cookieToken || bearerToken;

    const result = await validateActiveChemSession(token);
    if (!result.valid) {
      const response = NextResponse.json(
        {
          ok: false,
          valid: false,
          code: result.code,
          error: result.message,
          conflict: result.conflict ?? null,
        },
        { status: result.status }
      );

      if (TERMINAL_INVALID_SESSION_CODES.has(result.code)) {
        response.cookies.delete(SESSION_COOKIE_NAME);
      }

      return response;
    }

    return NextResponse.json({
      ok: true,
      valid: true,
      user: result.user,
      session: {
        sessionId: result.session.sessionId,
        deviceFingerprint: result.session.deviceFingerprint,
      },
    });
  } catch (err) {
    return apiErrorResponse(
      err,
      { route: "GET /api/auth/session/validate" },
      "Lỗi máy chủ khi xác thực phiên đăng nhập."
    );
  }
}
