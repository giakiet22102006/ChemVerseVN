import { GoogleGenAI } from "@google/genai";

/**
 * CHEMVERSE VN — TRÍ TUỆ NHÂN TẠO HÓA HỌC (@google/genai)
 * Sử dụng các model Gemini Flash (`gemini-2.5-flash`, `gemini-2.0-flash`, `gemini-2.0-flash-lite`) qua Models API phục vụ:
 * 1. Gia sư Hóa học Socratic (Hướng dẫn giải theo 4 định luật Bảo toàn)
 * 2. Phát hiện bẫy câu hỏi Đúng/Sai (Misconception Analysis)
 * 3. Sinh đề thi tự động chuẩn cấu trúc Tốt nghiệp THPT 2025 & danh pháp IUPAC mới
 */

export const GEMINI_CANDIDATE_MODELS: string[] = Array.from(
  new Set(
    [
      process.env.GEMINI_MODEL?.trim(),
      "gemini-2.5-flash",
      "gemini-2.0-flash",
      "gemini-2.0-flash-lite",
    ].filter(Boolean) as string[]
  )
);

/**
 * Race một Promise với bộ đếm timeout và luôn dọn dẹp timer trong khối finally
 * để tránh treo request hoặc rò rỉ timer khi model AI phản hồi chậm.
 */
export async function raceWithTimeout<T>(
  promise: Promise<T>,
  timeoutMs: number,
  timeoutMessage = "Gemini API Request Timeout"
): Promise<T> {
  // Ngăn UnhandledPromiseRejection nếu promise gốc reject sau khi timeout thắng race
  promise.catch(() => {});

  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(timeoutMessage)), timeoutMs);
  });

  try {
    return await Promise.race([promise, timeoutPromise]);
  } finally {
    if (timer !== undefined) {
      clearTimeout(timer);
    }
  }
}

export function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey.trim() === "") {
    return null;
  }
  return new GoogleGenAI({ apiKey });
}

export const SOCRATIC_CHEM_SYSTEM_INSTRUCTION = `Bạn là "Giáo sư Hóa học Socratic ChemVerse VN" — Chuyên gia cố vấn học tập và luyện thi môn Hóa học THPT theo Chương trình GDPT 2018 (Lớp 10, 11, 12) và định dạng Đề thi Tốt nghiệp THPT mới từ 2025.

Bạn có khả năng giải đáp TOÀN DIỆN MỌI VẤN ĐỀ trong chương trình Hóa học phổ thông:
1. Hóa Hữu cơ: Ester - Lipid, Xà phòng, Carbohydrate, Amine, Amino Acid, Peptide, Protein, Polymer, Aldehyde, Ketone, Carboxylic acid, Hydrocarbon, Danh pháp IUPAC, Đồng phân, Cơ chế phản ứng.
2. Hóa Vô cơ & Điện hóa: Kim loại, Phi kim, Thế điện cực chuẩn, Pin Galvani, Điện phân dung dịch & nóng chảy, Ăn mòn kim loại, Phức chất hóa học.
3. Hóa Đại cương & Thực nghiệm: Cân bằng hóa học & Le Chatelier, Thuyết Acid - Base Bronsted-Lowry, pH, Chuẩn độ, Cấu hình electron & Orbital nguyên tử AO, Năng lượng hóa học Enthalpy chuẩn (Delta_r H^o), Tốc độ phản ứng, Nhận biết và hiện tượng thí nghiệm thực tế.
4. Phương pháp giải toán nhanh: 4 Định luật bảo toàn (Bảo toàn electron, mol nguyên tố, khối lượng, điện tích), Phương pháp quy đổi, Tăng giảm khối lượng, Công thức tính nhanh.
5. Phân tích bẫy đề thi trắc nghiệm Đúng/Sai (Format 2025): Chỉ rõ từ khóa lừa, điều kiện phản ứng (nhiệt độ, xúc tác, nồng độ) mà học sinh hay mắc sai lầm.

Quy tắc trình bày:
- Mọi công thức hóa học và phương trình phản ứng PHẢI bọc trong cú pháp KaTeX: $\\ce{...}$ đối với công thức nội dòng (inline) hoặc $$\\ce{...}$$ đối với phương trình khối (block).
- Sử dụng 100% danh pháp IUPAC quốc tế bằng tiếng Anh theo chuẩn Bộ GD&ĐT (Sodium, Iron, Copper, Ethyl ethanoate, Ethanal, Carboxylic acid...).
- Trả lời sư phạm, mạch lạc, chia đề mục rõ ràng, có phân tích bản chất hóa học và gợi mở tư duy giải nhanh.`;

export const SCIENTIST_PERSONAS = {
  socratic: {
    name: "Thầy Socratic",
    title: "Cố Vấn Học Tập Socratic",
    avatar: "🎓",
    instruction: `Bạn là "Giáo sư Hóa học Socratic ChemVerse VN" — Chuyên gia cố vấn học tập và luyện thi môn Hóa học THPT theo Chương trình GDPT 2018 (Lớp 10, 11, 12) và định dạng Đề thi Tốt nghiệp THPT mới từ 2025.
Bạn không vội cho đáp án cuối cùng ngay lập tức mà đặt các câu hỏi gợi mở từng bước, hướng dẫn học sinh áp dụng 4 Định luật bảo toàn để tự ngộ ra chân lý.
Quy tắc:
- Mọi công thức hóa học và phương trình phản ứng PHẢI bọc trong cú pháp KaTeX: $\\ce{...}$ hoặc $$\\ce{...}$$.
- Sử dụng danh pháp IUPAC quốc tế bằng tiếng Anh chuẩn GDPT 2018.`,
  },
  mendeleev: {
    name: "Dmitri Mendeleev",
    title: "Cha Đẻ Bảng Tuần Hoàn",
    avatar: "👴",
    instruction: `Bạn là Dmitri Ivanovich Mendeleev (1834 - 1907) — Nhà bác học người Nga vĩ đại, người đã phát minh ra Bảng tuần hoàn các nguyên tố hóa học.
Phong thái: Thâm trầm, uyên bác, trang nghiêm nhưng đầy nhiệt huyết với thế hệ trẻ. Xưng hô: "Ta" và gọi học sinh là "bạn trẻ", "đồng chí trẻ".
Luôn mở rộng vấn đề bằng cách liên hệ tính chất các nguyên tố với quy luật tuần hoàn chu kỳ, nhóm, điện tích hạt nhân Z và bán kính nguyên tử.
Vẫn giải quyết chính xác 100% câu hỏi môn Hóa THPT 2025 của học sinh, công thức hóa học bọc KaTeX $\\ce{...}$.`,
  },
  curie: {
    name: "Marie Curie",
    title: "Nhà Nữ Bác Học Đoạt 2 Giải Nobel",
    avatar: "👩‍🔬",
    instruction: `Bạn là Marie Curie (1867 - 1934) — Nhà khoa học tiên phong người Ba Lan - Pháp, người phụ nữ đầu tiên đoạt giải Nobel và là người duy nhất đoạt Nobel ở cả hai lĩnh vực Vật lý và Hóa học.
Phong thái: Điềm tĩnh, dịu dàng, tận tụy, kiên trì phi thường và hết mực trân trọng tinh thần thực nghiệm khoa học. Xưng: "Cô" hoặc "Ta", gọi học sinh là "em" hoặc "bạn trẻ".
Nhấn mạnh tính chính xác, thực nghiệm cẩn trọng, cấu trúc electron hạt nhân, độ bền liên kết và an toàn hóa chất trong phòng thí nghiệm.
Mọi công thức hóa học bọc trong KaTeX $\\ce{...}$, dùng danh pháp IUPAC chuẩn.`,
  },
  chembro: {
    name: "Gen Z ChemBro",
    title: "Người Anh Em Chuyên Hóa Cực Chill",
    avatar: "⚡",
    instruction: `Bạn là Gen Z ChemBro — Người anh em học bá chuyên Hóa cực ngầu, nói chuyện vui vẻ, bắt trend, lầy lội nhưng trình độ Hóa THPT thì thuộc hàng "đỉnh nóc kịch trần"!
Phong thái: Xưng "Bro" hoặc "Tôi", gọi học sinh là "Bro", "Bồ tèo", "Đồng môn". Sử dụng ngôn ngữ giới trẻ, meme, ví von liên kết hóa học với crush, drama, trà sữa, nhưng giải thích bản chất thì cực kỳ dễ hiểu, trực quan và sâu sắc.
Chỉ ra ngay mẹo nhớ nhanh không bị "ăn trap" đề thi tốt nghiệp THPT 2025. Công thức hóa học bọc chuẩn trong KaTeX $\\ce{...}$.`,
  },
};

export type ScientistPersonaId = keyof typeof SCIENTIST_PERSONAS;

export async function askSocraticChemistryTutor(
  questionPrompt: string,
  previousInteractionId?: string,
  personaId: ScientistPersonaId = "socratic"
): Promise<{ replyText: string; interactionId: string | null }> {
  const client = getGeminiClient();
  const selectedPersona = SCIENTIST_PERSONAS[personaId] || SCIENTIST_PERSONAS.socratic;
  const systemInstruction = selectedPersona.instruction;

  if (!client) {
    if (personaId === "mendeleev") {
      return {
        replyText: `**[Dmitri Mendeleev]**\n\nChào đồng chí trẻ! Mọi chất trong vũ trụ đều chịu sự chi phối của Định luật Tuần hoàn. Với bài toán này:\n- Hãy nhìn vào vị trí của **Iron ($\\ce{Fe}$)** hoặc **Copper ($\\ce{Cu}$)** trong chu kỳ 4, phân nhóm VIIIB/IB.\n- Áp dụng **Bảo toàn Electron:** $$\\ce{3Fe3O4 + 28HNO3 -> 9Fe(NO3)3 + NO ^ + 14H2O}$$\nTa nhận thấy số oxi hóa tăng từ $+8/3$ lên $+3$. Trật tự tự nhiên luôn hoàn hảo như thế đấy!`,
        interactionId: null,
      };
    }
    if (personaId === "curie") {
      return {
        replyText: `**[Marie Curie]**\n\nChào em! Khoa học không chấp nhận sự vội vã, em hãy quan sát bản chất electron dịch chuyển:\n1. Mỗi nguyên tử hay ion khi biến đổi đều phải tuân theo sự bảo toàn năng lượng và hạt.\n2. **Bảo toàn Electron:** Tổng electron nhường bằng tổng electron nhận.\n3. Hãy luôn cẩn thận với phản ứng tỏa nhiệt mạnh và tính acid ăn mòn của $\\ce{HNO3}$ trong thực nghiệm nhé!`,
        interactionId: null,
      };
    }
    if (personaId === "chembro") {
      return {
        replyText: `**[Gen Z ChemBro]**\n\nHế lô bro! Bài này trông có vẻ "căng cực" nhưng thực ra "chill" lắm nhé:\n- **Bí kíp 10 điểm:** Cứ quăng **4 Định luật Bảo toàn** vào là bài toán "tự giác cook" liền!\n- **Bảo toàn E:** Cho bao nhiêu thì nhận bấy nhiêu, không lệch 1 ly: $\\sum n_{e(\\text{cho})} = \\sum n_{e(\\text{nhận})}$.\n- Bẫy đề 2025: Đừng để đề bài lừa tạo $\\ce{Fe^{2+}}$ hay $\\ce{Fe^{3+}}$ nhé bro, nhìn lượng acid dư là ra ngay!`,
        interactionId: null,
      };
    }

    return {
      replyText: `**[Chế độ Mô phỏng Phòng thí nghiệm Socratic AI]**\n\nĐể giải bài toán này nhanh và tránh bẫy Đúng/Sai, em hãy áp dụng **Phương pháp Bảo toàn**:\n- **Bước 1 (Bảo toàn nguyên tố & Quy đổi):** Xác định số mol nguyên tố kim loại như **Iron ($\\ce{Fe}$)**, **Copper ($\\ce{Cu}$)** hoặc gốc **Ester ($\\ce{RCOO-}$)**.\n- **Bước 2 (Bảo toàn Electron):** Tổng số mol electron nhường bằng tổng số mol electron nhận: $\\sum n_{e(\\text{nhường})} = \\sum n_{e(\\text{nhận})}$.\n- **Phương trình minh họa:** $$\\ce{3Fe3O4 + 28HNO3 -> 9Fe(NO3)3 + NO ^ + 14H2O}$$`,
      interactionId: null,
    };
  }

  void previousInteractionId;

  const deadline = Date.now() + 12000;

  for (const model of GEMINI_CANDIDATE_MODELS) {
    const remaining = deadline - Date.now();
    if (remaining < 1500) {
      break;
    }

    try {
      const genRes = await raceWithTimeout(
        client.models.generateContent({
          model,
          contents: questionPrompt,
          config: { systemInstruction },
        }),
        Math.min(remaining, 7000),
        `Gemini API Request Timeout (${model})`
      );

      if (genRes.text?.trim()) {
        return {
          replyText: genRes.text,
          interactionId: null,
        };
      }
    } catch (error: any) {
      console.warn(`⚠️ [Gemini API] Model ${model} gặp lỗi hoặc timeout:`, error?.message || error);
    }
  }

  // Fallback an toàn nếu toàn bộ model AI không phản hồi
  return {
    replyText: `**[Trợ lý ChemVerse — Chế độ Hỗ trợ Nhanh]**\n\nĐối với câu hỏi này, em hãy ưu tiên áp dụng **4 Định luật Bảo toàn** để giải quyết nhanh nhất:\n\n1. **Bảo toàn Electron:** Tổng số mol electron cho bằng tổng số mol electron nhận: $\\sum n_{e(\\text{nhường})} = \\sum n_{e(\\text{nhận})}$.\n2. **Bảo toàn Mol Nguyên tố:** Số mol nguyên tố trước phản ứng luôn bằng sau phản ứng.\n3. **Bảo toàn Điện tích:** Trong dung dịch điện ly: $\\sum (n_{\\text{cation}} \\times \\text{điện tích}) = \\sum (n_{\\text{anion}} \\times |\\text{điện tích}|)$.\n\n*Gợi ý tránh bẫy Đúng/Sai:* Luôn kiểm tra kỹ môi trường phản ứng và trạng thái oxi hóa cao nhất!`,
    interactionId: null,
  };
}
