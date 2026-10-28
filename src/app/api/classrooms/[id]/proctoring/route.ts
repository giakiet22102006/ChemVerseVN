import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuthenticatedApi } from "@/lib/session-guard";

export const dynamic = "force-dynamic";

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
      .catch((e) => console.error("Lỗi cập nhật OFFLINE session:", e));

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
    const studentMap = new Map<string, typeof rawSessions[0]>();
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
        .catch((e) => console.error("Lỗi dọn dẹp phiên trùng lặp:", e));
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
        latestSnapshot: s.latestSnapshot,
        eventsLog: JSON.parse(s.eventsLogJson || "[]"),
        teacherAction: s.teacherAction,
        teacherMessage: s.teacherMessage,
        updatedAt: s.updatedAt,
      })),
    });
  } catch (err: any) {
    console.error("Lỗi lấy danh sách proctoring:", err);
    return NextResponse.json(
      { ok: false, error: "Lỗi tải dữ liệu phòng giám sát: " + err.message },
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
      select: { id: true },
    });
    const targetClassroomId = classroom ? classroom.id : classroomId;

    const body = await req.json();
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
      status = "ACTIVE",
    } = body;

    const studentId = auth.user.id;
    const studentName = auth.user.fullName || "Học sinh";
    const studentEmail = auth.user.email;

    // Nếu học sinh rời phòng thi (tab close / unmount) -> cập nhật OFFLINE ngay lập tức
    if (status === "OFFLINE" || status === "LEFT") {
      await prisma.liveProctorSession.updateMany({
        where: {
          classroomId: targetClassroomId,
          studentId,
        },
        data: {
          status: "OFFLINE",
          cameraActive: false,
        },
      });
      return NextResponse.json({ ok: true, status: "OFFLINE" });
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
        .catch((e) => console.error("Lỗi xóa session trùng lặp:", e));
    }

    let eventsLog = existing ? JSON.parse(existing.eventsLogJson || "[]") : [];

    // Nếu có sự kiện vi phạm mới thì bổ sung vào nhật ký
    if (violationType) {
      eventsLog.unshift({
        type: violationType,
        detail: violationDetail || "Vi phạm quy chế phòng thi",
        timestamp: new Date().toISOString(),
        snapshot: snapshotBase64 ? snapshotBase64.slice(0, 300) + "..." : null,
      });
      // Giới hạn 20 sự kiện gần nhất
      eventsLog = eventsLog.slice(0, 20);
    }

    let session;
    if (existing) {
      session = await prisma.liveProctorSession.update({
        where: { id: existing.id },
        data: {
          examId: examId || existing.examId,
          ...(assignmentId ? { assignmentId } : {}),
          currentQuestion: Number(currentQuestion) || existing.currentQuestion,
          totalQuestions: Number(totalQuestions) || existing.totalQuestions,
          timeLeftSeconds: Number(timeLeftSeconds) || existing.timeLeftSeconds,
          violationsCount: Number(violationsCount),
          integrityScore: Number(integrityScore),
          cameraActive: Boolean(cameraActive),
          status,
          ...(snapshotBase64 ? { latestSnapshot: snapshotBase64 } : {}),
          eventsLogJson: JSON.stringify(eventsLog),
        },
      });
    } else {
      session = await prisma.liveProctorSession.create({
        data: {
          classroomId: targetClassroomId,
          assignmentId,
          examId,
          studentId,
          studentName,
          studentEmail,
          currentQuestion: Number(currentQuestion) || 1,
          totalQuestions: Number(totalQuestions) || 28,
          timeLeftSeconds: Number(timeLeftSeconds) || 3000,
          violationsCount: Number(violationsCount) || 0,
          integrityScore: Number(integrityScore) || 100,
          cameraActive: Boolean(cameraActive),
          latestSnapshot: snapshotBase64 || null,
          eventsLogJson: JSON.stringify(eventsLog),
          status,
        },
      });
    }

    return NextResponse.json({
      ok: true,
      teacherAction: session.teacherAction,
      teacherMessage: session.teacherMessage,
    });
  } catch (err: any) {
    console.error("Lỗi gửi proctoring heartbeat:", err);
    return NextResponse.json(
      { ok: false, error: "Lỗi ghi nhận giám sát: " + err.message },
      { status: 500 }
    );
  }
}

// 3. PATCH: Giáo viên phát lệnh nhắc nhở hoặc đình chỉ bài thi từ xa
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuthenticatedApi(req, ["TEACHER", "ADMIN"]);
  if (!auth.ok) {
    return auth.response;
  }

  const { id: classroomId } = await params;

  try {
    const body = await req.json();
    const { sessionId, action, message } = body;

    if (!sessionId || !action) {
      return NextResponse.json(
        { ok: false, error: "Thiếu sessionId hoặc action" },
        { status: 400 }
      );
    }

    const updated = await prisma.liveProctorSession.update({
      where: { id: sessionId },
      data: {
        teacherAction: action, // "WARNING" | "FORCE_SUBMIT" | "CLEAR"
        teacherMessage: message || null,
        ...(action === "FORCE_SUBMIT" ? { status: "DISQUALIFIED" } : {}),
      },
    });

    return NextResponse.json({
      ok: true,
      session: updated,
    });
  } catch (err: any) {
    console.error("Lỗi gửi lệnh giáo viên:", err);
    return NextResponse.json(
      { ok: false, error: "Lỗi phát lệnh giáo viên: " + err.message },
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
  } catch (err: any) {
    console.error("Lỗi xóa proctoring:", err);
    return NextResponse.json(
      { ok: false, error: "Lỗi xóa phiên giám sát: " + err.message },
      { status: 500 }
    );
  }
}
