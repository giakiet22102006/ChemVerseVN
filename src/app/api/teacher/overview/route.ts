import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuthenticatedApi } from "@/lib/session-guard";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const auth = await requireAuthenticatedApi(req, ["TEACHER", "ADMIN"]);
  if (!auth.ok) {
    return auth.response;
  }

  const isAdmin = auth.user.role === "ADMIN";
  const teacherId = auth.user.id;

  // 1. Lớp học do giáo viên phụ trách (hoặc toàn hệ thống nếu ADMIN)
  const teacherClassrooms = await prisma.classroom.findMany({
    where: isAdmin ? {} : { teacherId },
    select: { id: true },
  });
  const classroomIds = teacherClassrooms.map((c) => c.id);

  // 2. Học sinh chính thức (APPROVED) trong các lớp học của giáo viên
  const classroomMembers =
    classroomIds.length > 0
      ? await prisma.classroomMember.findMany({
          where: {
            classroomId: { in: classroomIds },
            status: "APPROVED",
          },
          select: { studentId: true },
        })
      : [];
  const studentIds = Array.from(new Set(classroomMembers.map((m) => m.studentId)));

  // 3. Đề thi do giáo viên tự tạo (hoặc toàn hệ thống nếu ADMIN)
  const teacherExams = await prisma.exam.findMany({
    where: isAdmin ? {} : { createdById: teacherId },
    select: { id: true },
  });
  const teacherExamIds = teacherExams.map((e) => e.id);

  // 4. Số lượng câu hỏi và danh sách bài nộp
  const [examCount, questionCount, recentSubmissions] = await Promise.all([
    prisma.exam.count({ where: isAdmin ? {} : { createdById: teacherId } }),
    isAdmin
      ? prisma.question.count()
      : teacherExamIds.length > 0
      ? prisma.question.count({ where: { examId: { in: teacherExamIds } } })
      : 0,
    isAdmin
      ? prisma.examSubmission.findMany({
          include: {
            user: { select: { fullName: true, email: true, grade: true } },
            exam: { select: { code: true, title: true } },
          },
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
          include: {
            user: { select: { fullName: true, email: true, grade: true } },
            exam: { select: { code: true, title: true } },
          },
          orderBy: { submittedAt: "desc" },
          take: 10,
        })
      : [],
  ]);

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
}
