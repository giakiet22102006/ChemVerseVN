import { NextRequest, NextResponse } from "next/server";
import { requireAuthenticatedApi } from "@/lib/session-guard";
import {
  completeStudentDailyQuest,
  GamificationError,
} from "@/lib/gamification-server";
import { apiErrorResponse } from "@/lib/api-error";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const auth = await requireAuthenticatedApi(req, ["STUDENT", "TEACHER", "ADMIN"]);
  if (!auth.ok) {
    return auth.response;
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { ok: false, code: "INVALID_JSON", error: "Dữ liệu yêu cầu không hợp lệ." },
      { status: 400 }
    );
  }

  const questId =
    body && typeof body === "object" && "questId" in body && typeof body.questId === "string"
      ? body.questId.trim()
      : "";

  if (!questId) {
    return NextResponse.json(
      { ok: false, code: "INVALID_QUEST_ID", error: "Thiếu mã nhiệm vụ hàng ngày hợp lệ." },
      { status: 400 }
    );
  }

  try {
    const result = await completeStudentDailyQuest(auth.user.id, questId);
    return NextResponse.json(result);
  } catch (error: unknown) {
    if (error instanceof GamificationError) {
      return NextResponse.json(
        { ok: false, code: error.code, error: error.message },
        { status: error.status }
      );
    }
    return apiErrorResponse(
      error,
      { route: "POST /api/student/gamification/quest", userId: auth.user.id, questId },
      "Không thể ghi nhận hoàn thành nhiệm vụ hàng ngày."
    );
  }
}
