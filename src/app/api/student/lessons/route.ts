import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuthenticatedApi } from "@/lib/session-guard";
import { captureServerException } from "@/lib/observability";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const auth = await requireAuthenticatedApi(req, ["STUDENT", "TEACHER", "ADMIN"]);
  if (!auth.ok) {
    return auth.response;
  }

  const { searchParams } = new URL(req.url);
  const gradeParam = searchParams.get("grade");
  const grade = gradeParam ? parseInt(gradeParam, 10) : auth.user.grade || 12;

  try {
    const topics = await prisma.topic.findMany({
      where: {
        grade: grade,
      },
      include: {
        lessons: {
          orderBy: { orderIndex: "asc" },
          select: {
            id: true,
            title: true,
            slug: true,
            summary: true,
            durationMinutes: true,
            orderIndex: true,
            createdAt: true,
          },
        },
        _count: {
          select: { questions: true },
        },
      },
      orderBy: { orderIndex: "asc" },
    });

    return NextResponse.json({
      ok: true,
      grade,
      topics,
    });
  } catch (error: unknown) {
    void captureServerException(error, { route: "GET /api/student/lessons" });
    return NextResponse.json(
      { ok: false, error: "Không thể tải danh sách bài học." },
      { status: 500 }
    );
  }
}
