import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuthenticatedApi } from "@/lib/session-guard";
import { gradeFullExam } from "@/lib/exam-grading";

export const dynamic = "force-dynamic";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuthenticatedApi(req, ["STUDENT"]);
  if (!auth.ok) {
    return auth.response;
  }

  const { id } = await params;

  try {
    const body = await req.json();
    const { answers, timeSpentSeconds = 0 } = body;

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
