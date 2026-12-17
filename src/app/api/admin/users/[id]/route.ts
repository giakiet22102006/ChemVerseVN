import { NextRequest, NextResponse } from "next/server";
import { Role, SessionStatus, TextbookSeries } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAuthenticatedApi } from "@/lib/session-guard";
import { broadcastUserSessionRevocation } from "@/lib/session-events";
import { apiErrorResponse } from "@/lib/api-error";

export const dynamic = "force-dynamic";

/**
 * GET /api/admin/users/[id]
 * Lấy chi tiết thông tin tài khoản, thiết bị phiên hiện tại và lịch sử SessionLog
 * (tuyệt đối không trả về otpCodeHash hay passwordHash).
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
      select: {
        id: true,
        fullName: true,
        email: true,
        role: true,
        grade: true,
        textbookSeries: true,
        isEmailVerified: true,
        isLocked: true,
        lockedByAdmin: true,
        activeSessionId: true,
        activeDeviceFingerprint: true,
        createdAt: true,
        updatedAt: true,
        sessionLogs: {
          orderBy: { loginAt: "desc" },
          take: 10,
        },
        verificationTokens: {
          orderBy: { createdAt: "desc" },
          take: 5,
          select: {
            id: true,
            userId: true,
            email: true,
            type: true,
            expiresAt: true,
            attempts: true,
            createdAt: true,
          },
        },
        examSubmissions: {
          orderBy: { submittedAt: "desc" },
          take: 5,
          select: {
            id: true,
            examId: true,
            totalScore: true,
            submittedAt: true,
            violationsCount: true,
            integrityScore: true,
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
        lockedByAdmin: user.lockedByAdmin,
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
    return apiErrorResponse(
      error,
      { route: "GET /api/admin/users/[id]" },
      "Lỗi máy chủ khi lấy chi tiết người dùng."
    );
  }
}

interface AdminUserUpdateFields {
  fullName?: string;
  role?: Role;
  grade?: number;
  textbookSeries?: TextbookSeries;
  isEmailVerified?: boolean;
  isLocked?: boolean;
}

function parseAdminUserUpdateBody(body: Record<string, unknown>): AdminUserUpdateFields {
  return {
    fullName: body.fullName !== undefined ? String(body.fullName).trim() : undefined,
    role: body.role as Role | undefined,
    grade: body.grade !== undefined ? Number(body.grade) : undefined,
    textbookSeries: body.textbookSeries as TextbookSeries | undefined,
    isEmailVerified:
      body.isEmailVerified !== undefined ? Boolean(body.isEmailVerified) : undefined,
    isLocked: body.isLocked !== undefined ? Boolean(body.isLocked) : undefined,
  };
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
    const body = (await req.json()) as Record<string, unknown>;
    const { fullName, role, grade, textbookSeries, isEmailVerified, isLocked } =
      parseAdminUserUpdateBody(body);

    if (fullName !== undefined && (fullName.length < 1 || fullName.length > 120)) {
      return NextResponse.json(
        { ok: false, error: "Họ và tên phải có độ dài từ 1 đến 120 ký tự." },
        { status: 400 }
      );
    }

    if (grade !== undefined && (!Number.isInteger(grade) || ![10, 11, 12].includes(grade))) {
      return NextResponse.json(
        { ok: false, error: "Khối lớp phải là số nguyên thuộc {10, 11, 12}." },
        { status: 400 }
      );
    }

    if (
      textbookSeries !== undefined &&
      !["KNTT", "CTST", "CD"].includes(String(textbookSeries))
    ) {
      return NextResponse.json(
        { ok: false, error: "Bộ sách giáo khoa không hợp lệ (chỉ chấp nhận KNTT, CTST, CD)." },
        { status: 400 }
      );
    }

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
    const shouldRevokeSession =
      roleChanged || lockChanged || isLocked === true || isEmailVerified === false;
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
          ...(isLocked !== undefined && { isLocked, lockedByAdmin: isLocked }),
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

      if (isLocked === true) {
        const lockNote = `Admin (${auth.user.email}) khóa tài khoản qua trang quản trị`;
        await tx.verificationToken.deleteMany({
          where: { userId: id },
        });
        await tx.sessionLog.upsert({
          where: { sessionId: `pwreset-${id}` },
          update: {
            loginAt: now,
            logoutAt: now,
            ipAddress: "Admin Action",
            status: SessionStatus.LOGGED_OUT,
            revokedByDevice: lockNote,
          },
          create: {
            userId: id,
            sessionId: `pwreset-${id}`,
            deviceName: "Admin Portal",
            browser: "Security Console",
            os: "ChemVerse Guard",
            ipAddress: "Admin Action",
            loginAt: now,
            logoutAt: now,
            status: SessionStatus.LOGGED_OUT,
            alertSent: true,
            revokedByDevice: lockNote,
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
        lockedByAdmin: updated.lockedByAdmin,
        activeSessionId: updated.activeSessionId,
      },
    });
  } catch (error) {
    return apiErrorResponse(
      error,
      { route: "PUT /api/admin/users/[id]" },
      "Lỗi máy chủ khi cập nhật thông tin người dùng."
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
    return apiErrorResponse(
      error,
      { route: "DELETE /api/admin/users/[id]" },
      "Lỗi máy chủ khi xóa tài khoản."
    );
  }
}
