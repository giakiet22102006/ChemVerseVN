import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAuthenticatedApi } from "@/lib/session-guard";
import { captureServerException } from "@/lib/observability";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const auth = await requireAuthenticatedApi(req, ["TEACHER", "ADMIN"]);
  if (!auth.ok) {
    return auth.response;
  }

  try {
    const [userDetail, classroomsCount, examsCount, recentSessions] = await Promise.all([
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
      prisma.classroom.count({
        where: { teacherId: auth.user.id },
      }),
      prisma.exam.count({
        where: { createdById: auth.user.id },
      }),
      prisma.sessionLog.findMany({
        where: { userId: auth.user.id },
        orderBy: { loginAt: "desc" },
        take: 6,
      }),
    ]);

    if (!userDetail) {
      return NextResponse.json(
        { ok: false, error: "Không tìm thấy thông tin tài khoản giáo viên." },
        { status: 404 }
      );
    }

    // Đếm tổng số bài tập học sinh đã nộp trong các đề thi của giáo viên
    const submissionsCount = await prisma.examSubmission.count({
      where: {
        exam: {
          createdById: auth.user.id,
        },
      },
    });

    return NextResponse.json({
      ok: true,
      user: userDetail,
      stats: {
        classroomsCount,
        examsCount,
        submissionsCount,
      },
      recentSessions,
    });
  } catch (error) {
    void captureServerException(error, { route: "GET /api/teacher/profile" });
    return NextResponse.json(
      { ok: false, error: "Lỗi tải hồ sơ giáo viên: " + (error as Error).message },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  const auth = await requireAuthenticatedApi(req, ["TEACHER", "ADMIN"]);
  if (!auth.ok) {
    return auth.response;
  }

  try {
    const body = await req.json();
    const updateData: Prisma.UserUpdateInput = {};

    if (body.fullName !== undefined) {
      if (typeof body.fullName !== "string" || body.fullName.trim().length < 2) {
        return NextResponse.json(
          { ok: false, error: "Họ và tên phải có độ dài tối thiểu 2 ký tự." },
          { status: 400 }
        );
      }
      if (body.fullName.trim().length > 70) {
        return NextResponse.json(
          { ok: false, error: "Họ và tên không được vượt quá 70 ký tự." },
          { status: 400 }
        );
      }
      updateData.fullName = body.fullName.trim();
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
      message: "Cập nhật hồ sơ giáo viên thành công!",
    });
  } catch (error) {
    void captureServerException(error, { route: "PATCH /api/teacher/profile" });
    return NextResponse.json(
      { ok: false, error: "Lỗi cập nhật hồ sơ: " + (error as Error).message },
      { status: 400 }
    );
  }
}
