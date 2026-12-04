import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuthenticatedApi } from "@/lib/session-guard";
import { captureServerException, logStructuredEvent } from "@/lib/observability";
import { normalizeIntegrityScore } from "@/lib/exam-grading";
import {
  storeProctorSnapshot,
  type ProctorSnapshotStorageKind,
} from "@/lib/proctor-storage";

export const dynamic = "force-dynamic";

interface ProctorViolationEvent {
  type?: string;
  detail?: string;
  details?: string;
  timestamp?: string;
  snapshot?: string | null;
  hasSnapshot?: boolean;
  [key: string]: unknown;
}

function getErrorMessage(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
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
    const classroom = await prisma.classroom.findFirst({
      where: {
        OR: [{ id: classroomId }, { classCode: classroomId.toUpperCase() }],
      },
      select: { id: true, teacherId: true },
    });

    if (!classroom) {
      return NextResponse.json(
        { ok: false, error: "Không tìm thấy lớp học." },
        { status: 404 }
      );
    }

    if (auth.user.role === "TEACHER" && classroom.teacherId !== auth.user.id) {
      return NextResponse.json(
        { ok: false, error: "Bạn chỉ có quyền theo dõi phòng thi của lớp do mình phụ trách." },
        { status: 403 }
      );
    }

    // 1. Tự động chuyển các phiên không còn nhịp tim (>35 giây) sang trạng thái OFFLINE (ngắt camera)
    const offlineThreshold = new Date(Date.now() - 35 * 1000);
    await prisma.liveProctorSession
      .updateMany({
        where: {
          classroomId: classroom.id,
          status: "ACTIVE",
          updatedAt: { lt: offlineThreshold },
        },
        data: {
          status: "OFFLINE",
          cameraActive: false,
        },
      })
      .catch((e) =>
        logStructuredEvent("error", "proctoring_offline_session_update_failed", {
          error: getErrorMessage(e),
        })
      );

    // 2. Lấy các phiên giám sát trong vòng 2 giờ gần nhất
    const twoHoursAgo = new Date(Date.now() - 2 * 60 * 60 * 1000);

    const rawSessions = await prisma.liveProctorSession.findMany({
      where: {
        classroomId: classroom.id,
        updatedAt: { gte: twoHoursAgo },
      },
      orderBy: { updatedAt: "desc" },
    });

    // Gom nhóm và khử trùng lặp theo studentId: mỗi học sinh duy nhất 1 thẻ camera mới nhất
    const studentMap = new Map<string, (typeof rawSessions)[0]>();
    const redundantIds: string[] = [];

    for (const s of rawSessions) {
      if (!studentMap.has(s.studentId)) {
        studentMap.set(s.studentId, s);
      } else {
        redundantIds.push(s.id);
      }
    }

    // Tự động dọn dẹp các phiên trùng lặp trong DB ở nền (background cleanup)
    if (redundantIds.length > 0) {
      prisma.liveProctorSession
        .deleteMany({ where: { id: { in: redundantIds } } })
        .catch((e) =>
          logStructuredEvent("error", "proctoring_redundant_session_cleanup_failed", {
            error: getErrorMessage(e),
          })
        );
    }

    const sessions = Array.from(studentMap.values());

    return NextResponse.json({
      ok: true,
      sessions: sessions.map((s) => {
        let parsedEvents: ProctorViolationEvent[] = [];
        try {
          const rawEvents: unknown = JSON.parse(s.eventsLogJson || "[]");
          if (Array.isArray(rawEvents)) {
            parsedEvents = rawEvents.map((ev: ProctorViolationEvent) => ({
              ...ev,
              detail: ev.detail || ev.details || "Vi phạm quy chế phòng thi",
              details: ev.details || ev.detail || "Vi phạm quy chế phòng thi",
            }));
          }
        } catch (parseErr) {
          logStructuredEvent("warn", "proctoring_events_log_parse_failed", {
            sessionId: s.id,
            error: getErrorMessage(parseErr),
          });
        }

        return {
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
          latestSnapshot: s.latestSnapshot,
          eventsLog: parsedEvents,
          teacherAction: s.teacherAction,
          teacherMessage: s.teacherMessage,
          updatedAt: s.updatedAt,
        };
      }),
    });
  } catch (err: unknown) {
    void captureServerException(err, { route: "GET /api/classrooms/[id]/proctoring" });
    return NextResponse.json(
      { ok: false, error: "Lỗi tải dữ liệu phòng giám sát: " + getErrorMessage(err) },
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
    // Chuẩn hóa ID lớp học (hỗ trợ cả classCode và CUID)
    const classroom = await prisma.classroom.findFirst({
      where: {
        OR: [{ id: classroomId }, { classCode: classroomId.toUpperCase() }],
      },
      select: { id: true, teacherId: true },
    });

    if (!classroom) {
      return NextResponse.json(
        { ok: false, error: "Không tìm thấy lớp học." },
        { status: 404 }
      );
    }

    const targetClassroomId = classroom.id;

    // Xác minh học sinh đã được duyệt (APPROVED) vào lớp học trước khi gửi proctoring
    if (auth.user.role === "STUDENT") {
      const membership = await prisma.classroomMember.findUnique({
        where: {
          classroomId_studentId: {
            classroomId: targetClassroomId,
            studentId: auth.user.id,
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

    const rawText = await req.text();
    let body: {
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
    } = {};
    try {
      body = rawText ? JSON.parse(rawText) : {};
    } catch {
      return NextResponse.json(
        { ok: false, error: "Dữ liệu giám sát không hợp lệ." },
        { status: 400 }
      );
    }

    const {
      assignmentId,
      examId,
      currentQuestion = 1,
      totalQuestions = 28,
      timeLeftSeconds = 3000,
      violationsCount = 0,
      integrityScore = 100,
      cameraActive = false,
      snapshotBase64,
      violationType,
      violationDetail,
      violationDetails,
      eventType,
      status = "ACTIVE",
    } = body;

    const studentId = auth.user.id;
    const studentName = auth.user.fullName || "Học sinh";
    const studentEmail = auth.user.email;

    // Nếu học sinh rời phòng thi (tab close / unmount) -> cập nhật OFFLINE, nhưng KHÔNG ghi đè SUBMITTED hoặc DISQUALIFIED
    if (status === "OFFLINE" || status === "LEFT") {
      await prisma.liveProctorSession.updateMany({
        where: {
          classroomId: targetClassroomId,
          studentId,
          status: { notIn: ["SUBMITTED", "DISQUALIFIED"] },
        },
        data: {
          status: "OFFLINE",
          cameraActive: false,
        },
      });
      return NextResponse.json({ ok: true, status: "OFFLINE" });
    }

    let storedUrl: string | null = null;
    let snapshotStorage: ProctorSnapshotStorageKind | null = null;

    if (
      snapshotBase64 !== undefined &&
      snapshotBase64 !== null &&
      snapshotBase64 !== ""
    ) {
      if (typeof snapshotBase64 !== "string") {
        return NextResponse.json(
          { ok: false, error: "Định dạng ảnh giám sát không hợp lệ." },
          { status: 400 }
        );
      }

      const snapshotResult = await storeProctorSnapshot({
        snapshotBase64,
        classroomId: targetClassroomId,
        studentId,
      });

      if (!snapshotResult.ok) {
        return NextResponse.json(
          {
            ok: false,
            code: snapshotResult.reason,
            error:
              "Ảnh giám sát không hợp lệ hoặc vượt quá giới hạn dung lượng (tối đa 200KB).",
          },
          { status: 400 }
        );
      }

      storedUrl = snapshotResult.url;
      snapshotStorage = snapshotResult.storage;
    }

    // Tìm các phiên giám sát hiện tại của học sinh trong lớp học này
    const existingSessions = await prisma.liveProctorSession.findMany({
      where: {
        classroomId: targetClassroomId,
        studentId,
      },
      orderBy: { updatedAt: "desc" },
    });

    const existing = existingSessions[0] || null;

    // Dọn dẹp triệt để bất kỳ bản ghi trùng lặp nào trước đó của cùng một học sinh
    if (existingSessions.length > 1) {
      const extraIds = existingSessions.slice(1).map((s) => s.id);
      await prisma.liveProctorSession
        .deleteMany({
          where: { id: { in: extraIds } },
        })
        .catch((e) =>
          logStructuredEvent("error", "proctoring_duplicate_session_delete_failed", {
            error: getErrorMessage(e),
          })
        );
    }

    const isSessionStart =
      eventType === "SESSION_START" ||
      (existing &&
        existing.status === "SUBMITTED" &&
        status === "ACTIVE");

    let eventsLog: ProctorViolationEvent[] = [];
    if (existing && !(isSessionStart && existing.examId !== examId)) {
      try {
        const parsed: unknown = JSON.parse(existing.eventsLogJson || "[]");
        if (Array.isArray(parsed)) eventsLog = parsed as ProctorViolationEvent[];
      } catch (parseErr) {
        logStructuredEvent("warn", "proctoring_existing_events_parse_failed", {
          sessionId: existing.id,
          error: getErrorMessage(parseErr),
        });
      }
    }

    // Nếu có sự kiện vi phạm mới thì bổ sung vào nhật ký (lưu cả detail & details, KHÔNG lưu raw base64 cắt cụt)
    if (violationType) {
      const detailText =
        violationDetail || violationDetails || "Vi phạm quy chế phòng thi";
      eventsLog.unshift({
        type: violationType,
        detail: detailText,
        details: detailText,
        timestamp: new Date().toISOString(),
        snapshot: snapshotStorage === "vercel-blob" ? storedUrl : null,
        hasSnapshot: Boolean(storedUrl),
      });
      eventsLog = eventsLog.slice(0, 20);
    }

    const parsedCurrentQ = Number.isFinite(Number(currentQuestion))
      ? Math.max(1, Math.round(Number(currentQuestion)))
      : existing?.currentQuestion || 1;
    const parsedTotalQ = Number.isFinite(Number(totalQuestions))
      ? Math.max(1, Math.round(Number(totalQuestions)))
      : existing?.totalQuestions || 28;
    const parsedTimeLeft = Number.isFinite(Number(timeLeftSeconds))
      ? Math.max(0, Math.round(Number(timeLeftSeconds)))
      : existing?.timeLeftSeconds ?? 3000;
    const parsedViolations = Number.isFinite(Number(violationsCount))
      ? Math.max(0, Math.round(Number(violationsCount)))
      : existing?.violationsCount ?? 0;
    const parsedIntegrity = normalizeIntegrityScore(integrityScore);

    let session;
    if (existing) {
      const shouldPreserveDisqualified =
        !isSessionStart &&
        existing.status === "DISQUALIFIED" &&
        existing.teacherAction === "FORCE_SUBMIT";

      session = await prisma.liveProctorSession.update({
        where: { id: existing.id },
        data: {
          examId: examId || existing.examId,
          ...(assignmentId ? { assignmentId } : {}),
          currentQuestion: parsedCurrentQ,
          totalQuestions: parsedTotalQ,
          timeLeftSeconds: parsedTimeLeft,
          violationsCount: parsedViolations,
          integrityScore: parsedIntegrity,
          cameraActive: Boolean(cameraActive),
          status: shouldPreserveDisqualified ? "DISQUALIFIED" : status,
          ...(isSessionStart
            ? { teacherAction: null, teacherMessage: null }
            : {}),
          ...(storedUrl ? { latestSnapshot: storedUrl } : {}),
          eventsLogJson: JSON.stringify(eventsLog),
        },
      });
    } else {
      session = await prisma.liveProctorSession.create({
        data: {
          classroomId: targetClassroomId,
          assignmentId: assignmentId || null,
          examId: examId || "",
          studentId,
          studentName,
          studentEmail,
          currentQuestion: parsedCurrentQ,
          totalQuestions: parsedTotalQ,
          timeLeftSeconds: parsedTimeLeft,
          violationsCount: parsedViolations,
          integrityScore: parsedIntegrity,
          cameraActive: Boolean(cameraActive),
          latestSnapshot: storedUrl,
          eventsLogJson: JSON.stringify(eventsLog),
          status,
          teacherAction: null,
          teacherMessage: null,
        },
      });
    }

    return NextResponse.json({
      ok: true,
      sessionId: session.id,
      teacherAction: session.teacherAction,
      teacherMessage: session.teacherMessage,
    });
  } catch (err: unknown) {
    void captureServerException(err, { route: "POST /api/classrooms/[id]/proctoring" });
    return NextResponse.json(
      { ok: false, error: "Lỗi ghi nhận giám sát: " + getErrorMessage(err) },
      { status: 500 }
    );
  }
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
    const classroom = await prisma.classroom.findFirst({
      where: {
        OR: [{ id: classroomId }, { classCode: classroomId.toUpperCase() }],
      },
      select: { id: true, teacherId: true },
    });

    if (!classroom) {
      return NextResponse.json(
        { ok: false, error: "Không tìm thấy lớp học." },
        { status: 404 }
      );
    }

    const body = await req.json();
    const { sessionId, action, message } = body || {};

    if (!action) {
      return NextResponse.json(
        { ok: false, error: "Thiếu action." },
        { status: 400 }
      );
    }

    // Luồng Học sinh: CHỈ cho phép xác nhận ACK_TEACHER_ACTION trên chính phiên của mình thuộc lớp này
    if (auth.user.role === "STUDENT") {
      if (action !== "ACK_TEACHER_ACTION") {
        return NextResponse.json(
          { ok: false, error: "Học sinh không có quyền thực hiện thao tác giám sát này." },
          { status: 403 }
        );
      }

      const targetSession = sessionId
        ? await prisma.liveProctorSession.findUnique({ where: { id: sessionId } })
        : await prisma.liveProctorSession.findFirst({
            where: { classroomId: classroom.id, studentId: auth.user.id },
            orderBy: { updatedAt: "desc" },
          });

      if (!targetSession || targetSession.classroomId !== classroom.id) {
        return NextResponse.json(
          { ok: false, error: "Không tìm thấy phiên giám sát trong lớp học này." },
          { status: 404 }
        );
      }

      if (targetSession.studentId !== auth.user.id) {
        return NextResponse.json(
          { ok: false, error: "Bạn không có quyền xác nhận phiên của học sinh khác." },
          { status: 403 }
        );
      }

      const updated = await prisma.liveProctorSession.update({
        where: { id: targetSession.id },
        data: {
          teacherAction: null,
          teacherMessage: null,
        },
      });

      return NextResponse.json({ ok: true, session: updated });
    }

    // Luồng Giáo viên / Admin: Kiểm tra quyền sở hữu lớp và phiên thuộc đúng lớp đó (Chống IDOR)
    if (auth.user.role === "TEACHER" && classroom.teacherId !== auth.user.id) {
      return NextResponse.json(
        { ok: false, error: "Bạn chỉ có quyền điều phối phòng thi của lớp do mình phụ trách." },
        { status: 403 }
      );
    }

    if (!sessionId) {
      return NextResponse.json(
        { ok: false, error: "Thiếu sessionId." },
        { status: 400 }
      );
    }

    const targetSession = await prisma.liveProctorSession.findUnique({
      where: { id: sessionId },
    });

    if (!targetSession || targetSession.classroomId !== classroom.id) {
      return NextResponse.json(
        { ok: false, error: "Không tìm thấy phiên giám sát trong lớp học này." },
        { status: 404 }
      );
    }

    if (!["WARNING", "FORCE_SUBMIT", "CLEAR"].includes(action)) {
      return NextResponse.json(
        { ok: false, error: "Lệnh giám sát không hợp lệ." },
        { status: 400 }
      );
    }

    const updated = await prisma.liveProctorSession.update({
      where: { id: targetSession.id },
      data: {
        teacherAction: action === "CLEAR" ? null : action,
        teacherMessage: action === "CLEAR" ? null : message || null,
        ...(action === "FORCE_SUBMIT" ? { status: "DISQUALIFIED" } : {}),
      },
    });

    return NextResponse.json({
      ok: true,
      session: updated,
    });
  } catch (err: unknown) {
    void captureServerException(err, { route: "PATCH /api/classrooms/[id]/proctoring" });
    return NextResponse.json(
      { ok: false, error: "Lỗi phát lệnh giáo viên: " + getErrorMessage(err) },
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
    const classroom = await prisma.classroom.findFirst({
      where: {
        OR: [{ id: classroomId }, { classCode: classroomId.toUpperCase() }],
      },
      select: { id: true, teacherId: true },
    });

    if (!classroom) {
      return NextResponse.json(
        { ok: false, error: "Không tìm thấy lớp học." },
        { status: 404 }
      );
    }

    if (auth.user.role === "TEACHER" && classroom.teacherId !== auth.user.id) {
      return NextResponse.json(
        { ok: false, error: "Bạn không có quyền dọn dẹp lớp này." },
        { status: 403 }
      );
    }

    await prisma.liveProctorSession.deleteMany({
      where: { classroomId: classroom.id },
    });

    return NextResponse.json({
      ok: true,
      message: "Đã dọn dẹp sạch toàn bộ phiên giám sát của lớp học.",
    });
  } catch (err: unknown) {
    void captureServerException(err, { route: "DELETE /api/classrooms/[id]/proctoring" });
    return NextResponse.json(
      { ok: false, error: "Lỗi xóa phiên giám sát: " + getErrorMessage(err) },
      { status: 500 }
    );
  }
}
