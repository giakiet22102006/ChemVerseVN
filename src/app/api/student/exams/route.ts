import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuthenticatedApi } from "@/lib/session-guard";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const auth = await requireAuthenticatedApi(req, ["STUDENT", "TEACHER", "ADMIN"]);
  if (!auth.ok) {
    return auth.response;
  }

  const exams = await prisma.exam.findMany({
    where: { isPublished: true },
    include: {
      _count: { select: { questions: true } },
      submissions: {
        where: { userId: auth.user.id },
        orderBy: { submittedAt: "desc" },
        take: 3,
      },
    },
    orderBy: { createdAt: "asc" },
  });

  return NextResponse.json({
    ok: true,
    exams,
  });
}
