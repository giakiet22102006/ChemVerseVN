import { NextRequest, NextResponse } from "next/server";
import { reportServerException } from "@/lib/api-error";
import { prisma } from "@/lib/prisma";
import { requireAuthenticatedApi } from "@/lib/session-guard";
import { logStructuredEvent  } from "@/lib/observability";
import { resolveClassroomByIdOrCode } from "@/lib/classroom-helpers";
import { ClassroomMemberStatus } from "@prisma/client";

export const dynamic = "force-dynamic";

async function extractDeleteTarget(req: NextRequest): Promise<{
  memberId: string | null;
  studentId: string | null;
}> {
  const { searchParams } = new URL(req.url);
  let memberId = searchParams.get("memberId");
  let studentId = searchParams.get("studentId");

  if (!memberId && !studentId) {
    try {
      const body = await req.json();
      memberId = body?.memberId ? String(body.memberId) : null;
      studentId = body?.studentId ? String(body.studentId) : null;
    } catch (parseErr) {
      logStructuredEvent("warn", "members_delete_body_parse_failed", {
        route: "DELETE /api/classrooms/[id]/members",
        error: parseErr instanceof Error ? parseErr.message : String(parseErr),
      });
    }
  }

  return { memberId, studentId };
}

/**
 * GET /api/classrooms/[id]/members
 * Lấy danh sách học sinh trong lớp (PENDING & APPROVED)
 */
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuthenticatedApi(req, ["TEACHER", "STUDENT", "ADMIN"]);
  if (!auth.ok) {
    return auth.response;
  }

  const { id } = await params;

  try {
    const classroom = await resolveClassroomByIdOrCode(id);
    if (!classroom) {
      return NextResponse.json(
        { ok: false, error: "Không tìm thấy lớp học." },
        { status: 404 }
      );
    }

    if (auth.user.role === "STUDENT") {
      const membership = await prisma.classroomMember.findUnique({
        where: {
          classroomId_studentId: {
            classroomId: classroom.id,
            studentId: auth.user.id,
          },
        },
        select: { status: true },
      });
      if (!membership) {
        return NextResponse.json(
          { ok: false, error: "Bạn chưa gửi yêu cầu tham gia hoặc chưa có trong lớp học này." },
          { status: 403 }
        );
      }
      // Chống lộ danh sách thành viên lớp khi học sinh mới chỉ ở trạng thái PENDING
      if (membership.status !== ClassroomMemberStatus.APPROVED) {
        return NextResponse.json({
          ok: true,
          pendingApproval: true,
          classroomId: classroom.id,
          classCode: classroom.classCode,
          members: [],
        });
      }
    } else if (auth.user.role === "TEACHER" && classroom.teacherId !== auth.user.id) {
      return NextResponse.json(
        { ok: false, error: "Bạn chỉ có quyền xem danh sách thành viên của lớp do mình phụ trách." },
        { status: 403 }
      );
    }

    const isStudentViewer = auth.user.role === "STUDENT";
    const members = await prisma.classroomMember.findMany({
      where: {
        classroomId: classroom.id,
        ...(isStudentViewer ? { status: ClassroomMemberStatus.APPROVED } : {}),
      },
      include: {
        student: {
          select: {
            id: true,
            fullName: true,
            email: true,
            grade: true,
            textbookSeries: true,
          },
        },
      },
      orderBy: [{ status: "asc" }, { joinedAt: "asc" }],
    });

    return NextResponse.json({
      ok: true,
      classroomId: classroom.id,
      classCode: classroom.classCode,
      members: members.map((m) => ({
        id: m.id,
        classroomId: m.classroomId,
        studentId: m.studentId,
        status: m.status,
        joinedAt: m.joinedAt.toISOString(),
        student: isStudentViewer
          ? {
              id: m.student.id,
              fullName: m.student.fullName,
              grade: m.student.grade,
              textbookSeries: m.student.textbookSeries,
            }
          : m.student,
      })),
    });
  } catch (error: unknown) {
    reportServerException(error, { route: "GET /api/classrooms/[id]/members" });
    return NextResponse.json(
      { ok: false, error: "Không thể tải danh sách thành viên lớp." },
      { status: 500 }
    );
  }
}

/**
 * PATCH /api/classrooms/[id]/members
 * Giáo viên duyệt học sinh vào lớp (PENDING -> APPROVED) hoặc duyệt toàn bộ học sinh chờ duyệt
 */
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuthenticatedApi(req, ["TEACHER", "ADMIN"]);
  if (!auth.ok) {
    return auth.response;
  }

  const { id } = await params;

  try {
    const classroom = await resolveClassroomByIdOrCode(id);
    if (!classroom) {
      return NextResponse.json(
        { ok: false, error: "Không tìm thấy lớp học." },
        { status: 404 }
      );
    }

    if (auth.user.role === "TEACHER" && classroom.teacherId !== auth.user.id) {
      return NextResponse.json(
        { ok: false, error: "Bạn không có quyền quản lý thành viên của lớp học này." },
        { status: 403 }
      );
    }

    const body = await req.json();

    if (body.action === "APPROVE_ALL") {
      const updated = await prisma.classroomMember.updateMany({
        where: {
          classroomId: classroom.id,
          status: ClassroomMemberStatus.PENDING,
        },
        data: {
          status: ClassroomMemberStatus.APPROVED,
        },
      });

      return NextResponse.json({
        ok: true,
        updatedCount: updated.count,
        message: `Đã phê duyệt ${updated.count} học sinh vào lớp ${classroom.name}.`,
      });
    }

    const { memberId, studentId, status = "APPROVED" } = body;
    const targetStatus: ClassroomMemberStatus =
      status === "PENDING" ? ClassroomMemberStatus.PENDING : ClassroomMemberStatus.APPROVED;

    const targetMember = await prisma.classroomMember.findFirst({
      where: {
        classroomId: classroom.id,
        OR: [
          ...(memberId ? [{ id: String(memberId) }] : []),
          ...(studentId ? [{ studentId: String(studentId) }] : []),
        ],
      },
      include: {
        student: {
          select: { id: true, fullName: true, email: true, grade: true },
        },
      },
    });

    if (!targetMember) {
      return NextResponse.json(
        { ok: false, error: "Không tìm thấy học sinh này trong danh sách lớp." },
        { status: 404 }
      );
    }

    const updatedMember = await prisma.classroomMember.update({
      where: { id: targetMember.id },
      data: { status: targetStatus },
      include: {
        student: {
          select: { id: true, fullName: true, email: true, grade: true, textbookSeries: true },
        },
      },
    });

    return NextResponse.json({
      ok: true,
      member: {
        id: updatedMember.id,
        classroomId: updatedMember.classroomId,
        studentId: updatedMember.studentId,
        status: updatedMember.status,
        joinedAt: updatedMember.joinedAt.toISOString(),
        student: updatedMember.student,
      },
      message:
        targetStatus === "APPROVED"
          ? `Đã duyệt học sinh "${updatedMember.student.fullName}" vào lớp.`
          : `Đã chuyển trạng thái học sinh "${updatedMember.student.fullName}" sang chờ duyệt.`,
    });
  } catch (error: unknown) {
    reportServerException(error, { route: "PATCH /api/classrooms/[id]/members" });
    return NextResponse.json(
      { ok: false, error: "Lỗi khi duyệt học sinh." },
      { status: 500 }
    );
  }
}

/**
 * POST /api/classrooms/[id]/members
 * - Nếu truyền memberId hoặc action === "APPROVE_ALL": chuyển sang duyệt yêu cầu tham gia
 * - Chỉ ADMIN mới được thêm trực tiếp tài khoản học sinh đã tồn tại thành APPROVED.
 *   Giáo viên phải chia sẻ mã lớp (classCode) để học sinh tự tham gia qua /api/classrooms/join.
 */
export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuthenticatedApi(req, ["TEACHER", "ADMIN"]);
  if (!auth.ok) {
    return auth.response;
  }

  const { id } = await context.params;

  try {
    const classroom = await resolveClassroomByIdOrCode(id);
    if (!classroom) {
      return NextResponse.json(
        { ok: false, error: "Không tìm thấy lớp học." },
        { status: 404 }
      );
    }

    if (auth.user.role === "TEACHER" && classroom.teacherId !== auth.user.id) {
      return NextResponse.json(
        { ok: false, error: "Bạn không có quyền quản lý thành viên của lớp học này." },
        { status: 403 }
      );
    }

    const body = await req.json();

    if (body.memberId || body.action === "APPROVE_ALL") {
      return PATCH(
        new NextRequest(req.url, {
          method: "PATCH",
          headers: req.headers,
          body: JSON.stringify(body),
        }),
        context
      );
    }

    // P0-3: Chặn giáo viên ép buộc thêm tài khoản học sinh đã tồn tại trực tiếp vào lớp (APPROVED)
    if (auth.user.role !== "ADMIN") {
      return NextResponse.json(
        {
          ok: false,
          code: "FORCED_ENROLLMENT_BLOCKED",
          classCode: classroom.classCode,
          error: `Không thể thêm trực tiếp tài khoản học sinh đã tồn tại vào lớp. Vui lòng chia sẻ mã lớp "${classroom.classCode}" để học sinh tự gửi yêu cầu tham gia qua /api/classrooms/join rồi phê duyệt.`,
        },
        { status: 403 }
      );
    }

    const studentEmail = String(body.email || "")
      .trim()
      .toLowerCase();
    const studentId = body.studentId ? String(body.studentId) : undefined;

    if (!studentEmail && !studentId) {
      return NextResponse.json(
        { ok: false, error: "Vui lòng cung cấp email hoặc studentId của học sinh." },
        { status: 400 }
      );
    }

    const student = await prisma.user.findFirst({
      where: {
        role: "STUDENT",
        OR: [
          ...(studentEmail ? [{ email: studentEmail }] : []),
          ...(studentId ? [{ id: studentId }] : []),
        ],
      },
      select: { id: true, fullName: true, email: true, grade: true, textbookSeries: true },
    });

    if (!student) {
      return NextResponse.json(
        { ok: false, error: "Không tìm thấy tài khoản học sinh với Gmail này." },
        { status: 404 }
      );
    }

    const member = await prisma.classroomMember.upsert({
      where: {
        classroomId_studentId: {
          classroomId: classroom.id,
          studentId: student.id,
        },
      },
      update: { status: ClassroomMemberStatus.APPROVED },
      create: {
        classroomId: classroom.id,
        studentId: student.id,
        status: ClassroomMemberStatus.APPROVED,
      },
      include: {
        student: {
          select: { id: true, fullName: true, email: true, grade: true, textbookSeries: true },
        },
      },
    });

    return NextResponse.json({
      ok: true,
      member: {
        ...member,
        joinedAt: member.joinedAt.toISOString(),
      },
      message: `Đã thêm và duyệt học sinh "${student.fullName}" vào lớp ${classroom.name}.`,
    });
  } catch (error: unknown) {
    reportServerException(error, { route: "POST /api/classrooms/[id]/members" });
    return NextResponse.json(
      { ok: false, error: "Không thể thêm học sinh vào lớp." },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/classrooms/[id]/members
 * Giáo viên xóa học sinh khỏi lớp (hoặc học sinh tự rời lớp)
 */
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuthenticatedApi(req, ["TEACHER", "STUDENT", "ADMIN"]);
  if (!auth.ok) {
    return auth.response;
  }

  const { id } = await params;

  try {
    const classroom = await resolveClassroomByIdOrCode(id);
    if (!classroom) {
      return NextResponse.json(
        { ok: false, error: "Không tìm thấy lớp học." },
        { status: 404 }
      );
    }

    if (auth.user.role === "TEACHER" && classroom.teacherId !== auth.user.id) {
      return NextResponse.json(
        { ok: false, error: "Bạn chỉ có quyền xóa học sinh khỏi lớp do chính mình phụ trách." },
        { status: 403 }
      );
    }

    let { memberId, studentId } = await extractDeleteTarget(req);
    if (auth.user.role === "STUDENT") {
      studentId = auth.user.id;
      memberId = null;
    }

    if (!memberId && !studentId) {
      return NextResponse.json(
        { ok: false, error: "Thiếu mã thành viên cần xóa." },
        { status: 400 }
      );
    }

    const targetMember = await prisma.classroomMember.findFirst({
      where: {
        classroomId: classroom.id,
        OR: [
          ...(memberId ? [{ id: memberId }] : []),
          ...(studentId ? [{ studentId }] : []),
        ],
      },
      include: {
        student: { select: { fullName: true, email: true } },
      },
    });

    if (!targetMember) {
      return NextResponse.json(
        {
          ok: false,
          error:
            auth.user.role === "STUDENT"
              ? "Bạn chưa gửi yêu cầu tham gia hoặc chưa có trong lớp học này."
              : "Không tìm thấy học sinh trong lớp học này.",
        },
        { status: auth.user.role === "STUDENT" ? 403 : 404 }
      );
    }

    await prisma.classroomMember.delete({ where: { id: targetMember.id } });

    return NextResponse.json({
      ok: true,
      removedMemberId: targetMember.id,
      removedStudentId: targetMember.studentId,
      cancelledPendingRequest: targetMember.status === "PENDING",
      message:
        targetMember.status === "PENDING"
          ? `Đã hủy yêu cầu tham gia lớp ${classroom.name}.`
          : `Đã xóa học sinh "${targetMember.student.fullName}" khỏi lớp ${classroom.name}.`,
    });
  } catch (error: unknown) {
    reportServerException(error, { route: "DELETE /api/classrooms/[id]/members" });
    return NextResponse.json(
      { ok: false, error: "Lỗi khi xóa học sinh khỏi lớp." },
      { status: 500 }
    );
  }
}
