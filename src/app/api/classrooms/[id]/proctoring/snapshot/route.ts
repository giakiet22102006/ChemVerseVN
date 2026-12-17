import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuthenticatedApi } from "@/lib/session-guard";
import { captureServerException } from "@/lib/observability";
import { scheduleBackgroundTask } from "@/lib/background";
import { fetchProctorSnapshotStream } from "@/lib/proctor-storage";

export const dynamic = "force-dynamic";

const INLINE_DATA_URL_REGEX =
  /^data:(image\/(?:jpeg|jpg|webp|png));base64,([A-Za-z0-9+/=]+)$/;

const SNAPSHOT_CACHE_CONTROL = "private, max-age=15, must-revalidate";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuthenticatedApi(req, ["TEACHER", "ADMIN"]);
  if (!auth.ok) {
    return auth.response;
  }

  const { id: classroomId } = await params;
  const sessionId = req.nextUrl.searchParams.get("sessionId")?.trim() || "";
  if (!sessionId) {
    return NextResponse.json(
      { ok: false, error: "Thiếu tham số sessionId." },
      { status: 400 }
    );
  }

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

    if (auth.user.role !== "ADMIN" && classroom.teacherId !== auth.user.id) {
      return NextResponse.json(
        {
          ok: false,
          error: "Bạn chỉ có quyền xem ảnh giám sát của lớp do mình phụ trách.",
        },
        { status: 403 }
      );
    }

    const session = await prisma.liveProctorSession.findFirst({
      where: { id: sessionId, classroomId: classroom.id },
      select: { id: true, latestSnapshot: true },
    });

    if (!session || !session.latestSnapshot) {
      return NextResponse.json(
        { ok: false, error: "Không tìm thấy ảnh giám sát." },
        { status: 404 }
      );
    }

    const snapshotValue = session.latestSnapshot.trim();

    if (snapshotValue.startsWith("data:image/")) {
      const match = INLINE_DATA_URL_REGEX.exec(snapshotValue);
      if (!match) {
        return NextResponse.json(
          { ok: false, error: "Ảnh giám sát không hợp lệ." },
          { status: 404 }
        );
      }
      const mime = match[1] === "image/jpg" ? "image/jpeg" : match[1];
      const buffer = Buffer.from(match[2], "base64");
      return new NextResponse(new Uint8Array(buffer), {
        status: 200,
        headers: {
          "Content-Type": mime,
          "Cache-Control": SNAPSHOT_CACHE_CONTROL,
          "X-Content-Type-Options": "nosniff",
        },
      });
    }

    const upstream = await fetchProctorSnapshotStream(snapshotValue);
    if (!upstream || !upstream.body) {
      return NextResponse.json(
        { ok: false, error: "Không thể tải ảnh giám sát từ bộ lưu trữ." },
        { status: 404 }
      );
    }

    const contentType = upstream.headers.get("content-type") || "image/jpeg";
    return new NextResponse(upstream.body, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": SNAPSHOT_CACHE_CONTROL,
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (err: unknown) {
    scheduleBackgroundTask(() =>
      captureServerException(err, {
        route: "GET /api/classrooms/[id]/proctoring/snapshot",
      })
    );
    return NextResponse.json(
      { ok: false, error: "Lỗi khi tải ảnh giám sát phòng thi." },
      { status: 500 }
    );
  }
}
