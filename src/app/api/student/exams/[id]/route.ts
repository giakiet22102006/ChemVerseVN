import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuthenticatedApi } from "@/lib/session-guard";
import { captureServerException, logStructuredEvent } from "@/lib/observability";
import { scheduleBackgroundTask } from "@/lib/background";
import {
  gradeFullExam,
  sanitizeGradingResultForHiddenAnswers,
  type QuestionGradingInput,
} from "@/lib/exam-grading";
import {
  buildExamSubmissionScopeWhere,
  computeCanViewExamAnswers,
  getOrCreateExamAttempt,
  resolveStudentExamAccess,
} from "@/lib/student-exam-access";

export const dynamic = "force-dynamic";

interface RawExamQuestion extends QuestionGradingInput {
  examId: string | null;
  topicId: string | null;
  optionsJson: string | null;
  createdAt: Date;
}

function parseJsonSafe(raw: string | null, event: string, questionId: string): unknown {
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch (parseErr) {
    logStructuredEvent("warn", event, {
      questionId,
      error: parseErr instanceof Error ? parseErr.message : String(parseErr),
    });
    return null;
  }
}

function formatExamQuestionsForViewer(
  questions: RawExamQuestion[],
  canViewAnswers: boolean
) {
  return questions.map((q) => {
    const options = parseJsonSafe(
      q.optionsJson,
      "student_exam_question_options_parse_failed",
      q.id
    );
    const rawStatements = parseJsonSafe(
      q.statementsJson ?? null,
      "student_exam_question_statements_parse_failed",
      q.id
    );

    let statements: unknown = null;
    if (Array.isArray(rawStatements)) {
      statements = canViewAnswers
        ? rawStatements
        : rawStatements.map((s) => {
            const item = s as { key?: unknown; text?: unknown };
            return { key: item.key, text: item.text };
          });
    }

    if (canViewAnswers) {
      return { ...q, options, statements };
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
}

function hydrateLatestSubmission(
  questions: RawExamQuestion[],
  latestSubmissionRaw: {
    id: string;
    answersJson: string;
    submittedAt: Date;
    timeSpentSeconds: number;
    violationsCount: number;
    integrityScore: number;
  },
  canViewAnswers: boolean
) {
  let parsedAnswers: {
    part1?: Record<string, string>;
    part2?: Record<string, Record<string, boolean>>;
    part3?: Record<string, string | number>;
  } = {};

  try {
    const rawAns: unknown = JSON.parse(latestSubmissionRaw.answersJson || "{}");
    if (rawAns && typeof rawAns === "object") {
      parsedAnswers = rawAns as typeof parsedAnswers;
    }
  } catch (parseErr) {
    logStructuredEvent("warn", "student_exam_latest_submission_answers_parse_failed", {
      submissionId: latestSubmissionRaw.id,
      error: parseErr instanceof Error ? parseErr.message : String(parseErr),
    });
  }

  const rawGrading = gradeFullExam(questions, parsedAnswers);
  const hydratedGrading = canViewAnswers
    ? rawGrading
    : sanitizeGradingResultForHiddenAnswers(rawGrading);

  return {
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

function computeAttemptMeta(params: {
  role: string;
  assignmentInfo: {
    maxAttempts: number;
    allowLateSubmission: boolean;
    dueDate: Date;
  } | null;
  attemptsCount: number;
  now: Date;
}) {
  const { role, assignmentInfo, attemptsCount, now } = params;
  const isTeacherOrAdmin = role === "TEACHER" || role === "ADMIN";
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

  return { maxAttempts, isOverdueLocked, canRetake, remainingAttempts };
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuthenticatedApi(req, ["STUDENT", "TEACHER", "ADMIN"]);
  if (!auth.ok) {
    return auth.response;
  }

  try {
    const { id } = await params;
    const mode = req.nextUrl.searchParams.get("mode")?.trim() || null;
    const classroomParam =
      req.nextUrl.searchParams.get("classroomId")?.trim() ||
      req.nextUrl.searchParams.get("class")?.trim() ||
      null;
    const assignmentIdParam = req.nextUrl.searchParams.get("assignmentId")?.trim() || null;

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
        { ok: false, error: "Không tìm thấy đề thi hoặc đề thi chưa được xuất bản." },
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
      enforceDueDate: false,
    });
    if (!access.ok) {
      return access.response;
    }

    const { assignedClassroomId, assignmentInfo, showAnswerAfterSubmit } = access;
    const scopedAssignmentId = assignmentInfo?.id ?? null;
    const submissionScopeWhere = buildExamSubmissionScopeWhere({
      examId: exam.id,
      userId: auth.user.id,
      assignmentId: scopedAssignmentId,
    });

    const [attemptsCount, latestSubmissionRaw] = await Promise.all([
      prisma.examSubmission.count({
        where: submissionScopeWhere,
      }),
      prisma.examSubmission.findFirst({
        where: submissionScopeWhere,
        orderBy: { submittedAt: "desc" },
      }),
    ]);

    const { maxAttempts, isOverdueLocked, canRetake, remainingAttempts } = computeAttemptMeta({
      role: auth.user.role,
      assignmentInfo,
      attemptsCount,
      now,
    });
    const isRetakeMode = mode === "retake";

    const isTakingExam =
      !isOverdueLocked &&
      ((!latestSubmissionRaw && (maxAttempts === 0 || attemptsCount < maxAttempts)) ||
        (isRetakeMode && canRetake));

    const attempt = isTakingExam
      ? await getOrCreateExamAttempt({
          examId: exam.id,
          userId: auth.user.id,
          classroomId: assignedClassroomId,
          assignmentId: scopedAssignmentId,
          durationMinutes: exam.durationMinutes,
          now,
        })
      : null;

    const canViewAnswers = computeCanViewExamAnswers({
      role: auth.user.role,
      userId: auth.user.id,
      examCreatedById: exam.createdById,
      isRetakeMode,
      hasSubmitted: attemptsCount > 0,
      showAnswerAfterSubmit,
    });

    const parsedQuestions = formatExamQuestionsForViewer(exam.questions, canViewAnswers);
    const latestSubmission =
      !isRetakeMode && latestSubmissionRaw
        ? hydrateLatestSubmission(exam.questions, latestSubmissionRaw, canViewAnswers)
        : null;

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
        attempt,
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
  } catch (error) {
    scheduleBackgroundTask(() =>
      captureServerException(error, { route: "GET /api/student/exams/[id]" })
    );
    return NextResponse.json(
      { ok: false, error: "Không thể tải nội dung đề thi. Vui lòng thử lại sau." },
      { status: 500 }
    );
  }
}
