import { NextRequest, NextResponse } from "next/server";
import { Role, SessionStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAuthenticatedApi } from "@/lib/session-guard";
import { captureServerException } from "@/lib/observability";

export const dynamic = "force-dynamic";

/**
 * GET /api/admin/dashboard
 * Thống kê toàn diện cho Admin Command Center:
 * - Học sinh (Khối 10, 11, 12), Giáo viên, Quản trị viên
 * - Tài khoản đã xác thực Gmail, đang bị khóa
 * - Phiên đang hoạt động (Active Single-Sessions)
 * - Cảnh báo đá thiết bị trong 24h qua (REVOKED_BY_NEW_DEVICE)
 * - Thống kê Đề thi, Lượt nộp bài, Chuyên đề học liệu
 */
export async function GET(req: NextRequest) {
  const auth = await requireAuthenticatedApi(req, ["ADMIN"]);
  if (!auth.ok) {
    return auth.response;
  }

  try {
    const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);

    const [
      totalUsers,
      totalStudents,
      studentsGrade10,
      studentsGrade11,
      studentsGrade12,
      totalTeachers,
      totalAdmins,
      verifiedEmails,
      lockedUsers,
      activeSessions,
      revokedLast24h,
      totalExams,
      publishedExams,
      aiExams,
      totalSubmissions,
      submissionsScores,
      totalTopics,
      totalLessons,
      recentLogs,
      recentUsers,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { role: Role.STUDENT } }),
      prisma.user.count({ where: { role: Role.STUDENT, grade: 10 } }),
      prisma.user.count({ where: { role: Role.STUDENT, grade: 11 } }),
      prisma.user.count({ where: { role: Role.STUDENT, grade: 12 } }),
      prisma.user.count({ where: { role: Role.TEACHER } }),
      prisma.user.count({ where: { role: Role.ADMIN } }),
      prisma.user.count({ where: { isEmailVerified: true } }),
      prisma.user.count({ where: { isLocked: true } }),
      prisma.user.count({ where: { activeSessionId: { not: null } } }),
      prisma.sessionLog.count({
        where: {
          status: SessionStatus.REVOKED_BY_NEW_DEVICE,
          loginAt: { gte: oneDayAgo },
        },
      }),
      prisma.exam.count(),
      prisma.exam.count({ where: { isPublished: true } }),
      prisma.exam.count({ where: { isAiGenerated: true } }),
      prisma.examSubmission.count(),
      prisma.examSubmission.aggregate({
        _avg: { totalScore: true },
      }),
      prisma.topic.count(),
      prisma.lesson.count(),
      prisma.sessionLog.findMany({
        orderBy: { loginAt: "desc" },
        take: 8,
        include: {
          user: {
            select: {
              fullName: true,
              email: true,
              role: true,
            },
          },
        },
      }),
      prisma.user.findMany({
        orderBy: { createdAt: "desc" },
        take: 6,
        select: {
          id: true,
          fullName: true,
          email: true,
          role: true,
          grade: true,
          isEmailVerified: true,
          isLocked: true,
          activeSessionId: true,
          createdAt: true,
        },
      }),
    ]);

    return NextResponse.json({
      ok: true,
      stats: {
        users: {
          total: totalUsers,
          students: {
            total: totalStudents,
            grade10: studentsGrade10,
            grade11: studentsGrade11,
            grade12: studentsGrade12,
          },
          teachers: totalTeachers,
          admins: totalAdmins,
          verifiedEmails,
          unverifiedEmails: totalUsers - verifiedEmails,
          lockedUsers,
          activeSessions,
        },
        security: {
          activeSessions,
          revokedLast24h,
        },
        exams: {
          total: totalExams,
          published: publishedExams,
          draft: totalExams - publishedExams,
          aiGenerated: aiExams,
          submissions: totalSubmissions,
          avgScore: submissionsScores._avg.totalScore
            ? Number(submissionsScores._avg.totalScore.toFixed(2))
            : 0,
        },
        curriculum: {
          topics: totalTopics,
          lessons: totalLessons,
        },
      },
      recentLogs,
      recentUsers,
    });
  } catch (error) {
    void captureServerException(error, { route: "GET /api/admin/dashboard" });
    return NextResponse.json(
      { ok: false, error: "Không thể tải số liệu thống kê Dashboard." },
      { status: 500 }
    );
  }
}
