import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuthenticatedApi } from "@/lib/session-guard";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const auth = await requireAuthenticatedApi(req, ["TEACHER"]);
  if (!auth.ok) {
    return auth.response;
  }

  const teacherId = auth.user.id;

  // 1. Lớp học do giáo viên phụ trách
  const teacherClassrooms = await prisma.classroom.findMany({
    where: { teacherId },
    select: { id: true },
  });
  const classroomIds = teacherClassrooms.map((c) => c.id);

  // 2. Học sinh trong các lớp học của giáo viên
  const classroomMembers = await prisma.classroomMember.findMany({
    where: { classroomId: { in: classroomIds } },
    select: { studentId: true },
  });
  const studentIds = Array.from(new Set(classroomMembers.map((m) => m.studentId)));

  // 3. Đề thi do giáo viên tự tạo
  const teacherExams = await prisma.exam.findMany({
    where: { createdById: teacherId },
    select: { id: true },
  });
  const teacherExamIds = teacherExams.map((e) => e.id);

  // 4. Số lượng câu hỏi và danh sách bài nộp của giáo viên này
  const [examCount, questionCount, recentSubmissions] = await Promise.all([
    prisma.exam.count({ where: { createdById: teacherId } }),
    teacherExamIds.length > 0
      ? prisma.question.count({ where: { examId: { in: teacherExamIds } } })
      : 0,
    teacherExamIds.length > 0 || studentIds.length > 0
      ? prisma.examSubmission.findMany({
          where: {
            OR: [
              ...(teacherExamIds.length > 0 ? [{ examId: { in: teacherExamIds } }] : []),
              ...(studentIds.length > 0 ? [{ userId: { in: studentIds } }] : []),
            ],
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
