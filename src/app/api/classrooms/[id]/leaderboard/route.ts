import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuthenticatedApi } from "@/lib/session-guard";
import { captureServerException } from "@/lib/observability";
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
      if (membership.status === "PENDING") {
        const teacher = await prisma.user.findUnique({
          where: { id: classroom.teacherId },
          select: { fullName: true },
        });
        return NextResponse.json({
          ok: true,
          pendingApproval: true,
          classroom: {
            id: classroom.id,
            name: classroom.name,
            classCode: classroom.classCode,
            grade: classroom.grade,
            textbookSeries: classroom.textbookSeries,
            teacherName: teacher?.fullName || "",
          },
          myRanking: null,
          leaderboard: [],
        });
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

    const isStudentViewer = auth.user.role === "STUDENT";
    const myRanking =
      gradebook.students.find((s) => s.studentId === auth.user.id) || null;
    const leaderboardRows = isStudentViewer
      ? gradebook.students
          .filter((s) => s.membershipStatus === "APPROVED")
          .map((s) => ({
            rank: s.rank,
            studentId: s.studentId,
            fullName: s.fullName,
            grade: s.grade,
            completedAssignments: s.completedAssignments,
            totalAssignments: s.totalAssignments,
            completionRate: s.completionRate,
            averageScore: s.averageScore,
            highestScore: s.highestScore,
          }))
      : gradebook.students;

    return NextResponse.json({
      ok: true,
      pendingApproval: false,
      classroomId: classroom.id,
      classCode: classroom.classCode,
      classroomName: classroom.name,
      classAverageScore: gradebook.classAverageScore,
      totalStudents: leaderboardRows.length,
      myRanking,
      leaderboard: leaderboardRows,
    });
  } catch (error: unknown) {
    const errMsg = error instanceof Error ? error.message : String(error);
    void captureServerException(error, { route: "GET /api/classrooms/[id]/leaderboard" });
    return NextResponse.json(
      { ok: false, error: "Không thể tải bảng xếp hạng lớp học: " + errMsg },
      { status: 500 }
    );
  }
}
