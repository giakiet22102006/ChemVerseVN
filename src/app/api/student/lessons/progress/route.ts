import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuthenticatedApi } from "@/lib/session-guard";
import {
  GamificationError,
  setLessonProgress,
} from "@/lib/gamification-server";
import { apiErrorResponse } from "@/lib/api-error";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const auth = await requireAuthenticatedApi(req, ["STUDENT", "TEACHER", "ADMIN"]);
  if (!auth.ok) {
    return auth.response;
  }

  try {
    const rows = await prisma.lessonProgress.findMany({
      where: { userId: auth.user.id },
      select: {
        lessonId: true,
        lesson: {
          select: { slug: true },
        },
      },
      orderBy: { completedAt: "asc" },
    });

    return NextResponse.json({
      ok: true,
      completedLessonSlugs: rows.map((row) => row.lesson.slug),
      completedLessonIds: rows.map((row) => row.lessonId),
    });
  } catch (error: unknown) {
    return apiErrorResponse(
      error,
      { route: "GET /api/student/lessons/progress", userId: auth.user.id },
      "Không thể tải tiến độ hoàn thành bài học."
    );
  }
}

export async function POST(req: NextRequest) {
  const auth = await requireAuthenticatedApi(req, ["STUDENT", "TEACHER", "ADMIN"]);
  if (!auth.ok) {
    return auth.response;
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { ok: false, code: "INVALID_JSON", error: "Dữ liệu yêu cầu không hợp lệ." },
      { status: 400 }
    );
  }

  if (!body || typeof body !== "object") {
    return NextResponse.json(
      { ok: false, code: "INVALID_PAYLOAD", error: "Payload tiến độ bài học không hợp lệ." },
      { status: 400 }
    );
  }

  const payload = body as Record<string, unknown>;
  const lessonId = typeof payload.lessonId === "string" ? payload.lessonId.trim() : undefined;
  const slug = typeof payload.slug === "string" ? payload.slug.trim() : undefined;
  const completed = payload.completed;

  if (typeof completed !== "boolean") {
    return NextResponse.json(
      {
        ok: false,
        code: "INVALID_COMPLETED_FLAG",
        error: "Trạng thái hoàn thành bài học phải là kiểu boolean.",
      },
      { status: 400 }
    );
  }

  if (!lessonId && !slug) {
    return NextResponse.json(
      {
        ok: false,
        code: "MISSING_LESSON_IDENTIFIER",
        error: "Cần truyền lessonId hoặc slug bài giảng.",
      },
      { status: 400 }
    );
  }

  try {
    const result = await setLessonProgress(auth.user.id, {
      lessonId,
      slug,
      completed,
    });

    return NextResponse.json({
      ok: true,
      lessonId: result.lessonId,
      slug: result.slug,
      completed: result.completed,
      xpAwarded: result.xpAwarded,
      snapshot: result.snapshot,
    });
  } catch (error: unknown) {
    if (error instanceof GamificationError) {
      return NextResponse.json(
        { ok: false, code: error.code, error: error.message },
        { status: error.status }
      );
    }
    return apiErrorResponse(
      error,
      { route: "POST /api/student/lessons/progress", userId: auth.user.id },
      "Không thể cập nhật tiến độ hoàn thành bài học."
    );
  }
}
