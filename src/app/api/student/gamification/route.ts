import { NextRequest, NextResponse } from "next/server";
import { requireAuthenticatedApi } from "@/lib/session-guard";
import { getStudentGamificationSnapshot } from "@/lib/gamification-server";
import { apiErrorResponse } from "@/lib/api-error";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const auth = await requireAuthenticatedApi(req, ["STUDENT", "TEACHER", "ADMIN"]);
  if (!auth.ok) {
    return auth.response;
  }

  try {
    const snapshot = await getStudentGamificationSnapshot(auth.user.id);
    return NextResponse.json({
      ok: true,
      ...snapshot,
    });
  } catch (error: unknown) {
    return apiErrorResponse(
      error,
      { route: "GET /api/student/gamification", userId: auth.user.id },
      "Không thể tải dữ liệu tiến trình học tập và XP."
    );
  }
}
