import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuthenticatedApi } from "@/lib/session-guard";

export const dynamic = "force-dynamic";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuthenticatedApi(req, ["STUDENT", "TEACHER", "ADMIN"]);
  if (!auth.ok) {
    return auth.response;
  }

  const { id } = await params;

  const exam = await prisma.exam.findFirst({
    where: {
      OR: [{ id }, { code: id }],
      isPublished: true,
    },
    include: {
      questions: {
        orderBy: [{ partNumber: "asc" }, { orderIndex: "asc" }],
      },
      submissions: {
        where: { userId: auth.user.id },
        orderBy: { submittedAt: "desc" },
        take: 5,
      },
    },
  });

  if (!exam) {
    return NextResponse.json(
      { ok: false, error: "Không tìm thấy đề thi hoặc đề thi chưa được xuất bản." },
      { status: 404 }
    );
  }

  // Tự động tìm lớp học mà học sinh hoặc giáo viên đang tham gia có giao đề thi này
  let assignedClassroomId: string | null = null;
  let assignmentInfo: any = null;
  try {
    const assignment = await prisma.classroomAssignment.findFirst({
      where: {
        examId: exam.id,
        OR: [
          { classroom: { members: { some: { studentId: auth.user.id } } } },
          { classroom: { teacherId: auth.user.id } },
        ],
      },
      select: {
        id: true,
        classroomId: true,
        maxAttempts: true,
        gradingMethod: true,
        dueDate: true,
        title: true,
      },
      orderBy: { createdAt: "desc" },
    });
    if (assignment) {
      assignedClassroomId = assignment.classroomId;
      assignmentInfo = assignment;
    }
  } catch (err) {
    console.warn("Could not find assignedClassroomId:", err);
  }

  const isTeacherOrAdmin = auth.user.role === "TEACHER" || auth.user.role === "ADMIN";
  const attemptsCount = exam.submissions.length;
  const maxAttempts = assignmentInfo ? (assignmentInfo.maxAttempts ?? 1) : 0;
  const canRetake = !assignmentInfo || maxAttempts === 0 || attemptsCount < maxAttempts;
  const remainingAttempts = !assignmentInfo || maxAttempts === 0 ? null : Math.max(0, maxAttempts - attemptsCount);
  const hasSubmitted = attemptsCount > 0;
  const canViewAnswers = isTeacherOrAdmin || hasSubmitted;

  // Parse optionsJson and statementsJson for cleaner frontend use
  const parsedQuestions = exam.questions.map((q) => {
    let options = null;
    let statements = null;

    if (q.optionsJson) {
      try {
        options = JSON.parse(q.optionsJson);
      } catch {}
    }

    if (q.statementsJson) {
      try {
        const rawStatements = JSON.parse(q.statementsJson);
        if (canViewAnswers) {
          statements = rawStatements;
        } else {
          // BẢO MẬT ĐỀ THI: Loại bỏ hoàn toàn isTrue và trapExplanation trước khi học sinh nộp bài
          statements = rawStatements.map((s: any) => ({
            key: s.key,
            text: s.text,
          }));
        }
      } catch {}
    }

    if (canViewAnswers) {
      return {
        ...q,
        options,
        statements,
      };
    }

    // Học sinh đang trong phòng thi: ẨN TOÀN BỘ ĐÁP ÁN ĐÚNG & LỜI GIẢI
    return {
      id: q.id,
      examId: q.examId,
      topicId: q.topicId,
      type: q.type,
      partNumber: q.partNumber,
      orderIndex: q.orderIndex,
      cognitiveLevel: q.cognitiveLevel,
      stem: q.stem,
      options,
      statements,
      shortAnswerUnit: q.shortAnswerUnit,
      correctOption: null,
      shortAnswerValue: null,
      explanation: "",
      conservationMethod: null,
      commonMisconception: null,
      createdAt: q.createdAt,
    };
  });

  return NextResponse.json({
    ok: true,
    exam: {
      ...exam,
      assignedClassroomId,
      assignmentInfo,
      attemptsCount,
      maxAttempts,
      canRetake,
      remainingAttempts,
      questions: parsedQuestions,
    },
  });
}
