import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuthenticatedApi } from "@/lib/session-guard";
import { captureServerException, logStructuredEvent } from "@/lib/observability";
import {
  gradeFullExam,
  normalizeIntegrityScore,
  sanitizeGradingResultForHiddenAnswers,
  type FullGradingResult,
} from "@/lib/exam-grading";
import {
  computeCanViewExamAnswers,
  resolveStudentExamAccess,
  type ResolvedAssignmentInfo,
} from "@/lib/student-exam-access";

export const dynamic = "force-dynamic";

class MaxAttemptsReachedError extends Error {
  readonly maxAttempts: number;
  constructor(maxAttempts: number) {
    super(`MAX_ATTEMPTS_REACHED:${maxAttempts}`);
    this.maxAttempts = maxAttempts;
  }
}

export function reconcileProctoringMetrics(params: {
  clientViolationsCount: unknown;
  clientIntegrityScore: unknown;
  serverSessions: Array<{ violationsCount: number; integrityScore: number }>;
}): { violationsCount: number; integrityScore: number } {
  const clientViolations = Number.isFinite(Number(params.clientViolationsCount))
    ? Math.max(0, Math.round(Number(params.clientViolationsCount)))
    : 0;
  const clientIntegrity = normalizeIntegrityScore(params.clientIntegrityScore);

  let violationsCount = clientViolations;
  let integrityScore = clientIntegrity;

  for (const session of params.serverSessions) {
    if (Number.isFinite(session.violationsCount)) {
      violationsCount = Math.max(violationsCount, Math.max(0, Math.round(session.violationsCount)));
    }
    if (Number.isFinite(session.integrityScore)) {
      integrityScore = Math.min(integrityScore, normalizeIntegrityScore(session.integrityScore));
    }
  }

  return { violationsCount, integrityScore };
}

function buildSubmissionData(params: {
  examId: string;
  userId: string;
  answers: unknown;
  rawGradingResult: FullGradingResult;
  timeSpentSeconds: unknown;
  violationsCount: number;
  integrityScore: number;
  proctoringLog: unknown;
}) {
  const safeTimeSpent = Number.isFinite(Number(params.timeSpentSeconds))
    ? Math.max(0, Math.round(Number(params.timeSpentSeconds)))
    : 0;

  return {
    examId: params.examId,
    userId: params.userId,
    answersJson: JSON.stringify(params.answers || {}),
    part1Score: params.rawGradingResult.part1Score,
    part2Score: params.rawGradingResult.part2Score,
    part3Score: params.rawGradingResult.part3Score,
    totalScore: params.rawGradingResult.totalScore,
    correctCountPart1: params.rawGradingResult.correctCountPart1,
    correctStatementsPart2: params.rawGradingResult.correctStatementsPart2,
    correctCountPart3: params.rawGradingResult.correctCountPart3,
    timeSpentSeconds: safeTimeSpent,
    violationsCount: params.violationsCount,
    integrityScore: params.integrityScore,
    proctoringLogJson: params.proctoringLog ? JSON.stringify(params.proctoringLog) : null,
    misconceptionAnalysis: JSON.stringify({
      strengths: params.rawGradingResult.socraticAdvice.strengths,
      misconceptions: params.rawGradingResult.trapsDetected.map(
        (t) => `[Câu ${t.questionNumber}${t.subKey})]: ${t.trapExplanation}`
      ),
      trapsDetected: params.rawGradingResult.trapsDetected,
      radarScores: params.rawGradingResult.radarScores,
      actionItems: params.rawGradingResult.socraticAdvice.actionItems,
    }),
  };
}

function computePostSubmitMeta(params: {
  isTeacherOrAdmin: boolean;
  targetAssignment: ResolvedAssignmentInfo | null;
  newAttemptsCount: number;
  now: Date;
}) {
  const maxAttempts = params.targetAssignment ? (params.targetAssignment.maxAttempts ?? 1) : 0;
  const withinDueWindow =
    !params.targetAssignment ||
    params.targetAssignment.allowLateSubmission !== false ||
    params.now <= params.targetAssignment.dueDate;
  const canRetake =
    params.isTeacherOrAdmin ||
    (withinDueWindow && (maxAttempts === 0 || params.newAttemptsCount < maxAttempts));
  const remainingAttempts =
    !params.targetAssignment || maxAttempts === 0
      ? null
      : Math.max(0, maxAttempts - params.newAttemptsCount);

  return { maxAttempts, canRetake, remainingAttempts };
}

function extractSubmitContextParams(
  req: NextRequest,
  bodyClassroomId: unknown,
  bodyAssignmentId: unknown
): { classroomParam: string | null; assignmentIdParam: string | null } {
  const classroomParam =
    (typeof bodyClassroomId === "string" && bodyClassroomId.trim()) ||
    req.nextUrl.searchParams.get("classroomId")?.trim() ||
    req.nextUrl.searchParams.get("class")?.trim() ||
    null;
  const assignmentIdParam =
    (typeof bodyAssignmentId === "string" && bodyAssignmentId.trim()) ||
    req.nextUrl.searchParams.get("assignmentId")?.trim() ||
    null;
  return { classroomParam, assignmentIdParam };
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuthenticatedApi(req, ["STUDENT", "TEACHER", "ADMIN"]);
  if (!auth.ok) {
    return auth.response;
  }

  const { id } = await params;

  try {
    const body = await req.json();
    const {
      answers,
      timeSpentSeconds = 0,
      violationsCount = 0,
      integrityScore = 100,
      proctoringLog,
      classroomId: bodyClassroomId,
      assignmentId: bodyAssignmentId,
    } = body;

    const { classroomParam, assignmentIdParam } = extractSubmitContextParams(
      req,
      bodyClassroomId,
      bodyAssignmentId
    );

    const exam = await prisma.exam.findFirst({
      where: { OR: [{ id }, { code: id }] },
      include: {
        questions: {
          orderBy: [{ partNumber: "asc" }, { orderIndex: "asc" }],
        },
      },
    });

    if (!exam) {
      return NextResponse.json(
        { ok: false, error: "Không tìm thấy đề thi." },
        { status: 404 }
      );
    }

    const now = new Date();
    const access = await resolveStudentExamAccess({
      exam,
      user: auth.user,
      classroomParam,
      assignmentIdParam,
      now,
      enforceDueDate: true,
    });
    if (!access.ok) {
      return access.response;
    }

    const { assignmentInfo: targetAssignment, showAnswerAfterSubmit } = access;
    const isTeacherOrAdmin = auth.user.role === "TEACHER" || auth.user.role === "ADMIN";
    const examIdentifiers = Array.from(new Set([exam.id, exam.code, id]));

    // Chấm điểm chuẩn THPT 2025 với progressive scoring & AI Trap Detector
    const rawGradingResult = gradeFullExam(exam.questions, answers || {});

    // Đối chiếu server-side LiveProctorSession để chống học sinh tự giả mạo violationsCount/integrityScore
    const serverProctorSessions = await prisma.liveProctorSession.findMany({
      where: {
        examId: { in: examIdentifiers },
        studentId: auth.user.id,
      },
      select: {
        violationsCount: true,
        integrityScore: true,
      },
      orderBy: { updatedAt: "desc" },
      take: 5,
    });

    const reconciledProctoring = reconcileProctoringMetrics({
      clientViolationsCount: violationsCount,
      clientIntegrityScore: integrityScore,
      serverSessions: serverProctorSessions,
    });

    const submissionData = buildSubmissionData({
      examId: exam.id,
      userId: auth.user.id,
      answers,
      rawGradingResult,
      timeSpentSeconds,
      violationsCount: reconciledProctoring.violationsCount,
      integrityScore: reconciledProctoring.integrityScore,
      proctoringLog,
    });

    // P0-6: Khóa advisory theo (examId, userId) trong $transaction để triệt tiêu TOCTOU race trên maxAttempts
    const lockKey = `${exam.id}:${auth.user.id}`;
    const { submission, pastSubmissionsCount } = await prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${lockKey}))`;

      const existingCount = await tx.examSubmission.count({
        where: { examId: exam.id, userId: auth.user.id },
      });

      if (
        !isTeacherOrAdmin &&
        targetAssignment &&
        targetAssignment.maxAttempts > 0 &&
        existingCount >= targetAssignment.maxAttempts
      ) {
        throw new MaxAttemptsReachedError(targetAssignment.maxAttempts);
      }

      const created = await tx.examSubmission.create({ data: submissionData });
      return { submission: created, pastSubmissionsCount: existingCount };
    });

    // Cập nhật trạng thái phiên giám sát trực tiếp thành SUBMITTED & xóa lệnh cũ
    await prisma.liveProctorSession
      .updateMany({
        where: {
          examId: { in: examIdentifiers },
          studentId: auth.user.id,
        },
        data: {
          status: "SUBMITTED",
          cameraActive: false,
          teacherAction: null,
          teacherMessage: null,
        },
      })
      .catch((e) =>
        logStructuredEvent("error", "student_exam_submit_proctor_session_update_failed", {
          error: e instanceof Error ? e.message : String(e),
        })
      );

    const canViewAnswers = computeCanViewExamAnswers({
      role: auth.user.role,
      userId: auth.user.id,
      examCreatedById: exam.createdById,
      isRetakeMode: false,
      hasSubmitted: true,
      showAnswerAfterSubmit,
    });
    const responseGradingResult = canViewAnswers
      ? rawGradingResult
      : sanitizeGradingResultForHiddenAnswers(rawGradingResult);

    const newAttemptsCount = pastSubmissionsCount + 1;
    const { maxAttempts, canRetake, remainingAttempts } = computePostSubmitMeta({
      isTeacherOrAdmin,
      targetAssignment,
      newAttemptsCount,
      now,
    });

    return NextResponse.json({
      ok: true,
      submissionId: submission.id,
      gradingResult: responseGradingResult,
      submittedAt: submission.submittedAt,
      canViewAnswers,
      showAnswerAfterSubmit,
      attemptsCount: newAttemptsCount,
      maxAttempts,
      canRetake,
      remainingAttempts,
    });
  } catch (error) {
    if (error instanceof MaxAttemptsReachedError) {
      return NextResponse.json(
        {
          ok: false,
          code: "MAX_ATTEMPTS_REACHED",
          error: `Bạn đã sử dụng hết số lần làm bài cho phép (${error.maxAttempts} lần) của bài kiểm tra này.`,
        },
        { status: 403 }
      );
    }

    void captureServerException(error, { route: "POST /api/student/exams/[id]/submit" });
    return NextResponse.json(
      { ok: false, error: "Không thể xử lý bài nộp lúc này. Vui lòng thử lại sau." },
      { status: 500 }
    );
  }
}
