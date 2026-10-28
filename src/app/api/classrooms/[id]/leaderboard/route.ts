import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuthenticatedApi } from "@/lib/session-guard";
import {
  computeClassroomGradebookAndRankings,
  resolveClassroomByIdOrCode,
} from "@/lib/classroom-helpers";

export const dynamic = "force-dynamic";

/**
 * GET /api/classrooms/[id]/leaderboard
 * Xem bảng xếp hạng và thứ hạng cá nhân của học sinh trong lớp học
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
        { ok: false, error: "Bạn chỉ có quyền xem bảng xếp hạng của lớp do mình phụ trách." },
        { status: 403 }
      );
    }

    const gradebook = await computeClassroomGradebookAndRankings(classroom.id);
    if (!gradebook) {
      return NextResponse.json(
        { ok: false, error: "Không tìm thấy dữ liệu xếp hạng của lớp." },
        { status: 404 }
      );
    }

    const myRanking =
      gradebook.students.find((s) => s.studentId === auth.user.id) || null;

    return NextResponse.json({
      ok: true,
      classroomId: classroom.id,
      classCode: classroom.classCode,
      classroomName: classroom.name,
      classAverageScore: gradebook.classAverageScore,
      totalStudents: gradebook.students.length,
      myRanking,
      leaderboard: gradebook.students,
    });
  } catch (error: any) {
    console.error("[GET /api/classrooms/[id]/leaderboard] Error:", error);
    return NextResponse.json(
      { ok: false, error: "Không thể tải bảng xếp hạng lớp học: " + error.message },
      { status: 500 }
    );
  }
}
