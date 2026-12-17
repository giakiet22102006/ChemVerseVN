import { NextRequest, NextResponse } from "next/server";
import { reportServerException } from "@/lib/api-error";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAuthenticatedApi } from "@/lib/session-guard";
import {
  computeClassroomGradebookAndRankings,
  computeClassroomMisconceptions,
  generateUniqueClassCode,
  resolveClassroomByIdOrCode,
  validateAnnouncementAttachmentUrl,
} from "@/lib/classroom-helpers";
import { TextbookSeries } from "@prisma/client";
import { getClassroomXpLeaderboard } from "@/lib/gamification-server";

export const dynamic = "force-dynamic";

function buildSanitizedGradebookAndLeaderboard(
  gradebook: Awaited<ReturnType<typeof computeClassroomGradebookAndRankings>>,
  isStudentViewer: boolean
) {
  if (!isStudentViewer) {
    return {
      sanitizedGradebook: gradebook,
      leaderboardRows: gradebook?.students || [],
    };
  }

  const sanitizedGradebook = gradebook
    ? {
        classroomId: gradebook.classroomId,
        classroomName: gradebook.classroomName,
        classCode: gradebook.classCode,
        grade: gradebook.grade,
        textbookSeries: gradebook.textbookSeries,
        totalMembers: gradebook.totalMembers,
        approvedMembersCount: gradebook.approvedMembersCount,
        pendingMembersCount: gradebook.pendingMembersCount,
        totalAssignments: gradebook.totalAssignments,
        classAverageScore: gradebook.classAverageScore,
        highestStudentAverage: gradebook.highestStudentAverage,
        overallCompletionRate: gradebook.overallCompletionRate,
        assignments: gradebook.assignments,
      }
    : null;

  const leaderboardRows = (gradebook?.students || [])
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
    }));

  return { sanitizedGradebook, leaderboardRows };
}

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

    // Học sinh đang chờ duyệt (PENDING) KHÔNG được xem thông báo, bài tập hay bảng điểm lớp
    if (auth.user.role === "STUDENT" && myMembership?.status === "PENDING") {
      return NextResponse.json({
        ok: true,
        pendingApproval: true,
        classroom: {
          id: classroom.id,
          name: classroom.name,
          classCode: classroom.classCode,
          grade: classroom.grade,
          textbookSeries: classroom.textbookSeries,
          teacherName: classroom.teacher.fullName,
        },
        myMembership: {
          id: myMembership.id,
          status: myMembership.status,
          joinedAt: myMembership.joinedAt.toISOString(),
        },
        members: [],
        assignments: [],
        announcements: [],
        gradebook: null,
        leaderboard: [],
        xpLeaderboard: [],
        myRanking: null,
        misconceptions: [],
      });
    }

    const isStudentViewer = auth.user.role === "STUDENT";
    const gradebook = await computeClassroomGradebookAndRankings(classroom.id);
    const misconceptions = isStudentViewer
      ? []
      : await computeClassroomMisconceptions(classroom.id);
    const myRankRow =
      gradebook?.students.find((s) => s.studentId === auth.user.id) || null;
    const approvedMembers = classroom.members.filter((m) => m.status === "APPROVED");
    const approvedCount = approvedMembers.length;
    const approvedStudentIds = approvedMembers.map((m) => m.studentId);
    const memberByStudentId = new Map(approvedMembers.map((m) => [m.studentId, m.student]));

    const rawXpLeaderboard = await getClassroomXpLeaderboard(approvedStudentIds);
    const xpLeaderboard = rawXpLeaderboard.map((entry, idx) => {
      const student = memberByStudentId.get(entry.studentId);
      return {
        rank: idx + 1,
        studentId: entry.studentId,
        fullName: student?.fullName || "Học sinh",
        ...(isStudentViewer ? {} : { email: student?.email ?? null }),
        grade: student?.grade ?? classroom.grade,
        xp: entry.xp,
        currentStreak: entry.currentStreak,
        longestStreak: entry.longestStreak,
        completedLessons: entry.completedLessons,
        elementSymbol: entry.elementSymbol,
        elementName: entry.elementName,
        rankName: entry.rankName,
        isCurrentUser: entry.studentId === auth.user.id,
      };
    });

    // Bổ sung thông tin bài nộp của từng bài tập
    const enrichedAssignments = classroom.assignments.map((a) => {
      const mySubGrade =
        myRankRow?.assignmentGrades.find((ag) => ag.assignmentId === a.id) || null;
      const submittedStudentsCount =
        gradebook?.students.filter((st) =>
          st.assignmentGrades.some((ag) => ag.assignmentId === a.id && ag.submitted)
        ).length || 0;

      const isOverdue = new Date().getTime() > a.dueDate.getTime();
      const maxAttempts = a.maxAttempts ?? 1;
      const attemptsCount = mySubGrade?.attemptsCount || (mySubGrade?.submitted ? 1 : 0);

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
        maxAttempts,
        gradingMethod: a.gradingMethod ?? "HIGHEST",
        myAttemptsCount: attemptsCount,
        canRetake: maxAttempts === 0 || attemptsCount < maxAttempts,
        remainingAttempts: maxAttempts === 0 ? null : Math.max(0, maxAttempts - attemptsCount),
        createdAt: a.createdAt.toISOString(),
        isOverdue,
        canSubmit: (!isOverdue || a.allowLateSubmission) && (maxAttempts === 0 || attemptsCount < maxAttempts),
        submittedStudentsCount,
        totalStudentsCount: isStudentViewer ? approvedCount : classroom.members.length,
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

    const visibleMembers = isStudentViewer
      ? classroom.members.filter((m) => m.status === "APPROVED")
      : classroom.members;

    const { sanitizedGradebook, leaderboardRows } = buildSanitizedGradebookAndLeaderboard(
      gradebook,
      isStudentViewer
    );

    return NextResponse.json({
      ok: true,
      pendingApproval: false,
      classroom: {
        id: classroom.id,
        name: classroom.name,
        classCode: classroom.classCode,
        grade: classroom.grade,
        textbookSeries: classroom.textbookSeries,
        description: classroom.description,
        teacherId: classroom.teacherId,
        teacherName: classroom.teacher.fullName,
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
      members: visibleMembers.map((m) => {
        const studentStats = gradebook?.students.find((s) => s.studentId === m.studentId);
        return {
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
      announcements: classroom.announcements.map((ann) => {
        const urlCheck = validateAnnouncementAttachmentUrl(ann.attachmentUrl);
        return {
          id: ann.id,
          classroomId: ann.classroomId,
          authorId: ann.authorId,
          content: ann.content,
          attachmentUrl: urlCheck.ok ? urlCheck.url : null,
          createdAt: ann.createdAt.toISOString(),
          author: isStudentViewer
            ? {
                id: ann.author.id,
                fullName: ann.author.fullName,
                role: ann.author.role,
              }
            : ann.author,
        };
      }),
      gradebook: sanitizedGradebook,
      leaderboard: leaderboardRows,
      xpLeaderboard,
      myRanking: myRankRow,
      misconceptions,
    });
  } catch (error: unknown) {
    reportServerException(error, { route: "GET /api/classrooms/[id]" });
    return NextResponse.json(
      { ok: false, error: "Không thể tải thông tin lớp học." },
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
    const updateData: Prisma.ClassroomUpdateInput = {};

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
  } catch (error: unknown) {
    reportServerException(error, { route: "PATCH /api/classrooms/[id]" });
    return NextResponse.json(
      { ok: false, error: "Không thể cập nhật lớp học." },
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
  } catch (error: unknown) {
    reportServerException(error, { route: "DELETE /api/classrooms/[id]" });
    return NextResponse.json(
      { ok: false, error: "Lỗi khi xóa lớp học." },
      { status: 500 }
    );
  }
}
