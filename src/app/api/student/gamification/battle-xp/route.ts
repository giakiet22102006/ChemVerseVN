import { NextRequest, NextResponse } from "next/server";
import { requireAuthenticatedApi } from "@/lib/session-guard";
import { calculateBattleXp, getVietnamDateKey } from "@/lib/gamification";
import {
  awardStudentXp,
  getStudentGamificationSnapshot,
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

  if (!body || typeof body !== "object") {
    return NextResponse.json(
      { ok: false, code: "INVALID_PAYLOAD", error: "Payload kết quả trận đấu không hợp lệ." },
      { status: 400 }
    );
  }

  const payload = body as Record<string, unknown>;
  const rawMatchId = typeof payload.matchId === "string" ? payload.matchId.trim() : "";
  const cleanMatchId = rawMatchId.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 64);

  if (!cleanMatchId) {
    return NextResponse.json(
      { ok: false, code: "INVALID_MATCH_ID", error: "Mã trận đấu ChemBattle không hợp lệ." },
      { status: 400 }
    );
  }

  const correctCount = payload.correctCount;
  const maxCombo = payload.maxCombo;

  if (
    typeof correctCount !== "number" ||
    !Number.isFinite(correctCount) ||
    correctCount < 0 ||
    typeof maxCombo !== "number" ||
    !Number.isFinite(maxCombo) ||
    maxCombo < 0
  ) {
    return NextResponse.json(
      {
        ok: false,
        code: "INVALID_BATTLE_STATS",
        error: "Số câu đúng và chuỗi combo phải là số không âm hợp lệ.",
      },
      { status: 400 }
    );
  }

  try {
    const now = new Date();
    const dateKey = getVietnamDateKey(now);
    // Máy chủ tự tính XP và kẹp trần chống giả mạo từ client (tuyệt đối bỏ qua mọi trường xp gửi lên).
    const amount = calculateBattleXp(correctCount, maxCombo);

    const award = await awardStudentXp({
      userId: auth.user.id,
      sourceType: "CHEMBATTLE",
      sourceKey: `battle:${dateKey}:${cleanMatchId}`,
      amount,
      metadata: {
        matchId: cleanMatchId,
        correctCount: Math.min(20, Math.floor(correctCount)),
        maxCombo: Math.min(20, Math.floor(maxCombo)),
      },
      now,
    });

    const snapshot = await getStudentGamificationSnapshot(auth.user.id, now);

    return NextResponse.json({
      ok: true,
      awarded: award.awarded,
      alreadyAwarded: award.alreadyAwarded,
      cappedOut: award.cappedOut,
      snapshot,
    });
  } catch (error: unknown) {
    return apiErrorResponse(
      error,
      { route: "POST /api/student/gamification/battle-xp", userId: auth.user.id },
      "Không thể ghi nhận điểm kinh nghiệm ChemBattle."
    );
  }
}
