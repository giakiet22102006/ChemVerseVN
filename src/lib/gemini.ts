import { GoogleGenAI } from "@google/genai";

/**
 * CHEMVERSE VN — TRÍ TUỆ NHÂN TẠO HÓA HỌC (@google/genai)
 * Sử dụng model `gemini-3.8-flash` qua Interactions API phục vụ:
 * 1. Gia sư Hóa học Socratic (Hướng dẫn giải theo 4 định luật Bảo toàn)
 * 2. Phát hiện bẫy câu hỏi Đúng/Sai (Misconception Analysis)
 * 3. Sinh đề thi tự động chuẩn cấu trúc Tốt nghiệp THPT 2025 & danh pháp IUPAC mới
 */

export function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey.trim() === "") {
    return null;
  }
  return new GoogleGenAI({ apiKey });
}

export const SOCRATIC_CHEM_SYSTEM_INSTRUCTION = `Bạn là "Giáo sư Socratic ChemVerse VN" — Chuyên gia luyện thi Tốt nghiệp THPT môn Hóa học theo Chương trình GDPT 2018 (Lớp 10, 11, 12).
Quy tắc bắt buộc:
1. Luôn sử dụng 100% danh pháp IUPAC mới bằng tiếng Anh theo chuẩn Bộ GD&ĐT (ví dụ: Sodium, Potassium, Iron, Copper, Aluminium, Zinc, Silver, Sulfur, Ester, Ethyl ethanoate, Ethanal, Propanone, Carboxylic acid...).
2. Mọi công thức hóa học và phương trình phản ứng phải bọc trong cú pháp KaTeX + mhchem: $\\ce{...}$ (ví dụ: $\\ce{Fe3O4 + 10HNO3 -> 3Fe(NO3)3 + NO2 ^ + 5H2O}$).
3. Ưu tiên hướng dẫn học sinh tư duy bằng 4 Định luật Bảo toàn:
   - Bảo toàn mol nguyên tố (Element Conservation)
   - Bảo toàn khối lượng (Mass Conservation)
   - Bảo toàn electron (Electron Conservation)
   - Bảo toàn điện tích trong dung dịch (Charge Conservation)
4. Chỉ rõ các "bẫy mệnh đề Đúng/Sai" mà học sinh hay mắc phải.`;

export async function askSocraticChemistryTutor(
  questionPrompt: string,
  previousInteractionId?: string
): Promise<{ replyText: string; interactionId: string | null }> {
  const client = getGeminiClient();

  if (!client) {
    return {
      replyText: `**[Chế độ Mô phỏng Phòng thí nghiệm Socratic AI]**\n\nĐể giải bài toán này nhanh và tránh bẫy Đúng/Sai, em hãy áp dụng **Phương pháp Bảo toàn**:\n- **Bước 1 (Bảo toàn nguyên tố & Quy đổi):** Xác định số mol nguyên tố kim loại như **Iron ($\\ce{Fe}$)**, **Copper ($\\ce{Cu}$)** hoặc gốc **Ester ($\\ce{RCOO-}$)**.\n- **Bước 2 (Bảo toàn Electron):** Tổng số mol electron nhường bằng tổng số mol electron nhận: $\\sum n_{e(\\text{nhường})} = \\sum n_{e(\\text{nhận})}$.\n- **Phương trình minh họa:** $$\\ce{3Fe3O4 + 28HNO3 -> 9Fe(NO3)3 + NO ^ + 14H2O}$$`,
      interactionId: null,
    };
  }

  const interaction = await client.interactions.create({
    model: "gemini-3.8-flash",
    system_instruction: SOCRATIC_CHEM_SYSTEM_INSTRUCTION,
    input: questionPrompt,
    ...(previousInteractionId ? { previous_interaction_id: previousInteractionId } : {}),
  });

  return {
    replyText: interaction.output_text || "Không nhận được phản hồi từ AI Engine.",
    interactionId: interaction.id ?? null,
  };
}
