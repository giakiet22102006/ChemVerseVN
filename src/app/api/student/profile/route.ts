import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuthenticatedApi } from "@/lib/session-guard";
import { TextbookSeries } from "@prisma/client";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const auth = await requireAuthenticatedApi(req, ["STUDENT", "TEACHER", "ADMIN"]);
  if (!auth.ok) {
    return auth.response;
  }

  const [userDetail, topics, exams, submissions, recentSessions, memberships] = await Promise.all([
    prisma.user.findUnique({
      where: { id: auth.user.id },
      select: {
        id: true,
        email: true,
        fullName: true,
        role: true,
        grade: true,
        textbookSeries: true,
        phoneNumber: true,
        province: true,
        school: true,
        bio: true,
        isEmailVerified: true,
        createdAt: true,
        activeSessionId: true,
        activeDeviceFingerprint: true,
      },
    }),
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
      take: 6,
    }),
    prisma.classroomMember.findMany({
      where: { studentId: auth.user.id },
      include: {
        classroom: {
          select: {
            id: true,
            classCode: true,
            name: true,
            grade: true,
            textbookSeries: true,
            teacher: { select: { fullName: true } },
            _count: { select: { assignments: true, members: true } },
          },
        },
      },
      orderBy: { joinedAt: "desc" },
    }),
  ]);

  return NextResponse.json({
    ok: true,
    user: userDetail || auth.user,
    session: auth.session,
    topics,
    exams,
    submissions,
    recentSessions,
    classrooms: memberships.map((m) => ({
      ...m.classroom,
      status: m.status,
      joinedAt: m.joinedAt,
    })),
    verifiedAt: new Date().toISOString(),
  });
}

export async function PATCH(req: NextRequest) {
  const auth = await requireAuthenticatedApi(req, ["STUDENT", "TEACHER", "ADMIN"]);
  if (!auth.ok) {
    return auth.response;
  }

  try {
    const body = await req.json();
    const updateData: {
      fullName?: string;
      grade?: number;
      textbookSeries?: TextbookSeries;
      phoneNumber?: string;
      province?: string;
      school?: string;
      bio?: string;
    } = {};

    if (body.fullName !== undefined) {
      if (typeof body.fullName !== "string" || body.fullName.trim().length < 2) {
        return NextResponse.json(
          { ok: false, error: "Họ và tên phải có độ dài tối thiểu 2 ký tự." },
          { status: 400 }
        );
      }
      if (body.fullName.trim().length > 60) {
        return NextResponse.json(
          { ok: false, error: "Họ và tên không được vượt quá 60 ký tự." },
          { status: 400 }
        );
      }
      updateData.fullName = body.fullName.trim();
    }

    if (body.grade && [10, 11, 12].includes(Number(body.grade))) {
      updateData.grade = Number(body.grade);
    }

    if (body.textbookSeries && ["KNTT", "CTST", "CD"].includes(body.textbookSeries)) {
      updateData.textbookSeries = body.textbookSeries as TextbookSeries;
    }

    if (typeof body.phoneNumber === "string") {
      updateData.phoneNumber = body.phoneNumber.trim().slice(0, 20);
    }

    if (typeof body.province === "string") {
      updateData.province = body.province.trim().slice(0, 100);
    }

    if (typeof body.school === "string") {
      updateData.school = body.school.trim().slice(0, 150);
    }

    if (typeof body.bio === "string") {
      updateData.bio = body.bio.trim().slice(0, 500);
    }

    if (Object.keys(updateData).length === 0) {
      return NextResponse.json(
        { ok: false, error: "Không có thông tin nào cần cập nhật." },
        { status: 400 }
      );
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
        phoneNumber: true,
        province: true,
        school: true,
        bio: true,
        createdAt: true,
        activeSessionId: true,
        activeDeviceFingerprint: true,
      },
    });

    return NextResponse.json({
      ok: true,
      user: updatedUser,
      message: "Cập nhật thông tin tài khoản thành công!",
    });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: "Lỗi cập nhật tùy chọn: " + (error as Error).message },
      { status: 400 }
    );
  }
}
