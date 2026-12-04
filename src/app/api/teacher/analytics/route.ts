import { NextRequest, NextResponse } from "next/server";
import { requireAuthenticatedApi } from "@/lib/session-guard";
import { generateClassroomAnalytics } from "@/lib/teacher-analytics";
import { captureServerException } from "@/lib/observability";

export const dynamic = "force-dynamic";

/**
 * GET /api/teacher/analytics
 * Phân tích Bản đồ Nhiệt Lỗ hổng Kiến thức Lớp học (Knowledge Gap Heatmap)
 * Cho phép lọc theo ?examId=... hoặc ?grade=...
 */
export async function GET(req: NextRequest) {
  const auth = await requireAuthenticatedApi(req, ["TEACHER", "ADMIN"]);
  if (!auth.ok) {
    return auth.response;
  }

  const { searchParams } = new URL(req.url);
  const examId = searchParams.get("examId") || undefined;
  const gradeParam = searchParams.get("grade");
  const grade = gradeParam ? Number(gradeParam) : undefined;

  try {
    const analytics = await generateClassroomAnalytics({
      teacherId: auth.user.role === "TEACHER" ? auth.user.id : undefined,
      examId,
      grade: [10, 11, 12].includes(grade as number) ? grade : undefined,
    });

    return NextResponse.json({
      ...analytics,
      teacher: {
        id: auth.user.id,
        fullName: auth.user.fullName,
        email: auth.user.email,
        role: auth.user.role,
      },
    });
  } catch (error: unknown) {
    void captureServerException(error, { route: "GET /api/teacher/analytics" });
    return NextResponse.json(
      {
        ok: false,
        error:
          "Lỗi phân tích bản đồ nhiệt lớp học: " +
          (error instanceof Error ? error.message : "Không xác định"),
      },
      { status: 500 }
    );
  }
}

/**
 * POST /api/teacher/analytics
 * Hỗ trợ lọc nâng cao qua JSON payload
 */
export async function POST(req: NextRequest) {
  const auth = await requireAuthenticatedApi(req, ["TEACHER", "ADMIN"]);
  if (!auth.ok) {
    return auth.response;
  }

  try {
    const body = await req.json().catch(() => ({}));
    const { examId, grade } = body;

    const numericGrade = grade ? Number(grade) : undefined;

    const analytics = await generateClassroomAnalytics({
      teacherId: auth.user.role === "TEACHER" ? auth.user.id : undefined,
      examId: examId ? String(examId) : undefined,
      grade: [10, 11, 12].includes(numericGrade as number) ? numericGrade : undefined,
    });

    return NextResponse.json({
      ...analytics,
      teacher: {
        id: auth.user.id,
        fullName: auth.user.fullName,
        email: auth.user.email,
        role: auth.user.role,
      },
    });
  } catch (error: unknown) {
    void captureServerException(error, { route: "POST /api/teacher/analytics" });
    return NextResponse.json(
      {
        ok: false,
        error:
          "Lỗi phân tích bản đồ nhiệt lớp học: " +
          (error instanceof Error ? error.message : "Không xác định"),
      },
      { status: 500 }
    );
  }
}
