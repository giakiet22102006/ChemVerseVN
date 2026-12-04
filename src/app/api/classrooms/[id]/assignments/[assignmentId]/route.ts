import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuthenticatedApi } from "@/lib/session-guard";
import { captureServerException, logStructuredEvent } from "@/lib/observability";
import { gradeFullExam } from "@/lib/exam-grading";
import {
  computeClassroomGradebookAndRankings,
  resolveClassroomByIdOrCode,
} from "@/lib/classroom-helpers";

export const dynamic = "force-dynamic";

/**
 * GET /api/classrooms/[id]/assignments/[assignmentId]
 * Xem chi tiết bài kiểm tra được giao trong lớp kèm danh sách câu hỏi để làm bài
 */
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string; assignmentId: string }> }
) {
  const auth = await requireAuthenticatedApi(req, ["TEACHER", "STUDENT", "ADMIN"]);
  if (!auth.ok) {
    return auth.response;
  }

  const { id, assignmentId } = await params;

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
      if (!membership || membership.status !== "APPROVED") {
        return NextResponse.json(
          { ok: false, error: "Bạn chưa là thành viên chính thức của lớp học này." },
          { status: 403 }
        );
      }
    }

    const assignment = await prisma.classroomAssignment.findFirst({
      where: {
        id: assignmentId,
        classroomId: classroom.id,
      },
      include: {
        exam: {
          include: {
            questions: {
              orderBy: [{ partNumber: "asc" }, { orderIndex: "asc" }],
            },
          },
        },
      },
    });

    if (!assignment) {
      return NextResponse.json(
        { ok: false, error: "Không tìm thấy bài kiểm tra được giao trong lớp này." },
        { status: 404 }
      );
    }

    const studentSubmission =
      auth.user.role === "STUDENT"
        ? await prisma.examSubmission.findFirst({
            where: { examId: assignment.examId, userId: auth.user.id },
          })
        : null;

    const canViewAnswers =
      auth.user.role === "ADMIN" ||
      (auth.user.role === "TEACHER" && classroom.teacherId === auth.user.id) ||
      (Boolean(studentSubmission) && assignment.showAnswerAfterSubmit);

    const sanitizedQuestions = assignment.exam.questions.map((q) => {
      let options = null;
      let statements = null;

      if (q.optionsJson) {
        try {
          options = JSON.parse(q.optionsJson);
        } catch (parseErr) {
          logStructuredEvent("warn", "assignment_question_options_parse_failed", {
            questionId: q.id,
            error: parseErr instanceof Error ? parseErr.message : String(parseErr),
          });
        }
      }

      if (q.statementsJson) {
        try {
          const rawStatements: unknown = JSON.parse(q.statementsJson);
          if (canViewAnswers) {
            statements = rawStatements;
          } else if (Array.isArray(rawStatements)) {
            statements = rawStatements.map((s) => {
              const item = s as { key?: unknown; text?: unknown };
              return {
                key: item.key,
                text: item.text,
              };
            });
          }
        } catch (parseErr) {
          logStructuredEvent("warn", "assignment_question_statements_parse_failed", {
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
      assignment: {
        id: assignment.id,
        classroomId: assignment.classroomId,
        examId: assignment.examId,
        title: assignment.title,
        instructions: assignment.instructions,
        startTime: assignment.startTime.toISOString(),
        dueDate: assignment.dueDate.toISOString(),
        allowLateSubmission: assignment.allowLateSubmission,
        showAnswerAfterSubmit: assignment.showAnswerAfterSubmit,
        createdAt: assignment.createdAt.toISOString(),
        exam: {
          ...assignment.exam,
          questions: sanitizedQuestions,
        },
      },
    });
  } catch (error: unknown) {
    const errMsg = error instanceof Error ? error.message : String(error);
    void captureServerException(error, {
      route: "GET /api/classrooms/[id]/assignments/[assignmentId]",
    });
    return NextResponse.json(
      { ok: false, error: "Không thể tải đề kiểm tra của lớp: " + errMsg },
      { status: 500 }
    );
  }
}

/**
 * POST /api/classrooms/[id]/assignments/[assignmentId]
 * Học sinh nộp bài kiểm tra được giao trong lớp, chấm điểm tự động và trả về thứ hạng mới trong lớp
 */
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string; assignmentId: string }> }
) {
  const auth = await requireAuthenticatedApi(req, ["STUDENT"]);
  if (!auth.ok) {
    return auth.response;
  }

  const { id, assignmentId } = await params;

  try {
    const classroom = await resolveClassroomByIdOrCode(id);
    if (!classroom) {
      return NextResponse.json(
        { ok: false, error: "Không tìm thấy lớp học." },
        { status: 404 }
      );
    }

    const membership = await prisma.classroomMember.findUnique({
      where: {
        classroomId_studentId: {
          classroomId: classroom.id,
          studentId: auth.user.id,
        },
      },
    });

    if (!membership || membership.status !== "APPROVED") {
      return NextResponse.json(
        { ok: false, error: "Bạn chưa là thành viên chính thức của lớp học này." },
        { status: 403 }
      );
    }

    const assignment = await prisma.classroomAssignment.findFirst({
      where: {
        id: assignmentId,
        classroomId: classroom.id,
      },
      include: {
        exam: {
          include: {
            questions: {
              orderBy: [{ partNumber: "asc" }, { orderIndex: "asc" }],
            },
          },
        },
      },
    });

    if (!assignment) {
      return NextResponse.json(
        { ok: false, error: "Không tìm thấy bài tập được giao." },
        { status: 404 }
      );
    }

    const now = new Date();
    if (now.getTime() < assignment.startTime.getTime()) {
      return NextResponse.json(
        {
          ok: false,
          code: "ASSIGNMENT_NOT_STARTED",
          error: "Bài kiểm tra chưa đến thời gian mở đề.",
        },
        { status: 403 }
      );
    }

    const isLate = now.getTime() > assignment.dueDate.getTime();
    if (isLate && !assignment.allowLateSubmission) {
      return NextResponse.json(
        {
          ok: false,
          code: "DEADLINE_PASSED",
          error: "Đã quá hạn nộp bài kiểm tra và giáo viên không cho phép nộp muộn.",
        },
        { status: 403 }
      );
    }

    const maxAttempts = assignment.maxAttempts ?? 1;
    if (maxAttempts > 0) {
      const existingAttempts = await prisma.examSubmission.count({
        where: { examId: assignment.exam.id, userId: auth.user.id },
      });
      if (existingAttempts >= maxAttempts) {
        return NextResponse.json(
          {
            ok: false,
            code: "MAX_ATTEMPTS_REACHED",
            error: `Bạn đã hết số lượt làm bài cho phép (${maxAttempts} lần).`,
          },
          { status: 403 }
        );
      }
    }

    const body = await req.json();
    const { answers = {}, timeSpentSeconds = 0 } = body;

    const gradingResult = gradeFullExam(assignment.exam.questions, answers);

    const submission = await prisma.examSubmission.create({
      data: {
        examId: assignment.exam.id,
        userId: auth.user.id,
        answersJson: JSON.stringify(answers),
        part1Score: gradingResult.part1Score,
        part2Score: gradingResult.part2Score,
        part3Score: gradingResult.part3Score,
        totalScore: gradingResult.totalScore,
        correctCountPart1: gradingResult.correctCountPart1,
        correctStatementsPart2: gradingResult.correctStatementsPart2,
        correctCountPart3: gradingResult.correctCountPart3,
        timeSpentSeconds: Number(timeSpentSeconds) || 0,
        misconceptionAnalysis: JSON.stringify({
          strengths: gradingResult.socraticAdvice.strengths,
          misconceptions: gradingResult.trapsDetected.map(
            (t) => `[Câu ${t.questionNumber}${t.subKey})]: ${t.trapExplanation}`
          ),
          trapsDetected: gradingResult.trapsDetected,
          radarScores: gradingResult.radarScores,
          actionItems: gradingResult.socraticAdvice.actionItems,
        }),
      },
    });

    const updatedGradebook = await computeClassroomGradebookAndRankings(classroom.id);
    const myRanking =
      updatedGradebook?.students.find((s) => s.studentId === auth.user.id) || null;

    return NextResponse.json({
      ok: true,
      submissionId: submission.id,
      isLate,
      showAnswerAfterSubmit: assignment.showAnswerAfterSubmit,
      gradingResult: assignment.showAnswerAfterSubmit
        ? gradingResult
        : {
            part1Score: gradingResult.part1Score,
            part2Score: gradingResult.part2Score,
            part3Score: gradingResult.part3Score,
            totalScore: gradingResult.totalScore,
            correctCountPart1: gradingResult.correctCountPart1,
            correctStatementsPart2: gradingResult.correctStatementsPart2,
            correctCountPart3: gradingResult.correctCountPart3,
          },
      myRanking,
      submittedAt: submission.submittedAt.toISOString(),
    });
  } catch (error: unknown) {
    const errMsg = error instanceof Error ? error.message : String(error);
    void captureServerException(error, {
      route: "POST /api/classrooms/[id]/assignments/[assignmentId]",
    });
    return NextResponse.json(
      { ok: false, error: "Lỗi khi nộp bài kiểm tra lớp học: " + errMsg },
      { status: 500 }
    );
  }
}
