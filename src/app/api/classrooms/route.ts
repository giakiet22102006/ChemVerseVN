import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuthenticatedApi } from "@/lib/session-guard";
import { captureServerException } from "@/lib/observability";
import {
  computeClassroomGradebooksBatch,
  generateUniqueClassCode,
} from "@/lib/classroom-helpers";
import { TextbookSeries } from "@prisma/client";

export const dynamic = "force-dynamic";

/**
 * GET /api/classrooms
 * - Nếu là TEACHER / ADMIN: Trả về danh sách lớp học do giáo viên quản lý + danh sách đề thi để giao bài
 * - Nếu là STUDENT: Trả về danh sách lớp học mà học sinh đang theo học kèm tiến độ & thứ hạng
 */
export async function GET(req: NextRequest) {
  const auth = await requireAuthenticatedApi(req, ["TEACHER", "STUDENT", "ADMIN"]);
  if (!auth.ok) {
    return auth.response;
  }

  try {
    if (auth.user.role === "TEACHER" || auth.user.role === "ADMIN") {
      const classrooms = await prisma.classroom.findMany({
        where: auth.user.role === "ADMIN" ? {} : { teacherId: auth.user.id },
        include: {
          teacher: {
            select: { id: true, fullName: true, email: true },
          },
          members: {
            select: { id: true, status: true, studentId: true },
          },
          assignments: {
            select: { id: true, examId: true, dueDate: true, title: true },
          },
          announcements: {
            select: { id: true },
          },
        },
        orderBy: { createdAt: "desc" },
      });

      const availableExams = await prisma.exam.findMany({
        where: {
          OR: [{ createdById: auth.user.id }, { isPublished: true }],
        },
        select: {
          id: true,
          code: true,
          title: true,
          grade: true,
          textbookSeries: true,
          durationMinutes: true,
          totalScore: true,
          createdAt: true,
          isAiGenerated: true,
          createdById: true,
          _count: { select: { questions: true } },
        },
        orderBy: { createdAt: "desc" },
      });

      return NextResponse.json({
        ok: true,
        role: auth.user.role,
        classrooms: classrooms.map((c) => {
          const approvedCount = c.members.filter((m) => m.status === "APPROVED").length;
          const pendingCount = c.members.filter((m) => m.status === "PENDING").length;
          return {
            id: c.id,
            name: c.name,
            classCode: c.classCode,
            grade: c.grade,
            textbookSeries: c.textbookSeries,
            description: c.description,
            teacherId: c.teacherId,
            teacher: c.teacher,
            isActive: c.isActive,
            createdAt: c.createdAt.toISOString(),
            stats: {
              totalMembers: c.members.length,
              approvedMembers: approvedCount,
              pendingMembers: pendingCount,
              assignmentCount: c.assignments.length,
              announcementCount: c.announcements.length,
            },
          };
        }),
        availableExams: availableExams.map((e) => ({
          id: e.id,
          code: e.code,
          title: e.title,
          grade: e.grade,
          textbookSeries: e.textbookSeries,
          durationMinutes: e.durationMinutes,
          totalScore: e.totalScore,
          questionCount: e._count.questions,
          createdAt: e.createdAt.toISOString(),
          isAiGenerated: e.isAiGenerated,
          isMine: e.createdById === auth.user.id,
        })),
      });
    }

    // Dành cho STUDENT: Lấy danh sách các lớp đang theo học
    const memberships = await prisma.classroomMember.findMany({
      where: { studentId: auth.user.id },
      include: {
        classroom: {
          include: {
            teacher: {
              select: { id: true, fullName: true, email: true },
            },
            _count: {
              select: {
                members: true,
                assignments: true,
                announcements: true,
              },
            },
          },
        },
      },
      orderBy: { joinedAt: "desc" },
    });

    const gradebooksByClassroomId = await computeClassroomGradebooksBatch(
      memberships.map((m) => m.classroomId)
    );

    const enrichedClassrooms = memberships.map((m) => {
      const gradebook = gradebooksByClassroomId.get(m.classroomId) ?? null;
      const myRow = gradebook?.students.find((s) => s.studentId === auth.user.id) || null;

      return {
        membershipId: m.id,
        membershipStatus: m.status,
        joinedAt: m.joinedAt.toISOString(),
        id: m.classroom.id,
        name: m.classroom.name,
        classCode: m.classroom.classCode,
        grade: m.classroom.grade,
        textbookSeries: m.classroom.textbookSeries,
        description: m.classroom.description,
        isActive: m.classroom.isActive,
        createdAt: m.classroom.createdAt.toISOString(),
        teacher: m.classroom.teacher,
        stats: {
          totalMembers: m.classroom._count.members,
          assignmentCount: m.classroom._count.assignments,
          announcementCount: m.classroom._count.announcements,
        },
        myProgress: myRow
          ? {
              rank: myRow.rank,
              totalStudents: gradebook?.students.length || 1,
              completedAssignments: myRow.completedAssignments,
              totalAssignments: myRow.totalAssignments,
              completionRate: myRow.completionRate,
              averageScore: myRow.averageScore,
            }
          : null,
      };
    });

    return NextResponse.json({
      ok: true,
      role: "STUDENT",
      classrooms: enrichedClassrooms,
    });
  } catch (error: unknown) {
    const errMsg = error instanceof Error ? error.message : String(error);
    void captureServerException(error, { route: "GET /api/classrooms" });
    return NextResponse.json(
      { ok: false, error: "Không thể tải danh sách lớp học: " + errMsg },
      { status: 500 }
    );
  }
}

/**
 * POST /api/classrooms
 * - Nếu là TEACHER / ADMIN: Tạo lớp học mới (tự động sinh mã classCode 6 ký tự viết hoa duy nhất)
 * - Nếu là STUDENT (hoặc truyền action === "join"): Tham gia lớp học bằng mã classCode
 */
export async function POST(req: NextRequest) {
  const auth = await requireAuthenticatedApi(req, ["TEACHER", "STUDENT", "ADMIN"]);
  if (!auth.ok) {
    return auth.response;
  }

  try {
    const body = await req.json();

    // Hỗ trợ Học sinh gọi POST /api/classrooms để tham gia lớp bằng classCode
    if (auth.user.role === "STUDENT" || body.action === "join") {
      const rawCode = String(body.classCode || "")
        .trim()
        .toUpperCase();
      if (!rawCode || rawCode.length !== 6) {
        return NextResponse.json(
          { ok: false, error: "Mã lớp học (classCode) phải gồm đúng 6 ký tự." },
          { status: 400 }
        );
      }

      const classroom = await prisma.classroom.findUnique({
        where: { classCode: rawCode },
        include: {
          teacher: { select: { id: true, fullName: true, email: true } },
        },
      });

      if (!classroom || !classroom.isActive) {
        return NextResponse.json(
          {
            ok: false,
            error: `Không tìm thấy lớp học đang hoạt động với mã "${rawCode}". Vui lòng kiểm tra lại mã lớp từ giáo viên.`,
          },
          { status: 404 }
        );
      }

      const existingMember = await prisma.classroomMember.findUnique({
        where: {
          classroomId_studentId: {
            classroomId: classroom.id,
            studentId: auth.user.id,
          },
        },
      });

      if (existingMember) {
        return NextResponse.json({
          ok: true,
          alreadyJoined: true,
          membership: existingMember,
          classroom,
          message:
            existingMember.status === "APPROVED"
              ? `Bạn đã là thành viên chính thức của lớp "${classroom.name}".`
              : `Yêu cầu tham gia lớp "${classroom.name}" của bạn đã được ghi nhận.`,
        });
      }

      // BẢO MẬT: Học sinh đăng ký tham gia lớp luôn luôn ở trạng thái PENDING chờ giáo viên duyệt
      const desiredStatus = "PENDING";

      const membership = await prisma.classroomMember.create({
        data: {
          classroomId: classroom.id,
          studentId: auth.user.id,
          status: desiredStatus,
        },
      });

      return NextResponse.json({
        ok: true,
        membership,
        classroom,
        message: `Tham gia lớp "${classroom.name}" (Mã: ${classroom.classCode}) thành công!`,
      });
    }

    // Dành cho TEACHER / ADMIN: Tạo lớp học mới
    const name = String(body.name || "").trim();
    if (!name) {
      return NextResponse.json(
        { ok: false, error: "Vui lòng nhập tên lớp học (ví dụ: Hóa 12A1 - Luyện thi THPT 2025)." },
        { status: 400 }
      );
    }

    const grade = [10, 11, 12].includes(Number(body.grade)) ? Number(body.grade) : 12;
    const validSeries: TextbookSeries[] = ["KNTT", "CTST", "CD"];
    const textbookSeries: TextbookSeries = validSeries.includes(body.textbookSeries)
      ? body.textbookSeries
      : "KNTT";
    const description = String(body.description || "").trim();

    const classCode = await generateUniqueClassCode(body.classCode);

    const classroom = await prisma.classroom.create({
      data: {
        name,
        classCode,
        grade,
        textbookSeries,
        description,
        teacherId: auth.user.id,
        isActive: true,
      },
      include: {
        teacher: {
          select: { id: true, fullName: true, email: true },
        },
      },
    });

    return NextResponse.json({
      ok: true,
      classroom: {
        ...classroom,
        createdAt: classroom.createdAt.toISOString(),
        stats: {
          totalMembers: 0,
          approvedMembers: 0,
          pendingMembers: 0,
          assignmentCount: 0,
          announcementCount: 0,
        },
      },
      message: `Đã tạo lớp học "${classroom.name}" với mã lớp ${classroom.classCode}.`,
    });
  } catch (error: unknown) {
    const errMsg = error instanceof Error ? error.message : String(error);
    void captureServerException(error, { route: "POST /api/classrooms" });
    return NextResponse.json(
      { ok: false, error: "Không thể tạo lớp học: " + errMsg },
      { status: 500 }
    );
  }
}
