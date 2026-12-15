import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAuthenticatedApi } from "@/lib/session-guard";
import { captureServerException, logStructuredEvent } from "@/lib/observability";
import {
  computeClassroomGradebookAndRankings,
  resolveClassroomByIdOrCode,
} from "@/lib/classroom-helpers";

export const dynamic = "force-dynamic";

function formatAssignmentForList(
  a: {
    id: string;
    classroomId: string;
    examId: string;
    title: string;
    instructions: string;
    startTime: Date;
    dueDate: Date;
    allowLateSubmission: boolean;
    showAnswerAfterSubmit: boolean;
    maxAttempts: number | null;
    gradingMethod: string | null;
    createdAt: Date;
    exam: {
      id: string;
      code: string;
      title: string;
      description: string;
      grade: number;
      textbookSeries: string;
      durationMinutes: number;
      totalScore: number;
      _count: { questions: number };
    };
  },
  gradebook: Awaited<ReturnType<typeof computeClassroomGradebookAndRankings>>,
  myRow: NonNullable<Awaited<ReturnType<typeof computeClassroomGradebookAndRankings>>>["students"][number] | null
) {
  const mySub = myRow?.assignmentGrades.find((ag) => ag.assignmentId === a.id) || null;
  const submittedStudentsCount =
    gradebook?.students.filter((st) =>
      st.assignmentGrades.some((ag) => ag.assignmentId === a.id && ag.submitted)
    ).length || 0;

  const isOverdue = Date.now() > a.dueDate.getTime();
  const maxAttempts = a.maxAttempts ?? 1;
  const attemptsCount = mySub?.attemptsCount || (mySub?.submitted ? 1 : 0);
  const canRetake = maxAttempts === 0 || attemptsCount < maxAttempts;

  return {
    id: a.id,
    classroomId: a.classroomId,
    examId: a.examId,
    title: a.title,
    instructions: a.instructions,
    startTime: a.startTime.toISOString(),
    dueDate: a.dueDate.toISOString(),
    allowLateSubmission: a.allowLateSubmission,
    showAnswerAfterSubmit: a.showAnswerAfterSubmit,
    maxAttempts,
    gradingMethod: a.gradingMethod ?? "HIGHEST",
    createdAt: a.createdAt.toISOString(),
    isOverdue,
    canSubmit: (!isOverdue || a.allowLateSubmission) && canRetake,
    submittedStudentsCount,
    totalStudentsCount: gradebook?.totalMembers || 0,
    attemptsCount,
    canRetake,
    exam: {
      id: a.exam.id,
      code: a.exam.code,
      title: a.exam.title,
      description: a.exam.description,
      grade: a.exam.grade,
      textbookSeries: a.exam.textbookSeries,
      durationMinutes: a.exam.durationMinutes,
      totalScore: a.exam.totalScore,
      questionCount: a.exam._count.questions,
    },
    mySubmission: mySub,
  };
}

/**
 * GET /api/classrooms/[id]/assignments
 * Lấy danh sách bài tập / đề kiểm tra được giao trong lớp
 */
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuthenticatedApi(req, ["TEACHER", "STUDENT", "ADMIN"]);
  if (!auth.ok) {
    return auth.response;
  }

  const { id } = await params;

  try {
    const classroom = await resolveClassroomByIdOrCode(id);
    if (!classroom) {
      return NextResponse.json(
        { ok: false, error: "Không tìm thấy lớp học." },
        { status: 404 }
      );
    }

    if (auth.user.role === "STUDENT") {
      const membership = await prisma.classroomMember.findUnique({
        where: {
          classroomId_studentId: {
            classroomId: classroom.id,
            studentId: auth.user.id,
          },
        },
      });
      if (!membership) {
        return NextResponse.json(
          { ok: false, error: "Bạn chưa tham gia lớp học này." },
          { status: 403 }
        );
      }
      if (membership.status === "PENDING") {
        const teacher = await prisma.user.findUnique({
          where: { id: classroom.teacherId },
          select: { fullName: true },
        });
        return NextResponse.json({
          ok: true,
          pendingApproval: true,
          classroom: {
            id: classroom.id,
            name: classroom.name,
            classCode: classroom.classCode,
            grade: classroom.grade,
            textbookSeries: classroom.textbookSeries,
            teacherName: teacher?.fullName || "",
          },
          assignments: [],
        });
      }
    } else if (auth.user.role === "TEACHER" && classroom.teacherId !== auth.user.id) {
      return NextResponse.json(
        { ok: false, error: "Bạn chỉ có quyền xem bài tập của lớp do mình phụ trách." },
        { status: 403 }
      );
    }

    const assignments = await prisma.classroomAssignment.findMany({
      where: { classroomId: classroom.id },
      include: {
        exam: {
          select: {
            id: true,
            code: true,
            title: true,
            description: true,
            grade: true,
            textbookSeries: true,
            durationMinutes: true,
            totalScore: true,
            _count: { select: { questions: true } },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    const gradebook = await computeClassroomGradebookAndRankings(classroom.id);
    const myRow =
      gradebook?.students.find((s) => s.studentId === auth.user.id) || null;

    return NextResponse.json({
      ok: true,
      classroomId: classroom.id,
      classCode: classroom.classCode,
      assignments: assignments.map((a) => formatAssignmentForList(a, gradebook, myRow)),
    });
  } catch (error: unknown) {
    void captureServerException(error, { route: "GET /api/classrooms/[id]/assignments" });
    return NextResponse.json(
      { ok: false, error: "Không thể tải danh sách bài kiểm tra của lớp." },
      { status: 500 }
    );
  }
}

function parseAssignmentCreateInput(
  body: Record<string, unknown>,
  examTitle: string
):
  | {
      ok: true;
      data: {
        title: string;
        instructions: string;
        startTime: Date;
        dueDate: Date;
        allowLateSubmission: boolean;
        showAnswerAfterSubmit: boolean;
        maxAttempts: number;
        gradingMethod: "HIGHEST" | "LATEST";
      };
    }
  | { ok: false; error: string } {
  const startTime = body.startTime ? new Date(String(body.startTime)) : new Date();
  const dueDate = body.dueDate
    ? new Date(String(body.dueDate))
    : new Date(Date.now() + 7 * 86400 * 1000);

  if (isNaN(dueDate.getTime())) {
    return { ok: false, error: "Định dạng hạn nộp bài (dueDate) không hợp lệ." };
  }

  return {
    ok: true,
    data: {
      title: String(body.title || examTitle).trim(),
      instructions: String(
        body.instructions ||
          "Hoàn thành đầy đủ các phần của đề kiểm tra đúng thời gian quy định."
      ).trim(),
      startTime,
      dueDate,
      allowLateSubmission:
        typeof body.allowLateSubmission === "boolean" ? body.allowLateSubmission : true,
      showAnswerAfterSubmit:
        typeof body.showAnswerAfterSubmit === "boolean" ? body.showAnswerAfterSubmit : true,
      maxAttempts: typeof body.maxAttempts === "number" ? Math.max(0, body.maxAttempts) : 1,
      gradingMethod: body.gradingMethod === "LATEST" ? "LATEST" : "HIGHEST",
    },
  };
}

/**
 * POST /api/classrooms/[id]/assignments
 * Giáo viên giao đề kiểm tra (Exam) cho lớp kèm hạn chót (dueDate)
 */
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuthenticatedApi(req, ["TEACHER", "ADMIN"]);
  if (!auth.ok) {
    return auth.response;
  }

  const { id } = await params;

  try {
    const classroom = await resolveClassroomByIdOrCode(id);
    if (!classroom) {
      return NextResponse.json(
        { ok: false, error: "Không tìm thấy lớp học." },
        { status: 404 }
      );
    }

    if (auth.user.role === "TEACHER" && classroom.teacherId !== auth.user.id) {
      return NextResponse.json(
        { ok: false, error: "Bạn chỉ có quyền giao đề kiểm tra cho lớp do mình phụ trách." },
        { status: 403 }
      );
    }

    const body = await req.json();
    const examIdOrCode = String(body.examId || body.examCode || "").trim();

    if (!examIdOrCode) {
      return NextResponse.json(
        { ok: false, error: "Vui lòng chọn đề kiểm tra (examId) để giao cho lớp." },
        { status: 400 }
      );
    }

    const exam = await prisma.exam.findFirst({
      where: {
        OR: [{ id: examIdOrCode }, { code: examIdOrCode }],
      },
      include: {
        _count: { select: { questions: true } },
      },
    });

    if (!exam) {
      return NextResponse.json(
        { ok: false, error: "Không tìm thấy đề kiểm tra đã chọn." },
        { status: 404 }
      );
    }

    if (
      auth.user.role !== "ADMIN" &&
      !exam.isPublished &&
      exam.createdById !== auth.user.id
    ) {
      return NextResponse.json(
        {
          ok: false,
          code: "DRAFT_EXAM_FORBIDDEN",
          error: "Bạn không thể giao đề thi nháp thuộc quyền sở hữu của giáo viên khác.",
        },
        { status: 403 }
      );
    }

    const parsedInput = parseAssignmentCreateInput(body, exam.title);
    if (!parsedInput.ok) {
      return NextResponse.json({ ok: false, error: parsedInput.error }, { status: 400 });
    }

    const assignment = await prisma.classroomAssignment.create({
      data: {
        classroomId: classroom.id,
        examId: exam.id,
        ...parsedInput.data,
      },
      include: {
        exam: {
          select: {
            id: true,
            code: true,
            title: true,
            durationMinutes: true,
            totalScore: true,
          },
        },
      },
    });

    return NextResponse.json({
      ok: true,
      assignment: {
        id: assignment.id,
        classroomId: assignment.classroomId,
        examId: assignment.examId,
        title: assignment.title,
        instructions: assignment.instructions,
        startTime: assignment.startTime.toISOString(),
        dueDate: assignment.dueDate.toISOString(),
        allowLateSubmission: assignment.allowLateSubmission,
        showAnswerAfterSubmit: assignment.showAnswerAfterSubmit,
        maxAttempts: assignment.maxAttempts,
        gradingMethod: assignment.gradingMethod,
        createdAt: assignment.createdAt.toISOString(),
        exam: {
          ...assignment.exam,
          questionCount: exam._count.questions,
        },
      },
      message: `Đã giao đề kiểm tra "${assignment.title}" cho lớp ${classroom.name}.`,
    });
  } catch (error: unknown) {
    void captureServerException(error, { route: "POST /api/classrooms/[id]/assignments" });
    return NextResponse.json(
      { ok: false, error: "Lỗi khi giao bài kiểm tra cho lớp." },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/classrooms/[id]/assignments
 * Giáo viên thu hồi / xóa bài kiểm tra đã giao
 */
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuthenticatedApi(req, ["TEACHER", "ADMIN"]);
  if (!auth.ok) {
    return auth.response;
  }

  const { id } = await params;

  try {
    const classroom = await resolveClassroomByIdOrCode(id);
    if (!classroom) {
      return NextResponse.json(
        { ok: false, error: "Không tìm thấy lớp học." },
        { status: 404 }
      );
    }

    if (auth.user.role === "TEACHER" && classroom.teacherId !== auth.user.id) {
      return NextResponse.json(
        { ok: false, error: "Bạn không có quyền xóa bài tập của lớp học này." },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(req.url);
    let assignmentId = searchParams.get("assignmentId");
    if (!assignmentId) {
      try {
        const body = await req.json();
        assignmentId = body.assignmentId || null;
      } catch (parseErr) {
        logStructuredEvent("warn", "assignments_delete_body_parse_failed", {
          route: "DELETE /api/classrooms/[id]/assignments",
          error: parseErr instanceof Error ? parseErr.message : String(parseErr),
        });
      }
    }

    if (!assignmentId) {
      return NextResponse.json(
        { ok: false, error: "Thiếu mã bài tập (assignmentId) cần xóa." },
        { status: 400 }
      );
    }

    const existingAssignment = await prisma.classroomAssignment.findUnique({
      where: { id: String(assignmentId) },
    });
    if (!existingAssignment || existingAssignment.classroomId !== classroom.id) {
      return NextResponse.json(
        { ok: false, error: "Không tìm thấy bài kiểm tra thuộc lớp học này." },
        { status: 404 }
      );
    }

    await prisma.classroomAssignment.delete({
      where: { id: existingAssignment.id },
    });

    return NextResponse.json({
      ok: true,
      deletedId: assignmentId,
      message: "Đã xóa bài kiểm tra khỏi lớp học.",
    });
  } catch (error: unknown) {
    void captureServerException(error, { route: "DELETE /api/classrooms/[id]/assignments" });
    return NextResponse.json(
      { ok: false, error: "Lỗi khi xóa bài kiểm tra." },
      { status: 500 }
    );
  }
}

/**
 * PATCH /api/classrooms/[id]/assignments
 * Giáo viên gia hạn / chỉnh sửa hạn nộp bài (dueDate) hoặc tiêu đề
 */
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuthenticatedApi(req, ["TEACHER", "ADMIN"]);
  if (!auth.ok) {
    return auth.response;
  }

  const { id } = await params;

  try {
    const classroom = await resolveClassroomByIdOrCode(id);
    if (!classroom) {
      return NextResponse.json(
        { ok: false, error: "Không tìm thấy lớp học." },
        { status: 404 }
      );
    }

    if (auth.user.role === "TEACHER" && classroom.teacherId !== auth.user.id) {
      return NextResponse.json(
        { ok: false, error: "Bạn không có quyền chỉnh sửa bài tập của lớp này." },
        { status: 403 }
      );
    }

    const body = await req.json();
    const {
      assignmentId,
      dueDate,
      title,
      instructions,
      allowLateSubmission,
      showAnswerAfterSubmit,
      maxAttempts,
      gradingMethod,
    } = body;

    if (!assignmentId) {
      return NextResponse.json(
        { ok: false, error: "Thiếu mã bài tập (assignmentId)." },
        { status: 400 }
      );
    }

    const existingAssignment = await prisma.classroomAssignment.findUnique({
      where: { id: String(assignmentId) },
    });
    if (!existingAssignment || existingAssignment.classroomId !== classroom.id) {
      return NextResponse.json(
        { ok: false, error: "Không tìm thấy bài kiểm tra thuộc lớp học này." },
        { status: 404 }
      );
    }

    const updateData: Prisma.ClassroomAssignmentUpdateInput = {};
    if (dueDate) {
      const parsedDate = new Date(dueDate);
      if (isNaN(parsedDate.getTime())) {
        return NextResponse.json(
          { ok: false, error: "Định dạng hạn nộp (dueDate) không hợp lệ." },
          { status: 400 }
        );
      }
      updateData.dueDate = parsedDate;
    }
    if (typeof title === "string" && title.trim()) {
      updateData.title = title.trim();
    }
    if (typeof instructions === "string") {
      updateData.instructions = instructions.trim();
    }
    if (typeof allowLateSubmission === "boolean") {
      updateData.allowLateSubmission = allowLateSubmission;
    }
    if (typeof showAnswerAfterSubmit === "boolean") {
      updateData.showAnswerAfterSubmit = showAnswerAfterSubmit;
    }
    if (typeof maxAttempts === "number") {
      updateData.maxAttempts = Math.max(0, maxAttempts);
    }
    if (gradingMethod === "HIGHEST" || gradingMethod === "LATEST") {
      updateData.gradingMethod = gradingMethod;
    }

    const updated = await prisma.classroomAssignment.update({
      where: { id: existingAssignment.id },
      data: updateData,
    });

    return NextResponse.json({
      ok: true,
      assignment: updated,
      message: "Đã cập nhật hạn nộp và thông tin bài kiểm tra thành công.",
    });
  } catch (error: unknown) {
    void captureServerException(error, { route: "PATCH /api/classrooms/[id]/assignments" });
    return NextResponse.json(
      { ok: false, error: "Lỗi cập nhật bài kiểm tra." },
      { status: 500 }
    );
  }
}
