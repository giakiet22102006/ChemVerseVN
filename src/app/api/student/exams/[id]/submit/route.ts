import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuthenticatedApi } from "@/lib/session-guard";
import { captureServerException, logStructuredEvent } from "@/lib/observability";
import {
  gradeFullExam,
  normalizeIntegrityScore,
  sanitizeGradingResultForHiddenAnswers,
} from "@/lib/exam-grading";

export const dynamic = "force-dynamic";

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

    const classroomParam =
      (typeof bodyClassroomId === "string" && bodyClassroomId.trim()) ||
      req.nextUrl.searchParams.get("classroomId")?.trim() ||
      req.nextUrl.searchParams.get("class")?.trim() ||
      null;
    const assignmentIdParam =
      (typeof bodyAssignmentId === "string" && bodyAssignmentId.trim()) ||
      req.nextUrl.searchParams.get("assignmentId")?.trim() ||
      null;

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
        { ok: false, error: "Không tìm thấy đề thi." },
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
        select: { id: true },
      });
      if (!classroom) {
        return NextResponse.json(
          { ok: false, error: "Không tìm thấy lớp học." },
          { status: 404 }
        );
      }
      resolvedClassroomId = classroom.id;
    }

    let targetAssignment: {
      id: string;
      classroomId: string;
      maxAttempts: number;
      startTime: Date;
      dueDate: Date;
      allowLateSubmission: boolean;
      showAnswerAfterSubmit: boolean;
    } | null = null;

    if (assignmentIdParam) {
      targetAssignment = await prisma.classroomAssignment.findFirst({
        where: {
          id: assignmentIdParam,
          examId: exam.id,
          ...(resolvedClassroomId ? { classroomId: resolvedClassroomId } : {}),
        },
        select: {
          id: true,
          classroomId: true,
          maxAttempts: true,
          startTime: true,
          dueDate: true,
          allowLateSubmission: true,
          showAnswerAfterSubmit: true,
        },
      });
      if (!targetAssignment) {
        return NextResponse.json(
          { ok: false, error: "Không tìm thấy bài kiểm tra được giao trong lớp học." },
          { status: 404 }
        );
      }
      resolvedClassroomId = targetAssignment.classroomId;
    } else if (resolvedClassroomId) {
      targetAssignment = await prisma.classroomAssignment.findFirst({
        where: {
          classroomId: resolvedClassroomId,
          examId: exam.id,
        },
        select: {
          id: true,
          classroomId: true,
          maxAttempts: true,
          startTime: true,
          dueDate: true,
          allowLateSubmission: true,
          showAnswerAfterSubmit: true,
        },
        orderBy: { createdAt: "desc" },
      });
    }

    let showAnswerAfterSubmit = true;
    let pastSubmissionsCount = 0;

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
              error: "Bạn chưa được duyệt tham gia lớp học này để nộp bài.",
            },
            { status: 403 }
          );
        }
      }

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
          startTime: true,
          dueDate: true,
          allowLateSubmission: true,
          showAnswerAfterSubmit: true,
        },
        orderBy: { createdAt: "desc" },
      });

      if (!exam.isPublished && approvedAssignments.length === 0) {
        return NextResponse.json(
          { ok: false, error: "Đề thi chưa được xuất bản hoặc bạn chưa được giao đề này." },
          { status: 403 }
        );
      }

      if (!targetAssignment && approvedAssignments.length > 0) {
        targetAssignment = approvedAssignments[0];
      }

      if (targetAssignment) {
        if (now < targetAssignment.startTime) {
          return NextResponse.json(
            {
              ok: false,
              code: "ASSIGNMENT_NOT_STARTED",
              error: "Bài kiểm tra chưa đến thời gian mở đề.",
            },
            { status: 403 }
          );
        }

        if (targetAssignment.allowLateSubmission === false && now > targetAssignment.dueDate) {
          return NextResponse.json(
            {
              ok: false,
              code: "ASSIGNMENT_OVERDUE",
              error: "Bài kiểm tra đã quá hạn nộp và không cho phép nộp muộn.",
            },
            { status: 403 }
          );
        }

        pastSubmissionsCount = await prisma.examSubmission.count({
          where: {
            examId: exam.id,
            userId: auth.user.id,
          },
        });

        if (targetAssignment.maxAttempts > 0 && pastSubmissionsCount >= targetAssignment.maxAttempts) {
          return NextResponse.json(
            {
              ok: false,
              code: "MAX_ATTEMPTS_REACHED",
              error: `Bạn đã sử dụng hết số lần làm bài cho phép (${targetAssignment.maxAttempts} lần) của bài kiểm tra này.`,
            },
            { status: 403 }
          );
        }
      } else {
        pastSubmissionsCount = await prisma.examSubmission.count({
          where: {
            examId: exam.id,
            userId: auth.user.id,
          },
        });
      }

      const hidesAnswer =
        targetAssignment?.showAnswerAfterSubmit === false ||
        approvedAssignments.some((a) => a.showAnswerAfterSubmit === false);
      showAnswerAfterSubmit = !hidesAnswer;
    } else {
      pastSubmissionsCount = await prisma.examSubmission.count({
        where: {
          examId: exam.id,
          userId: auth.user.id,
        },
      });
    }

    // Chấm điểm chuẩn THPT 2025 với progressive scoring & AI Trap Detector
    const rawGradingResult = gradeFullExam(exam.questions, answers || {});

    const safeTimeSpent = Number.isFinite(Number(timeSpentSeconds))
      ? Math.max(0, Math.round(Number(timeSpentSeconds)))
      : 0;
    const safeViolations = Number.isFinite(Number(violationsCount))
      ? Math.max(0, Math.round(Number(violationsCount)))
      : 0;
    const safeIntegrityScore = normalizeIntegrityScore(integrityScore);

    // Lưu kết quả đầy đủ vào cơ sở dữ liệu (phục vụ thống kê giáo viên)
    const submission = await prisma.examSubmission.create({
      data: {
        examId: exam.id,
        userId: auth.user.id,
        answersJson: JSON.stringify(answers || {}),
        part1Score: rawGradingResult.part1Score,
        part2Score: rawGradingResult.part2Score,
        part3Score: rawGradingResult.part3Score,
        totalScore: rawGradingResult.totalScore,
        correctCountPart1: rawGradingResult.correctCountPart1,
        correctStatementsPart2: rawGradingResult.correctStatementsPart2,
        correctCountPart3: rawGradingResult.correctCountPart3,
        timeSpentSeconds: safeTimeSpent,
        violationsCount: safeViolations,
        integrityScore: safeIntegrityScore,
        proctoringLogJson: proctoringLog ? JSON.stringify(proctoringLog) : null,
        misconceptionAnalysis: JSON.stringify({
          strengths: rawGradingResult.socraticAdvice.strengths,
          misconceptions: rawGradingResult.trapsDetected.map(
            (t) => `[Câu ${t.questionNumber}${t.subKey})]: ${t.trapExplanation}`
          ),
          trapsDetected: rawGradingResult.trapsDetected,
          radarScores: rawGradingResult.radarScores,
          actionItems: rawGradingResult.socraticAdvice.actionItems,
        }),
      },
    });

    // Cập nhật trạng thái phiên giám sát trực tiếp thành SUBMITTED & xóa lệnh cũ
    await prisma.liveProctorSession
      .updateMany({
        where: {
          examId: { in: Array.from(new Set([exam.id, exam.code, id])) },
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

    const canViewAnswers = isTeacherOrAdmin || showAnswerAfterSubmit;
    const responseGradingResult = canViewAnswers
      ? rawGradingResult
      : sanitizeGradingResultForHiddenAnswers(rawGradingResult);

    const newAttemptsCount = pastSubmissionsCount + 1;
    const maxAttempts = targetAssignment ? (targetAssignment.maxAttempts ?? 1) : 0;
    const canRetake =
      isTeacherOrAdmin ||
      ((!targetAssignment ||
        targetAssignment.allowLateSubmission !== false ||
        now <= targetAssignment.dueDate) &&
        (maxAttempts === 0 || newAttemptsCount < maxAttempts));
    const remainingAttempts =
      !targetAssignment || maxAttempts === 0
        ? null
        : Math.max(0, maxAttempts - newAttemptsCount);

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
    void captureServerException(error, { route: "POST /api/student/exams/[id]/submit" });
    return NextResponse.json(
      { ok: false, error: "Lỗi xử lý bài nộp: " + (error as Error).message },
      { status: 500 }
    );
  }
}
