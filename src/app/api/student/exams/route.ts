import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuthenticatedApi } from "@/lib/session-guard";
import { captureServerException } from "@/lib/observability";
import { scheduleBackgroundTask } from "@/lib/background";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const auth = await requireAuthenticatedApi(req, ["STUDENT", "TEACHER", "ADMIN"]);
  if (!auth.ok) {
    return auth.response;
  }

  try {
    const exams = await prisma.exam.findMany({
      where: { isPublished: true },
      select: {
        id: true,
        code: true,
        title: true,
        description: true,
        grade: true,
        textbookSeries: true,
        durationMinutes: true,
        totalScore: true,
        isPublished: true,
        isAiGenerated: true,
        createdById: true,
        createdAt: true,
        _count: { select: { questions: true } },
        submissions: {
          where: { userId: auth.user.id },
          select: {
            id: true,
            part1Score: true,
            part2Score: true,
            part3Score: true,
            totalScore: true,
            timeSpentSeconds: true,
            submittedAt: true,
          },
          orderBy: { submittedAt: "desc" },
          take: 3,
        },
      },
      orderBy: { createdAt: "asc" },
      take: 100,
    });

    return NextResponse.json({
      ok: true,
      exams,
    });
  } catch (error) {
    scheduleBackgroundTask(() =>
      captureServerException(error, { route: "GET /api/student/exams" })
    );
    return NextResponse.json(
      { ok: false, error: "Không thể tải danh sách đề thi." },
      { status: 500 }
    );
  }
}
