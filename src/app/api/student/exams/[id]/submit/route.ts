import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuthenticatedApi } from "@/lib/session-guard";
import { gradeFullExam } from "@/lib/exam-grading";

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
    } = body;

    const exam = await prisma.exam.findFirst({
      where: {
        OR: [{ id }, { code: id }],
        isPublished: true,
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

    // Kiểm tra giới hạn số lần làm bài nếu đề thi được giao cho lớp học của học sinh
    const assignment = await prisma.classroomAssignment.findFirst({
      where: {
        examId: exam.id,
        classroom: {
          members: {
            some: { studentId: auth.user.id },
          },
        },
      },
      select: { maxAttempts: true },
    });

    if (assignment && assignment.maxAttempts > 0) {
      const pastSubmissionsCount = await prisma.examSubmission.count({
        where: {
          examId: exam.id,
          userId: auth.user.id,
        },
      });

      if (pastSubmissionsCount >= assignment.maxAttempts) {
        return NextResponse.json(
          {
            ok: false,
            error: `Bạn đã sử dụng hết số lần làm bài cho phép (${assignment.maxAttempts} lần) của bài kiểm tra này.`,
          },
          { status: 400 }
        );
      }
    }

    // Chấm điểm chuẩn THPT 2025 với progressive scoring & AI Trap Detector
    const gradingResult = gradeFullExam(exam.questions, answers || {});

    // Lưu kết quả vào cơ sở dữ liệu
    const submission = await prisma.examSubmission.create({
      data: {
        examId: exam.id,
        userId: auth.user.id,
        answersJson: JSON.stringify(answers || {}),
        part1Score: gradingResult.part1Score,
        part2Score: gradingResult.part2Score,
        part3Score: gradingResult.part3Score,
        totalScore: gradingResult.totalScore,
        correctCountPart1: gradingResult.correctCountPart1,
        correctStatementsPart2: gradingResult.correctStatementsPart2,
        correctCountPart3: gradingResult.correctCountPart3,
        timeSpentSeconds: Number(timeSpentSeconds) || 0,
        violationsCount: Number(violationsCount) || 0,
        integrityScore: Number(integrityScore) || 100,
        proctoringLogJson: proctoringLog ? JSON.stringify(proctoringLog) : null,
        misconceptionAnalysis: JSON.stringify({
          strengths: gradingResult.socraticAdvice.strengths,
          misconceptions: gradingResult.trapsDetected.map(
            (t) =>
              `[Câu ${t.questionNumber}${t.subKey})]: ${t.trapExplanation}`
          ),
          trapsDetected: gradingResult.trapsDetected,
          radarScores: gradingResult.radarScores,
          actionItems: gradingResult.socraticAdvice.actionItems,
        }),
      },
    });

    // Cập nhật trạng thái phiên giám sát trực tiếp thành SUBMITTED khi đã nộp bài thành công
    await prisma.liveProctorSession
      .updateMany({
        where: {
          examId: id,
          studentId: auth.user.id,
        },
        data: {
          status: "SUBMITTED",
          cameraActive: false,
        },
      })
      .catch((e) => console.error("Lỗi cập nhật LiveProctorSession khi nộp bài:", e));

    return NextResponse.json({
      ok: true,
      submissionId: submission.id,
      gradingResult,
      submittedAt: submission.submittedAt,
    });
  } catch (error) {
    console.error("Lỗi nộp bài thi:", error);
    return NextResponse.json(
      { ok: false, error: "Lỗi xử lý bài nộp: " + (error as Error).message },
      { status: 500 }
    );
  }
}
