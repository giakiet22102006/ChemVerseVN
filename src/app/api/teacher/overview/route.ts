import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuthenticatedApi } from "@/lib/session-guard";
import { captureServerException } from "@/lib/observability";

export const dynamic = "force-dynamic";

const RECENT_SUBMISSION_SELECT = {
  id: true,
  examId: true,
  userId: true,
  part1Score: true,
  part2Score: true,
  part3Score: true,
  totalScore: true,
  timeSpentSeconds: true,
  violationsCount: true,
  integrityScore: true,
  submittedAt: true,
  user: { select: { fullName: true, email: true, grade: true } },
  exam: { select: { code: true, title: true } },
} as const;

export async function GET(req: NextRequest) {
  const auth = await requireAuthenticatedApi(req, ["TEACHER", "ADMIN"]);
  if (!auth.ok) {
    return auth.response;
  }

  try {
    const isAdmin = auth.user.role === "ADMIN";
    const teacherId = auth.user.id;

    // 1. Lớp học do giáo viên phụ trách (hoặc toàn hệ thống nếu ADMIN)
    const teacherClassrooms = await prisma.classroom.findMany({
      where: isAdmin ? {} : { teacherId },
      select: { id: true },
      take: 200,
    });
    const classroomIds = teacherClassrooms.map((c) => c.id);

    // 2. Học sinh chính thức (APPROVED) kèm thời điểm tham gia lớp
    const classroomMembers =
      classroomIds.length > 0
        ? await prisma.classroomMember.findMany({
            where: {
              classroomId: { in: classroomIds },
              status: "APPROVED",
            },
            select: { studentId: true, joinedAt: true },
            take: 2000,
          })
        : [];

    const studentJoinedAtMap = new Map<string, number>();
    for (const m of classroomMembers) {
      const ms = m.joinedAt.getTime();
      const prev = studentJoinedAtMap.get(m.studentId);
      if (prev === undefined || ms < prev) {
        studentJoinedAtMap.set(m.studentId, ms);
      }
    }
    const studentIds = Array.from(studentJoinedAtMap.keys());

    // 3. Đề thi do giáo viên tự tạo (hoặc toàn hệ thống nếu ADMIN)
    const teacherExams = await prisma.exam.findMany({
      where: isAdmin ? {} : { createdById: teacherId },
      select: { id: true },
      take: 500,
    });
    const teacherExamIds = teacherExams.map((e) => e.id);
    const teacherExamIdSet = new Set(teacherExamIds);

    // 4. Số lượng câu hỏi và danh sách bài nộp gần đây (slim select + bounded take)
    const [examCount, questionCount, rawRecentSubmissions] = await Promise.all([
      prisma.exam.count({ where: isAdmin ? {} : { createdById: teacherId } }),
      isAdmin
        ? prisma.question.count()
        : teacherExamIds.length > 0
        ? prisma.question.count({ where: { examId: { in: teacherExamIds } } })
        : 0,
      isAdmin
        ? prisma.examSubmission.findMany({
            select: RECENT_SUBMISSION_SELECT,
            orderBy: { submittedAt: "desc" },
            take: 10,
          })
        : studentIds.length > 0
        ? prisma.examSubmission.findMany({
            where: {
              userId: { in: studentIds },
              ...(teacherExamIds.length > 0
                ? {
                    OR: [
                      { examId: { in: teacherExamIds } },
                      { exam: { classroomAssignments: { some: { classroomId: { in: classroomIds } } } } },
                    ],
                  }
                : {
                    exam: { classroomAssignments: { some: { classroomId: { in: classroomIds } } } },
                  }),
            },
            select: RECENT_SUBMISSION_SELECT,
            orderBy: { submittedAt: "desc" },
            take: 40,
          })
        : [],
    ]);

    // P0-3: Cô lập lịch sử nộp bài trước khi học sinh gia nhập lớp (trừ đề do chính GV sở hữu)
    const recentSubmissions = isAdmin
      ? rawRecentSubmissions
      : rawRecentSubmissions
          .filter((sub) => {
            if (teacherExamIdSet.has(sub.examId)) return true;
            const joinedAtMs = studentJoinedAtMap.get(sub.userId);
            return joinedAtMs !== undefined && sub.submittedAt.getTime() >= joinedAtMs;
          })
          .slice(0, 10);

    return NextResponse.json({
      ok: true,
      user: auth.user,
      session: auth.session,
      stats: {
        studentCount: studentIds.length,
        examCount,
        questionCount,
      },
      recentSubmissions,
      verifiedAt: new Date().toISOString(),
    });
  } catch (error) {
    void captureServerException(error, { route: "GET /api/teacher/overview" });
    return NextResponse.json(
      { ok: false, error: "Không thể tải tổng quan giáo viên." },
      { status: 500 }
    );
  }
}
