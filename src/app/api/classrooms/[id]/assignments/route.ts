import { NextRequest, NextResponse } from "next/server";
import { reportServerException } from "@/lib/api-error";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAuthenticatedApi } from "@/lib/session-guard";
import { logStructuredEvent  } from "@/lib/observability";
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
    reportServerException(error, { route: "GET /api/classrooms/[id]/assignments" });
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

  if (Number.isNaN(startTime.getTime())) {
    return { ok: false, error: "Định dạng thời gian mở bài (startTime) không hợp lệ." };
  }

  if (Number.isNaN(dueDate.getTime())) {
    return { ok: false, error: "Định dạng hạn nộp bài (dueDate) không hợp lệ." };
  }

  if (dueDate.getTime() <= startTime.getTime()) {
    return { ok: false, error: "Hạn nộp bài (dueDate) phải lớn hơn thời gian mở bài (startTime)." };
  }

  const title = String(body.title || examTitle).trim();
  if (!title || title.length > 200) {
    return { ok: false, error: "Tiêu đề bài tập phải có độ dài từ 1 đến 200 ký tự." };
  }

  const instructions = String(
    body.instructions ||
      "Hoàn thành đầy đủ các phần của đề kiểm tra đúng thời gian quy định."
  ).trim();
  if (instructions.length > 2000) {
    return { ok: false, error: "Hướng dẫn làm bài tối đa 2000 ký tự." };
  }

  let maxAttempts = 1;
  if (body.maxAttempts !== undefined && body.maxAttempts !== null && body.maxAttempts !== "") {
    const parsedAttempts = Number(body.maxAttempts);
    if (!Number.isInteger(parsedAttempts) || parsedAttempts < 0 || parsedAttempts > 50) {
      return { ok: false, error: "Số lần làm bài tối đa (maxAttempts) phải là số nguyên từ 0 đến 50." };
    }
    maxAttempts = parsedAttempts;
  }

  return {
    ok: true,
    data: {
      title,
      instructions,
      startTime,
      dueDate,
      allowLateSubmission:
        typeof body.allowLateSubmission === "boolean" ? body.allowLateSubmission : true,
      showAnswerAfterSubmit:
        typeof body.showAnswerAfterSubmit === "boolean" ? body.showAnswerAfterSubmit : true,
      maxAttempts,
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
    reportServerException(error, { route: "POST /api/classrooms/[id]/assignments" });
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
    reportServerException(error, { route: "DELETE /api/classrooms/[id]/assignments" });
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
    const effectiveStartTime = body.startTime
      ? new Date(String(body.startTime))
      : existingAssignment.startTime;
    if (body.startTime) {
      if (Number.isNaN(effectiveStartTime.getTime())) {
        return NextResponse.json(
          { ok: false, error: "Định dạng thời gian mở bài (startTime) không hợp lệ." },
          { status: 400 }
        );
      }
      updateData.startTime = effectiveStartTime;
    }

    const effectiveDueDate = dueDate ? new Date(String(dueDate)) : existingAssignment.dueDate;
    if (dueDate) {
      if (Number.isNaN(effectiveDueDate.getTime())) {
        return NextResponse.json(
          { ok: false, error: "Định dạng hạn nộp (dueDate) không hợp lệ." },
          { status: 400 }
        );
      }
      updateData.dueDate = effectiveDueDate;
    }

    if ((body.startTime || dueDate) && effectiveDueDate.getTime() <= effectiveStartTime.getTime()) {
      return NextResponse.json(
        { ok: false, error: "Hạn nộp bài (dueDate) phải lớn hơn thời gian mở bài (startTime)." },
        { status: 400 }
      );
    }

    if (typeof title === "string") {
      const trimmedTitle = title.trim();
      if (!trimmedTitle || trimmedTitle.length > 200) {
        return NextResponse.json(
          { ok: false, error: "Tiêu đề bài tập phải có độ dài từ 1 đến 200 ký tự." },
          { status: 400 }
        );
      }
      updateData.title = trimmedTitle;
    }
    if (typeof instructions === "string") {
      const trimmedInstructions = instructions.trim();
      if (trimmedInstructions.length > 2000) {
        return NextResponse.json(
          { ok: false, error: "Hướng dẫn làm bài tối đa 2000 ký tự." },
          { status: 400 }
        );
      }
      updateData.instructions = trimmedInstructions;
    }
    if (typeof allowLateSubmission === "boolean") {
      updateData.allowLateSubmission = allowLateSubmission;
    }
    if (typeof showAnswerAfterSubmit === "boolean") {
      updateData.showAnswerAfterSubmit = showAnswerAfterSubmit;
    }
    if (maxAttempts !== undefined && maxAttempts !== null && maxAttempts !== "") {
      const parsedAttempts = Number(maxAttempts);
      if (!Number.isInteger(parsedAttempts) || parsedAttempts < 0 || parsedAttempts > 50) {
        return NextResponse.json(
          { ok: false, error: "Số lần làm bài tối đa (maxAttempts) phải là số nguyên từ 0 đến 50." },
          { status: 400 }
        );
      }
      updateData.maxAttempts = parsedAttempts;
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
    reportServerException(error, { route: "PATCH /api/classrooms/[id]/assignments" });
    return NextResponse.json(
      { ok: false, error: "Lỗi cập nhật bài kiểm tra." },
      { status: 500 }
    );
  }
}
