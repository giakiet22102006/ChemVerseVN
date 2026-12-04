import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuthenticatedApi } from "@/lib/session-guard";
import { captureServerException } from "@/lib/observability";

export const dynamic = "force-dynamic";

/**
 * GET /api/admin/topics
 * Lấy danh mục Chuyên đề & Bài giảng Hóa học GDPT 2018 (Lớp 10, 11, 12)
 */
export async function GET(req: NextRequest) {
  const auth = await requireAuthenticatedApi(req, ["ADMIN"]);
  if (!auth.ok) {
    return auth.response;
  }

  try {
    const topics = await prisma.topic.findMany({
      orderBy: [{ grade: "asc" }, { orderIndex: "asc" }],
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
          },
        },
        _count: {
          select: {
            questions: true,
          },
        },
      },
    });

    return NextResponse.json({
      ok: true,
      topics,
      total: topics.length,
    });
  } catch (error) {
    void captureServerException(error, { route: "GET /api/admin/topics" });
    return NextResponse.json(
      { ok: false, error: "Lỗi máy chủ khi lấy danh mục chuyên đề." },
      { status: 500 }
    );
  }
}
