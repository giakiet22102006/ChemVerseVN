import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuthenticatedApi } from "@/lib/session-guard";
import { logStructuredEvent } from "@/lib/observability";
import {
  gradeFullExam,
  sanitizeGradingResultForHiddenAnswers,
} from "@/lib/exam-grading";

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
  const mode = req.nextUrl.searchParams.get("mode")?.trim() || null;
  const classroomParam =
    req.nextUrl.searchParams.get("classroomId")?.trim() ||
    req.nextUrl.searchParams.get("class")?.trim() ||
    null;
  const assignmentIdParam = req.nextUrl.searchParams.get("assignmentId")?.trim() || null;

  const exam = await prisma.exam.findFirst({
    where: {
      OR: [{ id }, { code: id }],
    },
    include: {
      questions: {
        orderBy: [{ partNumber: "asc" }, { orderIndex: "asc" }],
      },
    },
  });

  if (!exam) {
    return NextResponse.json(
      { ok: false, error: "Không tìm thấy đề thi hoặc đề thi chưa được xuất bản." },
      { status: 404 }
    );
  }

  const isTeacherOrAdmin = auth.user.role === "TEACHER" || auth.user.role === "ADMIN";
  const now = new Date();

  let resolvedClassroomId: string | null = null;
  if (classroomParam) {
    const classroom = await prisma.classroom.findFirst({
      where: {
        OR: [{ id: classroomParam }, { classCode: classroomParam.toUpperCase() }],
      },
      select: { id: true, teacherId: true },
    });
    if (!classroom) {
      return NextResponse.json(
        { ok: false, error: "Không tìm thấy lớp học được chỉ định." },
        { status: 404 }
      );
    }
    resolvedClassroomId = classroom.id;
  }

  let explicitAssignment: {
    id: string;
    classroomId: string;
    maxAttempts: number;
    gradingMethod: string;
    startTime: Date;
    dueDate: Date;
    allowLateSubmission: boolean;
    showAnswerAfterSubmit: boolean;
    title: string;
  } | null = null;

  if (assignmentIdParam) {
    explicitAssignment = await prisma.classroomAssignment.findFirst({
      where: {
        id: assignmentIdParam,
        examId: exam.id,
        ...(resolvedClassroomId ? { classroomId: resolvedClassroomId } : {}),
      },
      select: {
        id: true,
        classroomId: true,
        maxAttempts: true,
        gradingMethod: true,
        startTime: true,
        dueDate: true,
        allowLateSubmission: true,
        showAnswerAfterSubmit: true,
        title: true,
      },
    });
    if (!explicitAssignment) {
      return NextResponse.json(
        { ok: false, error: "Không tìm thấy bài kiểm tra được giao trong lớp học." },
        { status: 404 }
      );
    }
    resolvedClassroomId = explicitAssignment.classroomId;
  } else if (resolvedClassroomId) {
    explicitAssignment = await prisma.classroomAssignment.findFirst({
      where: {
        classroomId: resolvedClassroomId,
        examId: exam.id,
      },
      select: {
        id: true,
        classroomId: true,
        maxAttempts: true,
        gradingMethod: true,
        startTime: true,
        dueDate: true,
        allowLateSubmission: true,
        showAnswerAfterSubmit: true,
        title: true,
      },
      orderBy: { createdAt: "desc" },
    });
  }

  let assignedClassroomId: string | null = resolvedClassroomId;
  let assignmentInfo: typeof explicitAssignment = explicitAssignment;
  let showAnswerAfterSubmit = true;

  if (!isTeacherOrAdmin) {
    if (resolvedClassroomId) {
      const membership = await prisma.classroomMember.findUnique({
        where: {
          classroomId_studentId: {
            classroomId: resolvedClassroomId,
            studentId: auth.user.id,
          },
        },
        select: { status: true },
      });

      if (!membership || membership.status !== "APPROVED") {
        return NextResponse.json(
          {
            ok: false,
            code: "CLASSROOM_NOT_APPROVED",
            error: "Bạn chưa được giáo viên duyệt tham gia lớp học này để làm bài thi.",
          },
          { status: 403 }
        );
      }
    }

    // Lấy toàn bộ bài giao chứa đề thi này ở các lớp học sinh đã được duyệt (APPROVED)
    const approvedAssignments = await prisma.classroomAssignment.findMany({
      where: {
        examId: exam.id,
        classroom: {
          members: {
            some: {
              studentId: auth.user.id,
              status: "APPROVED",
            },
          },
        },
      },
      select: {
        id: true,
        classroomId: true,
        maxAttempts: true,
        gradingMethod: true,
        startTime: true,
        dueDate: true,
        allowLateSubmission: true,
        showAnswerAfterSubmit: true,
        title: true,
      },
      orderBy: { createdAt: "desc" },
    });

    if (!exam.isPublished && approvedAssignments.length === 0) {
      return NextResponse.json(
        { ok: false, error: "Đề thi chưa được xuất bản hoặc chưa được giao cho lớp của bạn." },
        { status: 403 }
      );
    }

    if (!assignmentInfo && approvedAssignments.length > 0) {
      assignmentInfo = approvedAssignments[0];
      assignedClassroomId = assignmentInfo.classroomId;
    }

    if (assignmentInfo && now < assignmentInfo.startTime) {
      return NextResponse.json(
        {
          ok: false,
          code: "ASSIGNMENT_NOT_STARTED",
          error: "Bài kiểm tra chưa đến thời gian mở đề.",
        },
        { status: 403 }
      );
    }

    // Chống bypass: nếu bất kỳ bài giao nào của đề thi này (trong lớp học sinh đã APPROVED) ẩn đáp án -> luôn ẩn
    const hidesAnswer =
      assignmentInfo?.showAnswerAfterSubmit === false ||
      approvedAssignments.some((a) => a.showAnswerAfterSubmit === false);
    showAnswerAfterSubmit = !hidesAnswer;
  } else {
    if (!assignmentInfo) {
      assignmentInfo = await prisma.classroomAssignment.findFirst({
        where: {
          examId: exam.id,
          classroom: { teacherId: auth.user.id },
        },
        select: {
          id: true,
          classroomId: true,
          maxAttempts: true,
          gradingMethod: true,
          startTime: true,
          dueDate: true,
          allowLateSubmission: true,
          showAnswerAfterSubmit: true,
          title: true,
        },
        orderBy: { createdAt: "desc" },
      });
      if (assignmentInfo) {
        assignedClassroomId = assignmentInfo.classroomId;
      }
    }
  }

  const [attemptsCount, latestSubmissionRaw] = await Promise.all([
    prisma.examSubmission.count({
      where: { examId: exam.id, userId: auth.user.id },
    }),
    prisma.examSubmission.findFirst({
      where: { examId: exam.id, userId: auth.user.id },
      orderBy: { submittedAt: "desc" },
    }),
  ]);

  const maxAttempts = assignmentInfo ? (assignmentInfo.maxAttempts ?? 1) : 0;
  const isOverdueLocked = Boolean(
    !isTeacherOrAdmin &&
      assignmentInfo &&
      assignmentInfo.allowLateSubmission === false &&
      now > assignmentInfo.dueDate
  );
  const canRetake =
    !isOverdueLocked && (!assignmentInfo || maxAttempts === 0 || attemptsCount < maxAttempts);
  const remainingAttempts =
    !assignmentInfo || maxAttempts === 0 ? null : Math.max(0, maxAttempts - attemptsCount);
  const hasSubmitted = attemptsCount > 0;
  const isRetakeMode = mode === "retake";

  // CRITICAL: Nếu mode === "retake" HOẶC attemptsCount === 0, STUDENT tuyệt đối không được xem đáp án
  const canViewAnswers =
    isTeacherOrAdmin || (!isRetakeMode && hasSubmitted && showAnswerAfterSubmit);

  // Parse optionsJson & statementsJson và ẩn đáp án khi canViewAnswers === false
  const parsedQuestions = exam.questions.map((q) => {
    let options = null;
    let statements = null;

    if (q.optionsJson) {
      try {
        options = JSON.parse(q.optionsJson);
      } catch (parseErr) {
        logStructuredEvent("warn", "student_exam_question_options_parse_failed", {
          questionId: q.id,
          error: parseErr instanceof Error ? parseErr.message : String(parseErr),
        });
      }
    }

    if (q.statementsJson) {
      try {
        const rawStatements: unknown = JSON.parse(q.statementsJson);
        if (Array.isArray(rawStatements)) {
          if (canViewAnswers) {
            statements = rawStatements;
          } else {
            statements = rawStatements.map((s) => {
              const item = s as { key?: unknown; text?: unknown };
              return {
                key: item.key,
                text: item.text,
              };
            });
          }
        }
      } catch (parseErr) {
        logStructuredEvent("warn", "student_exam_question_statements_parse_failed", {
          questionId: q.id,
          error: parseErr instanceof Error ? parseErr.message : String(parseErr),
        });
      }
    }

    if (canViewAnswers) {
      return {
        ...q,
        options,
        statements,
      };
    }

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
      shortAnswerTolerance: null,
      correctOption: null,
      shortAnswerValue: null,
      explanation: "",
      conservationMethod: null,
      commonMisconception: null,
      createdAt: q.createdAt,
    };
  });

  // Re-hydrate chế độ xem lại bài khi không ở chế độ retake và đã có bài nộp gần nhất
  let latestSubmission: Record<string, unknown> | null = null;
  if (!isRetakeMode && latestSubmissionRaw) {
    let parsedAnswers: {
      part1?: Record<string, string>;
      part2?: Record<string, Record<string, boolean>>;
      part3?: Record<string, string | number>;
    } = {};
    try {
      const rawAns = JSON.parse(latestSubmissionRaw.answersJson || "{}");
      if (rawAns && typeof rawAns === "object") {
        parsedAnswers = rawAns;
      }
    } catch (parseErr) {
      logStructuredEvent("warn", "student_exam_latest_submission_answers_parse_failed", {
        submissionId: latestSubmissionRaw.id,
        error: parseErr instanceof Error ? parseErr.message : String(parseErr),
      });
    }

    const rawGrading = gradeFullExam(exam.questions, parsedAnswers);
    const hydratedGrading = canViewAnswers
      ? rawGrading
      : sanitizeGradingResultForHiddenAnswers(rawGrading);

    latestSubmission = {
      id: latestSubmissionRaw.id,
      submittedAt: latestSubmissionRaw.submittedAt,
      timeSpentSeconds: latestSubmissionRaw.timeSpentSeconds,
      violationsCount: latestSubmissionRaw.violationsCount,
      integrityScore: latestSubmissionRaw.integrityScore,
      answers: {
        part1: parsedAnswers.part1 || {},
        part2: parsedAnswers.part2 || {},
        part3: Object.fromEntries(
          Object.entries(parsedAnswers.part3 || {}).map(([k, v]) => [k, v ?? ""])
        ),
      },
      gradingResult: hydratedGrading,
    };
  }

  return NextResponse.json({
    ok: true,
    exam: {
      id: exam.id,
      code: exam.code,
      title: exam.title,
      description: exam.description,
      grade: exam.grade,
      textbookSeries: exam.textbookSeries,
      durationMinutes: exam.durationMinutes,
      totalScore: exam.totalScore,
      isPublished: exam.isPublished,
      isAiGenerated: exam.isAiGenerated,
      createdById: exam.createdById,
      createdAt: exam.createdAt,
      assignedClassroomId,
      assignmentInfo,
      attemptsCount,
      maxAttempts,
      canRetake,
      remainingAttempts,
      canViewAnswers,
      showAnswerAfterSubmit,
      isOverdueLocked,
      latestSubmission,
      submissions:
        !isRetakeMode && latestSubmissionRaw
          ? [
              {
                id: latestSubmissionRaw.id,
                part1Score: latestSubmissionRaw.part1Score,
                part2Score: latestSubmissionRaw.part2Score,
                part3Score: latestSubmissionRaw.part3Score,
                totalScore: latestSubmissionRaw.totalScore,
                timeSpentSeconds: latestSubmissionRaw.timeSpentSeconds,
                violationsCount: latestSubmissionRaw.violationsCount,
                integrityScore: latestSubmissionRaw.integrityScore,
                submittedAt: latestSubmissionRaw.submittedAt,
              },
            ]
          : [],
      questions: parsedQuestions,
    },
  });
}
