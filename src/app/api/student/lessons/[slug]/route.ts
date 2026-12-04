import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuthenticatedApi } from "@/lib/session-guard";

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

    return NextResponse.json({
      ok: true,
      lesson,
    });
  } catch (error: unknown) {
    const errMsg = error instanceof Error ? error.message : String(error);
    return NextResponse.json(
      { ok: false, error: "Lỗi tải chi tiết bài học: " + errMsg },
      { status: 500 }
    );
  }
}
