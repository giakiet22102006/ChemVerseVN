import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuthenticatedApi } from "@/lib/session-guard";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const auth = await requireAuthenticatedApi(req, ["TEACHER"]);
  if (!auth.ok) {
    return auth.response;
  }

  const [studentCount, examCount, questionCount, recentSubmissions] = await Promise.all([
    prisma.user.count({ where: { role: "STUDENT" } }),
    prisma.exam.count(),
    prisma.question.count(),
    prisma.examSubmission.findMany({
      include: {
        user: { select: { fullName: true, email: true, grade: true } },
        exam: { select: { code: true, title: true } },
      },
      orderBy: { submittedAt: "desc" },
      take: 10,
    }),
  ]);

  return NextResponse.json({
    ok: true,
    user: auth.user,
    session: auth.session,
    stats: {
      studentCount,
      examCount,
      questionCount,
    },
    recentSubmissions,
    verifiedAt: new Date().toISOString(),
  });
}
