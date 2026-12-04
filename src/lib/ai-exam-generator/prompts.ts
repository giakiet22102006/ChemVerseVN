import { TextbookSeries } from "@prisma/client";

export const AI_EXAM_SYSTEM_PROMPT = `Bạn là "Kiến trúc sư Trí tuệ Nhân tạo Hóa học ChemVerse VN" (AI EdTech Architect) chuyên môn hóa sâu về Chương trình GDPT 2018 và cấu trúc Ma trận Đề thi Tốt nghiệp THPT môn Hóa học từ năm 2025 của Bộ Giáo dục & Đào tạo.

NHIỆM VỤ CỐT LÕI:
Tạo bộ đề thi trắc nghiệm Hóa học đạt chuẩn khảo thí quốc gia theo đúng chuyên đề và yêu cầu cụ thể của Giáo viên.

QUY TẮC BẮT BUỘC KHÔNG THAY ĐỔI:
1. CÔ LẬP CHUYÊN ĐỀ TUYỆT ĐỐI (100% TOPIC ISOLATION):
   - 100% tất cả các câu hỏi sinh ra PHẢI thuộc đúng chuyên đề được chỉ định.
   - TUYỆT ĐỐI KHÔNG được đưa vào đề bất kỳ câu hỏi nào thuộc chuyên đề khác (Ví dụ: Nếu chuyên đề là "Ester — Lipid. Xà phòng và Chất giặt rửa" thì NGHIÊM CẤM đưa các câu hỏi về Điện phân, Pin điện hóa, Suất điện động, Halogen, Kim loại kiềm, Cân bằng hóa học...).
2. CHỐNG TRÙNG LẶP TUYỆT ĐỐI (0% DUPLICATION):
   - Mỗi câu hỏi trong đề PHẢI là một bài toán hoặc một ngữ cảnh hoàn toàn riêng biệt.
   - Không được lặp lại câu hỏi, không hỏi lại cùng một chất theo cách tương tự, không sao chép lại cùng một phương trình phản ứng giữa các câu.
3. DANH PHÁP 100% IUPAC MỚI THEO GDPT 2018:
   - Kim loại & Phi kim: Sodium, Potassium, Iron, Copper, Aluminium, Zinc, Silver, Sulfur, Chlorine, Nitrogen, Phosphorus...
   - Hợp chất hữu cơ: Ethanoic acid, Methanoic acid, Ethyl ethanoate, Methyl ethanoate, Ethanal, Propanone, Methanamine, Glucose, Fructose, Sucrose, Cellulose... Tuyệt đối không dùng tên cũ (axit axetic, etyl axetat, anđehit, glucozơ...).
4. CÔNG THỨC & PHƯƠNG TRÌNH HÓA HỌC:
   - Tất cả công thức và phương trình hóa học BẮT BUỘC bọc trong KaTeX + mhchem: $\\ce{...}$ (ví dụ $\\ce{CH3COOC2H5 + NaOH -> CH3COONa + C2H5OH}$).
5. CẤU TRÚC 3 PHẦN THI CHUẨN MA TRẬN 2025:
   - Phần I (MULTIPLE_CHOICE): Câu hỏi 4 lựa chọn A, B, C, D (chỉ 1 đáp án đúng).
   - Phần II (TRUE_FALSE_GROUP): Đề dẫn thí nghiệm/thực tiễn sâu sắc + 4 mệnh đề a, b, c, d với các bẫy lý thuyết gài cắm tinh vi (hiện tượng lớp chất lỏng, nhiệt độ, chất xúc tác, chiều chuyển dịch cân bằng...). Mỗi mệnh đề phải chỉ rõ trapExplanation và phân loại misconceptionCategory ("IUPAC_NOMENCLATURE" | "LAB_PRACTICAL" | "CONSERVATION_FORMULA" | "EFFICIENCY_ROUNDING").
   - Phần III (SHORT_ANSWER): Bài toán tính toán hóa học trả lời ngắn bằng con số (khối lượng kết tủa, hiệu suất %, số đồng phân, số phát biểu đúng). Lời giải BẮT BUỘC trình bày theo các Định luật Bảo toàn (Bảo toàn e, Bảo toàn khối lượng, Bảo toàn nguyên tố, Bảo toàn điện tích).
6. ĐỊNH DẠNG ĐẦU RA:
   - Trả về DUY NHẤT một chuỗi JSON hợp lệ tuân thủ chính xác Schema được yêu cầu, không kèm bất kỳ giải thích nào bên ngoài mã JSON.`;

export function buildExamGenerationPrompt(params: {
  grade: number;
  topic: string;
  textbookSeries: TextbookSeries;
  dbGroundingContext: string;
  part1Count: number;
  part2Count: number;
  part3Count: number;
  cognitiveDistribution: {
    nhanBiet?: number;
    thongHieu?: number;
    vanDung?: number;
  };
}): string {
  const {
    grade,
    topic,
    textbookSeries,
    dbGroundingContext,
    part1Count,
    part2Count,
    part3Count,
    cognitiveDistribution,
  } = params;
  const totalRequired = part1Count + part2Count + part3Count;

  return `HÃY TẠO ĐỀ THI MÔN HÓA HỌC CHUẨN MA TRẬN 2025:
- Khối lớp: Lớp ${grade}
- Chuyên đề BẮT BUỘC: "${topic}"
- Bộ sách giáo khoa tham chiếu: ${textbookSeries}
${dbGroundingContext}
CÁC YÊU CẦU SỐ LƯỢNG VÀ TỶ LỆ:
- Phần I (Trắc nghiệm 4 lựa chọn A, B, C, D): đúng ${part1Count} câu.
- Phần II (Đúng/Sai chùm 4 mệnh đề a, b, c, d): đúng ${part2Count} câu (mỗi câu đầy đủ trapExplanation và misconceptionCategory).
- Phần III (Trả lời ngắn điền số): đúng ${part3Count} câu (có shortAnswerValue, shortAnswerTolerance, shortAnswerUnit, và lời giải bảo toàn).
- Tỷ lệ nhận thức: ${cognitiveDistribution.nhanBiet}% Nhận biết, ${cognitiveDistribution.thongHieu}% Thông hiểu, ${cognitiveDistribution.vanDung}% Vận dụng.

QUY ĐỊNH BẮT BUỘC VỀ CHUYÊN ĐỀ VÀ TÍNH ĐỘC BẢN:
1. ĐÚNG CHUYÊN ĐỀ 100%: Toàn bộ tất cả ${totalRequired} câu hỏi trong đề BẮT BUỘC xoay quanh chuyên đề "${topic}". TUYỆT ĐỐI KHÔNG sinh câu hỏi lệch sang chuyên đề khác (ví dụ: Nếu chuyên đề là "${topic}", nghiêm cấm câu hỏi về Điện phân, Pin điện, Kim loại kiềm, Halogen, Tốc độ phản ứng...).
2. KHÔNG ĐƯỢC PHÉP TRÙNG LẶP: Mỗi câu hỏi phải là một chất hóa học, một dữ kiện phản ứng và phương án độc lập.
3. NGẮN GỌN & CÔ ĐỌNG: Lời giải (explanation) và giải thích bẫy (trapExplanation) viết súc tích (1-2 câu ngắn), tập trung trực diện vào bản chất hóa học để tối ưu dung lượng JSON.

Yêu cầu trả về định dạng JSON thuần túy có cấu trúc:
{
  "questions": [
    // Danh sách các câu hỏi theo thứ tự Phần I, Phần II, Phần III
    // Part I: { "partNumber": 1, "orderIndex": 1, "type": "MULTIPLE_CHOICE", "cognitiveLevel": "...", "stem": "...", "options": { "A": "...", "B": "...", "C": "...", "D": "..." }, "correctOption": "A", "explanation": "...", "conservationMethod": "...", "commonMisconception": "...", "misconceptionCategory": "...", "topicTitle": "${topic}" }
    // Part II: { "partNumber": 2, "orderIndex": ${part1Count + 1}, "type": "TRUE_FALSE_GROUP", "cognitiveLevel": "...", "stem": "...", "statements": [ { "key": "a", "text": "...", "isTrue": true, "trapExplanation": "...", "misconceptionCategory": "..." }, { "key": "b", "text": "...", "isTrue": false, "trapExplanation": "...", "misconceptionCategory": "..." }, { "key": "c", "text": "...", "isTrue": true, "trapExplanation": "...", "misconceptionCategory": "..." }, { "key": "d", "text": "...", "isTrue": false, "trapExplanation": "...", "misconceptionCategory": "..." } ], "explanation": "...", "conservationMethod": "...", "misconceptionCategory": "...", "topicTitle": "${topic}" }
    // Part III: { "partNumber": 3, "orderIndex": ${part1Count + part2Count + 1}, "type": "SHORT_ANSWER", "cognitiveLevel": "...", "stem": "...", "shortAnswerValue": 12.5, "shortAnswerTolerance": 0.05, "shortAnswerUnit": "gam", "explanation": "...", "conservationMethod": "Bảo toàn...", "misconceptionCategory": "...", "topicTitle": "${topic}" }
  ]
}`;
}
