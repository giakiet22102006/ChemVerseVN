import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuthenticatedApi } from "@/lib/session-guard";

export const dynamic = "force-dynamic";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuthenticatedApi(req, ["STUDENT"]);
  if (!auth.ok) {
    return auth.response;
  }

  const { id } = await params;

  const exam = await prisma.exam.findFirst({
    where: {
      OR: [{ id }, { code: id }],
      isPublished: true,
    },
    include: {
      questions: {
        orderBy: [{ partNumber: "asc" }, { orderIndex: "asc" }],
      },
      submissions: {
        where: { userId: auth.user.id },
        orderBy: { submittedAt: "desc" },
        take: 5,
      },
    },
  });

  if (!exam) {
    return NextResponse.json(
      { ok: false, error: "Không tìm thấy đề thi hoặc đề thi chưa được xuất bản." },
      { status: 404 }
    );
  }

  // Parse optionsJson and statementsJson for cleaner frontend use
  const parsedQuestions = exam.questions.map((q) => {
    let options = null;
    let statements = null;

    if (q.optionsJson) {
      try {
        options = JSON.parse(q.optionsJson);
      } catch {}
    }

    if (q.statementsJson) {
      try {
        statements = JSON.parse(q.statementsJson);
      } catch {}
    }

    return {
      ...q,
      options,
      statements,
    };
  });

  return NextResponse.json({
    ok: true,
    exam: {
      ...exam,
      questions: parsedQuestions,
    },
  });
}
