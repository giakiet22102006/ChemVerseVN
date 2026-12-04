import { NextRequest, NextResponse } from "next/server";
import { Prisma, SessionStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAuthenticatedApi } from "@/lib/session-guard";
import { captureServerException } from "@/lib/observability";

export const dynamic = "force-dynamic";

/**
 * GET /api/admin/security-logs
 * Lấy danh sách SessionLogs thời gian thực, sự kiện REVOKED_BY_NEW_DEVICE,
 * kèm danh sách OTP Verification Tokens và Cảnh báo Bảo mật
 */
export async function GET(req: NextRequest) {
  const auth = await requireAuthenticatedApi(req, ["ADMIN"]);
  if (!auth.ok) {
    return auth.response;
  }

  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status") || "ALL";
  const search = searchParams.get("search")?.trim() || "";
  const limit = Math.min(Number(searchParams.get("limit") || 50), 100);

  try {
    const where: Prisma.SessionLogWhereInput = {};

    if (status !== "ALL" && Object.values(SessionStatus).includes(status as SessionStatus)) {
      where.status = status as SessionStatus;
    }

    if (search) {
      where.OR = [
        { user: { email: { contains: search.toLowerCase() } } },
        { user: { fullName: { contains: search } } },
        { ipAddress: { contains: search } },
        { deviceName: { contains: search } },
        { revokedByDevice: { contains: search } },
      ];
    }

    const [sessionLogs, filteredTotal, allSessionsCount, revokedCount, activeCount, recentTokens, securityEmails] =
      await Promise.all([
        prisma.sessionLog.findMany({
          where,
          orderBy: { loginAt: "desc" },
          take: limit,
          include: {
            user: {
              select: {
                id: true,
                fullName: true,
                email: true,
                role: true,
                isLocked: true,
                activeSessionId: true,
              },
            },
          },
        }),
        prisma.sessionLog.count({ where }),
        prisma.sessionLog.count(),
        prisma.sessionLog.count({
          where: { status: SessionStatus.REVOKED_BY_NEW_DEVICE },
        }),
        prisma.sessionLog.count({
          where: { status: SessionStatus.ACTIVE },
        }),
        prisma.verificationToken.findMany({
          orderBy: { createdAt: "desc" },
          take: 12,
          include: {
            user: {
              select: {
                fullName: true,
                role: true,
              },
            },
          },
        }),
        prisma.simulatedEmail.findMany({
          where: {
            category: "SECURITY_NEW_DEVICE_ALERT",
          },
          orderBy: { createdAt: "desc" },
          take: 8,
        }),
      ]);

    return NextResponse.json({
      ok: true,
      sessionLogs,
      total: filteredTotal,
      allSessionsCount,
      stats: {
        total: allSessionsCount,
        revoked: revokedCount,
        active: activeCount,
      },
      recentTokens,
      securityEmails,
    });
  } catch (error) {
    void captureServerException(error, { route: "GET /api/admin/security-logs" });
    return NextResponse.json(
      { ok: false, error: "Lỗi máy chủ khi lấy nhật ký an ninh." },
      { status: 500 }
    );
  }
}
