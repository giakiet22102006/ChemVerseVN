import { NextRequest, NextResponse } from "next/server";
import { Role, SessionStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAuthenticatedApi } from "@/lib/session-guard";
import { apiErrorResponse } from "@/lib/api-error";
import { scheduleBackgroundTask } from "@/lib/background";
import { pruneExpiredOperationalRecords } from "@/lib/retention";

export const dynamic = "force-dynamic";

/**
 * GET /api/admin/dashboard
 * Thống kê toàn diện cho Admin Command Center (tối ưu gộp groupBy + slim select + bounded take).
 */
export async function GET(req: NextRequest) {
  const auth = await requireAuthenticatedApi(req, ["ADMIN"]);
  if (!auth.ok) {
    return auth.response;
  }

  try {
    scheduleBackgroundTask(() => pruneExpiredOperationalRecords());
    const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);

    const [
      userRoleGradeGroups,
      userFlagGroups,
      activeSessions,
      revokedLast24h,
      examGroups,
      submissionStats,
      totalTopics,
      totalLessons,
      recentLogs,
      recentUsers,
    ] = await Promise.all([
      prisma.user.groupBy({
        by: ["role", "grade"],
        _count: { _all: true },
      }),
      prisma.user.groupBy({
        by: ["isEmailVerified", "isLocked"],
        _count: { _all: true },
      }),
      prisma.user.count({ where: { activeSessionId: { not: null } } }),
      prisma.sessionLog.count({
        where: {
          status: SessionStatus.REVOKED_BY_NEW_DEVICE,
          loginAt: { gte: oneDayAgo },
        },
      }),
      prisma.exam.groupBy({
        by: ["isPublished", "isAiGenerated"],
        _count: { _all: true },
      }),
      prisma.examSubmission.aggregate({
        _count: { _all: true },
        _avg: { totalScore: true },
      }),
      prisma.topic.count(),
      prisma.lesson.count(),
      prisma.sessionLog.findMany({
        orderBy: { loginAt: "desc" },
        take: 8,
        select: {
          id: true,
          userId: true,
          sessionId: true,
          deviceName: true,
          browser: true,
          os: true,
          ipAddress: true,
          loginAt: true,
          logoutAt: true,
          status: true,
          alertSent: true,
          revokedByDevice: true,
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
          lockedByAdmin: true,
          activeSessionId: true,
          createdAt: true,
        },
      }),
    ]);

    let totalUsers = 0;
    let totalStudents = 0;
    let studentsGrade10 = 0;
    let studentsGrade11 = 0;
    let studentsGrade12 = 0;
    let totalTeachers = 0;
    let totalAdmins = 0;

    for (const row of userRoleGradeGroups) {
      const count = row._count._all;
      totalUsers += count;
      if (row.role === Role.STUDENT) {
        totalStudents += count;
        if (row.grade === 10) studentsGrade10 += count;
        else if (row.grade === 11) studentsGrade11 += count;
        else if (row.grade === 12) studentsGrade12 += count;
      } else if (row.role === Role.TEACHER) {
        totalTeachers += count;
      } else if (row.role === Role.ADMIN) {
        totalAdmins += count;
      }
    }

    let verifiedEmails = 0;
    let lockedUsers = 0;
    for (const row of userFlagGroups) {
      if (row.isEmailVerified) verifiedEmails += row._count._all;
      if (row.isLocked) lockedUsers += row._count._all;
    }

    let totalExams = 0;
    let publishedExams = 0;
    let aiExams = 0;
    for (const row of examGroups) {
      totalExams += row._count._all;
      if (row.isPublished) publishedExams += row._count._all;
      if (row.isAiGenerated) aiExams += row._count._all;
    }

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
          submissions: submissionStats._count._all,
          avgScore: submissionStats._avg.totalScore
            ? Number(submissionStats._avg.totalScore.toFixed(2))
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
    return apiErrorResponse(
      error,
      { route: "GET /api/admin/dashboard" },
      "Không thể tải số liệu thống kê Dashboard."
    );
  }
}
