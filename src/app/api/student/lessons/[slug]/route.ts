import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuthenticatedApi } from "@/lib/session-guard";
import { captureServerException } from "@/lib/observability";

export const dynamic = "force-dynamic";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  const auth = await requireAuthenticatedApi(req, ["STUDENT", "TEACHER", "ADMIN"]);
  if (!auth.ok) {
    return auth.response;
  }

  const { slug } = await params;

  try {
    const lesson = await prisma.lesson.findUnique({
      where: { slug },
      include: {
        topic: {
          include: {
            lessons: {
              orderBy: { orderIndex: "asc" },
              select: {
                id: true,
                title: true,
                slug: true,
                orderIndex: true,
              },
            },
            questions: {
              where: {
                type: "MULTIPLE_CHOICE",
                OR: [
                  { examId: null },
                  {
                    exam: {
                      isPublished: true,
                      classroomAssignments: {
                        none: { showAnswerAfterSubmit: false },
                      },
                    },
                  },
                ],
              },
              take: 5,
              select: {
                id: true,
                type: true,
                stem: true,
                optionsJson: true,
                correctOption: true,
                statementsJson: true,
                explanation: true,
                conservationMethod: true,
                commonMisconception: true,
              },
            },
          },
        },
      },
    });

    if (!lesson) {
      return NextResponse.json(
        { ok: false, error: "Không tìm thấy bài học tương ứng." },
        { status: 404 }
      );
    }

    const progress = await prisma.lessonProgress.findUnique({
      where: {
        userId_lessonId: {
          userId: auth.user.id,
          lessonId: lesson.id,
        },
      },
      select: { id: true },
    });

    return NextResponse.json({
      ok: true,
      lesson,
      isCompleted: Boolean(progress),
    });
  } catch (error: unknown) {
    void captureServerException(error, { route: "GET /api/student/lessons/[slug]" });
    return NextResponse.json(
      { ok: false, error: "Không thể tải chi tiết bài học." },
      { status: 500 }
    );
  }
}
