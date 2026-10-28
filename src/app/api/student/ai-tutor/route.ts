import { NextRequest, NextResponse } from "next/server";
import { requireAuthenticatedApi } from "@/lib/session-guard";
import { askSocraticChemistryTutor } from "@/lib/gemini";
import { balanceRedoxReaction, FAMOUS_REDOX_REACTIONS } from "@/lib/chem-redox";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const auth = await requireAuthenticatedApi(req, ["STUDENT", "TEACHER", "ADMIN"]);
  if (!auth.ok) {
    return auth.response;
  }

  try {
    const body = await req.json();
    const { mode = "chat", message, equation, startCompound, targetCompound, previousInteractionId, persona = "socratic" } = body;

    if (mode === "reaction-chain") {
      const prompt = `Bạn là chuyên gia Hóa học THPT ChemVerse VN. Hãy thiết kế lộ trình chuỗi phản ứng chuyển hóa hóa học từ "${startCompound || "CH4"}" đến "${targetCompound || "Ester"}" theo chuẩn Chương trình GDPT 2018 (Lớp 10, 11, 12).
Quy tắc:
1. Trình bày từng giai đoạn chuyển hóa: Giai đoạn 1, Giai đoạn 2, Giai đoạn 3...
2. Mỗi giai đoạn nêu rõ:
   - Phương trình hóa học chuẩn cân bằng (bọc trong KaTeX $\\ce{...}$)
   - Điều kiện phản ứng (Nhiệt độ, chất xúc tác, dung môi)
   - Tên IUPAC của các chất tham gia và sản phẩm
   - Hiện tượng nhận biết nếu có trong phòng thí nghiệm
3. Tóm tắt 1 câu mẹo ghi nhớ để học sinh không bị bẫy trong đề thi tốt nghiệp THPT.`;
      const result = await askSocraticChemistryTutor(prompt);
      return NextResponse.json({
        ok: true,
        mode: "reaction-chain",
        replyText: result.replyText,
        startCompound,
        targetCompound,
      });
    }

    if (mode === "redox") {
      const solution = balanceRedoxReaction(equation || "Fe3O4 + HNO3");
      return NextResponse.json({
        ok: true,
        mode: "redox",
        solution,
        presets: Object.keys(FAMOUS_REDOX_REACTIONS),
      });
    }

    // Chat mode Socratic / Scientist Persona
    const result = await askSocraticChemistryTutor(
      message || "Làm sao áp dụng bảo toàn electron cho bài toán sắt tác dụng với HNO3?",
      previousInteractionId,
      persona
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
