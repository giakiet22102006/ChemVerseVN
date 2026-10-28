import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuthenticatedApi } from "@/lib/session-guard";
import {
  computeClassroomGradebookAndRankings,
  computeClassroomMisconceptions,
  generateUniqueClassCode,
  resolveClassroomByIdOrCode,
} from "@/lib/classroom-helpers";
import { TextbookSeries } from "@prisma/client";

export const dynamic = "force-dynamic";

/**
 * GET /api/classrooms/[id]
 * Lấy chi tiết lớp học: thông tin lớp, danh sách học sinh, bài kiểm tra đã giao, bảng tin thông báo, bảng điểm & xếp hạng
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
    const resolved = await resolveClassroomByIdOrCode(id);
    if (!resolved) {
      return NextResponse.json(
        { ok: false, error: "Không tìm thấy lớp học." },
        { status: 404 }
      );
    }

    const classroom = await prisma.classroom.findUnique({
      where: { id: resolved.id },
      include: {
        teacher: {
          select: { id: true, fullName: true, email: true },
        },
        members: {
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
          orderBy: { joinedAt: "asc" },
        },
        assignments: {
          include: {
            exam: {
              select: {
                id: true,
                code: true,
                title: true,
                description: true,
                grade: true,
                textbookSeries: true,
                durationMinutes: true,
                totalScore: true,
                _count: {
                  select: { questions: true, submissions: true },
                },
              },
            },
          },
          orderBy: { createdAt: "desc" },
        },
        announcements: {
          include: {
            author: {
              select: { id: true, fullName: true, email: true, role: true },
            },
          },
          orderBy: { createdAt: "desc" },
        },
      },
    });

    if (!classroom) {
      return NextResponse.json(
        { ok: false, error: "Không tìm thấy lớp học." },
        { status: 404 }
      );
    }

    // Kiểm tra quyền truy cập:
    // - Giáo viên chủ nhiệm hoặc Admin có toàn quyền
    // - Học sinh phải có trong danh sách thành viên của lớp
    const myMembership = classroom.members.find((m) => m.studentId === auth.user.id);
    if (auth.user.role === "STUDENT" && !myMembership) {
      return NextResponse.json(
        {
          ok: false,
          code: "NOT_CLASS_MEMBER",
          error: "Bạn chưa tham gia lớp học này. Vui lòng nhập mã lớp (classCode) để tham gia.",
        },
        { status: 403 }
      );
    }

    if (auth.user.role === "TEACHER" && classroom.teacherId !== auth.user.id) {
      return NextResponse.json(
        {
          ok: false,
          code: "FORBIDDEN_TEACHER",
          error: "Bạn chỉ có quyền xem chi tiết lớp học do chính mình phụ trách.",
        },
        { status: 403 }
      );
    }

    const gradebook = await computeClassroomGradebookAndRankings(classroom.id);
    const misconceptions = await computeClassroomMisconceptions(classroom.id);
    const myRankRow =
      gradebook?.students.find((s) => s.studentId === auth.user.id) || null;

    // Bổ sung thông tin bài nộp của từng bài tập
    const enrichedAssignments = classroom.assignments.map((a) => {
      const mySubGrade =
        myRankRow?.assignmentGrades.find((ag) => ag.assignmentId === a.id) || null;
      const submittedStudentsCount =
        gradebook?.students.filter((st) =>
          st.assignmentGrades.some((ag) => ag.assignmentId === a.id && ag.submitted)
        ).length || 0;

      const isOverdue = new Date().getTime() > a.dueDate.getTime();

      return {
        id: a.id,
        classroomId: a.classroomId,
        examId: a.examId,
        title: a.title,
        instructions: a.instructions,
        startTime: a.startTime.toISOString(),
        dueDate: a.dueDate.toISOString(),
        allowLateSubmission: a.allowLateSubmission,
        showAnswerAfterSubmit: a.showAnswerAfterSubmit,
        maxAttempts: a.maxAttempts ?? 1,
        gradingMethod: a.gradingMethod ?? "HIGHEST",
        myAttemptsCount: mySubGrade?.attemptsCount || (mySubGrade?.submitted ? 1 : 0),
        canRetake: (a.maxAttempts ?? 1) === 0 || (mySubGrade?.attemptsCount || (mySubGrade?.submitted ? 1 : 0)) < (a.maxAttempts ?? 1),
        remainingAttempts: (a.maxAttempts ?? 1) === 0 ? null : Math.max(0, (a.maxAttempts ?? 1) - (mySubGrade?.attemptsCount || (mySubGrade?.submitted ? 1 : 0))),
        createdAt: a.createdAt.toISOString(),
        isOverdue,
        canSubmit: (!isOverdue || a.allowLateSubmission) && ((a.maxAttempts ?? 1) === 0 || (mySubGrade?.attemptsCount || (mySubGrade?.submitted ? 1 : 0)) < (a.maxAttempts ?? 1)),
        submittedStudentsCount,
        totalStudentsCount: classroom.members.length,
        exam: {
          id: a.exam.id,
          code: a.exam.code,
          title: a.exam.title,
          description: a.exam.description,
          grade: a.exam.grade,
          textbookSeries: a.exam.textbookSeries,
          durationMinutes: a.exam.durationMinutes,
          totalScore: a.exam.totalScore,
          questionCount: a.exam._count.questions,
        },
        mySubmission: mySubGrade,
      };
    });

    return NextResponse.json({
      ok: true,
      classroom: {
        id: classroom.id,
        name: classroom.name,
        classCode: classroom.classCode,
        grade: classroom.grade,
        textbookSeries: classroom.textbookSeries,
        description: classroom.description,
        teacherId: classroom.teacherId,
        teacher: classroom.teacher,
        isActive: classroom.isActive,
        createdAt: classroom.createdAt.toISOString(),
      },
      myMembership: myMembership
        ? {
            id: myMembership.id,
            status: myMembership.status,
            joinedAt: myMembership.joinedAt.toISOString(),
          }
        : null,
      members: classroom.members.map((m) => {
        const studentStats = gradebook?.students.find((s) => s.studentId === m.studentId);
        return {
          id: m.id,
          classroomId: m.classroomId,
          studentId: m.studentId,
          status: m.status,
          joinedAt: m.joinedAt.toISOString(),
          student: m.student,
          stats: studentStats
            ? {
                rank: studentStats.rank,
                completedAssignments: studentStats.completedAssignments,
                totalAssignments: studentStats.totalAssignments,
                completionRate: studentStats.completionRate,
                averageScore: studentStats.averageScore,
              }
            : null,
        };
      }),
      assignments: enrichedAssignments,
      announcements: classroom.announcements.map((ann) => ({
        id: ann.id,
        classroomId: ann.classroomId,
        authorId: ann.authorId,
        content: ann.content,
        attachmentUrl: ann.attachmentUrl,
        createdAt: ann.createdAt.toISOString(),
        author: ann.author,
      })),
      gradebook,
      leaderboard: gradebook?.students || [],
      myRanking: myRankRow,
      misconceptions,
    });
  } catch (error: any) {
    console.error("[GET /api/classrooms/[id]] Error:", error);
    return NextResponse.json(
      { ok: false, error: "Không thể tải thông tin lớp học: " + error.message },
      { status: 500 }
    );
  }
}

/**
 * PATCH /api/classrooms/[id]
 * Giáo viên cập nhật thông tin lớp học hoặc đổi mã lớp mới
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
    const resolved = await resolveClassroomByIdOrCode(id);
    if (!resolved) {
      return NextResponse.json(
        { ok: false, error: "Không tìm thấy lớp học." },
        { status: 404 }
      );
    }

    if (auth.user.role === "TEACHER" && resolved.teacherId !== auth.user.id) {
      return NextResponse.json(
        { ok: false, error: "Bạn chỉ có quyền chỉnh sửa lớp học do chính mình phụ trách." },
        { status: 403 }
      );
    }

    const body = await req.json();
    const updateData: any = {};

    if (typeof body.name === "string" && body.name.trim()) {
      updateData.name = body.name.trim();
    }
    if (typeof body.description === "string") {
      updateData.description = body.description.trim();
    }
    if ([10, 11, 12].includes(Number(body.grade))) {
      updateData.grade = Number(body.grade);
    }
    const validSeries: TextbookSeries[] = ["KNTT", "CTST", "CD"];
    if (validSeries.includes(body.textbookSeries)) {
      updateData.textbookSeries = body.textbookSeries;
    }
    if (typeof body.isActive === "boolean") {
      updateData.isActive = body.isActive;
    }
    if (body.regenerateClassCode === true) {
      updateData.classCode = await generateUniqueClassCode();
    }

    const updated = await prisma.classroom.update({
      where: { id: resolved.id },
      data: updateData,
    });

    return NextResponse.json({
      ok: true,
      classroom: updated,
      message: "Cập nhật thông tin lớp học thành công.",
    });
  } catch (error: any) {
    console.error("[PATCH /api/classrooms/[id]] Error:", error);
    return NextResponse.json(
      { ok: false, error: "Không thể cập nhật lớp học: " + error.message },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/classrooms/[id]
 * Giáo viên xóa lớp học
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
    const resolved = await resolveClassroomByIdOrCode(id);
    if (!resolved) {
      return NextResponse.json(
        { ok: false, error: "Không tìm thấy lớp học." },
        { status: 404 }
      );
    }

    if (auth.user.role === "TEACHER" && resolved.teacherId !== auth.user.id) {
      return NextResponse.json(
        { ok: false, error: "Bạn chỉ có quyền xóa lớp học do chính mình tạo." },
        { status: 403 }
      );
    }

    await prisma.classroom.delete({
      where: { id: resolved.id },
    });

    return NextResponse.json({
      ok: true,
      message: "Đã xóa lớp học thành công.",
    });
  } catch (error: any) {
    console.error("[DELETE /api/classrooms/[id]] Error:", error);
    return NextResponse.json(
      { ok: false, error: "Lỗi khi xóa lớp học: " + error.message },
      { status: 500 }
    );
  }
}
