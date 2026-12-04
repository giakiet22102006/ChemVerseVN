import { NextRequest, NextResponse } from "next/server";
import { Role, SessionStatus, TextbookSeries } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAuthenticatedApi } from "@/lib/session-guard";
import { broadcastUserSessionRevocation } from "@/lib/session-events";
import { captureServerException } from "@/lib/observability";

export const dynamic = "force-dynamic";

/**
 * GET /api/admin/users/[id]
 * Lấy chi tiết thông tin tài khoản, thiết bị phiên hiện tại và lịch sử SessionLog
 */
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuthenticatedApi(req, ["ADMIN"]);
  if (!auth.ok) {
    return auth.response;
  }

  const { id } = await params;

  try {
    const user = await prisma.user.findUnique({
      where: { id },
      include: {
        sessionLogs: {
          orderBy: { loginAt: "desc" },
          take: 10,
        },
        verificationTokens: {
          orderBy: { createdAt: "desc" },
          take: 5,
        },
        examSubmissions: {
          orderBy: { submittedAt: "desc" },
          take: 5,
          include: {
            exam: {
              select: { title: true, code: true },
            },
          },
        },
      },
    });

    if (!user) {
      return NextResponse.json(
        { ok: false, error: "Không tìm thấy người dùng." },
        { status: 404 }
      );
    }

    // Lấy thông tin phiên ACTIVE hiện tại nếu có
    const activeSessionLog = user.activeSessionId
      ? await prisma.sessionLog.findFirst({
          where: {
            userId: user.id,
            status: SessionStatus.ACTIVE,
          },
          orderBy: { loginAt: "desc" },
        })
      : null;

    return NextResponse.json({
      ok: true,
      user: {
        id: user.id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
        grade: user.grade,
        textbookSeries: user.textbookSeries,
        isEmailVerified: user.isEmailVerified,
        isLocked: user.isLocked,
        activeSessionId: user.activeSessionId,
        activeDeviceFingerprint: user.activeDeviceFingerprint,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
      },
      activeSessionLog,
      recentLogs: user.sessionLogs,
      recentTokens: user.verificationTokens,
      recentSubmissions: user.examSubmissions,
    });
  } catch (error) {
    void captureServerException(error, { route: "GET /api/admin/users/[id]" });
    return NextResponse.json(
      { ok: false, error: "Lỗi máy chủ khi lấy chi tiết người dùng." },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/admin/users/[id]
 * Cập nhật thông tin tài khoản, phân quyền Role hoặc phê duyệt hồ sơ
 */
export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuthenticatedApi(req, ["ADMIN"]);
  if (!auth.ok) {
    return auth.response;
  }

  const { id } = await params;

  try {
    const body = await req.json();
    const fullName = body.fullName !== undefined ? String(body.fullName).trim() : undefined;
    const role = body.role as Role | undefined;
    const grade = body.grade !== undefined ? Number(body.grade) : undefined;
    const textbookSeries = body.textbookSeries as TextbookSeries | undefined;
    const isEmailVerified = body.isEmailVerified !== undefined ? Boolean(body.isEmailVerified) : undefined;
    const isLocked = body.isLocked !== undefined ? Boolean(body.isLocked) : undefined;

    if (role !== undefined && !Object.values(Role).includes(role)) {
      return NextResponse.json(
        { ok: false, error: "Vai trò (role) không hợp lệ." },
        { status: 400 }
      );
    }

    const existing = await prisma.user.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json(
        { ok: false, error: "Không tìm thấy tài khoản cần chỉnh sửa." },
        { status: 404 }
      );
    }

    // Không cho phép tự hạ quyền hoặc tự khóa Admin đang vận hành
    if (existing.id === auth.user.id && role && role !== Role.ADMIN) {
      return NextResponse.json(
        { ok: false, error: "Không thể tự giáng quyền tài khoản Admin đang vận hành." },
        { status: 400 }
      );
    }
    if (existing.id === auth.user.id && isLocked === true) {
      return NextResponse.json(
        { ok: false, error: "Không thể tự khóa tài khoản Admin đang đăng nhập." },
        { status: 400 }
      );
    }

    const roleChanged = role !== undefined && role !== existing.role;
    const lockChanged = isLocked !== undefined && isLocked !== existing.isLocked;
    const shouldRevokeSession = roleChanged || lockChanged || isLocked === true;
    const now = new Date();

    const updated = await prisma.$transaction(async (tx) => {
      const nextUser = await tx.user.update({
        where: { id },
        data: {
          ...(fullName !== undefined && { fullName }),
          ...(role !== undefined && { role }),
          ...(grade !== undefined && { grade }),
          ...(textbookSeries !== undefined && { textbookSeries }),
          ...(isEmailVerified !== undefined && { isEmailVerified }),
          ...(isLocked !== undefined && { isLocked }),
          ...(shouldRevokeSession && {
            activeSessionId: null,
            activeDeviceFingerprint: null,
          }),
        },
      });

      if (shouldRevokeSession) {
        await tx.sessionLog.updateMany({
          where: {
            userId: id,
            status: SessionStatus.ACTIVE,
          },
          data: {
            status: SessionStatus.LOGGED_OUT,
            logoutAt: now,
            revokedByDevice: `Admin (${auth.user.email}) thay đổi quyền/trạng thái tài khoản`,
          },
        });
      }

      return nextUser;
    });

    if (shouldRevokeSession && existing.activeSessionId) {
      broadcastUserSessionRevocation(id, {
        reason: isLocked ? "EMERGENCY_ACCOUNT_LOCK" : "ADMIN_FORCE_REVOKE",
        userId: id,
        deviceName: "Admin Portal",
        browser: "Security Console",
        os: "System",
        ipAddress: "Admin Action",
        loginTime: now.toISOString(),
        alertMessage:
          "Quyền hạn hoặc trạng thái tài khoản của bạn vừa được Quản trị viên cập nhật. Vui lòng đăng nhập lại.",
      });
    }

    return NextResponse.json({
      ok: true,
      message: `Đã cập nhật thông tin tài khoản ${updated.fullName} thành công.`,
      user: {
        id: updated.id,
        fullName: updated.fullName,
        email: updated.email,
        role: updated.role,
        grade: updated.grade,
        textbookSeries: updated.textbookSeries,
        isEmailVerified: updated.isEmailVerified,
        isLocked: updated.isLocked,
        activeSessionId: updated.activeSessionId,
      },
    });
  } catch (error) {
    void captureServerException(error, { route: "PUT /api/admin/users/[id]" });
    return NextResponse.json(
      { ok: false, error: "Lỗi máy chủ khi cập nhật thông tin người dùng." },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/admin/users/[id]
 * Xóa tài khoản người dùng khỏi hệ thống
 */
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuthenticatedApi(req, ["ADMIN"]);
  if (!auth.ok) {
    return auth.response;
  }

  const { id } = await params;

  try {
    if (id === auth.user.id) {
      return NextResponse.json(
        { ok: false, error: "Không thể tự xóa tài khoản Quản trị viên đang đăng nhập." },
        { status: 400 }
      );
    }

    const user = await prisma.user.findUnique({ where: { id } });
    if (!user) {
      return NextResponse.json(
        { ok: false, error: "Không tìm thấy người dùng cần xóa." },
        { status: 404 }
      );
    }

    // Kick out any active session before deleting
    if (user.activeSessionId) {
      broadcastUserSessionRevocation(user.id, {
        reason: "ADMIN_FORCE_REVOKE",
        userId: user.id,
        deviceName: "Admin Portal",
        browser: "Console",
        os: "System",
        ipAddress: "Admin Action",
        loginTime: new Date().toISOString(),
        alertMessage: "Tài khoản của bạn đã bị Quản trị viên xóa khỏi hệ thống.",
      });
    }

    await prisma.user.delete({ where: { id } });

    return NextResponse.json({
      ok: true,
      message: `Đã xóa tài khoản ${user.fullName} (${user.email}) khỏi hệ thống.`,
    });
  } catch (error) {
    void captureServerException(error, { route: "DELETE /api/admin/users/[id]" });
    return NextResponse.json(
      { ok: false, error: "Lỗi máy chủ khi xóa tài khoản." },
      { status: 500 }
    );
  }
}
