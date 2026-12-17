import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuthenticatedApi } from "@/lib/session-guard";
import { captureServerException, logStructuredEvent } from "@/lib/observability";
import { scheduleBackgroundTask } from "@/lib/background";
import { truncateString } from "@/lib/payload-bounds";
import { normalizeIntegrityScore } from "@/lib/exam-grading";
import {
  deleteProctorSnapshots,
  storeProctorSnapshot,
  type ProctorSnapshotStorageKind,
} from "@/lib/proctor-storage";
import { computeNextProctorState } from "./_helpers";

export const dynamic = "force-dynamic";

const MAX_PROCTOR_POST_BYTES = 300 * 1024; // 300 KB hard cap on raw POST body

interface ProctorViolationEvent {
  type?: string;
  detail?: string;
  details?: string;
  timestamp?: string;
  snapshot?: string | null;
  hasSnapshot?: boolean;
  [key: string]: unknown;
}

interface ProctorPostBody {
  assignmentId?: string;
  examId?: string;
  currentQuestion?: number | string;
  totalQuestions?: number | string;
  timeLeftSeconds?: number | string;
  violationsCount?: number | string;
  integrityScore?: number | string;
  cameraActive?: boolean;
  snapshotBase64?: unknown;
  violationType?: string;
  violationDetail?: string;
  violationDetails?: string;
  eventType?: string;
  status?: string;
}

function getErrorMessage(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}

async function resolveClassroomForProctoring(classroomId: string) {
  return prisma.classroom.findFirst({
    where: {
      OR: [{ id: classroomId }, { classCode: classroomId.toUpperCase() }],
    },
    select: { id: true, teacherId: true },
  });
}

function parseEventsLog(rawJson: string | null | undefined, sessionId: string): ProctorViolationEvent[] {
  try {
    const parsed: unknown = JSON.parse(rawJson || "[]");
    if (!Array.isArray(parsed)) return [];
    return (parsed as ProctorViolationEvent[]).map((ev) => ({
      ...ev,
      detail: ev.detail || ev.details || "Vi phạm quy chế phòng thi",
      details: ev.details || ev.detail || "Vi phạm quy chế phòng thi",
    }));
  } catch (parseErr) {
    logStructuredEvent("warn", "proctoring_events_log_parse_failed", {
      sessionId,
      error: getErrorMessage(parseErr),
    });
    return [];
  }
}

function parseBoundedInt(raw: unknown, fallback: number, min: number): number {
  const n = Number(raw);
  return Number.isFinite(n) ? Math.max(min, Math.round(n)) : fallback;
}

async function authorizePostActor(
  classroom: { id: string; teacherId: string },
  user: { id: string; role: string }
): Promise<NextResponse | null> {
  if (user.role === "TEACHER" && classroom.teacherId !== user.id) {
    return NextResponse.json(
      { ok: false, error: "Bạn chỉ có quyền thao tác phòng thi của lớp do mình phụ trách." },
      { status: 403 }
    );
  }

  if (user.role === "STUDENT") {
    const membership = await prisma.classroomMember.findUnique({
      where: {
        classroomId_studentId: {
          classroomId: classroom.id,
          studentId: user.id,
        },
      },
      select: { status: true },
    });

    if (!membership || membership.status !== "APPROVED") {
      return NextResponse.json(
        {
          ok: false,
          code: "CLASSROOM_NOT_APPROVED",
          error: "Bạn chưa được giáo viên duyệt tham gia lớp học này.",
        },
        { status: 403 }
      );
    }
  }

  return null;
}

async function handleSnapshotUpload(params: {
  snapshotBase64: unknown;
  classroomId: string;
  studentId: string;
}): Promise<
  | { ok: true; storedUrl: string | null; snapshotStorage: ProctorSnapshotStorageKind | null }
  | { ok: false; response: NextResponse }
> {
  const { snapshotBase64, classroomId, studentId } = params;
  if (snapshotBase64 === undefined || snapshotBase64 === null || snapshotBase64 === "") {
    return { ok: true, storedUrl: null, snapshotStorage: null };
  }

  if (typeof snapshotBase64 !== "string") {
    return {
      ok: false,
      response: NextResponse.json(
        { ok: false, error: "Định dạng ảnh giám sát không hợp lệ." },
        { status: 400 }
      ),
    };
  }

  const snapshotResult = await storeProctorSnapshot({
    snapshotBase64,
    classroomId,
    studentId,
  });

  if (!snapshotResult.ok) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          ok: false,
          code: snapshotResult.reason,
          error: "Ảnh giám sát không hợp lệ hoặc vượt quá giới hạn dung lượng (tối đa 200KB).",
        },
        { status: 400 }
      ),
    };
  }

  return {
    ok: true,
    storedUrl: snapshotResult.url,
    snapshotStorage: snapshotResult.storage,
  };
}

function buildUpdatedEventsLog(params: {
  existing: { id: string; eventsLogJson: string; examId: string } | null;
  isDifferentExam: boolean;
  isSessionStart: boolean;
  violationType: string | undefined;
  violationDetail: string | undefined;
  violationDetails: string | undefined;
  snapshotStorage: ProctorSnapshotStorageKind | null;
  storedUrl: string | null;
}): ProctorViolationEvent[] {
  const {
    existing,
    isDifferentExam,
    isSessionStart,
    violationType,
    violationDetail,
    violationDetails,
    snapshotStorage,
    storedUrl,
  } = params;

  let eventsLog: ProctorViolationEvent[] =
    existing && !(isSessionStart && isDifferentExam)
      ? parseEventsLog(existing.eventsLogJson, existing.id)
      : [];

  if (violationType) {
    const safeType = truncateString(violationType, 64);
    const detailText =
      truncateString(violationDetail || violationDetails || "", 300) ||
      "Vi phạm quy chế phòng thi";
    if (safeType) {
      eventsLog.unshift({
        type: safeType,
        detail: detailText,
        details: detailText,
        timestamp: new Date().toISOString(),
        hasSnapshot: Boolean(storedUrl),
      });
      eventsLog = eventsLog.slice(0, 20);
    }
  }

  return eventsLog;
}

function buildProctorUpdatePayload(params: {
  existing: { id: string; examId: string };
  body: ProctorPostBody;
  commonFields: {
    currentQuestion: number;
    totalQuestions: number;
    timeLeftSeconds: number;
    violationsCount: number;
    integrityScore: number;
    cameraActive: boolean;
    status: string;
    eventsLogJson: string;
  };
  shouldClearTeacherAction: boolean;
  storedUrl: string | null;
}) {
  const { existing, body, commonFields, shouldClearTeacherAction, storedUrl } = params;
  return {
    ...commonFields,
    examId: body.examId || existing.examId,
    ...(body.assignmentId ? { assignmentId: body.assignmentId } : {}),
    ...(shouldClearTeacherAction ? { teacherAction: null, teacherMessage: null } : {}),
    ...(storedUrl ? { latestSnapshot: storedUrl } : {}),
  };
}

// 1. GET: Giáo viên lấy danh sách giám sát phòng thi thời gian thực
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuthenticatedApi(req, ["TEACHER", "ADMIN"]);
  if (!auth.ok) {
    return auth.response;
  }

  const { id: classroomId } = await params;

  try {
    const classroom = await resolveClassroomForProctoring(classroomId);
    if (!classroom) {
      return NextResponse.json({ ok: false, error: "Không tìm thấy lớp học." }, { status: 404 });
    }

    if (auth.user.role === "TEACHER" && classroom.teacherId !== auth.user.id) {
      return NextResponse.json(
        { ok: false, error: "Bạn chỉ có quyền theo dõi phòng thi của lớp do mình phụ trách." },
        { status: 403 }
      );
    }

    const offlineThreshold = new Date(Date.now() - 35 * 1000);
    await prisma.liveProctorSession
      .updateMany({
        where: {
          classroomId: classroom.id,
          status: "ACTIVE",
          updatedAt: { lt: offlineThreshold },
        },
        data: { status: "OFFLINE", cameraActive: false },
      })
      .catch((e) =>
        logStructuredEvent("error", "proctoring_offline_session_update_failed", {
          error: getErrorMessage(e),
        })
      );

    const twoHoursAgo = new Date(Date.now() - 2 * 60 * 60 * 1000);
    const rawSessions = await prisma.liveProctorSession.findMany({
      where: { classroomId: classroom.id, updatedAt: { gte: twoHoursAgo } },
      orderBy: { updatedAt: "desc" },
      take: 300,
    });

    const studentMap = new Map<string, (typeof rawSessions)[0]>();
    const redundantIds: string[] = [];
    const redundantSnapshotUrls: string[] = [];
    for (const s of rawSessions) {
      if (!studentMap.has(s.studentId)) {
        studentMap.set(s.studentId, s);
      } else {
        redundantIds.push(s.id);
        const kept = studentMap.get(s.studentId);
        if (s.latestSnapshot && s.latestSnapshot !== kept?.latestSnapshot) {
          redundantSnapshotUrls.push(s.latestSnapshot);
        }
      }
    }

    if (redundantIds.length > 0) {
      scheduleBackgroundTask(async () => {
        try {
          await prisma.liveProctorSession.deleteMany({
            where: { id: { in: redundantIds } },
          });
          if (redundantSnapshotUrls.length > 0) {
            await deleteProctorSnapshots(redundantSnapshotUrls);
          }
        } catch (e) {
          logStructuredEvent("error", "proctoring_redundant_session_cleanup_failed", {
            error: getErrorMessage(e),
          });
        }
      });
    }

    const sessions = Array.from(studentMap.values());
    return NextResponse.json({
      ok: true,
      sessions: sessions.map((s) => ({
        id: s.id,
        studentId: s.studentId,
        studentName: s.studentName,
        studentEmail: s.studentEmail,
        status: s.status,
        currentQuestion: s.currentQuestion,
        totalQuestions: s.totalQuestions,
        timeLeftSeconds: s.timeLeftSeconds,
        violationsCount: s.violationsCount,
        integrityScore: s.integrityScore,
        cameraActive: s.cameraActive,
        latestSnapshot: s.latestSnapshot
          ? `/api/classrooms/${classroom.id}/proctoring/snapshot?sessionId=${encodeURIComponent(s.id)}&v=${s.updatedAt.getTime()}`
          : null,
        eventsLog: parseEventsLog(s.eventsLogJson, s.id).map((ev) => ({
          ...ev,
          snapshot: null,
        })),
        teacherAction: s.teacherAction,
        teacherMessage: s.teacherMessage,
        updatedAt: s.updatedAt,
      })),
    });
  } catch (err: unknown) {
    scheduleBackgroundTask(() =>
      captureServerException(err, { route: "GET /api/classrooms/[id]/proctoring" })
    );
    return NextResponse.json(
      { ok: false, error: "Không thể tải dữ liệu phòng giám sát." },
      { status: 500 }
    );
  }
}

// 2. POST: Học sinh gửi nhịp tim (heartbeat), ảnh snapshot camera hoặc sự kiện vi phạm
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuthenticatedApi(req, ["STUDENT", "TEACHER", "ADMIN"]);
  if (!auth.ok) {
    return auth.response;
  }

  const { id: classroomId } = await params;

  try {
    const classroom = await resolveClassroomForProctoring(classroomId);
    if (!classroom) {
      return NextResponse.json({ ok: false, error: "Không tìm thấy lớp học." }, { status: 404 });
    }

    const authError = await authorizePostActor(classroom, auth.user);
    if (authError) {
      return authError;
    }

    const rawText = await req.text();
    if (Buffer.byteLength(rawText, "utf8") > MAX_PROCTOR_POST_BYTES) {
      return NextResponse.json(
        {
          ok: false,
          code: "PAYLOAD_TOO_LARGE",
          error: "Dữ liệu giám sát vượt quá giới hạn dung lượng cho phép (300KB).",
        },
        { status: 413 }
      );
    }

    let body: ProctorPostBody = {};
    try {
      body = rawText ? (JSON.parse(rawText) as ProctorPostBody) : {};
    } catch {
      return NextResponse.json(
        { ok: false, error: "Dữ liệu giám sát không hợp lệ." },
        { status: 400 }
      );
    }

    const targetClassroomId = classroom.id;
    const studentId = auth.user.id;
    const incomingStatus = body.status || "ACTIVE";

    if (incomingStatus === "OFFLINE" || incomingStatus === "LEFT") {
      await prisma.liveProctorSession.updateMany({
        where: {
          classroomId: targetClassroomId,
          studentId,
          status: { notIn: ["SUBMITTED", "DISQUALIFIED"] },
        },
        data: { status: "OFFLINE", cameraActive: false },
      });
      return NextResponse.json({ ok: true, status: "OFFLINE" });
    }

    const uploadRes = await handleSnapshotUpload({
      snapshotBase64: body.snapshotBase64,
      classroomId: targetClassroomId,
      studentId,
    });
    if (!uploadRes.ok) {
      return uploadRes.response;
    }

    const { storedUrl, snapshotStorage } = uploadRes;
    const parsedIntegrity = normalizeIntegrityScore(body.integrityScore ?? 100);

    const redundantSnapshotUrls: string[] = [];

    const session = await prisma.$transaction(async (tx) => {
      const existingSessions = await tx.liveProctorSession.findMany({
        where: { classroomId: targetClassroomId, studentId },
        orderBy: { updatedAt: "desc" },
      });

      const existing = existingSessions[0] || null;
      if (existingSessions.length > 1) {
        const extraSessions = existingSessions.slice(1);
        const extraIds = extraSessions.map((s) => s.id);
        const activeSnapshotUrl = storedUrl || existing?.latestSnapshot || null;
        for (const extra of extraSessions) {
          if (extra.latestSnapshot && extra.latestSnapshot !== activeSnapshotUrl) {
            redundantSnapshotUrls.push(extra.latestSnapshot);
          }
        }
        await tx.liveProctorSession.deleteMany({ where: { id: { in: extraIds } } });
      }

      const nextMetrics = {
        currentQuestion: parseBoundedInt(body.currentQuestion, existing?.currentQuestion || 1, 1),
        totalQuestions: parseBoundedInt(body.totalQuestions, existing?.totalQuestions || 28, 1),
        timeLeftSeconds: parseBoundedInt(body.timeLeftSeconds, existing?.timeLeftSeconds ?? 3000, 0),
        violationsCount: parseBoundedInt(body.violationsCount, existing?.violationsCount ?? 0, 0),
      };

      const nextState = computeNextProctorState({
        existing,
        incomingStatus,
        incomingExamId: body.examId,
        eventType: body.eventType,
        parsedViolations: nextMetrics.violationsCount,
        parsedIntegrity,
      });

      const isSessionStart =
        body.eventType === "SESSION_START" ||
        Boolean(existing && existing.status === "SUBMITTED" && incomingStatus === "ACTIVE");

      const eventsLog = buildUpdatedEventsLog({
        existing,
        isDifferentExam: nextState.isDifferentExam,
        isSessionStart,
        violationType: body.violationType,
        violationDetail: body.violationDetail,
        violationDetails: body.violationDetails,
        snapshotStorage,
        storedUrl,
      });

      const commonFields = {
        currentQuestion: nextMetrics.currentQuestion,
        totalQuestions: nextMetrics.totalQuestions,
        timeLeftSeconds: nextMetrics.timeLeftSeconds,
        violationsCount: nextState.violationsCount,
        integrityScore: nextState.integrityScore,
        cameraActive: Boolean(body.cameraActive),
        status: nextState.status,
        eventsLogJson: JSON.stringify(eventsLog),
      };

      if (existing) {
        return tx.liveProctorSession.update({
          where: { id: existing.id },
          data: buildProctorUpdatePayload({
            existing,
            body,
            commonFields,
            shouldClearTeacherAction: nextState.shouldClearTeacherAction,
            storedUrl,
          }),
        });
      }

      return tx.liveProctorSession.create({
        data: {
          ...commonFields,
          classroomId: targetClassroomId,
          assignmentId: body.assignmentId || null,
          examId: body.examId || "",
          studentId,
          studentName: auth.user.fullName || "Học sinh",
          studentEmail: auth.user.email,
          latestSnapshot: storedUrl,
          teacherAction: null,
          teacherMessage: null,
        },
      });
    });

    if (redundantSnapshotUrls.length > 0) {
      scheduleBackgroundTask(() => deleteProctorSnapshots(redundantSnapshotUrls));
    }

    return NextResponse.json({
      ok: true,
      sessionId: session.id,
      status: session.status,
      teacherAction: session.teacherAction,
      teacherMessage: session.teacherMessage,
    });
  } catch (err: unknown) {
    scheduleBackgroundTask(() =>
      captureServerException(err, { route: "POST /api/classrooms/[id]/proctoring" })
    );
    return NextResponse.json(
      { ok: false, error: "Lỗi ghi nhận giám sát phòng thi." },
      { status: 500 }
    );
  }
}

async function handleStudentAckAction(params: {
  classroomId: string;
  studentId: string;
  sessionId?: string;
}): Promise<NextResponse> {
  const { classroomId, studentId, sessionId } = params;
  const targetSession = sessionId
    ? await prisma.liveProctorSession.findUnique({ where: { id: sessionId } })
    : await prisma.liveProctorSession.findFirst({
        where: { classroomId, studentId },
        orderBy: { updatedAt: "desc" },
      });

  if (!targetSession || targetSession.classroomId !== classroomId) {
    return NextResponse.json(
      { ok: false, error: "Không tìm thấy phiên giám sát trong lớp học này." },
      { status: 404 }
    );
  }

  if (targetSession.studentId !== studentId) {
    return NextResponse.json(
      { ok: false, error: "Bạn không có quyền xác nhận phiên của học sinh khác." },
      { status: 403 }
    );
  }

  // Không cho phép học sinh tự ACK để xóa lệnh FORCE_SUBMIT
  if (targetSession.teacherAction === "FORCE_SUBMIT" || targetSession.status === "DISQUALIFIED") {
    return NextResponse.json({ ok: true, session: targetSession });
  }

  const updated = await prisma.liveProctorSession.update({
    where: { id: targetSession.id },
    data: { teacherAction: null, teacherMessage: null },
  });

  return NextResponse.json({ ok: true, session: updated });
}

async function handleTeacherPatchAction(params: {
  classroomId: string;
  sessionId: unknown;
  action: string;
  message: unknown;
}): Promise<NextResponse> {
  const { classroomId, sessionId, action, message } = params;
  if (!sessionId || typeof sessionId !== "string") {
    return NextResponse.json({ ok: false, error: "Thiếu sessionId." }, { status: 400 });
  }

  const targetSession = await prisma.liveProctorSession.findUnique({ where: { id: sessionId } });
  if (!targetSession || targetSession.classroomId !== classroomId) {
    return NextResponse.json(
      { ok: false, error: "Không tìm thấy phiên giám sát trong lớp học này." },
      { status: 404 }
    );
  }

  if (!["WARNING", "FORCE_SUBMIT", "CLEAR"].includes(action)) {
    return NextResponse.json({ ok: false, error: "Lệnh giám sát không hợp lệ." }, { status: 400 });
  }

  const safeTeacherMessage =
    action === "CLEAR"
      ? null
      : typeof message === "string"
        ? truncateString(message, 500) || null
        : null;

  const updated = await prisma.liveProctorSession.update({
    where: { id: targetSession.id },
    data: {
      teacherAction: action === "CLEAR" ? null : action,
      teacherMessage: safeTeacherMessage,
      ...(action === "FORCE_SUBMIT" ? { status: "DISQUALIFIED" } : {}),
      ...(action === "CLEAR" && targetSession.status === "DISQUALIFIED" ? { status: "ACTIVE" } : {}),
    },
  });

  return NextResponse.json({ ok: true, session: updated });
}

// 3. PATCH: Giáo viên phát lệnh nhắc nhở/đình chỉ hoặc Học sinh xác nhận (ACK_TEACHER_ACTION)
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuthenticatedApi(req, ["STUDENT", "TEACHER", "ADMIN"]);
  if (!auth.ok) {
    return auth.response;
  }

  const { id: classroomId } = await params;

  try {
    const classroom = await resolveClassroomForProctoring(classroomId);
    if (!classroom) {
      return NextResponse.json({ ok: false, error: "Không tìm thấy lớp học." }, { status: 404 });
    }

    const body = await req.json();
    const { sessionId, action, message } = body || {};

    if (!action) {
      return NextResponse.json({ ok: false, error: "Thiếu action." }, { status: 400 });
    }

    if (auth.user.role === "STUDENT") {
      if (action !== "ACK_TEACHER_ACTION") {
        return NextResponse.json(
          { ok: false, error: "Học sinh không có quyền thực hiện thao tác giám sát này." },
          { status: 403 }
        );
      }
      return handleStudentAckAction({
        classroomId: classroom.id,
        studentId: auth.user.id,
        sessionId: typeof sessionId === "string" ? sessionId : undefined,
      });
    }

    if (auth.user.role === "TEACHER" && classroom.teacherId !== auth.user.id) {
      return NextResponse.json(
        { ok: false, error: "Bạn chỉ có quyền điều phối phòng thi của lớp do mình phụ trách." },
        { status: 403 }
      );
    }

    return handleTeacherPatchAction({
      classroomId: classroom.id,
      sessionId,
      action: String(action),
      message,
    });
  } catch (err: unknown) {
    scheduleBackgroundTask(() =>
      captureServerException(err, { route: "PATCH /api/classrooms/[id]/proctoring" })
    );
    return NextResponse.json(
      { ok: false, error: "Lỗi phát lệnh giám sát phòng thi." },
      { status: 500 }
    );
  }
}

// 4. DELETE: Giáo viên làm sạch / xóa tất cả các phiên giám sát của lớp
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuthenticatedApi(req, ["TEACHER", "ADMIN"]);
  if (!auth.ok) {
    return auth.response;
  }

  const { id: classroomId } = await params;

  try {
    const classroom = await resolveClassroomForProctoring(classroomId);
    if (!classroom) {
      return NextResponse.json({ ok: false, error: "Không tìm thấy lớp học." }, { status: 404 });
    }

    if (auth.user.role === "TEACHER" && classroom.teacherId !== auth.user.id) {
      return NextResponse.json(
        { ok: false, error: "Bạn không có quyền dọn dẹp lớp này." },
        { status: 403 }
      );
    }

    const existingSnapshots = await prisma.liveProctorSession.findMany({
      where: { classroomId: classroom.id, latestSnapshot: { not: null } },
      select: { latestSnapshot: true },
    });
    const snapshotUrls = existingSnapshots
      .map((s) => s.latestSnapshot)
      .filter((u): u is string => typeof u === "string" && u.length > 0);

    await prisma.liveProctorSession.deleteMany({ where: { classroomId: classroom.id } });

    if (snapshotUrls.length > 0) {
      scheduleBackgroundTask(() => deleteProctorSnapshots(snapshotUrls));
    }

    return NextResponse.json({
      ok: true,
      message: "Đã dọn dẹp sạch toàn bộ phiên giám sát của lớp học.",
    });
  } catch (err: unknown) {
    scheduleBackgroundTask(() =>
      captureServerException(err, { route: "DELETE /api/classrooms/[id]/proctoring" })
    );
    return NextResponse.json(
      { ok: false, error: "Lỗi xóa phiên giám sát." },
      { status: 500 }
    );
  }
}
