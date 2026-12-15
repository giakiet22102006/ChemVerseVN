import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuthenticatedApi } from "@/lib/session-guard";
import { captureServerException } from "@/lib/observability";

export const dynamic = "force-dynamic";

/**
 * POST /api/classrooms/join
 * Học sinh nhập mã lớp 6 ký tự (classCode) để tham gia lớp học
 */
export async function POST(req: NextRequest) {
  const auth = await requireAuthenticatedApi(req, ["STUDENT"]);
  if (!auth.ok) {
    return auth.response;
  }

  try {
    const body = await req.json();
    const rawCode = String(body.classCode || "")
      .trim()
      .toUpperCase();

    if (!rawCode || rawCode.length !== 6) {
      return NextResponse.json(
        {
          ok: false,
          error: "Vui lòng nhập mã lớp hợp lệ gồm đúng 6 ký tự viết hoa (ví dụ: CHEM12).",
        },
        { status: 400 }
      );
    }

    const classroom = await prisma.classroom.findUnique({
      where: { classCode: rawCode },
      include: {
        teacher: {
          select: { id: true, fullName: true, email: true },
        },
      },
    });

    if (!classroom || !classroom.isActive) {
      return NextResponse.json(
        {
          ok: false,
          error: `Không tìm thấy lớp học đang hoạt động với mã "${rawCode}". Vui lòng kiểm tra lại mã lớp với giáo viên.`,
        },
        { status: 404 }
      );
    }

    const { membership, alreadyMember } = await prisma.$transaction(async (tx) => {
      const existing = await tx.classroomMember.findUnique({
        where: {
          classroomId_studentId: {
            classroomId: classroom.id,
            studentId: auth.user.id,
          },
        },
      });
      if (existing) {
        return { membership: existing, alreadyMember: true };
      }

      // BẢO MẬT: Chống Mass Assignment / Self-Approval. Mọi yêu cầu tham gia lớp của học sinh luôn là PENDING
      const created = await tx.classroomMember.create({
        data: {
          classroomId: classroom.id,
          studentId: auth.user.id,
          status: "PENDING",
        },
      });
      return { membership: created, alreadyMember: false };
    });

    if (alreadyMember) {
      return NextResponse.json({
        ok: true,
        alreadyMember: true,
        membership: {
          id: membership.id,
          classroomId: membership.classroomId,
          studentId: membership.studentId,
          status: membership.status,
          joinedAt: membership.joinedAt.toISOString(),
        },
        classroom: {
          id: classroom.id,
          name: classroom.name,
          classCode: classroom.classCode,
          grade: classroom.grade,
          textbookSeries: classroom.textbookSeries,
          description: classroom.description,
          teacher: classroom.teacher,
        },
        message:
          membership.status === "APPROVED"
            ? `Bạn đã là thành viên của lớp "${classroom.name}".`
            : `Bạn đã gửi yêu cầu tham gia lớp "${classroom.name}" (Đang chờ giáo viên duyệt).`,
      });
    }

    return NextResponse.json({
      ok: true,
      alreadyMember: false,
      membership: {
        id: membership.id,
        classroomId: membership.classroomId,
        studentId: membership.studentId,
        status: membership.status,
        joinedAt: membership.joinedAt.toISOString(),
      },
      classroom: {
        id: classroom.id,
        name: classroom.name,
        classCode: classroom.classCode,
        grade: classroom.grade,
        textbookSeries: classroom.textbookSeries,
        description: classroom.description,
        teacher: classroom.teacher,
      },
      message: `Đã đăng ký tham gia lớp "${classroom.name}" (Mã lớp: ${classroom.classCode}) thành công!`,
    });
  } catch (error: unknown) {
    void captureServerException(error, { route: "POST /api/classrooms/join" });
    return NextResponse.json(
      { ok: false, error: "Không thể tham gia lớp học lúc này. Vui lòng thử lại sau." },
      { status: 500 }
    );
  }
}
