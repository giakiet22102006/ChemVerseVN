import { NextRequest, NextResponse } from "next/server";
import { SessionStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { SESSION_COOKIE_NAME, verifyChemSessionToken } from "@/lib/auth";
import { captureServerException } from "@/lib/observability";

export async function POST(req: NextRequest) {
  try {
    const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;

    if (token) {
      const session = await verifyChemSessionToken(token);
      if (session) {
        const user = await prisma.user.findUnique({
          where: { id: session.userId },
          select: { id: true, activeSessionId: true },
        });

        // QUAN TRỌNG: Chỉ xóa user.activeSessionId trong DB nếu phiên đang gọi logout
        // chính là phiên đang giữ khóa hiện tại (tránh việc thiết bị cũ bị đá tự động gọi logout
        // làm mất activeSessionId mới của thiết bị thứ 2!).
        if (user && user.activeSessionId === session.sessionId) {
          await prisma.$transaction([
            prisma.user.update({
              where: { id: user.id },
              data: {
                activeSessionId: null,
                activeDeviceFingerprint: null,
              },
            }),
            prisma.sessionLog.updateMany({
              where: {
                sessionId: session.sessionId,
                status: SessionStatus.ACTIVE,
              },
              data: {
                status: SessionStatus.LOGGED_OUT,
                logoutAt: new Date(),
              },
            }),
          ]);
        }
      }
    }

    const response = NextResponse.json({
      ok: true,
      message: "Đã đăng xuất phiên làm việc thành công.",
    });

    response.cookies.delete(SESSION_COOKIE_NAME);
    return response;
  } catch (err) {
    void captureServerException(err, { route: "POST /api/auth/logout" });
    const response = NextResponse.json({ ok: true, message: "Đã xóa phiên cục bộ." });
    response.cookies.delete(SESSION_COOKIE_NAME);
    return response;
  }
}
