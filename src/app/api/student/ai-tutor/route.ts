import { NextRequest, NextResponse } from "next/server";
import { requireAuthenticatedApi } from "@/lib/session-guard";
import { askSocraticChemistryTutor } from "@/lib/gemini";
import { balanceRedoxReaction, FAMOUS_REDOX_REACTIONS } from "@/lib/chem-redox";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const auth = await requireAuthenticatedApi(req, ["STUDENT"]);
  if (!auth.ok) {
    return auth.response;
  }

  try {
    const body = await req.json();
    const { mode = "chat", message, equation, previousInteractionId } = body;

    if (mode === "redox") {
      const solution = balanceRedoxReaction(equation || "Fe3O4 + HNO3");
      return NextResponse.json({
        ok: true,
        mode: "redox",
        solution,
        presets: Object.keys(FAMOUS_REDOX_REACTIONS),
      });
    }

    // Chat mode Socratic
    const result = await askSocraticChemistryTutor(
      message || "Làm sao áp dụng bảo toàn electron cho bài toán sắt tác dụng với HNO3?",
      previousInteractionId
    );

    return NextResponse.json({
      ok: true,
      mode: "chat",
      replyText: result.replyText,
      interactionId: result.interactionId,
    });
  } catch (error) {
    console.error("AI Tutor API Error:", error);
    return NextResponse.json(
      { ok: false, error: "Lỗi Gia sư AI: " + (error as Error).message },
      { status: 500 }
    );
  }
}
