import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuthenticatedApi } from "@/lib/session-guard";
import { TextbookSeries } from "@prisma/client";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const auth = await requireAuthenticatedApi(req, ["STUDENT"]);
  if (!auth.ok) {
    return auth.response;
  }

  const [topics, exams, submissions, recentSessions] = await Promise.all([
    prisma.topic.findMany({
      orderBy: { orderIndex: "asc" },
      include: { _count: { select: { lessons: true, questions: true } } },
    }),
    prisma.exam.findMany({
      where: { isPublished: true },
      include: {
        _count: { select: { questions: true } },
        submissions: {
          where: { userId: auth.user.id },
          orderBy: { submittedAt: "desc" },
          take: 1,
        },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.examSubmission.findMany({
      where: { userId: auth.user.id },
      include: {
        exam: {
          select: { id: true, code: true, title: true },
        },
      },
      orderBy: { submittedAt: "desc" },
      take: 10,
    }),
    prisma.sessionLog.findMany({
      where: { userId: auth.user.id },
      orderBy: { loginAt: "desc" },
      take: 5,
    }),
  ]);

  return NextResponse.json({
    ok: true,
    user: auth.user,
    session: auth.session,
    topics,
    exams,
    submissions,
    recentSessions,
    verifiedAt: new Date().toISOString(),
  });
}

export async function PATCH(req: NextRequest) {
  const auth = await requireAuthenticatedApi(req, ["STUDENT"]);
  if (!auth.ok) {
    return auth.response;
  }

  try {
    const body = await req.json();
    const updateData: { grade?: number; textbookSeries?: TextbookSeries } = {};

    if (body.grade && [10, 11, 12].includes(Number(body.grade))) {
      updateData.grade = Number(body.grade);
    }

    if (body.textbookSeries && ["KNTT", "CTST", "CD"].includes(body.textbookSeries)) {
      updateData.textbookSeries = body.textbookSeries as TextbookSeries;
    }

    const updatedUser = await prisma.user.update({
      where: { id: auth.user.id },
      data: updateData,
      select: {
        id: true,
        email: true,
        fullName: true,
        role: true,
        grade: true,
        textbookSeries: true,
        activeSessionId: true,
        activeDeviceFingerprint: true,
      },
    });

    return NextResponse.json({
      ok: true,
      user: updatedUser,
      message: "Cập nhật khối lớp và bộ sách thành công!",
    });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: "Lỗi cập nhật tùy chọn: " + (error as Error).message },
      { status: 400 }
    );
  }
}
