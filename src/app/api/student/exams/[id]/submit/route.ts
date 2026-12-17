import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuthenticatedApi } from "@/lib/session-guard";
import { captureServerException, logStructuredEvent } from "@/lib/observability";
import { scheduleBackgroundTask } from "@/lib/background";
import { serializeBoundedJson } from "@/lib/payload-bounds";
import { deleteProctorSnapshots } from "@/lib/proctor-storage";
import { calculateExamSubmitXp } from "@/lib/gamification";
import { awardStudentXp } from "@/lib/gamification-server";
import {
  gradeFullExam,
  sanitizeGradingResultForHiddenAnswers,
  type FullGradingResult,
} from "@/lib/exam-grading";
import {
  buildExamSubmissionScopeWhere,
  computeCanViewExamAnswers,
  computeServerAttemptTiming,
  EXAM_SUBMIT_GRACE_SECONDS,
  reconcileProctoringMetrics,
  resolveStudentExamAccess,
  type ResolvedAssignmentInfo,
} from "@/lib/student-exam-access";

export const dynamic = "force-dynamic";

const MAX_ANSWERS_JSON_BYTES = 65_536;
const MAX_PROCTORING_LOG_JSON_BYTES = 32_768;

class MaxAttemptsReachedError extends Error {
  readonly maxAttempts: number;
  constructor(maxAttempts: number) {
    super(`MAX_ATTEMPTS_REACHED:${maxAttempts}`);
    this.maxAttempts = maxAttempts;
  }
}

class AttemptExpiredError extends Error {
  constructor() {
    super("EXAM_ATTEMPT_EXPIRED");
  }
}

class AttemptAlreadySubmittedError extends Error {
  constructor() {
    super("EXAM_ATTEMPT_ALREADY_SUBMITTED");
  }
}

function buildSubmissionData(params: {
  examId: string;
  userId: string;
  classroomId: string | null;
  assignmentId: string | null;
  startedAt: Date;
  answersJson: string;
  rawGradingResult: FullGradingResult;
  timeSpentSeconds: number;
  violationsCount: number;
  integrityScore: number;
  proctoringLogJson: string | null;
}) {
  const safeTimeSpent = Number.isFinite(params.timeSpentSeconds)
    ? Math.max(0, Math.round(params.timeSpentSeconds))
    : 0;

  return {
    examId: params.examId,
    userId: params.userId,
    classroomId: params.classroomId,
    assignmentId: params.assignmentId,
    startedAt: params.startedAt,
    answersJson: params.answersJson,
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
    proctoringLogJson: params.proctoringLogJson,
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
      violationsCount = 0,
      integrityScore = 100,
      proctoringLog,
      classroomId: bodyClassroomId,
      assignmentId: bodyAssignmentId,
      attemptId: bodyAttemptId,
    } = body;

    const boundedAnswers = serializeBoundedJson(answers || {}, MAX_ANSWERS_JSON_BYTES);
    if (!boundedAnswers.ok) {
      return NextResponse.json(
        {
          ok: false,
          code: "PAYLOAD_TOO_LARGE",
          error: "Dữ liệu bài làm vượt quá giới hạn dung lượng cho phép (64KB).",
        },
        { status: 413 }
      );
    }

    let boundedProctoringLogJson: string | null = null;
    if (proctoringLog !== undefined && proctoringLog !== null) {
      const boundedLog = serializeBoundedJson(proctoringLog, MAX_PROCTORING_LOG_JSON_BYTES);
      if (!boundedLog.ok) {
        return NextResponse.json(
          {
            ok: false,
            code: "PAYLOAD_TOO_LARGE",
            error: "Nhật ký giám sát vượt quá giới hạn dung lượng cho phép (32KB).",
          },
          { status: 413 }
        );
      }
      boundedProctoringLogJson = boundedLog.json;
    }

    const attemptIdParam =
      typeof bodyAttemptId === "string" && bodyAttemptId.trim() ? bodyAttemptId.trim() : null;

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

    const {
      assignedClassroomId,
      assignmentInfo: targetAssignment,
      showAnswerAfterSubmit,
    } = access;
    const isTeacherOrAdmin = auth.user.role === "TEACHER" || auth.user.role === "ADMIN";
    const examIdentifiers = Array.from(new Set([exam.id, exam.code, id]));
    const scopedAssignmentId = targetAssignment?.id ?? null;

    // Chấm điểm chuẩn THPT 2025 với progressive scoring & AI Trap Detector
    const rawGradingResult = gradeFullExam(exam.questions, answers || {});

    // Đối chiếu server-side LiveProctorSession để chống học sinh tự giả mạo violationsCount/integrityScore
    const serverProctorSessions = await prisma.liveProctorSession.findMany({
      where: {
        examId: { in: examIdentifiers },
        studentId: auth.user.id,
        ...(assignedClassroomId ? { classroomId: assignedClassroomId } : {}),
        ...(scopedAssignmentId ? { assignmentId: scopedAssignmentId } : {}),
      },
      select: {
        violationsCount: true,
        integrityScore: true,
        status: true,
        teacherAction: true,
        createdAt: true,
        updatedAt: true,
      },
      orderBy: { updatedAt: "desc" },
      take: 5,
    });

    const reconciledProctoring = reconcileProctoringMetrics({
      clientViolationsCount: violationsCount,
      clientIntegrityScore: integrityScore,
      serverSessions: serverProctorSessions,
    });

    const submissionScopeWhere = buildExamSubmissionScopeWhere({
      examId: exam.id,
      userId: auth.user.id,
      assignmentId: scopedAssignmentId,
    });

    // P0-6 + P1-1: Khóa advisory theo (examId, assignmentId|practice, userId) trong $transaction
    const lockKey = `${exam.id}:${scopedAssignmentId ?? "practice"}:${auth.user.id}`;
    const maxAllowedDurationSeconds = (exam.durationMinutes || 50) * 60 + EXAM_SUBMIT_GRACE_SECONDS;

    const {
      submission,
      pastSubmissionsCount,
      attemptStartedAt,
      hadActiveAttempt,
      isAttemptDisqualified,
    } = await prisma.$transaction(
      async (tx) => {
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${lockKey}))`;

        const existingCount = await tx.examSubmission.count({
          where: submissionScopeWhere,
        });

        if (
          !isTeacherOrAdmin &&
          targetAssignment &&
          targetAssignment.maxAttempts > 0 &&
          existingCount >= targetAssignment.maxAttempts
        ) {
          throw new MaxAttemptsReachedError(targetAssignment.maxAttempts);
        }

        const activeAttempt = attemptIdParam
          ? await tx.examAttempt.findFirst({
              where: {
                id: attemptIdParam,
                userId: auth.user.id,
                examId: exam.id,
                assignmentId: scopedAssignmentId,
              },
            })
          : await tx.examAttempt.findFirst({
              where: {
                userId: auth.user.id,
                examId: exam.id,
                assignmentId: scopedAssignmentId,
                status: "IN_PROGRESS",
              },
              orderBy: { startedAt: "desc" },
            });

        let serverTimeSpentSeconds = 0;
        let startedAt = now;

        if (activeAttempt) {
          if (activeAttempt.status === "SUBMITTED") {
            throw new AttemptAlreadySubmittedError();
          }

          const timing = computeServerAttemptTiming({
            startedAt: activeAttempt.startedAt,
            expiresAt: activeAttempt.expiresAt,
            now,
            graceSeconds: EXAM_SUBMIT_GRACE_SECONDS,
          });

          if (!isTeacherOrAdmin && timing.isBeyondGrace) {
            await tx.examAttempt.update({
              where: { id: activeAttempt.id },
              data: { status: "EXPIRED" },
            });
            throw new AttemptExpiredError();
          }

          startedAt = activeAttempt.startedAt;
          serverTimeSpentSeconds = Math.min(timing.elapsedSeconds, maxAllowedDurationSeconds);
        }

        const submissionData = buildSubmissionData({
          examId: exam.id,
          userId: auth.user.id,
          classroomId: assignedClassroomId,
          assignmentId: scopedAssignmentId,
          startedAt,
          answersJson: boundedAnswers.json,
          rawGradingResult,
          timeSpentSeconds: serverTimeSpentSeconds,
          violationsCount: reconciledProctoring.violationsCount,
          integrityScore: reconciledProctoring.integrityScore,
          proctoringLogJson: boundedProctoringLogJson,
        });

        const created = await tx.examSubmission.create({ data: submissionData });

        if (activeAttempt) {
          await tx.examAttempt.update({
            where: { id: activeAttempt.id },
            data: {
              status: "SUBMITTED",
              submittedAt: now,
              submissionId: created.id,
            },
          });
        }

        return {
          submission: created,
          pastSubmissionsCount: existingCount,
          attemptStartedAt: startedAt,
          hadActiveAttempt: Boolean(activeAttempt),
          isAttemptDisqualified: activeAttempt?.status === "DISQUALIFIED",
        };
      }
    );

    // Cập nhật trạng thái phiên giám sát trực tiếp thành SUBMITTED (không ghi đè DISQUALIFIED)
    // đồng thời thu hồi & xóa ảnh snapshot Blob ngay lập tức
    const proctorScopeWhere = {
      examId: { in: examIdentifiers },
      studentId: auth.user.id,
      ...(assignedClassroomId ? { classroomId: assignedClassroomId } : {}),
      ...(scopedAssignmentId ? { assignmentId: scopedAssignmentId } : {}),
      status: { notIn: ["SUBMITTED", "DISQUALIFIED"] },
      createdAt: { gte: new Date(attemptStartedAt.getTime() - 60_000) },
    };

    try {
      const activeProctorRows = await prisma.liveProctorSession.findMany({
        where: proctorScopeWhere,
        select: { id: true, latestSnapshot: true },
      });

      if (activeProctorRows.length > 0) {
        const snapshotUrls = activeProctorRows
          .map((row) => row.latestSnapshot)
          .filter((u): u is string => typeof u === "string" && u.length > 0);

        await prisma.liveProctorSession.updateMany({
          where: {
            id: { in: activeProctorRows.map((row) => row.id) },
            status: { notIn: ["SUBMITTED", "DISQUALIFIED"] },
          },
          data: {
            status: "SUBMITTED",
            cameraActive: false,
            latestSnapshot: null,
            teacherAction: null,
            teacherMessage: null,
          },
        });

        if (snapshotUrls.length > 0) {
          scheduleBackgroundTask(() => deleteProctorSnapshots(snapshotUrls));
        }
      }
    } catch (e) {
      logStructuredEvent("error", "student_exam_submit_proctor_session_update_failed", {
        error: e instanceof Error ? e.message : String(e),
      });
    }

    const currentWindowStartMs = attemptStartedAt.getTime() - 60_000;
    const hasDisqualifiedSession = hadActiveAttempt
      ? serverProctorSessions.some(
          (s) =>
            (s.status === "DISQUALIFIED" || s.teacherAction === "FORCE_SUBMIT") &&
            (s.updatedAt.getTime() >= currentWindowStartMs ||
              s.createdAt.getTime() >= currentWindowStartMs)
        )
      : Boolean(
          serverProctorSessions[0] &&
            (serverProctorSessions[0].status === "DISQUALIFIED" ||
              serverProctorSessions[0].teacherAction === "FORCE_SUBMIT")
        );
    const isDisqualified = isAttemptDisqualified || hasDisqualifiedSession;

    let xpAwarded = 0;
    if (!isDisqualified) {
      try {
        const xpResult = await awardStudentXp({
          userId: auth.user.id,
          sourceType: "EXAM_SUBMIT",
          sourceKey: `exam:${submission.id}`,
          amount: calculateExamSubmitXp(rawGradingResult.totalScore),
          metadata: {
            examId: exam.id,
            submissionId: submission.id,
            totalScore: rawGradingResult.totalScore,
          },
          now,
        });
        xpAwarded = xpResult.awarded;
      } catch (xpError) {
        logStructuredEvent("error", "student_exam_submit_xp_award_failed", {
          submissionId: submission.id,
          error: xpError instanceof Error ? xpError.message : String(xpError),
        });
      }
    }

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
      xpAwarded,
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

    if (error instanceof AttemptExpiredError) {
      return NextResponse.json(
        {
          ok: false,
          code: "EXAM_ATTEMPT_EXPIRED",
          error: "Thời gian làm bài thi đã hết quá thời hạn ân hạn nộp bài.",
        },
        { status: 403 }
      );
    }

    if (error instanceof AttemptAlreadySubmittedError) {
      return NextResponse.json(
        {
          ok: false,
          code: "EXAM_ATTEMPT_ALREADY_SUBMITTED",
          error: "Lượt làm bài này đã được nộp trước đó.",
        },
        { status: 409 }
      );
    }

    scheduleBackgroundTask(() =>
      captureServerException(error, { route: "POST /api/student/exams/[id]/submit" })
    );
    return NextResponse.json(
      { ok: false, error: "Không thể xử lý bài nộp lúc này. Vui lòng thử lại sau." },
      { status: 500 }
    );
  }
}
