import { NextRequest, NextResponse } from "next/server";
import { SessionStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { formatVietnamDateTime } from "@/lib/auth";
import { requireAuthenticatedApi } from "@/lib/session-guard";
import { broadcastUserSessionRevocation } from "@/lib/session-events";
import { captureServerException } from "@/lib/observability";

export const dynamic = "force-dynamic";

/**
 * CỔNG ADMIN (/api/admin/security) — Chỉ dành riêng cho Role: ADMIN
 * Giám sát Active Sessions, SessionLog, OTP Tokens & Cưỡng bức thu hồi phiên / Khóa tài khoản.
 */
export async function GET(req: NextRequest) {
  const auth = await requireAuthenticatedApi(req, ["ADMIN"]);
  if (!auth.ok) {
    return auth.response;
  }

  const [users, sessionLogs, recentTokens] = await Promise.all([
    prisma.user.findMany({
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        email: true,
        fullName: true,
        role: true,
        grade: true,
        textbookSeries: true,
        isEmailVerified: true,
        activeSessionId: true,
        activeDeviceFingerprint: true,
        isLocked: true,
        createdAt: true,
      },
    }),
    prisma.sessionLog.findMany({
      orderBy: { loginAt: "desc" },
      take: 30,
      include: {
        user: { select: { email: true, fullName: true, role: true } },
      },
    }),
    prisma.verificationToken.findMany({
      orderBy: { createdAt: "desc" },
      take: 15,
      select: {
        id: true,
        email: true,
        type: true,
        attempts: true,
        expiresAt: true,
        createdAt: true,
      },
    }),
  ]);

  return NextResponse.json({
    ok: true,
    admin: auth.user,
    users,
    sessionLogs,
    recentTokens,
  });
}

export async function POST(req: NextRequest) {
  const auth = await requireAuthenticatedApi(req, ["ADMIN"]);
  if (!auth.ok) {
    return auth.response;
  }

  try {
    const body = await req.json();
    const action = String(body.action || "");
    const targetUserId = String(body.targetUserId || "");

    if (!targetUserId) {
      return NextResponse.json(
        { ok: false, error: "Thiếu targetUserId cần thao tác." },
        { status: 400 }
      );
    }

    if (targetUserId === auth.user.id && (action === "LOCK_USER" || action === "REVOKE_SESSION")) {
      return NextResponse.json(
        { ok: false, error: "Không thể tự khóa hoặc tự ngắt phiên Admin đang vận hành." },
        { status: 400 }
      );
    }

    const now = new Date();
    const timeStr = formatVietnamDateTime(now);

    if (action === "REVOKE_SESSION") {
      await prisma.$transaction([
        prisma.user.update({
          where: { id: targetUserId },
          data: {
            activeSessionId: null,
            activeDeviceFingerprint: null,
          },
        }),
        prisma.sessionLog.updateMany({
          where: {
            userId: targetUserId,
            status: SessionStatus.ACTIVE,
          },
          data: {
            status: SessionStatus.LOGGED_OUT,
            logoutAt: now,
            revokedByDevice: `Admin (${auth.user.email}) cưỡng bức ngắt phiên`,
          },
        }),
      ]);

      broadcastUserSessionRevocation(targetUserId, {
        reason: "ADMIN_FORCE_REVOKE",
        userId: targetUserId,
        deviceName: "Cổng Quản Trị Hệ Thống (Admin Portal)",
        browser: "Admin Security Console",
        os: "ChemVerse Guard",
        ipAddress: "Admin Action",
        loginTime: timeStr,
        alertMessage: `CẢNH BÁO BẢO MẬT: Quản trị viên hệ thống vừa thu hồi cưỡng bức phiên làm việc của tài khoản này lúc ${timeStr}.`,
      });

      return NextResponse.json({
        ok: true,
        message: "Đã cưỡng bức thu hồi phiên đăng nhập của người dùng.",
      });
    }

    if (action === "LOCK_USER") {
      await prisma.$transaction([
        prisma.user.update({
          where: { id: targetUserId },
          data: {
            isLocked: true,
            activeSessionId: null,
            activeDeviceFingerprint: null,
          },
        }),
        prisma.sessionLog.updateMany({
          where: {
            userId: targetUserId,
            status: SessionStatus.ACTIVE,
          },
          data: {
            status: SessionStatus.REVOKED_BY_NEW_DEVICE,
            logoutAt: now,
            revokedByDevice: `Admin (${auth.user.email}) khóa tài khoản`,
          },
        }),
      ]);

      broadcastUserSessionRevocation(targetUserId, {
        reason: "EMERGENCY_ACCOUNT_LOCK",
        userId: targetUserId,
        deviceName: "Cổng Quản Trị Hệ Thống (Admin Portal)",
        browser: "Admin Security Console",
        os: "ChemVerse Guard",
        ipAddress: "Admin Action",
        loginTime: timeStr,
        alertMessage: `CẢNH BÁO BẢO MẬT: Tài khoản của bạn đã bị Quản trị viên tạm khóa lúc ${timeStr}. Phiên làm việc hiện tại đã bị ngắt.`,
      });

      return NextResponse.json({
        ok: true,
        message: "Đã khóa tài khoản và ngắt toàn bộ phiên hoạt động.",
      });
    }

    if (action === "UNLOCK_USER") {
      await prisma.user.update({
        where: { id: targetUserId },
        data: { isLocked: false },
      });

      return NextResponse.json({
        ok: true,
        message: "Đã mở khóa tài khoản thành công.",
      });
    }

    return NextResponse.json({ ok: false, error: "Hành động không hợp lệ." }, { status: 400 });
  } catch (err) {
    void captureServerException(err, { route: "POST /api/admin/security" });
    return NextResponse.json(
      { ok: false, error: "Lỗi máy chủ khi thực thi lệnh quản trị." },
      { status: 500 }
    );
  }
}
