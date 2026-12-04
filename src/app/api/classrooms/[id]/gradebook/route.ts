import { NextRequest, NextResponse } from "next/server";
import { requireAuthenticatedApi } from "@/lib/session-guard";
import { captureServerException } from "@/lib/observability";
import {
  buildClassroomGradebookCsv,
  computeClassroomGradebookAndRankings,
  resolveClassroomByIdOrCode,
} from "@/lib/classroom-helpers";

export const dynamic = "force-dynamic";

/**
 * GET /api/classrooms/[id]/gradebook
 * Xuất bảng điểm chi tiết của cả lớp (hỗ trợ JSON và xuất file CSV trực tiếp qua ?format=csv)
 */
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  // Chỉ Giáo viên phụ trách lớp và Admin mới có quyền xuất toàn bộ bảng điểm lớp học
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
        { ok: false, error: "Bạn chỉ có quyền xem và xuất bảng điểm của lớp do mình phụ trách." },
        { status: 403 }
      );
    }

    const gradebook = await computeClassroomGradebookAndRankings(classroom.id);
    if (!gradebook) {
      return NextResponse.json(
        { ok: false, error: "Không thể tổng hợp dữ liệu bảng điểm." },
        { status: 404 }
      );
    }

    const csvContent = buildClassroomGradebookCsv(gradebook);
    const { searchParams } = new URL(req.url);
    const format = searchParams.get("format")?.toLowerCase();

    if (format === "csv") {
      return new NextResponse(csvContent, {
        status: 200,
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="Bang_Diem_Lop_${classroom.classCode}.csv"`,
        },
      });
    }

    return NextResponse.json({
      ok: true,
      gradebook,
      csvContent,
      csvFilename: `Bang_Diem_Lop_${classroom.classCode}.csv`,
    });
  } catch (error: unknown) {
    const errMsg = error instanceof Error ? error.message : String(error);
    void captureServerException(error, { route: "GET /api/classrooms/[id]/gradebook" });
    return NextResponse.json(
      { ok: false, error: "Lỗi khi xuất bảng điểm lớp học: " + errMsg },
      { status: 500 }
    );
  }
}
