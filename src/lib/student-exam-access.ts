import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { normalizeIntegrityScore } from "@/lib/exam-grading";

export interface ResolvedAssignmentInfo {
  id: string;
  classroomId: string;
  maxAttempts: number;
  gradingMethod: string;
  startTime: Date;
  dueDate: Date;
  allowLateSubmission: boolean;
  showAnswerAfterSubmit: boolean;
  title: string;
}

export interface StudentExamAccessInput {
  exam: {
    id: string;
    isPublished: boolean;
    createdById: string | null;
  };
  user: {
    id: string;
    role: string;
  };
  classroomParam: string | null;
  assignmentIdParam: string | null;
  now?: Date;
  enforceDueDate?: boolean;
}

export type StudentExamAccessResult =
  | {
      ok: true;
      assignedClassroomId: string | null;
      assignmentInfo: ResolvedAssignmentInfo | null;
      showAnswerAfterSubmit: boolean;
      isPrivilegedViewer: boolean;
    }
  | {
      ok: false;
      response: NextResponse;
    };

const ASSIGNMENT_SELECT = {
  id: true,
  classroomId: true,
  maxAttempts: true,
  gradingMethod: true,
  startTime: true,
  dueDate: true,
  allowLateSubmission: true,
  showAnswerAfterSubmit: true,
  title: true,
} as const;

export const EXAM_SUBMIT_GRACE_SECONDS = 60;

export interface ServerAttemptTiming {
  elapsedSeconds: number;
  remainingSeconds: number;
  isExpired: boolean;
  isBeyondGrace: boolean;
}

export interface ExamAttemptPayload {
  id: string;
  startedAt: string;
  expiresAt: string;
  remainingSeconds: number;
  serverNow: string;
}

export function computeServerAttemptTiming(params: {
  startedAt: Date;
  expiresAt: Date;
  now: Date;
  graceSeconds?: number;
}): ServerAttemptTiming {
  const graceSeconds = params.graceSeconds ?? EXAM_SUBMIT_GRACE_SECONDS;
  const nowMs = params.now.getTime();
  const startedMs = params.startedAt.getTime();
  const expiresMs = params.expiresAt.getTime();

  const elapsedSeconds = Math.max(0, Math.round((nowMs - startedMs) / 1000));
  const remainingSeconds = Math.max(0, Math.ceil((expiresMs - nowMs) / 1000));
  const isExpired = nowMs > expiresMs;
  const isBeyondGrace = nowMs > expiresMs + graceSeconds * 1000;

  return {
    elapsedSeconds,
    remainingSeconds,
    isExpired,
    isBeyondGrace,
  };
}

export function buildExamSubmissionScopeWhere(params: {
  examId: string;
  userId: string;
  assignmentId: string | null;
}): { examId: string; userId: string; assignmentId: string | null } {
  return {
    examId: params.examId,
    userId: params.userId,
    assignmentId: params.assignmentId ?? null,
  };
}

export async function getOrCreateExamAttempt(params: {
  examId: string;
  userId: string;
  classroomId: string | null;
  assignmentId: string | null;
  durationMinutes: number;
  now?: Date;
}): Promise<ExamAttemptPayload> {
  const now = params.now ?? new Date();
  const assignmentId = params.assignmentId ?? null;
  const classroomId = params.classroomId ?? null;
  const durationMs = Math.max(1, params.durationMinutes || 50) * 60 * 1000;

  const existing = await prisma.examAttempt.findFirst({
    where: {
      userId: params.userId,
      examId: params.examId,
      assignmentId,
      status: "IN_PROGRESS",
    },
    orderBy: { startedAt: "desc" },
  });

  if (existing && existing.expiresAt.getTime() > now.getTime()) {
    const timing = computeServerAttemptTiming({
      startedAt: existing.startedAt,
      expiresAt: existing.expiresAt,
      now,
    });
    return {
      id: existing.id,
      startedAt: existing.startedAt.toISOString(),
      expiresAt: existing.expiresAt.toISOString(),
      remainingSeconds: timing.remainingSeconds,
      serverNow: now.toISOString(),
    };
  }

  if (existing && existing.expiresAt.getTime() <= now.getTime()) {
    await prisma.examAttempt.updateMany({
      where: {
        userId: params.userId,
        examId: params.examId,
        assignmentId,
        status: "IN_PROGRESS",
        expiresAt: { lte: now },
      },
      data: { status: "EXPIRED" },
    });
  }

  const expiresAt = new Date(now.getTime() + durationMs);
  const created = await prisma.examAttempt.create({
    data: {
      examId: params.examId,
      userId: params.userId,
      classroomId,
      assignmentId,
      status: "IN_PROGRESS",
      startedAt: now,
      expiresAt,
    },
  });

  const timing = computeServerAttemptTiming({
    startedAt: created.startedAt,
    expiresAt: created.expiresAt,
    now,
  });

  return {
    id: created.id,
    startedAt: created.startedAt.toISOString(),
    expiresAt: created.expiresAt.toISOString(),
    remainingSeconds: timing.remainingSeconds,
    serverNow: now.toISOString(),
  };
}

export function canTeacherAccessExam(params: {
  role: string;
  userId: string;
  isPublished: boolean;
  createdById: string | null;
}): boolean {
  if (params.role === "ADMIN") return true;
  if (params.role === "TEACHER") {
    return params.isPublished || params.createdById === params.userId;
  }
  return true;
}

export function reconcileProctoringMetrics(params: {
  clientViolationsCount: unknown;
  clientIntegrityScore: unknown;
  serverSessions: Array<{ violationsCount: number; integrityScore: number }>;
}): { violationsCount: number; integrityScore: number } {
  const clientViolations = Number.isFinite(Number(params.clientViolationsCount))
    ? Math.max(0, Math.round(Number(params.clientViolationsCount)))
    : 0;
  const clientIntegrity = normalizeIntegrityScore(params.clientIntegrityScore);

  let violationsCount = clientViolations;
  let integrityScore = clientIntegrity;

  for (const session of params.serverSessions) {
    if (Number.isFinite(session.violationsCount)) {
      violationsCount = Math.max(violationsCount, Math.max(0, Math.round(session.violationsCount)));
    }
    if (Number.isFinite(session.integrityScore)) {
      integrityScore = Math.min(integrityScore, normalizeIntegrityScore(session.integrityScore));
    }
  }

  return { violationsCount, integrityScore };
}

export function computeCanViewExamAnswers(params: {
  role: string;
  userId: string;
  examCreatedById: string | null;
  isRetakeMode: boolean;
  hasSubmitted: boolean;
  showAnswerAfterSubmit: boolean;
}): boolean {
  if (params.role === "ADMIN") return true;
  if (params.examCreatedById && params.examCreatedById === params.userId) {
    return true;
  }
  return !params.isRetakeMode && params.hasSubmitted && params.showAnswerAfterSubmit;
}

async function resolveExplicitClassroom(
  classroomParam: string | null
): Promise<{ ok: true; classroom: { id: string; teacherId: string } | null } | { ok: false; response: NextResponse }> {
  if (!classroomParam) {
    return { ok: true, classroom: null };
  }
  const classroom = await prisma.classroom.findFirst({
    where: {
      OR: [{ id: classroomParam }, { classCode: classroomParam.toUpperCase() }],
    },
    select: { id: true, teacherId: true },
  });
  if (!classroom) {
    return {
      ok: false,
      response: NextResponse.json(
        { ok: false, error: "Không tìm thấy lớp học được chỉ định." },
        { status: 404 }
      ),
    };
  }
  return { ok: true, classroom };
}

async function resolveExplicitAssignment(params: {
  examId: string;
  assignmentIdParam: string | null;
  resolvedClassroomId: string | null;
}): Promise<
  | { ok: true; assignment: ResolvedAssignmentInfo | null; classroomId: string | null }
  | { ok: false; response: NextResponse }
> {
  const { examId, assignmentIdParam, resolvedClassroomId } = params;
  if (assignmentIdParam) {
    const found = await prisma.classroomAssignment.findFirst({
      where: {
        id: assignmentIdParam,
        examId,
        ...(resolvedClassroomId ? { classroomId: resolvedClassroomId } : {}),
      },
      select: ASSIGNMENT_SELECT,
    });
    if (!found) {
      return {
        ok: false,
        response: NextResponse.json(
          { ok: false, error: "Không tìm thấy bài kiểm tra được giao trong lớp học." },
          { status: 404 }
        ),
      };
    }
    return { ok: true, assignment: found, classroomId: found.classroomId };
  }

  if (resolvedClassroomId) {
    const found = await prisma.classroomAssignment.findFirst({
      where: { classroomId: resolvedClassroomId, examId },
      select: ASSIGNMENT_SELECT,
      orderBy: { createdAt: "desc" },
    });
    return { ok: true, assignment: found, classroomId: resolvedClassroomId };
  }

  return { ok: true, assignment: null, classroomId: null };
}

async function resolveStudentRoleAccess(params: {
  exam: { id: string; isPublished: boolean };
  userId: string;
  resolvedClassroomId: string | null;
  explicitAssignment: ResolvedAssignmentInfo | null;
  now: Date;
  enforceDueDate: boolean;
}): Promise<StudentExamAccessResult> {
  const { exam, userId, resolvedClassroomId, explicitAssignment, now, enforceDueDate } = params;

  if (resolvedClassroomId) {
    const membership = await prisma.classroomMember.findUnique({
      where: {
        classroomId_studentId: {
          classroomId: resolvedClassroomId,
          studentId: userId,
        },
      },
      select: { status: true },
    });

    if (!membership || membership.status !== "APPROVED") {
      return {
        ok: false,
        response: NextResponse.json(
          {
            ok: false,
            code: "CLASSROOM_NOT_APPROVED",
            error: "Bạn chưa được giáo viên duyệt tham gia lớp học này để làm bài thi.",
          },
          { status: 403 }
        ),
      };
    }
  }

  const approvedAssignments = await prisma.classroomAssignment.findMany({
    where: {
      examId: exam.id,
      classroom: {
        members: {
          some: { studentId: userId, status: "APPROVED" },
        },
      },
    },
    select: ASSIGNMENT_SELECT,
    orderBy: { createdAt: "desc" },
  });

  if (!exam.isPublished && approvedAssignments.length === 0) {
    return {
      ok: false,
      response: NextResponse.json(
        { ok: false, error: "Đề thi chưa được xuất bản hoặc chưa được giao cho lớp của bạn." },
        { status: 403 }
      ),
    };
  }

  const assignmentInfo = explicitAssignment ?? approvedAssignments[0] ?? null;
  const assignedClassroomId = assignmentInfo?.classroomId ?? resolvedClassroomId;

  if (assignmentInfo && now < assignmentInfo.startTime) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          ok: false,
          code: "ASSIGNMENT_NOT_STARTED",
          error: "Bài kiểm tra chưa đến thời gian mở đề.",
        },
        { status: 403 }
      ),
    };
  }

  if (enforceDueDate && assignmentInfo && assignmentInfo.allowLateSubmission === false && now > assignmentInfo.dueDate) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          ok: false,
          code: "ASSIGNMENT_OVERDUE",
          error: "Bài kiểm tra đã quá hạn nộp và không cho phép nộp muộn.",
        },
        { status: 403 }
      ),
    };
  }

  const hidesAnswer =
    assignmentInfo?.showAnswerAfterSubmit === false ||
    approvedAssignments.some((a) => a.showAnswerAfterSubmit === false);

  return {
    ok: true,
    assignedClassroomId,
    assignmentInfo,
    showAnswerAfterSubmit: !hidesAnswer,
    isPrivilegedViewer: false,
  };
}

export async function resolveStudentExamAccess(
  input: StudentExamAccessInput
): Promise<StudentExamAccessResult> {
  const { exam, user, classroomParam, assignmentIdParam, enforceDueDate = false } = input;
  const now = input.now ?? new Date();
  const isAdmin = user.role === "ADMIN";
  const isTeacher = user.role === "TEACHER";

  if (isTeacher && !canTeacherAccessExam({
    role: user.role,
    userId: user.id,
    isPublished: exam.isPublished,
    createdById: exam.createdById,
  })) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          ok: false,
          code: "DRAFT_EXAM_FORBIDDEN",
          error: "Bạn không có quyền xem hoặc truy cập đề thi nháp của giáo viên khác.",
        },
        { status: 403 }
      ),
    };
  }

  const classroomRes = await resolveExplicitClassroom(classroomParam);
  if (!classroomRes.ok) {
    return classroomRes;
  }

  if (isTeacher && classroomRes.classroom && classroomRes.classroom.teacherId !== user.id) {
    return {
      ok: false,
      response: NextResponse.json(
        { ok: false, error: "Bạn không có quyền truy cập lớp học của giáo viên khác." },
        { status: 403 }
      ),
    };
  }

  const assignmentRes = await resolveExplicitAssignment({
    examId: exam.id,
    assignmentIdParam,
    resolvedClassroomId: classroomRes.classroom?.id ?? null,
  });
  if (!assignmentRes.ok) {
    return assignmentRes;
  }

  if (!isAdmin && !isTeacher) {
    return resolveStudentRoleAccess({
      exam,
      userId: user.id,
      resolvedClassroomId: assignmentRes.classroomId,
      explicitAssignment: assignmentRes.assignment,
      now,
      enforceDueDate,
    });
  }

  let assignmentInfo = assignmentRes.assignment;
  let assignedClassroomId = assignmentRes.classroomId;

  if (!assignmentInfo) {
    assignmentInfo = await prisma.classroomAssignment.findFirst({
      where: {
        examId: exam.id,
        ...(isTeacher ? { classroom: { teacherId: user.id } } : {}),
      },
      select: ASSIGNMENT_SELECT,
      orderBy: { createdAt: "desc" },
    });
    if (assignmentInfo) {
      assignedClassroomId = assignmentInfo.classroomId;
    }
  }

  return {
    ok: true,
    assignedClassroomId,
    assignmentInfo,
    showAnswerAfterSubmit: true,
    isPrivilegedViewer: isAdmin || (exam.createdById !== null && exam.createdById === user.id),
  };
}
