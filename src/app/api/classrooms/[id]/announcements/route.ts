import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuthenticatedApi } from "@/lib/session-guard";
import { resolveClassroomByIdOrCode } from "@/lib/classroom-helpers";

export const dynamic = "force-dynamic";

/**
 * GET /api/classrooms/[id]/announcements
 * Xem danh sách bảng tin / tài liệu học tập của lớp học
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
      });
      if (!membership) {
        return NextResponse.json(
          { ok: false, error: "Bạn chưa tham gia lớp học này." },
          { status: 403 }
        );
      }
    } else if (auth.user.role === "TEACHER" && classroom.teacherId !== auth.user.id) {
      return NextResponse.json(
        { ok: false, error: "Bạn chỉ có quyền xem bảng tin của lớp do mình phụ trách." },
        { status: 403 }
      );
    }

    const announcements = await prisma.classroomAnnouncement.findMany({
      where: { classroomId: classroom.id },
      include: {
        author: {
          select: { id: true, fullName: true, email: true, role: true },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({
      ok: true,
      classroomId: classroom.id,
      classCode: classroom.classCode,
      announcements: announcements.map((ann) => ({
        id: ann.id,
        classroomId: ann.classroomId,
        authorId: ann.authorId,
        content: ann.content,
        attachmentUrl: ann.attachmentUrl,
        createdAt: ann.createdAt.toISOString(),
        author: ann.author,
      })),
    });
  } catch (error: any) {
    console.error("[GET /api/classrooms/[id]/announcements] Error:", error);
    return NextResponse.json(
      { ok: false, error: "Không thể tải bảng tin lớp học: " + error.message },
      { status: 500 }
    );
  }
}

/**
 * POST /api/classrooms/[id]/announcements
 * Giáo viên đăng thông báo / tài liệu mới lên bảng tin lớp học
 */
export async function POST(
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
        { ok: false, error: "Bạn chỉ có quyền đăng thông báo trong lớp học do mình phụ trách." },
        { status: 403 }
      );
    }

    const body = await req.json();
    const content = String(body.content || "").trim();
    const attachmentUrl = body.attachmentUrl
      ? String(body.attachmentUrl).trim() || null
      : null;

    if (!content) {
      return NextResponse.json(
        { ok: false, error: "Nội dung thông báo không được để trống." },
        { status: 400 }
      );
    }

    const announcement = await prisma.classroomAnnouncement.create({
      data: {
        classroomId: classroom.id,
        authorId: auth.user.id,
        content,
        attachmentUrl,
      },
      include: {
        author: {
          select: { id: true, fullName: true, email: true, role: true },
        },
      },
    });

    return NextResponse.json({
      ok: true,
      announcement: {
        id: announcement.id,
        classroomId: announcement.classroomId,
        authorId: announcement.authorId,
        content: announcement.content,
        attachmentUrl: announcement.attachmentUrl,
        createdAt: announcement.createdAt.toISOString(),
        author: announcement.author,
      },
      message: "Đã đăng thông báo mới lên bảng tin lớp học.",
    });
  } catch (error: any) {
    console.error("[POST /api/classrooms/[id]/announcements] Error:", error);
    return NextResponse.json(
      { ok: false, error: "Lỗi khi đăng thông báo: " + error.message },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/classrooms/[id]/announcements
 * Giáo viên xóa thông báo trên bảng tin
 */
export async function DELETE(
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
        { ok: false, error: "Bạn không có quyền xóa thông báo của lớp học này." },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(req.url);
    let announcementId = searchParams.get("announcementId");
    if (!announcementId) {
      try {
        const body = await req.json();
        announcementId = body.announcementId || null;
      } catch {
        // Ignore
      }
    }

    if (!announcementId) {
      return NextResponse.json(
        { ok: false, error: "Thiếu mã thông báo (announcementId) cần xóa." },
        { status: 400 }
      );
    }

    await prisma.classroomAnnouncement.deleteMany({
      where: {
        id: announcementId,
        classroomId: classroom.id,
      },
    });

    return NextResponse.json({
      ok: true,
      deletedId: announcementId,
      message: "Đã xóa thông báo khỏi bảng tin lớp học.",
    });
  } catch (error: any) {
    console.error("[DELETE /api/classrooms/[id]/announcements] Error:", error);
    return NextResponse.json(
      { ok: false, error: "Lỗi khi xóa thông báo: " + error.message },
      { status: 500 }
    );
  }
}
