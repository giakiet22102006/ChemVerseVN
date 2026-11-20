import { GoogleGenAI } from "@google/genai";
import { GEMINI_CANDIDATE_MODELS, raceWithTimeout } from "@/lib/gemini";
import { prisma } from "./prisma";
import { TextbookSeries, QuestionType } from "@prisma/client";

// ============================================================================
// CHEMVERSE VN — AI EXAM GENERATOR SERVICE & EDTECH ENGINE
// Chuẩn cấu trúc đề thi Tốt nghiệp THPT từ năm 2025 theo Chương trình GDPT 2018
// ============================================================================

export type CognitiveLevel = "NHAN_BIET" | "THONG_HIEU" | "VAN_DUNG";

export type MisconceptionCategory =
  | "IUPAC_NOMENCLATURE"      // Sai danh pháp IUPAC mới (nhầm tên gốc, tiền tố, đọc tên)
  | "LAB_PRACTICAL"          // Sai bản chất thí nghiệm (thứ tự hóa chất, hiện tượng, tách lớp)
  | "CONSERVATION_FORMULA"   // Sai công thức bảo toàn (Bảo toàn e, khối lượng, nguyên tố, điện tích)
  | "EFFICIENCY_ROUNDING";   // Quên hiệu suất phản ứng H% hoặc sai số làm tròn

export interface Part1Question {
  partNumber: 1;
  orderIndex: number;
  type: "MULTIPLE_CHOICE";
  cognitiveLevel: CognitiveLevel;
  stem: string;
  options: {
    A: string;
    B: string;
    C: string;
    D: string;
  };
  correctOption: "A" | "B" | "C" | "D";
  explanation: string;
  conservationMethod?: string;
  commonMisconception?: string;
  misconceptionCategory?: MisconceptionCategory;
  topicTitle?: string;
}

export interface Part2Statement {
  key: "a" | "b" | "c" | "d";
  text: string;
  isTrue: boolean;
  trapExplanation: string;
  misconceptionCategory?: MisconceptionCategory;
}

export interface Part2Question {
  partNumber: 2;
  orderIndex: number;
  type: "TRUE_FALSE_GROUP";
  cognitiveLevel: CognitiveLevel;
  stem: string;
  statements: Part2Statement[];
  explanation: string;
  conservationMethod?: string;
  commonMisconception?: string;
  misconceptionCategory?: MisconceptionCategory;
  topicTitle?: string;
}

export interface Part3Question {
  partNumber: 3;
  orderIndex: number;
  type: "SHORT_ANSWER";
  cognitiveLevel: CognitiveLevel;
  stem: string;
  shortAnswerValue: number;
  shortAnswerTolerance: number;
  shortAnswerUnit: string;
  explanation: string;
  conservationMethod: string;
  commonMisconception?: string;
  misconceptionCategory?: MisconceptionCategory;
  topicTitle?: string;
}

export type GeneratedQuestion = Part1Question | Part2Question | Part3Question;

export interface ExamGenerationOptions {
  grade: number; // 10, 11, 12
  topic: string; // Tên chuyên đề hoặc mã chuyên đề
  textbookSeries?: TextbookSeries;
  part1Count?: number; // Mặc định 18 câu
  part2Count?: number; // Mặc định 4 câu
  part3Count?: number; // Mặc định 6 câu
  cognitiveDistribution?: {
    nhanBiet?: number; // Tỷ lệ % hoặc số lượng
    thongHieu?: number;
    vanDung?: number;
  };
  title?: string;
  description?: string;
  saveToDatabase?: boolean;
  teacherUserId?: string;
}

export interface ExamGenerationResponse {
  ok: boolean;
  title: string;
  description: string;
  grade: number;
  topic: string;
  textbookSeries: TextbookSeries;
  durationMinutes: number;
  totalScore: number;
  isAiGenerated: boolean;
  aiModel?: string;
  fallbackUsed: boolean;
  warning?: string;
  stats: {
    totalQuestions: number;
    part1Count: number;
    part2Count: number;
    part3Count: number;
    cognitiveCounts: {
      NHAN_BIET: number;
      THONG_HIEU: number;
      VAN_DUNG: number;
    };
  };
  questions: GeneratedQuestion[];
  savedExam?: {
    id: string;
    code: string;
    createdById?: string;
  };
}

// ----------------------------------------------------------------------------
// 1. NGÂN HÀNG CÂU HỎI CHẤT LƯỢNG CAO DỰ PHÒNG (SMART FALLBACK BANK)
// Đảm bảo hệ thống vận hành 100% mượt mà ngay cả khi chưa có GEMINI_API_KEY
// Phân bố đủ 18 câu Phần I, 4 câu Phần II, 6 câu Phần III cho chuyên đề Ester - Lipid
// ----------------------------------------------------------------------------

export const FALLBACK_QUESTION_BANK: GeneratedQuestion[] = [
  // ==========================================================================
  // LỚP 12 — CHUYÊN ĐỀ 1: ESTER - LIPID. XÀ PHÒNG VÀ CHẤT GIẶT RỬA
  // ==========================================================================

  // --- PHẦN I: TRẮC NGHIỆM 4 LỰA CHỌN (18 CÂU ĐỘC NHẤT) ---
  {
    partNumber: 1,
    orderIndex: 1,
    type: "MULTIPLE_CHOICE",
    cognitiveLevel: "NHAN_BIET",
    stem: "Theo danh pháp thay thế IUPAC của Chương trình GDPT 2018, ester $\\ce{CH3COOCH2CH3}$ có tên gọi chuẩn xác là",
    options: {
      A: "Methyl ethanoate",
      B: "Ethyl ethanoate",
      C: "Ethyl propanoate",
      D: "Propyl ethanoate",
    },
    correctOption: "B",
    explanation: "Ester $\\ce{CH3COOCH2CH3}$ được cấu tạo từ gốc carboxylate ethanoate ($\\ce{CH3COO-}$) và gốc hydrocarbon ethyl ($-\\ce{C2H5}$), do đó danh pháp IUPAC là **Ethyl ethanoate**.",
    conservationMethod: "Quy tắc gọi tên ester IUPAC: Tên gốc alkyl R' + tên gốc carboxylate (RCOO- kết thúc bằng đuôi 'oate').",
    commonMisconception: "Học sinh thường nhầm lẫn giữa methyl ethanoate và ethyl ethanoate do đọc ngược vị trí các gốc.",
    misconceptionCategory: "IUPAC_NOMENCLATURE",
    topicTitle: "Ester — Lipid. Xà phòng và Chất giặt rửa",
  },
  {
    partNumber: 1,
    orderIndex: 2,
    type: "MULTIPLE_CHOICE",
    cognitiveLevel: "NHAN_BIET",
    stem: "Chất béo tristearin có công thức cấu tạo thu gọn là $(\\ce{C17H35COO})3\\ce{C3H5}$. Tên danh pháp IUPAC của acid béo tạo nên tristearin là",
    options: {
      A: "Hexadecanoic acid",
      B: "Octadecanoic acid",
      C: "Octadec-9-enoic acid",
      D: "Octadeca-9,12-dienoic acid",
    },
    correctOption: "B",
    explanation: "Acid stearic ($\\ce{C17H35COOH}$) có mạch no 18 carbon, tên IUPAC chuẩn là **Octadecanoic acid**.",
    conservationMethod: "Nhận diện danh pháp IUPAC acid béo no chuỗi 18C: Octadecane + oic acid = Octadecanoic acid.",
    commonMisconception: "Dễ nhầm với acid palmitic (16 carbon - Hexadecanoic acid).",
    misconceptionCategory: "IUPAC_NOMENCLATURE",
    topicTitle: "Ester — Lipid. Xà phòng và Chất giặt rửa",
  },
  {
    partNumber: 1,
    orderIndex: 3,
    type: "MULTIPLE_CHOICE",
    cognitiveLevel: "THONG_HIEU",
    stem: "Cho các ester sau: (1) Ethyl formate, (2) Vinyl acetate, (3) Phenyl acetate, (4) Methyl methacrylate. Số ester khi thủy phân trong dung dịch $\\ce{NaOH}$ đun nóng **không** tạo ra alcohol là",
    options: {
      A: "1",
      B: "2",
      C: "3",
      D: "4",
    },
    correctOption: "B",
    explanation: "Vinyl acetate ($\\ce{CH3COOCH=CH2}$) thủy phân tạo aldehyde ($\\ce{CH3CHO}$); Phenyl acetate ($\\ce{CH3COOC6H5}$) thủy phân tạo 2 muối và nước. Cả 2 chất đều không sinh ra alcohol. (Ethyl formate sinh ra $\\ce{C2H5OH}$, methyl methacrylate sinh ra $\\ce{CH3OH}$).",
    conservationMethod: "Nhận diện liên kết ester gắn trực tiếp vào carbon không no $C=C$ (sinh aldehyde/ketone) hoặc vòng benzene (sinh muối phenolate).",
    commonMisconception: "Nghĩ rằng mọi phản ứng xà phòng hóa ester đều tạo ra alcohol.",
    misconceptionCategory: "LAB_PRACTICAL",
    topicTitle: "Ester — Lipid. Xà phòng và Chất giặt rửa",
  },
  {
    partNumber: 1,
    orderIndex: 4,
    type: "MULTIPLE_CHOICE",
    cognitiveLevel: "THONG_HIEU",
    stem: "Đun nóng hỗn hợp gồm 0,1 mol ethanoic acid ($\\ce{CH3COOH}$) và 0,15 mol ethanol ($\\ce{C2H5OH}$) với xúc tác $\\ce{H2SO4}$ đặc ở nhiệt độ thích hợp. Khi cân bằng hóa học được thiết lập, thu được 0,066 mol ethyl ethanoate. Hiệu suất của phản ứng ester hóa tính theo chất thiếu là",
    options: {
      A: "44,0%",
      B: "66,0%",
      C: "75,0%",
      D: "80,0%",
    },
    correctOption: "B",
    explanation: "Phương trình: $\\ce{CH3COOH + C2H5OH <=>[H2SO4, t^\circ] CH3COOC2H5 + H2O}$. Vì $n_{\\ce{CH3COOH}} = 0,1 < n_{\\ce{C2H5OH}} = 0,15$, hiệu suất tính theo $\\ce{CH3COOH}$. $H = (0,066 / 0,1) \\times 100\\% = 66,0\\%$.",
    conservationMethod: "Tính hiệu suất phản ứng thuận nghịch: $H = \\frac{n_{\\text{thực tế}}}{n_{\\text{lý thuyết}}} \\times 100\\%$.",
    commonMisconception: "Tính nhầm hiệu suất theo chất dư ethanol dẫn đến kết quả 44,0%.",
    misconceptionCategory: "EFFICIENCY_ROUNDING",
    topicTitle: "Ester — Lipid. Xà phòng và Chất giặt rửa",
  },
  {
    partNumber: 1,
    orderIndex: 5,
    type: "MULTIPLE_CHOICE",
    cognitiveLevel: "VAN_DUNG",
    stem: "Xà phòng hóa hoàn toàn $m$ gam một triglyceride $X$ cần vừa đủ 0,3 mol dung dịch $\\ce{NaOH}$, thu được 9,2 gam glycerol và 91,8 gam hỗn hợp muối của các acid béo. Giá trị của $m$ là",
    options: {
      A: "89,0 gam",
      B: "92,6 gam",
      C: "88,2 gam",
      D: "95,4 gam",
    },
    correctOption: "A",
    explanation: "Theo định luật bảo toàn khối lượng: $m_X + m_{\\ce{NaOH}} = m_{\\text{muối}} + m_{\\text{glycerol}}$. Thay số: $m + 0,3 \\times 40 = 91,8 + 9,2 \\Rightarrow m + 12 = 101,0 \\Rightarrow m = 89,0\\text{ gam}$.",
    conservationMethod: "Định luật Bảo toàn khối lượng trong phản ứng xà phòng hóa: $m_{\\text{triglyceride}} = m_{\\text{muối}} + m_{\\text{glycerol}} - m_{\\ce{NaOH}}$.",
    commonMisconception: "Quên trừ khối lượng NaOH phản ứng hoặc nhầm tỉ lệ mol NaOH với glycerol.",
    misconceptionCategory: "CONSERVATION_FORMULA",
    topicTitle: "Ester — Lipid. Xà phòng và Chất giặt rửa",
  },
  {
    partNumber: 1,
    orderIndex: 6,
    type: "MULTIPLE_CHOICE",
    cognitiveLevel: "NHAN_BIET",
    stem: "Cho ba chất hữu cơ có khối lượng phân tử xấp xỉ nhau: (1) $\\ce{HCOOCH3}$, (2) $\\ce{C2H5OH}$, (3) $\\ce{CH3COOH}$. Thứ tự nhiệt độ sôi tăng dần từ trái sang phải là",
    options: {
      A: "(1) < (2) < (3)",
      B: "(2) < (1) < (3)",
      C: "(3) < (2) < (1)",
      D: "(1) < (3) < (2)",
    },
    correctOption: "A",
    explanation: "Ester $\\ce{HCOOCH3}$ không tạo được liên kết hydrogen liên phân tử nên có nhiệt độ sôi thấp nhất ($31,8^\\circ\\text{C}$). Alcohol $\\ce{C2H5OH}$ có liên kết hydrogen liên phân tử ($78,3^\\circ\\text{C}$). Carboxylic acid $\\ce{CH3COOH}$ tạo liên kết hydrogen dạng dimer bền vững hơn nên có nhiệt độ sôi cao nhất ($118^\\circ\\text{C}$).",
    conservationMethod: "Quy tắc so sánh nhiệt độ sôi: Ester (không có liên kết H) < Alcohol (có liên kết H) < Carboxylic acid (liên kết H bền dạng nhị hợp).",
    commonMisconception: "Nghĩ rằng ester có phân tử khối lớn hơn ethanol nên nhiệt độ sôi phải cao hơn.",
    misconceptionCategory: "IUPAC_NOMENCLATURE",
    topicTitle: "Ester — Lipid. Xà phòng và Chất giặt rửa",
  },
  {
    partNumber: 1,
    orderIndex: 7,
    type: "MULTIPLE_CHOICE",
    cognitiveLevel: "NHAN_BIET",
    stem: "Isoamyl acetate có công thức cấu tạo $\\ce{CH3COOCH2CH2CH(CH3)2}$. Đây là hợp chất ester có mùi thơm đặc trưng của",
    options: {
      A: "Hoa nhài",
      B: "Chuối chín",
      C: "Hoa hồng",
      D: "Quả dứa",
    },
    correctOption: "B",
    explanation: "Isoamyl acetate (3-methylbutyl ethanoate) có mùi thơm ngọt ngào đặc trưng của quả chuối chín, thường được dùng làm hương liệu thực phẩm.",
    conservationMethod: "Ghi nhớ các mùi thơm tự nhiên tiêu biểu của ester: Isoamyl acetate (chuối chín), Benzyl acetate (hoa nhài), Ethyl butyrate (dứa).",
    commonMisconception: "Nhầm mùi chuối chín của isoamyl acetate với mùi hoa nhài của benzyl acetate.",
    misconceptionCategory: "IUPAC_NOMENCLATURE",
    topicTitle: "Ester — Lipid. Xà phòng và Chất giặt rửa",
  },
  {
    partNumber: 1,
    orderIndex: 8,
    type: "MULTIPLE_CHOICE",
    cognitiveLevel: "NHAN_BIET",
    stem: "Công thức phân tử tổng quát của ester no, đơn chức, mạch hở chứa đúng một liên kết $\\pi$ trong phân tử là",
    options: {
      A: "$\\ce{C_n H_{2n} O_2}$ ($n \\ge 2$)",
      B: "$\\ce{C_n H_{2n-2} O_2}$ ($n \\ge 3$)",
      C: "$\\ce{C_n H_{2n+2} O_2}$ ($n \\ge 1$)",
      D: "$\\ce{C_n H_{2n} O_4}$ ($n \\ge 4$)",
    },
    correctOption: "A",
    explanation: "Ester no, đơn chức, mạch hở có 1 nhóm carboxylate (chứa 1 liên kết $\\pi$ trong nhóm $\\ce{C=O}$), gốc hydrocarbon no, do đó công thức tổng quát là $\\ce{C_n H_{2n} O_2}$ với $n \\ge 2$ (ester nhỏ nhất là $\\ce{HCOOCH3}$).",
    conservationMethod: "Độ bất bão hòa $k = 1$ của ester no đơn chức hở $\\Rightarrow \\ce{C_n H_{2n+2-2k} O_2} = \\ce{C_n H_{2n} O_2}$.",
    commonMisconception: "Cho rằng giá trị $n$ có thể bằng 1 (nhầm với carboxylic acid).",
    misconceptionCategory: "IUPAC_NOMENCLATURE",
    topicTitle: "Ester — Lipid. Xà phòng và Chất giặt rửa",
  },
  {
    partNumber: 1,
    orderIndex: 9,
    type: "MULTIPLE_CHOICE",
    cognitiveLevel: "THONG_HIEU",
    stem: "Đun nóng tripalmitin ($(\\ce{C15H31COO})3\\ce{C3H5}$) với dung dịch $\\ce{KOH}$ đun nóng vừa đủ. Công thức của muối carboxylate thu được là",
    options: {
      A: "$\\ce{C15H31COOK}$",
      B: "$\\ce{C15H31COONa}$",
      C: "$\\ce{C17H35COOK}$",
      D: "$\\ce{C17H33COOK}$",
    },
    correctOption: "A",
    explanation: "Tripalmitin được tạo thành từ acid palmitic ($\\ce{C15H31COOH}$). Khi thủy phân trong dung dịch $\\ce{KOH}$, muối sinh ra là Potassium palmitate ($\\ce{C15H31COOK}$).",
    conservationMethod: "Phản ứng xà phòng hóa với base KOH sinh ra muối potassium carboxylate: $(\\ce{RCOO})_3\\ce{C3H5} + 3\\ce{KOH -> 3RCOOK + C3H5(OH)3}$.",
    commonMisconception: "Chọn nhầm muối Sodium (COONa) do thói quen xà phòng hóa luôn dùng NaOH.",
    misconceptionCategory: "LAB_PRACTICAL",
    topicTitle: "Ester — Lipid. Xà phòng và Chất giặt rửa",
  },
  {
    partNumber: 1,
    orderIndex: 10,
    type: "MULTIPLE_CHOICE",
    cognitiveLevel: "THONG_HIEU",
    stem: "Số lượng đồng phân cấu tạo ester đơn chức, mạch hở có công thức phân tử $\\ce{C3H6O2}$ là",
    options: {
      A: "1",
      B: "2",
      C: "3",
      D: "4",
    },
    correctOption: "B",
    explanation: "Các đồng phân ester mạch hở ứng với $\\ce{C3H6O2}$ gồm 2 chất:\n1. $\\ce{HCOOCH2CH3}$ (Ethyl methanoate)\n2. $\\ce{CH3COOCH3}$ (Methyl ethanoate)",
    conservationMethod: "Phân tích tổ hợp các gốc $R-COO-R'$ với tổng số $C = 3$: $\\ce{H-COO-C2H5}$ và $\\ce{CH3-COO-CH3}$.",
    commonMisconception: "Đếm thêm đồng phân carboxylic acid (propanoic acid) dù câu hỏi chỉ yêu cầu ester.",
    misconceptionCategory: "IUPAC_NOMENCLATURE",
    topicTitle: "Ester — Lipid. Xà phòng và Chất giặt rửa",
  },
  {
    partNumber: 1,
    orderIndex: 11,
    type: "MULTIPLE_CHOICE",
    cognitiveLevel: "THONG_HIEU",
    stem: "Thủy phân hoàn toàn methyl acrylate ($\\ce{CH2=CH-COOCH3}$) trong dung dịch $\\ce{NaOH}$ đun nóng thu được hai chất là",
    options: {
      A: "Sodium acrylate và methanol",
      B: "Sodium propionate và methanol",
      C: "Sodium acetate và ethanol",
      D: "Sodium acrylate và ethanol",
    },
    correctOption: "A",
    explanation: "Phương trình phản ứng: $\\ce{CH2=CH-COOCH3 + NaOH ->[t^\circ] CH2=CH-COONa + CH3OH}$. Sản phẩm gồm muối Sodium acrylate và alcohol Methanol.",
    conservationMethod: "Quy tắc cắt liên kết ester tại nhóm carboxylate: $R-COO | R' + NaOH -> R-COONa + R'OH$.",
    commonMisconception: "Nhầm methyl acrylate thành methyl methacrylate hoặc nhầm gốc rượu thành ethanol.",
    misconceptionCategory: "IUPAC_NOMENCLATURE",
    topicTitle: "Ester — Lipid. Xà phòng và Chất giặt rửa",
  },
  {
    partNumber: 1,
    orderIndex: 12,
    type: "MULTIPLE_CHOICE",
    cognitiveLevel: "NHAN_BIET",
    stem: "Để chuyển hóa dầu thực vật (chất béo lỏng chứa nhiều triolein) thành bơ nhân tạo hoặc mỡ rắn tiện cho bảo quản và vận chuyển, người ta thực hiện phản ứng nào sau đây?",
    options: {
      A: "Thủy phân trong môi trường acid",
      B: "Hydrogen hóa chất béo lỏng có xúc tác $\\ce{Ni}$, đun nóng",
      C: "Xà phòng hóa bằng dung dịch $\\ce{NaOH}$",
      D: "Oxi hóa không hoàn toàn bằng không khí",
    },
    correctOption: "B",
    explanation: "Phản ứng cộng hydrogen ($\\\\ce{H2}$) vào các gốc acid béo chưa no (như gốc oleate trong triolein) với xúc tác $\\ce{Ni}$ ở nhiệt độ cao sẽ chuyển chất béo lỏng thành chất béo rắn (như tristearin).",
    conservationMethod: "Phản ứng no hóa liên kết đôi $C=C$ của triglyceride lỏng: $(\\ce{C17H33COO})_3\\ce{C3H5} + 3\\ce{H2 ->[Ni, t^\circ]} (\\ce{C17H35COO})_3\\ce{C3H5}$.",
    commonMisconception: "Nhầm lẫn giữa phản ứng hydrogen hóa (tạo mỡ rắn) và phản ứng xà phòng hóa (tạo xà phòng).",
    misconceptionCategory: "LAB_PRACTICAL",
    topicTitle: "Ester — Lipid. Xà phòng và Chất giặt rửa",
  },
  {
    partNumber: 1,
    orderIndex: 13,
    type: "MULTIPLE_CHOICE",
    cognitiveLevel: "THONG_HIEU",
    stem: "Hóa chất thích hợp nhất để phân biệt nhanh hai chất lỏng không màu gồm ethanoic acid ($\\ce{CH3COOH}$) và ethyl ethanoate ($\\ce{CH3COOC2H5}$) là",
    options: {
      A: "Dung dịch $\\ce{NaCl}$",
      B: "Dung dịch $\\ce{NaHCO3}$",
      C: "Dung dịch $\\ce{AgNO3}$ trong $\\ce{NH3}$",
      D: "Khí hydrogen",
    },
    correctOption: "B",
    explanation: "Ethanoic acid là carboxylic acid có phản ứng với $\\ce{NaHCO3}$ giải phóng khí $\\ce{CO2}$ làm sủi bọt: $\\ce{CH3COOH + NaHCO3 -> CH3COONa + CO2 ^ + H2O}$. Trong khi đó, ethyl ethanoate không phản ứng và phân lớp nổi lên trên.",
    conservationMethod: "Phản ứng trao đổi acid - muối giải phóng khí CO2 đặc trưng cho nhóm carboxyl (-COOH).",
    commonMisconception: "Dùng AgNO3/NH3 nhưng cả hai chất này đều không tráng bạc (ethyl ethanoate không phải formate).",
    misconceptionCategory: "LAB_PRACTICAL",
    topicTitle: "Ester — Lipid. Xà phòng và Chất giặt rửa",
  },
  {
    partNumber: 1,
    orderIndex: 14,
    type: "MULTIPLE_CHOICE",
    cognitiveLevel: "THONG_HIEU",
    stem: "Nhận định nào sau đây là **chính xác** khi so sánh phản ứng thủy phân ester thông thường trong môi trường acid và trong môi trường kiềm?",
    options: {
      A: "Thủy phân trong môi trường acid là phản ứng thuận nghịch; trong môi trường kiềm là phản ứng một chiều",
      B: "Thủy phân trong môi trường acid là phản ứng một chiều; trong môi trường kiềm là phản ứng thuận nghịch",
      C: "Cả hai phản ứng đều là phản ứng thuận nghịch ở điều kiện thường",
      D: "Cả hai phản ứng đều là phản ứng một chiều không thuận nghịch",
    },
    correctOption: "A",
    explanation: "Thủy phân ester trong dung dịch acid (xúc tác $\\ce{H2SO4}$ loãng) là phản ứng thuận nghịch (cân bằng hóa học). Thủy phân ester trong dung dịch kiềm (phản ứng xà phòng hóa) là phản ứng một chiều vì anion carboxylate tạo thành không phản ứng lại với alcohol.",
    conservationMethod: "Bản chất cân bằng hóa học: Môi trường acid tạo acid + alcohol có thể tác dụng ngược lại; môi trường base tạo muối carboxylate bền vững không phản ứng ngược lại.",
    commonMisconception: "Nghĩ rằng cả hai phản ứng thủy phân đều là một chiều hoặc đều thuận nghịch.",
    misconceptionCategory: "LAB_PRACTICAL",
    topicTitle: "Ester — Lipid. Xà phòng và Chất giặt rửa",
  },
  {
    partNumber: 1,
    orderIndex: 15,
    type: "MULTIPLE_CHOICE",
    cognitiveLevel: "NHAN_BIET",
    stem: "Phân tử xà phòng (ví dụ $\\ce{C17H35COONa}$) có khả năng giặt sạch các vết bẩn dầu mỡ là do cấu trúc phân tử có đặc điểm",
    options: {
      A: "Chứa đầu phân cực ưa nước và đuôi hydrocarbon dài không phân cực kị nước (ưa dầu)",
      B: "Chứa toàn bộ phân tử phân cực mạnh nên tan vô hạn trong cả nước và dầu",
      C: "Chứa toàn bộ chuỗi hydrocarbon không phân cực nên hòa tan được dầu mỡ",
      D: "Có tính acid mạnh giúp ăn mòn và hòa tan các vết bẩn",
    },
    correctOption: "A",
    explanation: "Phân tử xà phòng có cấu tạo lưỡng cực gồm: đầu ưa nước (nhóm $-\\ce{COO- Na+}$ phân cực) hướng ra pha nước và đuôi kị nước (gốc hydrocarbon mạch dài $-\\ce{C17H35}$) thâm nhập vào hạt dầu mỡ, tạo các micelle lơ lửng bị nước rửa trôi.",
    conservationMethod: "Cơ chế micelle tẩy rửa: Đầu ưa nước (hydrophilic) liên kết với nước, đuôi kị nước (hydrophobic/lipophilic) liên kết với vết dầu mỡ.",
    commonMisconception: "Nhầm lẫn giữa đầu ưa nước và đuôi ưa nước.",
    misconceptionCategory: "LAB_PRACTICAL",
    topicTitle: "Ester — Lipid. Xà phòng và Chất giặt rửa",
  },
  {
    partNumber: 1,
    orderIndex: 16,
    type: "MULTIPLE_CHOICE",
    cognitiveLevel: "THONG_HIEU",
    stem: "Khi giặt rửa bằng xà phòng thông thường trong nước cứng (chứa nhiều ion $\\ce{Ca^{2+}}$ và $\\ce{Mg^{2+}}$), hiệu quả tẩy rửa bị giảm đáng kể chủ yếu do nguyên nhân nào sau đây?",
    options: {
      A: "Các ion $\\ce{Ca^{2+}}$ và $\\ce{Mg^{2+}}$ phản ứng với gốc carboxylate tạo kết tủa không tan bám vào sợi vải và làm mất tác dụng tạo bọt",
      B: "Nước cứng làm tăng độ pH của dung dịch quá cao làm phân hủy xà phòng",
      C: "Các ion $\\ce{Ca^{2+}}$ và $\\ce{Mg^{2+}}$ oxi hóa chuỗi hydrocarbon của xà phòng",
      D: "Nước cứng làm xà phòng bay hơi nhanh hơn",
    },
    correctOption: "A",
    explanation: "Trong nước cứng, anion carboxylate của xà phòng kết hợp với ion $\\ce{Ca^{2+}}$ và $\\ce{Mg^{2+}}$ tạo thành muối không tan: $2\\ce{RCOO- + Ca^{2+} -> (RCOO)2Ca v}$. Kết tủa này làm giảm nồng độ xà phòng tự do, mất bọt và làm ố vàng, hư hại sợi vải.",
    conservationMethod: "Phản ứng tạo muối kết tủa carboxylate kim loại kiềm thổ: $2\\ce{RCOO- + M^{2+} -> (RCOO)2M v}$ (M = Ca, Mg).",
    commonMisconception: "Nhầm chất giặt rửa tổng hợp (không bị kết tủa trong nước cứng) với xà phòng truyền thống.",
    misconceptionCategory: "LAB_PRACTICAL",
    topicTitle: "Ester — Lipid. Xà phòng và Chất giặt rửa",
  },
  {
    partNumber: 1,
    orderIndex: 17,
    type: "MULTIPLE_CHOICE",
    cognitiveLevel: "THONG_HIEU",
    stem: "Đốt cháy hoàn toàn một lượng ester $E$ mạch hở thu được số mol khí $\\ce{CO2}$ bằng đúng số mol hơi nước $\\ce{H2O}$. Kết luận nào sau đây về ester $E$ là **chính xác nhất**?",
    options: {
      A: "$E$ là ester no, đơn chức, mạch hở",
      B: "$E$ là ester không no có một liên kết đôi $C=C$",
      C: "$E$ là triglyceride no",
      D: "$E$ là ester hai chức mạch hở",
    },
    correctOption: "A",
    explanation: "Phương trình cháy tổng quát: $\\ce{C_n H_{2n+2-2k} O_x + O2 -> n CO2 + (n+1-k) H2O}$. Khi $n_{\\ce{CO2}} = n_{\\ce{H2O}} \\Rightarrow n = n + 1 - k \\Rightarrow k = 1$. Vì ester có nhóm $-\\ce{COO}-$ đã chứa 1 liên kết $\\pi$ ($k=1$), nên gốc hydrocarbon phải no và ester đơn chức hở ($\\ce{C_n H_{2n} O_2}$).",
    conservationMethod: "Mối liên hệ giữa số mol sản phẩm cháy và độ bất bão hòa: $n_{\\ce{CO2}} - n_{\\ce{H2O}} = (k - 1) \\cdot n_{\\text{chất cháy}}$.",
    commonMisconception: "Nghĩ rằng ester hai chức no cũng có thể cho số mol CO2 bằng H2O.",
    misconceptionCategory: "CONSERVATION_FORMULA",
    topicTitle: "Ester — Lipid. Xà phòng và Chất giặt rửa",
  },
  {
    partNumber: 1,
    orderIndex: 18,
    type: "MULTIPLE_CHOICE",
    cognitiveLevel: "NHAN_BIET",
    stem: "Trong công nghiệp hiện đại, nhiên liệu sinh học biodiesel được sản xuất chủ yếu bằng phản ứng chuyển hóa nào từ dầu mỡ thực vật hoặc động vật?",
    options: {
      A: "Phản ứng chuyển ester (transesterification) với methanol có xúc tác base kiềm",
      B: "Phản ứng cracking nhiệt độ cao không xúc tác",
      C: "Phản ứng lên men kị khí sinh khối",
      D: "Phản ứng clo hóa chuỗi hydrocarbon",
    },
    correctOption: "A",
    explanation: "Biodiesel là hỗn hợp methyl hoặc ethyl ester của acid béo (FAME), được điều chế bằng phản ứng chuyển ester (transesterification) giữa triglyceride trong dầu thực vật với methanol (xúc tác $\\ce{KOH}$ hoặc $\\ce{NaOH}$), thu được biodiesel và phụ phẩm glycerol.",
    conservationMethod: "Phản ứng chuyển hóa lipid: $(\\ce{RCOO})_3\\ce{C3H5} + 3\\ce{CH3OH <=>[KOH] 3RCOOCH3} (\\text{biodiesel}) + \\ce{C3H5(OH)3}$.",
    commonMisconception: "Nhầm biodiesel với xăng sinh học E5 (pha ethanol vào xăng hóa thạch).",
    misconceptionCategory: "LAB_PRACTICAL",
    topicTitle: "Ester — Lipid. Xà phòng và Chất giặt rửa",
  },

  // --- PHẦN II: TRẮC NGHIỆM ĐÚNG/SAI CHÙM 4 MỆNH ĐỀ (4 CÂU ĐỘC NHẤT) ---
  {
    partNumber: 2,
    orderIndex: 19,
    type: "TRUE_FALSE_GROUP",
    cognitiveLevel: "THONG_HIEU",
    stem: "**Câu hỏi Đúng/Sai (Thực hành thí nghiệm điều chế Ester trong phòng thí nghiệm):**\nTiến hành thí nghiệm điều chế ethyl ethanoate theo các bước sau:\n- Bước 1: Cho vào ống nghiệm sạch 2 mL ethanol khan, 2 mL ethanoic acid nguyên chất và vài giọt dung dịch $\\ce{H2SO4}$ đặc, lắc đều.\n- Bước 2: Đặt ống nghiệm vào cốc nước nóng (khoảng $65-70^\\circ\\text{C}$) trong 5-7 phút.\n- Bước 3: Làm lạnh ống nghiệm rồi rót thêm 3 mL dung dịch $\\ce{NaCl}$ bão hòa vào ống nghiệm.",
    statements: [
      {
        key: "a",
        text: "Dung dịch $\\ce{H2SO4}$ đặc đóng vai trò vừa là chất xúc tác vừa hút nước để làm chuyển dịch cân bằng theo chiều thuận tạo ester.",
        isTrue: true,
        trapExplanation: "Mệnh đề ĐÚNG. H2SO4 đặc có tính háo nước mạnh giúp tăng hiệu suất tạo ester theo nguyên lý Le Chatelier.",
        misconceptionCategory: "LAB_PRACTICAL",
      },
      {
        key: "b",
        text: "Ở Bước 2, có thể thay cốc nước nóng bằng việc đun sôi mạnh trực tiếp ống nghiệm trên ngọn lửa đèn cồn để phản ứng đạt hiệu suất cao hơn.",
        isTrue: false,
        trapExplanation: "BẪY SAI: Ethanol và ester rất dễ bay hơi và dễ cháy. Đun sôi trực tiếp sẽ làm các chất bay hơi hết khỏi ống nghiệm và nguy hiểm.",
        misconceptionCategory: "LAB_PRACTICAL",
      },
      {
        key: "c",
        text: "Thêm dung dịch $\\ce{NaCl}$ bão hòa ở Bước 3 nhằm làm tăng khối lượng riêng của pha nước và làm giảm độ tan của ester, giúp ester tách lớp rõ ràng.",
        isTrue: true,
        trapExplanation: "Mệnh đề ĐÚNG. Đây là kỹ thuật chiết tách ester chuẩn (salting out) trong phòng thí nghiệm.",
        misconceptionCategory: "LAB_PRACTICAL",
      },
      {
        key: "d",
        text: "Sau Bước 3, hỗn hợp tách thành hai lớp chất lỏng, trong đó lớp ester có mùi thơm chuối chín tập trung ở đáy ống nghiệm do khối lượng phân tử lớn.",
        isTrue: false,
        trapExplanation: "BẪY SAI: Khối lượng riêng của ethyl ethanoate ($D \\approx 0,90\\text{ g/cm}^3$) nhỏ hơn dung dịch NaCl bão hòa ($D > 1\\text{ g/cm}^3$) nên lớp ester phải NỔI LÊN TRÊN.",
        misconceptionCategory: "LAB_PRACTICAL",
      },
    ],
    explanation: "Thí nghiệm điều chế ester đòi hỏi đun cách thủy để hạn chế bay hơi chất hữu cơ. Thêm NaCl bão hòa tăng khối lượng riêng pha nước, đẩy lớp ester nhẹ hơn nổi lên bề mặt.",
    conservationMethod: "Nguyên lý chuyển dịch cân bằng Le Chatelier & Tách chiết dung môi hữu cơ.",
    commonMisconception: "Nhầm lẫn vị trí của ester ở đáy hay ở trên bề mặt do không phân biệt khối lượng riêng $D$ với khối lượng mol $M$.",
    misconceptionCategory: "LAB_PRACTICAL",
    topicTitle: "Ester — Lipid. Xà phòng và Chất giặt rửa",
  },
  {
    partNumber: 2,
    orderIndex: 20,
    type: "TRUE_FALSE_GROUP",
    cognitiveLevel: "THONG_HIEU",
    stem: "**Câu hỏi Đúng/Sai (Thực hành thí nghiệm Xà phòng hóa chất béo):**\nTiến hành thí nghiệm xà phòng hóa theo các bước sau trong phòng thí nghiệm:\n- Bước 1: Cho vào bát sứ nhỏ khoảng 2 gam mỡ lợn (hoặc dầu dừa) và 5 mL dung dịch $\\ce{NaOH}$ 40%.\n- Bước 2: Đun sôi nhẹ hỗn hợp trong khoảng 30 phút, đồng thời dùng đũa thủy tinh khuấy liên tục. Thỉnh thoảng nhỏ thêm vài giọt nước cất để giữ cho thể tích hỗn hợp không đổi.\n- Bước 3: Rót thêm 10 mL dung dịch $\\ce{NaCl}$ bão hòa nóng vào bát sứ, khuấy nhẹ rồi để nguội.",
    statements: [
      {
        key: "a",
        text: "Mục đích chính của việc khuấy đều và thỉnh thoảng thêm nước cất ở Bước 2 là để tránh cạn khô bát sứ và giúp chất béo phân tán tiếp xúc tốt với dung dịch kiềm.",
        isTrue: true,
        trapExplanation: "Mệnh đề ĐÚNG. Mỡ lợn không tan trong nước, khuấy đều giúp nhũ hóa để phản ứng xà phòng hóa xảy ra tốt hơn, nước bù vào lượng bay hơi.",
        misconceptionCategory: "LAB_PRACTICAL",
      },
      {
        key: "b",
        text: "Sau Bước 3, có lớp chất rắn màu trắng đục nhẹ hơn nổi lên trên bề mặt, đó là xà phòng (muối sodium của các acid béo).",
        isTrue: true,
        trapExplanation: "Mệnh đề ĐÚNG. Muối sodium của acid béo kết tinh khi gặp dung dịch NaCl bão hòa và có khối lượng riêng nhỏ nên nổi lên trên.",
        misconceptionCategory: "LAB_PRACTICAL",
      },
      {
        key: "c",
        text: "Dung dịch lỏng còn lại phía dưới bát sứ sau khi vớt xà phòng có chứa glycerol và có thể hòa tan được kết tủa $\\ce{Cu(OH)2}$ tạo phức xanh lam thẫm.",
        isTrue: true,
        trapExplanation: "Mệnh đề ĐÚNG. Glycerol sinh ra là polyalcohol có 3 nhóm -OH liền kề nên hòa tan Cu(OH)2 ở nhiệt độ phòng.",
        misconceptionCategory: "LAB_PRACTICAL",
      },
      {
        key: "d",
        text: "Nếu thay mỡ lợn bằng dầu nhớt bôi trơn máy móc thì các hiện tượng quan sát được ở cả 3 bước vẫn diễn ra hoàn toàn tương tự.",
        isTrue: false,
        trapExplanation: "BẪY SAI: Dầu nhớt bôi trơn máy móc là hỗn hợp các hydrocarbon khoáng chất (dầu mỏ), không chứa nhóm chức ester nên KHÔNG phản ứng với kiềm và không tạo xà phòng.",
        misconceptionCategory: "LAB_PRACTICAL",
      },
    ],
    explanation: "Xà phòng hóa mỡ lợn tạo muối carboxylate và glycerol. Dầu nhớt là khoáng hydrocarbon không bị xà phòng hóa.",
    conservationMethod: "Phản ứng xà phòng hóa triglyceride và phương pháp làm muối (salting-out) để thu xà phòng thô.",
    commonMisconception: "Nhầm lẫn thành phần hóa học của dầu bôi trơn máy móc (hydrocarbon) với dầu thực vật/mỡ động vật (lipid - ester).",
    misconceptionCategory: "LAB_PRACTICAL",
    topicTitle: "Ester — Lipid. Xà phòng và Chất giặt rửa",
  },
  {
    partNumber: 2,
    orderIndex: 21,
    type: "TRUE_FALSE_GROUP",
    cognitiveLevel: "THONG_HIEU",
    stem: "**Câu hỏi Đúng/Sai (Cấu trúc Lipid, Acid béo và Hiện tượng ôi thiu):**\nCho các thông tin khoa học về cấu tạo và tính chất của lipid:",
    statements: [
      {
        key: "a",
        text: "Acid béo omega-3 và omega-6 là các acid béo không no có nối đôi đầu tiên lần lượt xuất hiện tại vị trí carbon số 3 và số 6 tính từ đầu nhóm carboxyl ($-\\ce{COOH}$).",
        isTrue: false,
        trapExplanation: "BẪY SAI: Vị trí omega ($\\omega$) được tính từ ĐẦU GỐC METHYL ($-\\ce{CH3}$) ở cuối mạch carbon, KHÔNG phải tính từ đầu nhóm carboxyl (-COOH).",
        misconceptionCategory: "IUPAC_NOMENCLATURE",
      },
      {
        key: "b",
        text: "Dầu thực vật chứa tỉ lệ gốc acid béo không no cao hơn mỡ động vật nên ở nhiệt độ phòng ($25^\\circ\\text{C}$) dầu thực vật thường ở thể lỏng.",
        isTrue: true,
        trapExplanation: "Mệnh đề ĐÚNG. Các liên kết đôi dạng đồng phân cis trong dầu thực vật tạo nếp gấp trong phân tử, làm giảm lực hút van der Waals giữa các chuỗi.",
        misconceptionCategory: "IUPAC_NOMENCLATURE",
      },
      {
        key: "c",
        text: "Hiện tượng ôi thiu của dầu mỡ để lâu ngày trong không khí chủ yếu là do liên kết đôi $C=C$ của gốc acid béo bị oxygen oxi hóa chậm tạo thành các peroxide, sau đó phân hủy thành các aldehyde và ketone có mùi khó chịu.",
        isTrue: true,
        trapExplanation: "Mệnh đề ĐÚNG. Đây là cơ chế tự oxi hóa (auto-oxidation) của liên kết pi trong acid béo chưa no.",
        misconceptionCategory: "LAB_PRACTICAL",
      },
      {
        key: "d",
        text: "Chỉ số iodine càng cao chứng tỏ mức độ bão hòa (độ no) của chất béo đó càng lớn.",
        isTrue: false,
        trapExplanation: "BẪY SAI: Chỉ số iodine là số gam I2 cộng vào 100g chất béo. Chỉ số iodine càng cao chứng tỏ chất béo CÀNG CHƯA NO (nhiều liên kết đôi C=C).",
        misconceptionCategory: "CONSERVATION_FORMULA",
      },
    ],
    explanation: "Đánh giá toàn diện kiến thức về cấu trúc phân tử lipid, danh pháp omega, hiện tượng ôi thiu và chỉ số hóa lý của chất béo.",
    conservationMethod: "Phân tích cấu tạo liên kết đôi cis/trans và mức độ bất bão hòa của acid béo.",
    commonMisconception: "Đếm vị trí omega từ đầu -COOH thay vì từ đầu methyl -CH3.",
    misconceptionCategory: "IUPAC_NOMENCLATURE",
    topicTitle: "Ester — Lipid. Xà phòng và Chất giặt rửa",
  },
  {
    partNumber: 2,
    orderIndex: 22,
    type: "TRUE_FALSE_GROUP",
    cognitiveLevel: "THONG_HIEU",
    stem: "**Câu hỏi Đúng/Sai (Tính chất hóa học đặc biệt của Ester):**\nCho các nhận định về tính chất hóa học và ứng dụng của các hợp chất ester:",
    statements: [
      {
        key: "a",
        text: "Các ester của formic acid (như ethyl formate) vừa có phản ứng thủy phân vừa có khả năng tham gia phản ứng tráng bạc với thuốc thử Tollens.",
        isTrue: true,
        trapExplanation: "Mệnh đề ĐÚNG. Gốc formate $\\ce{H-COO-R'}$ chứa nhóm chức aldehyde ($-CHO$) nên có tính khử.",
        misconceptionCategory: "IUPAC_NOMENCLATURE",
      },
      {
        key: "b",
        text: "Phenyl acetate ($\\ce{CH3COOC6H5}$) khi tác dụng với dung dịch $\\ce{NaOH}$ dư, đun nóng phản ứng theo tỉ lệ mol 1 : 2 và tạo ra hai muối.",
        isTrue: true,
        trapExplanation: "Mệnh đề ĐÚNG. $\\ce{CH3COOC6H5 + 2NaOH -> CH3COONa + C6H5ONa + H2O}$. Do phenol sinh ra có tính acid tiếp tục tác dụng với NaOH.",
        misconceptionCategory: "CONSERVATION_FORMULA",
      },
      {
        key: "c",
        text: "Tất cả các ester mạch hở khi thủy phân trong môi trường acid đun nóng đều cho sản phẩm là carboxylic acid và alcohol.",
        isTrue: false,
        trapExplanation: "BẪY SAI: Ester có gốc không no gắn trực tiếp vào nguyên tử oxygen (như vinyl acetate) thủy phân tạo aldehyde, hoặc ester của phenol tạo muối và nước.",
        misconceptionCategory: "LAB_PRACTICAL",
      },
      {
        key: "d",
        text: "Poly(methyl methacrylate) là vật liệu polymer được tổng hợp từ methyl methacrylate bằng phản ứng trùng ngưng.",
        isTrue: false,
        trapExplanation: "BẪY SAI: Methyl methacrylate ($\\\\ce{CH2=C(CH3)COOCH3}$) có liên kết đôi $C=C$ nên tổng hợp thủy tinh hữu cơ plexiglas bằng phản ứng TRÙNG HỢP, không phải trùng ngưng.",
        misconceptionCategory: "IUPAC_NOMENCLATURE",
      },
    ],
    explanation: "Tổng hợp các trường hợp đặc biệt của phản ứng thủy phân ester (ester fomat tráng bạc, ester phenol dùng 2 kiềm, phản ứng trùng hợp ester).",
    conservationMethod: "Phân loại cơ chế phản ứng hữu cơ theo liên kết đôi và hiệu ứng nhóm chức.",
    commonMisconception: "Nhầm lẫn giữa phản ứng trùng hợp (nhờ nối đôi C=C) và phản ứng trùng ngưng.",
    misconceptionCategory: "IUPAC_NOMENCLATURE",
    topicTitle: "Ester — Lipid. Xà phòng và Chất giặt rửa",
  },

  // --- PHẦN III: TRẢ LỜI NGẮN ĐIỀN SỐ (6 CÂU ĐỘC NHẤT) ---
  {
    partNumber: 3,
    orderIndex: 23,
    type: "SHORT_ANSWER",
    cognitiveLevel: "THONG_HIEU",
    stem: "Có bao nhiêu ester đơn chức, mạch hở có cùng công thức phân tử $\\ce{C4H8O2}$?",
    shortAnswerValue: 4,
    shortAnswerTolerance: 0.05,
    shortAnswerUnit: "đồng phân",
    explanation: "Các đồng phân ester mạch hở $\\ce{C4H8O2}$ gồm:\n1. $\\ce{HCOOCH2CH2CH3}$ (Propyl methanoate)\n2. $\\ce{HCOOCH(CH3)2}$ (Isopropyl methanoate)\n3. $\\ce{CH3COOCH2CH3}$ (Ethyl ethanoate)\n4. $\\ce{CH3CH2COOCH3}$ (Methyl propanoate)\nTổng cộng có đúng **4** đồng phân ester.",
    conservationMethod: "Bảo toàn số nguyên tử Carbon: $C = C_{\\text{acid}} + C_{\\text{alcohol}} = 4$ với $C_{\\text{acid}} \\ge 1, C_{\\text{alcohol}} \\ge 1$.",
    commonMisconception: "Bỏ sót đồng phân gốc nhánh Isopropyl formate hoặc nhầm lẫn với đồng phân Carboxylic acid.",
    misconceptionCategory: "IUPAC_NOMENCLATURE",
    topicTitle: "Ester — Lipid. Xà phòng và Chất giặt rửa",
  },
  {
    partNumber: 3,
    orderIndex: 24,
    type: "SHORT_ANSWER",
    cognitiveLevel: "THONG_HIEU",
    stem: "Có bao nhiêu ester cấu tạo đơn chức, mạch hở có cùng công thức phân tử $\\ce{C3H6O2}$?",
    shortAnswerValue: 2,
    shortAnswerTolerance: 0.05,
    shortAnswerUnit: "đồng phân",
    explanation: "Các đồng phân ester mạch hở $\\ce{C3H6O2}$ gồm:\n1. $\\ce{HCOOCH2CH3}$ (Ethyl methanoate)\n2. $\\ce{CH3COOCH3}$ (Methyl ethanoate)\nTổng cộng có đúng **2** đồng phân ester.",
    conservationMethod: "Phân tích tổ hợp mạch C: Với 3C chỉ có 2 cách ghép ester là HCOO-C2H5 và CH3COO-CH3.",
    commonMisconception: "Đếm cả đồng phân propanoic acid (C2H5COOH) vào thành 3.",
    misconceptionCategory: "IUPAC_NOMENCLATURE",
    topicTitle: "Ester — Lipid. Xà phòng và Chất giặt rửa",
  },
  {
    partNumber: 3,
    orderIndex: 25,
    type: "SHORT_ANSWER",
    cognitiveLevel: "VAN_DUNG",
    stem: "Xà phòng hóa hoàn toàn 17,8 gam tristearin ($(\\ce{C17H35COO})3\\ce{C3H5}$) bằng dung dịch $\\ce{NaOH}$ dư, đun nóng. Khối lượng glycerol thu được là bao nhiêu gam? (Lấy nguyên tử khối: $H=1, C=12, O=16, Na=23$).",
    shortAnswerValue: 1.84,
    shortAnswerTolerance: 0.05,
    shortAnswerUnit: "gam",
    explanation: "Khối lượng mol của tristearin $M = 3 \\times 283 + 41 = 890\\text{ g/mol}$.\nSố mol tristearin: $n = 17,8 / 890 = 0,02\\text{ mol}$.\nPhương trình: $(\\ce{C17H35COO})3\\ce{C3H5} + 3\\ce{NaOH -> 3C17H35COONa + C3H5(OH)3}$.\nTheo tỉ lệ mol: $n_{\\text{glycerol}} = n_{\\text{tristearin}} = 0,02\\text{ mol}$.\nKhối lượng glycerol thu được: $m = 0,02 \\times 92 = 1,84\\text{ gam}$.",
    conservationMethod: "Bảo toàn số mol nhóm glyceryl: $n_{\\text{glycerol}} = n_{\\text{triglyceride}}$.",
    commonMisconception: "Nhân nhầm tỉ lệ 1:3 của NaOH sang glycerol hoặc tính sai phân tử khối tristearin.",
    misconceptionCategory: "CONSERVATION_FORMULA",
    topicTitle: "Ester — Lipid. Xà phòng và Chất giặt rửa",
  },
  {
    partNumber: 3,
    orderIndex: 26,
    type: "SHORT_ANSWER",
    cognitiveLevel: "VAN_DUNG",
    stem: "Đốt cháy hoàn toàn 0,1 mol một ester no, đơn chức, mạch hở $E$ bằng khí oxygen vừa đủ. Toàn bộ sản phẩm cháy ($\\ce{CO2}$ và $\\ce{H2O}$) hấp thụ hết vào bình đựng dung dịch $\\ce{Ca(OH)2}$ dư, thấy khối lượng dung dịch giảm 11,4 gam so với ban đầu. Số nguyên tử Carbon trong phân tử ester $E$ là bao nhiêu?",
    shortAnswerValue: 3,
    shortAnswerTolerance: 0.05,
    shortAnswerUnit: "nguyên tử",
    explanation: "Ester no đơn chức hở $E$ có CTPT $\\ce{C_n H_{2n} O_2}$. Khi đốt: $n_{\\ce{CO2}} = n_{\\ce{H2O}} = 0,1n\\text{ mol}$.\nKhối lượng kết tủa $\\ce{CaCO3}$: $m_{\\text{kết tủa}} = 0,1n \\times 100 = 10n\\text{ gam}$.\nKhối lượng dung dịch giảm: $\\Delta m = m_{\\text{kết tủa}} - (m_{\\ce{CO2}} + m_{\\ce{H2O}}) = 10n - (44 \\times 0,1n + 18 \\times 0,1n) = 3,8n = 11,4\\text{ gam}$.\nSuy ra: $n = 11,4 / 3,8 = 3$. Vậy phân tử ester $E$ có đúng **3** nguyên tử Carbon ($\\ce{C3H6O2}$).",
    conservationMethod: "Bảo toàn nguyên tố Carbon & Bảo toàn khối lượng dung dịch: $\\Delta m_{\\text{giảm}} = m_{\\text{kết tủa}} - (m_{\\ce{CO2}} + m_{\\ce{H2O}})$.",
    commonMisconception: "Nhầm lẫn giữa khối lượng bình tăng và khối lượng dung dịch giảm.",
    misconceptionCategory: "CONSERVATION_FORMULA",
    topicTitle: "Ester — Lipid. Xà phòng và Chất giặt rửa",
  },
  {
    partNumber: 3,
    orderIndex: 27,
    type: "SHORT_ANSWER",
    cognitiveLevel: "VAN_DUNG",
    stem: "Tính khối lượng khí $\\ce{H2}$ (theo gam) cần dùng để hydrogen hóa hoàn toàn 44,2 gam triolein ($(\\ce{C17H33COO})3\\ce{C3H5}$) thành tristearin với xúc tác $\\ce{Ni}$, đun nóng. (Lấy nguyên tử khối: $H=1, C=12, O=16$).",
    shortAnswerValue: 0.3,
    shortAnswerTolerance: 0.05,
    shortAnswerUnit: "gam",
    explanation: "Khối lượng mol của triolein $M = 3 \\times 281 + 41 = 884\\text{ g/mol}$.\nSố mol triolein: $n = 44,2 / 884 = 0,05\\text{ mol}$.\nTrong mỗi phân tử triolein có 3 gốc oleate chưa no, mỗi gốc chứa 1 liên kết $C=C$. Do đó, 1 phân tử triolein cần 3 phân tử $\\ce{H2}$ để no hóa hoàn toàn:\n$(\\ce{C17H33COO})3\\ce{C3H5} + 3\\ce{H2 ->[Ni, t^\circ]} (\\ce{C17H35COO})3\\ce{C3H5}$.\nSố mol $\\ce{H2}$ cần dùng: $n_{\\ce{H2}} = 3 \\times 0,05 = 0,15\\text{ mol}$.\nKhối lượng $\\ce{H2}$: $m_{\\ce{H2}} = 0,15 \\times 2 = 0,30\\text{ gam}$.",
    conservationMethod: "Bảo toàn số mol liên kết pi: $n_{\\ce{H2}} = 3 \\times n_{\\text{triolein}}$.",
    commonMisconception: "Quên nhân hệ số 3 liên kết đôi của 3 gốc oleate, chỉ tính tỉ lệ 1:1 dẫn đến kết quả 0,1 gam.",
    misconceptionCategory: "CONSERVATION_FORMULA",
    topicTitle: "Ester — Lipid. Xà phòng và Chất giặt rửa",
  },
  {
    partNumber: 3,
    orderIndex: 28,
    type: "SHORT_ANSWER",
    cognitiveLevel: "THONG_HIEU",
    stem: "Cho các phát biểu sau về ester, lipid và xà phòng:\n(1) Benzyl acetate là ester có mùi thơm của hoa nhài.\n(2) Phản ứng xà phòng hóa chất béo trong dung dịch kiềm là phản ứng một chiều.\n(3) Chất béo nhẹ hơn nước và không tan trong nước nhưng tan nhiều trong dung môi hữu cơ không phân cực.\n(4) Muối sodium của acid béo trong xà phòng không tạo kết tủa khi dùng trong nước cứng.\n(5) Tất cả các ester đều có phản ứng tráng bạc với thuốc thử Tollens.\nCó bao nhiêu phát biểu **đúng** trong các phát biểu trên?",
    shortAnswerValue: 3,
    shortAnswerTolerance: 0.05,
    shortAnswerUnit: "phát biểu",
    explanation: "- Phát biểu (1) ĐÚNG: Benzyl acetate có mùi hoa nhài đặc trưng.\n- Phát biểu (2) ĐÚNG: Xà phòng hóa là phản ứng thủy phân một chiều trong môi trường kiềm.\n- Phát biểu (3) ĐÚNG: Chất béo không tan trong nước, nhẹ hơn nước, tan trong benzen, hexan...\n- Phát biểu (4) SAI: Xà phòng tạo kết tủa (RCOO)2Ca, (RCOO)2Mg trong nước cứng.\n- Phát biểu (5) SAI: Chỉ có ester của formic acid (HCOOR) mới có phản ứng tráng bạc.\nTổng cộng có **3** phát biểu đúng: (1), (2), (3).",
    conservationMethod: "Phân tích và tổng hợp lý thuyết toàn diện chuyên đề Ester - Lipid.",
    commonMisconception: "Nhầm phát biểu (4) và (5) là đúng.",
    misconceptionCategory: "LAB_PRACTICAL",
    topicTitle: "Ester — Lipid. Xà phòng và Chất giặt rửa",
  },

  // ==========================================================================
  // LỚP 12 — CHUYÊN ĐỀ 2: CARBOHYDRATE
  // ==========================================================================
  {
    partNumber: 1,
    orderIndex: 29,
    type: "MULTIPLE_CHOICE",
    cognitiveLevel: "NHAN_BIET",
    stem: "Carbohydrate nào sau đây thuộc nhóm disaccharide và có nhiều trong thân cây mía, củ cải đường?",
    options: {
      A: "Glucose",
      B: "Fructose",
      C: "Sucrose",
      D: "Cellulose",
    },
    correctOption: "C",
    explanation: "**Sucrose** ($\\ce{C12H22O11}$) là disaccharide tạo nên từ một gốc $\\alpha$-glucose và một gốc $\\beta$-fructose, có nhiều trong mía và củ cải đường.",
    conservationMethod: "Phân loại carbohydrate: Monosaccharide (Glucose, Fructose), Disaccharide (Sucrose, Maltose), Polysaccharide (Tinh bột, Cellulose).",
    commonMisconception: "Nhầm lẫn tên gọi cũ Saccharose và Fructose.",
    misconceptionCategory: "IUPAC_NOMENCLATURE",
    topicTitle: "Carbohydrate (Glucose, Fructose, Sucrose, Tinh bột, Cellulose)",
  },
  {
    partNumber: 1,
    orderIndex: 30,
    type: "MULTIPLE_CHOICE",
    cognitiveLevel: "THONG_HIEU",
    stem: "Thuốc thử nào sau đây được sử dụng để phân biệt dung dịch Glucose và dung dịch Glycerol ở điều kiện thường?",
    options: {
      A: "Dung dịch $\\ce{AgNO3}$ trong $\\ce{NH3}$ đun nóng (Thuốc thử Tollens)",
      B: "$\\ce{Cu(OH)2}$ ở nhiệt độ phòng",
      C: "Kim loại Sodium ($\\ce{Na}$)",
      D: "Quỳ tím",
    },
    correctOption: "A",
    explanation: "Cả hai chất đều có nhiều nhóm -OH kề nhau nên đều hòa tan $\\ce{Cu(OH)2}$ tạo phức màu xanh lam ở nhiệt độ thường. Chỉ có **Glucose** chứa nhóm aldehyde ($-CHO$) phản ứng tráng bạc với thuốc thử Tollens sinh ra kết tủa $\\ce{Ag}$.",
    conservationMethod: "Nhận biết nhóm chức đặc trưng: Nhóm polyalcohol kề nhau hòa tan Cu(OH)2, nhóm chức aldehyde phản ứng tráng bạc.",
    commonMisconception: "Dùng Cu(OH)2 ở nhiệt độ phòng không phân biệt được vì cả hai đều tạo dung dịch màu xanh lam.",
    misconceptionCategory: "LAB_PRACTICAL",
    topicTitle: "Carbohydrate (Glucose, Fructose, Sucrose, Tinh bột, Cellulose)",
  },
  {
    partNumber: 2,
    orderIndex: 31,
    type: "TRUE_FALSE_GROUP",
    cognitiveLevel: "THONG_HIEU",
    stem: "**Câu hỏi Đúng/Sai (Cấu trúc và tính chất của Carbohydrate):** Cho các nhận định về nhóm hợp chất carbohydrate theo Chương trình GDPT 2018:",
    statements: [
      {
        key: "a",
        text: "Trong môi trường kiềm, Fructose có thể chuyển hóa thuận nghịch thành Glucose nên Fructose cũng có phản ứng tráng bạc với thuốc thử Tollens.",
        isTrue: true,
        trapExplanation: "Mệnh đề ĐÚNG. Do cân bằng enediol trong môi trường base: Fructose <=> Enediol <=> Glucose.",
        misconceptionCategory: "LAB_PRACTICAL",
      },
      {
        key: "b",
        text: "Cả Glucose và Fructose đều làm mất màu nước bromine ($\\ce{Br2}$) ở điều kiện thường.",
        isTrue: false,
        trapExplanation: "BẪY SAI: Nước bromine có tính acid yếu, không chuyển hóa Fructose thành Glucose được. Chỉ có Glucose làm mất màu nước bromine, Fructose không phản ứng.",
        misconceptionCategory: "LAB_PRACTICAL",
      },
      {
        key: "c",
        text: "Tinh bột và Cellulose đều có công thức phân tử là $(\\ce{C6H10O5})_n$ nên chúng là đồng phân của nhau.",
        isTrue: false,
        trapExplanation: "BẪY SAI: Hệ số polyme hóa $n$ của cellulose lớn hơn rất nhiều so với tinh bột và cấu trúc liên kết khác nhau (alpha vs beta), nên chúng KHÔNG phải đồng phân.",
        misconceptionCategory: "IUPAC_NOMENCLATURE",
      },
      {
        key: "d",
        text: "Cellulose trinitrate được điều chế từ cellulose và nitric acid đặc có $\\ce{H2SO4}$ đặc làm xúc tác, là hợp chất dễ cháy và nổ mạnh không khói.",
        isTrue: true,
        trapExplanation: "Mệnh đề ĐÚNG. Phản ứng tạo [C6H7O2(ONO2)3]n dùng làm thuốc súng không khói.",
        misconceptionCategory: "LAB_PRACTICAL",
      },
    ],
    explanation: "Carbohydrate có cấu trúc vòng và mạch hở chuyển hóa tùy môi trường. Fructose tráng bạc được trong kiềm nhưng không làm mất màu dung dịch bromine.",
    conservationMethod: "Phân tích nhóm chức aldehyde/ketone và bản chất môi trường phản ứng.",
    commonMisconception: "Nghĩ rằng tinh bột và cellulose là đồng phân vì nhìn vào công thức thu gọn (C6H10O5)n.",
    misconceptionCategory: "IUPAC_NOMENCLATURE",
    topicTitle: "Carbohydrate (Glucose, Fructose, Sucrose, Tinh bột, Cellulose)",
  },
  {
    partNumber: 3,
    orderIndex: 32,
    type: "SHORT_ANSWER",
    cognitiveLevel: "VAN_DUNG",
    stem: "Cho 18,0 gam Glucose ($\\ce{C6H12O6}$) tác dụng hoàn toàn với lượng dư thuốc thử Tollens trong dung dịch $\\ce{NH3}$ đun nóng. Khối lượng kim loại Silver ($\\ce{Ag}$) kết tủa thu được là bao nhiêu gam? (Cho $M_{\\ce{Ag}} = 108$)",
    shortAnswerValue: 21.6,
    shortAnswerTolerance: 0.1,
    shortAnswerUnit: "gam",
    explanation: "Số mol Glucose: $n_{\\ce{C6H12O6}} = 18,0 / 180 = 0,1\\text{ mol}$. Phương trình tráng bạc: $\\ce{C6H12O6 -> 2Ag}$. Theo bảo toàn electron: $n_{\\ce{Ag}} = 2 \\times 0,1 = 0,2\\text{ mol}$. Khối lượng bạc: $m_{\\ce{Ag}} = 0,2 \\times 108 = 21,6\\text{ gam}$.",
    conservationMethod: "Bảo toàn electron: Mỗi nhóm aldehyde ($-CHO$) nhường 2e để khử $\\ce{Ag+} -> \\ce{Ag}$. Suy ra $n_{\\ce{Ag}} = 2n_{\\text{glucose}}$.",
    commonMisconception: "Nhầm tỉ lệ phản ứng 1 Glucose tạo 1 Ag thay vì 2 Ag.",
    misconceptionCategory: "CONSERVATION_FORMULA",
    topicTitle: "Carbohydrate (Glucose, Fructose, Sucrose, Tinh bột, Cellulose)",
  },

  // ==========================================================================
  // LỚP 12 — CHUYÊN ĐỀ 5: PIN ĐIỆN VÀ ĐIỆN PHÂN
  // ==========================================================================
  {
    partNumber: 1,
    orderIndex: 33,
    type: "MULTIPLE_CHOICE",
    cognitiveLevel: "NHAN_BIET",
    stem: "Trong pin điện hóa Daniell ($\\ce{Zn - Cu}$), quá trình nào sau đây xảy ra tại cực âm (anode)?",
    options: {
      A: "$\\ce{Zn^{2+} + 2e -> Zn}$",
      B: "$\\ce{Zn -> Zn^{2+} + 2e}$",
      C: "$\\ce{Cu^{2+} + 2e -> Cu}$",
      D: "$\\ce{Cu -> Cu^{2+} + 2e}$",
    },
    correctOption: "B",
    explanation: "Trong pin điện hóa, cực âm (anode) là kim loại có tính khử mạnh hơn ($\\ce{Zn}$), tại đây xảy ra quá trình oxi hóa kẽm: $\\ce{Zn -> Zn^{2+} + 2e}$.",
    conservationMethod: "Quy tắc pin điện hóa: Anode là cực âm xảy ra sự oxi hóa (An Ox), Cathode là cực dương xảy ra sự khử (Red Cat).",
    commonMisconception: "Nhầm lẫn dấu cực giữa pin điện hóa (Anode là cực âm) và bình điện phân (Anode nối cực dương).",
    misconceptionCategory: "LAB_PRACTICAL",
    topicTitle: "Pin điện hóa & Điện phân (Galvanic & Electrolytic Cells)",
  },
  {
    partNumber: 2,
    orderIndex: 34,
    type: "TRUE_FALSE_GROUP",
    cognitiveLevel: "THONG_HIEU",
    stem: "**Câu hỏi Đúng/Sai (Điện phân dung dịch):** Tiến hành điện phân 200 mL dung dịch $\\ce{CuSO4}$ 1M với điện cực trơ (graphite), màng ngăn xốp, cường độ dòng điện không đổi $I = 5\\text{ A}$:",
    statements: [
      {
        key: "a",
        text: "Tại cathode (cực âm) xảy ra quá trình khử ion $\\ce{Cu^{2+}}$ tạo thành kim loại Copper bám vào điện cực: $\\ce{Cu^{2+} + 2e -> Cu}$.",
        isTrue: true,
        trapExplanation: "Mệnh đề ĐÚNG. Ion Cu2+ có thế điện cực chuẩn dương hơn nước nên bị khử trước.",
        misconceptionCategory: "LAB_PRACTICAL",
      },
      {
        key: "b",
        text: "Tại anode (cực dương) xảy ra quá trình oxi hóa ion $\\ce{SO4^{2-}}$ sinh ra khí $\\ce{SO2}$.",
        isTrue: false,
        trapExplanation: "BẪY SAI: Gốc SO4(2-) có số oxi hóa cực đại (+6) không bị oxi hóa. Nước bị oxi hóa giải phóng khí Oxygen (O2): 2H2O -> O2 + 4H+ + 4e.",
        misconceptionCategory: "LAB_PRACTICAL",
      },
      {
        key: "c",
        text: "Trong quá trình điện phân ban đầu, pH của dung dịch tăng dần do ion $\\ce{Cu^{2+}}$ bị mất dần.",
        isTrue: false,
        trapExplanation: "BẪY SAI: Ở anode sinh ra ion H+ làm môi trường có tính acid, nồng độ [H+] tăng khiến pH của dung dịch GIẢM DẦN.",
        misconceptionCategory: "CONSERVATION_FORMULA",
      },
      {
        key: "d",
        text: "Khi màu xanh của dung dịch vừa biến mất hoàn toàn, nếu tiếp tục điện phân thì ở cả hai điện cực đều thoát khí.",
        isTrue: true,
        trapExplanation: "Mệnh đề ĐÚNG. Khi hết Cu2+, ở cathode xảy ra sự khử nước tạo H2, ở anode oxi hóa nước tạo O2 (điện phân nước).",
        misconceptionCategory: "LAB_PRACTICAL",
      },
    ],
    explanation: "Điện phân dung dịch CuSO4 tạo Cu ở cathode và O2 + H+ ở anode, dung dịch thu được là H2SO4 nên pH giảm.",
    conservationMethod: "Thứ tự điện phân tại các điện cực & Định luật Faraday.",
    commonMisconception: "Nghĩ rằng ion SO4(2-) bị điện phân hoặc nhầm lẫn sự thay đổi pH.",
    misconceptionCategory: "LAB_PRACTICAL",
    topicTitle: "Pin điện hóa & Điện phân (Galvanic & Electrolytic Cells)",
  },
  {
    partNumber: 3,
    orderIndex: 35,
    type: "SHORT_ANSWER",
    cognitiveLevel: "VAN_DUNG",
    stem: "Biết thế điện cực chuẩn $E^\\circ_{\\ce{Zn^{2+}/Zn}} = -0,76\\text{ V}$ và $E^\\circ_{\\ce{Cu^{2+}/Cu}} = +0,34\\text{ V}$. Sức điện động chuẩn ($E^\\circ_{\\text{pin}}$) của pin điện hóa $\\ce{Zn - Cu}$ là bao nhiêu Volt?",
    shortAnswerValue: 1.1,
    shortAnswerTolerance: 0.02,
    shortAnswerUnit: "V",
    explanation: "Sức điện động chuẩn của pin: $E^\\circ_{\\text{pin}} = E^\\circ_{\\text{cathode}} - E^\\circ_{\\text{anode}} = E^\\circ_{\\ce{Cu^{2+}/Cu}} - E^\\circ_{\\ce{Zn^{2+}/Zn}} = (+0,34) - (-0,76) = 1,10\\text{ V}$.",
    conservationMethod: "Công thức sức điện động pin Galvani chuẩn: $E^\\circ_{\\text{pin}} = E^\\circ_+ - E^\\circ_- > 0$.",
    commonMisconception: "Lấy trừ ngược lại hoặc nhầm dấu âm của kẽm thành phép trừ ra 0,42 V.",
    misconceptionCategory: "CONSERVATION_FORMULA",
    topicTitle: "Pin điện hóa & Điện phân (Galvanic & Electrolytic Cells)",
  },

  // ==========================================================================
  // LỚP 11 — CHUYÊN ĐỀ: CÂN BẰNG HÓA HỌC & ACID - BASE
  // ==========================================================================
  {
    partNumber: 1,
    orderIndex: 36,
    type: "MULTIPLE_CHOICE",
    cognitiveLevel: "NHAN_BIET",
    stem: "Theo thuyết Bronsted - Lowry về Acid - Base, chất nào sau đây có khả năng nhận proton ($\\ce{H+}$)?",
    options: {
      A: "Acid",
      B: "Base",
      C: "Chất chỉ thị",
      D: "Chất xúc tác",
    },
    correctOption: "B",
    explanation: "Theo Bronsted - Lowry: Acid là chất nhường $\\ce{H+}$, Base là chất nhận $\\ce{H+}$.",
    conservationMethod: "Định nghĩa acid-base Bronsted: Acid nhường proton, Base nhận proton.",
    commonMisconception: "Nhầm lẫn với định nghĩa Arrhenius (chỉ xét phân li ra OH-).",
    misconceptionCategory: "IUPAC_NOMENCLATURE",
    topicTitle: "Cân bằng hóa học & Thuyết Acid - Base Bronsted - Lowry",
  },
  {
    partNumber: 2,
    orderIndex: 37,
    type: "TRUE_FALSE_GROUP",
    cognitiveLevel: "THONG_HIEU",
    stem: "**Câu hỏi Đúng/Sai (Chuyển dịch cân bằng khí Nitrogen dioxide):** Cho cân bằng hóa học sau trong bình kín:\n$$\\ce{2NO2 (khí, nâu đỏ) <=> N2O4 (khí, không màu)} \\quad \\Delta_r H^\\circ_{298} = -58\\text{ kJ}$$",
    statements: [
      {
        key: "a",
        text: "Phản ứng thuận là phản ứng tỏa nhiệt do có $\\Delta_r H^\\circ_{298} < 0$.",
        isTrue: true,
        trapExplanation: "Mệnh đề ĐÚNG. Biến thiên Enthalpy âm biểu thị phản ứng tỏa nhiệt ra môi trường.",
        misconceptionCategory: "CONSERVATION_FORMULA",
      },
      {
        key: "b",
        text: "Khi ngâm bình phản ứng vào cốc nước đá lạnh (hạ nhiệt độ), màu nâu đỏ của bình phản ứng sẽ đậm dần lên.",
        isTrue: false,
        trapExplanation: "BẪY SAI: Khi giảm nhiệt độ, cân bằng dịch chuyển theo chiều tỏa nhiệt (chiều thuận tạo N2O4 không màu), nên màu nâu đỏ phải NHẠT DẦN.",
        misconceptionCategory: "LAB_PRACTICAL",
      },
      {
        key: "c",
        text: "Khi tăng áp suất chung của hệ bằng cách nén pít-tông, cân bằng chuyển dịch theo chiều thuận làm giảm số mol khí.",
        isTrue: true,
        trapExplanation: "Mệnh đề ĐÚNG. Chiều thuận đi từ 2 mol khí thành 1 mol khí, giúp chống lại sự tăng áp suất.",
        misconceptionCategory: "LAB_PRACTICAL",
      },
      {
        key: "d",
        text: "Thêm chất xúc tác vào bình phản ứng sẽ làm tăng hiệu suất tạo thành khí $\\ce{N2O4}$.",
        isTrue: false,
        trapExplanation: "BẪY SAI: Chất xúc tác chỉ làm tăng tốc độ đạt tới trạng thái cân bằng của cả hai chiều như nhau, KHÔNG làm chuyển dịch cân bằng và KHÔNG làm đổi hiệu suất.",
        misconceptionCategory: "LAB_PRACTICAL",
      },
    ],
    explanation: "Áp dụng nguyên lý Le Chatelier: Tăng nhiệt độ cân bằng dịch chuyển theo chiều thu nhiệt; Tăng áp suất dịch chuyển theo chiều giảm số mol khí; Xúc tác không làm chuyển dịch cân bằng.",
    conservationMethod: "Nguyên lý Le Chatelier & Biến thiên enthalpy phản ứng.",
    commonMisconception: "Nghĩ rằng chất xúc tác làm tăng hiệu suất của phản ứng thuận nghịch.",
    misconceptionCategory: "LAB_PRACTICAL",
    topicTitle: "Cân bằng hóa học & Thuyết Acid - Base Bronsted - Lowry",
  },
  {
    partNumber: 3,
    orderIndex: 38,
    type: "SHORT_ANSWER",
    cognitiveLevel: "THONG_HIEU",
    stem: "Một dung dịch $\\ce{HCl}$ có nồng độ $0,001\\text{ M}$. Giá trị pH của dung dịch này bằng bao nhiêu?",
    shortAnswerValue: 3.0,
    shortAnswerTolerance: 0.05,
    shortAnswerUnit: "",
    explanation: "$\\ce{HCl}$ là acid mạnh phân li hoàn toàn: $[\\ce{H+}] = 0,001\\text{ M} = 10^{-3}\\text{ M}$. Giá trị $\\text{pH} = -\\log[\\ce{H+}] = -\\log(10^{-3}) = 3,0$.",
    conservationMethod: "Công thức tính pH chuẩn: $\\text{pH} = -\\log[\\ce{H+}]$.",
    commonMisconception: "Tính nhầm số chữ số 0 sau dấu phẩy thập phân.",
    misconceptionCategory: "CONSERVATION_FORMULA",
    topicTitle: "Cân bằng hóa học & Thuyết Acid - Base Bronsted - Lowry",
  },
];

// ----------------------------------------------------------------------------
// 2. HELPER FUNCTIONS: CÔ LẬP CHUYÊN ĐỀ VÀ PHÁT HIỆN LỆCH ĐỀ
// ----------------------------------------------------------------------------

export function isTopicAboutEster(topic: string): boolean {
  const t = topic.toLowerCase();
  return (
    t.includes("este") ||
    t.includes("lipid") ||
    t.includes("chất béo") ||
    t.includes("xà phòng") ||
    t.includes("chất giặt rửa")
  );
}

export function isQuestionOffTopicForEster(q: GeneratedQuestion): boolean {
  const text = (
    q.stem +
    " " +
    (q.explanation || "") +
    " " +
    (q.topicTitle || "") +
    " " +
    (q.type === "MULTIPLE_CHOICE" ? Object.values(q.options || {}).join(" ") : "") +
    " " +
    (q.type === "TRUE_FALSE_GROUP" ? q.statements?.map((s) => s.text).join(" ") : "")
  ).toLowerCase();

  const offTopicKeywords = [
    "điện phân",
    "pin điện",
    "daniell",
    "anode",
    "cathode",
    "galvanic",
    "electrolytic",
    "suất điện động",
    "thế điện cực",
    "bán phản ứng",
    "bình điện phân",
    "định luật faraday",
  ];

  return offTopicKeywords.some((kw) => text.includes(kw));
}

export function isQuestionMatchingTopic(q: GeneratedQuestion, targetTopic: string): boolean {
  const target = targetTopic.toLowerCase();
  const qTopic = (q.topicTitle || "").toLowerCase();
  const qStem = (q.stem || "").toLowerCase();

  // Chuyên đề Ester — Lipid
  if (isTopicAboutEster(target)) {
    if (isQuestionOffTopicForEster(q)) return false;
    return (
      qTopic.includes("este") ||
      qTopic.includes("lipid") ||
      qTopic.includes("xà phòng") ||
      qStem.includes("ester") ||
      qStem.includes("lipid") ||
      qStem.includes("chất béo") ||
      qStem.includes("triglyceride") ||
      qStem.includes("xà phòng") ||
      qStem.includes("ethanoate")
    );
  }

  // Chuyên đề Carbohydrate
  if (
    target.includes("carbohydrate") ||
    target.includes("glucose") ||
    target.includes("fructose") ||
    target.includes("sucrose") ||
    target.includes("tinh bột") ||
    target.includes("cellulose")
  ) {
    return (
      qTopic.includes("carbohydrate") ||
      qTopic.includes("glucose") ||
      qStem.includes("glucose") ||
      qStem.includes("sucrose") ||
      qStem.includes("tinh bột") ||
      qStem.includes("cellulose")
    );
  }

  // Chuyên đề Pin điện hóa & Điện phân
  if (
    target.includes("pin") ||
    target.includes("điện phân") ||
    target.includes("galvanic") ||
    target.includes("electrolytic")
  ) {
    return (
      qTopic.includes("pin") ||
      qTopic.includes("điện phân") ||
      qStem.includes("điện phân") ||
      qStem.includes("daniell")
    );
  }

  // Chuyên đề Cân bằng hóa học
  if (
    target.includes("cân bằng") ||
    target.includes("acid - base") ||
    target.includes("bronsted")
  ) {
    return (
      qTopic.includes("cân bằng") ||
      qTopic.includes("acid - base") ||
      qStem.includes("le chatelier") ||
      qStem.includes("bronsted")
    );
  }

  // Khớp tiêu đề tương đối
  if (qTopic && (qTopic.includes(target) || target.includes(qTopic))) return true;

  return false;
}

// ----------------------------------------------------------------------------
// 3. SYSTEM PROMPT BẢO ĐẢM CÔ LẬP CHUYÊN ĐỀ & CHỐNG TRÙNG LẶP
// ----------------------------------------------------------------------------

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

export function sanitizeJsonString(jsonStr: string): string {
  let result = "";
  let inString = false;
  let i = 0;

  while (i < jsonStr.length) {
    const char = jsonStr[i];

    if (!inString) {
      if (char === '"') {
        inString = true;
      }
      result += char;
      i++;
    } else {
      if (char === '"') {
        inString = false;
        result += char;
        i++;
      } else if (char === '\\') {
        const next = jsonStr[i + 1];
        if (next === undefined) {
          result += "\\\\";
          i++;
        } else if (next === '\\') {
          // Already escaped backslash \\ -> keep both
          result += "\\\\";
          i += 2;
        } else if (
          next === '"' ||
          next === '/' ||
          next === 'b' ||
          next === 'f' ||
          next === 'n' ||
          next === 'r' ||
          next === 't'
        ) {
          // Valid JSON escape -> keep \X
          result += "\\" + next;
          i += 2;
        } else if (next === 'u' && /^[0-9a-fA-F]{4}$/.test(jsonStr.slice(i + 2, i + 6))) {
          // Valid unicode escape \uXXXX -> keep
          result += jsonStr.slice(i, i + 6);
          i += 6;
        } else {
          // Invalid escape like \c in \ce -> escape the backslash: \\c
          result += "\\\\" + next;
          i += 2;
        }
      } else {
        result += char;
        i++;
      }
    }
  }

  return result;
}

export function cleanAndParseJson(raw: string): any {
  let cleaned = raw.trim();
  if (cleaned.startsWith("```")) {
    cleaned = cleaned.replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/, "").trim();
  }

  // Bước 1: Thử parse trực tiếp
  try {
    return JSON.parse(cleaned);
  } catch {
    // Bước 2: Khử các lỗi escape backslash không hợp lệ của LaTeX/KaTeX
    const sanitized = sanitizeJsonString(cleaned);
    try {
      return JSON.parse(sanitized);
    } catch {
      // Bước 3: Phục hồi khi phản hồi JSON bị ngắt giữa chừng do chạm giới hạn token (truncation recovery)
      const lastObjectClose = sanitized.lastIndexOf("}");
      if (lastObjectClose !== -1) {
        let cutIndex = lastObjectClose;
        while (cutIndex > 0) {
          const candidateJson = sanitized.slice(0, cutIndex + 1) + "\n  ]\n}";
          try {
            const recovered = JSON.parse(candidateJson);
            if (Array.isArray(recovered?.questions) && recovered.questions.length > 0) {
              return recovered;
            }
          } catch {
            cutIndex = sanitized.lastIndexOf("}", cutIndex - 1);
          }
        }
      }
      throw new Error("Không thể phân tích dữ liệu JSON trả về từ AI model.");
    }
  }
}

/**
 * Lấy AI Client của Gemini
 */
function getGenAI(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey.trim() === "") return null;
  return new GoogleGenAI({ apiKey });
}

// ----------------------------------------------------------------------------
// 4. SERVICE CHÍNH: SINH ĐỀ THI TỰ ĐỘNG VỚI CƠ CHẾ FALLBACK AN TOÀN
// ----------------------------------------------------------------------------

export async function generateExamWithAI(
  options: ExamGenerationOptions
): Promise<ExamGenerationResponse> {
  const {
    grade,
    topic,
    textbookSeries = TextbookSeries.KNTT,
    part1Count = 18,
    part2Count = 4,
    part3Count = 6,
    cognitiveDistribution = { nhanBiet: 40, thongHieu: 40, vanDung: 20 },
    title,
    description,
    saveToDatabase = false,
    teacherUserId,
  } = options;

  const totalRequired = part1Count + part2Count + part3Count;

  const examTitle =
    title ||
    `Đề Khảo Sát Năng Lực Hóa Học Lớp ${grade} — Chuyên Đề ${topic} (Chuẩn THPT 2025)`;
  const examDesc =
    description ||
    `Đề thi cấu trúc ma trận 2025 gồm ${part1Count} câu Trắc nghiệm 4 lựa chọn, ${part2Count} câu Đúng/Sai chùm 4 mệnh đề và ${part3Count} câu Điền số trả lời ngắn. Danh pháp chuẩn IUPAC GDPT 2018.`;

  const client = getGenAI();
  let aiGeneratedQuestions: GeneratedQuestion[] | null = null;
  let fallbackUsed = false;
  let aiModelUsed: string | undefined = undefined;
  let warningMessage: string | undefined = undefined;

  if (client) {
    let dbGroundingContext = "";
    try {
      const normalizedTopic = topic.trim();
      const dbTopic = normalizedTopic
        ? await prisma.topic.findFirst({
            where: {
              grade,
              title: { contains: normalizedTopic },
            },
            include: {
              lessons: {
                select: { title: true, summary: true },
                orderBy: { orderIndex: "asc" },
                take: 8,
              },
            },
          })
        : null;

      if (dbTopic && dbTopic.lessons.length > 0) {
        const lessonLines = dbTopic.lessons
          .map((l, idx) => `  ${idx + 1}. ${l.title}: ${l.summary}`)
          .join("\n");
        dbGroundingContext = `\nNGỮ CẢNH KIẾN THỨC THỰC TẾ TRONG HỆ THỐNG (Chuyên đề: ${dbTopic.title} — Lớp ${dbTopic.grade}):\n${lessonLines}\nHãy bám sát các bài học và trọng tâm kiến thức trên khi biên soạn câu hỏi.\n`;
      }
    } catch (dbErr) {
      console.warn("⚠️ [AI Exam Generator] Không thể đọc ngữ cảnh Topic/Lesson từ DB:", dbErr);
    }

    const promptText = `HÃY TẠO ĐỀ THI MÔN HÓA HỌC CHUẨN MA TRẬN 2025:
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

    // Giới hạn tổng thời gian 20s cho toàn bộ danh sách model, tối đa 12s mỗi model
    const deadline = Date.now() + 20000;
    let lastError: any = null;

    for (const modelCandidate of GEMINI_CANDIDATE_MODELS) {
      const remaining = deadline - Date.now();
      if (remaining < 1500) {
        break;
      }

      try {
        const response = await raceWithTimeout(
          client.models.generateContent({
            model: modelCandidate,
            contents: promptText,
            config: {
              systemInstruction: AI_EXAM_SYSTEM_PROMPT,
              responseMimeType: "application/json",
              maxOutputTokens: 16384,
            },
          }),
          Math.min(remaining, 12000),
          `AI Exam Generator timeout (${modelCandidate})`
        );

        const responseText = response.text?.trim() || "";
        if (responseText) {
          const parsed = cleanAndParseJson(responseText);
          if (Array.isArray(parsed?.questions) && parsed.questions.length > 0) {
            // Lọc deduplication và topic isolation
            const seenStems = new Set<string>();
            const sanitizedQuestions: GeneratedQuestion[] = [];

            for (const q of parsed.questions) {
              if (!q || !q.stem) continue;
              const stemKey = q.stem.trim().toLowerCase().replace(/\s+/g, " ");
              if (seenStems.has(stemKey)) continue; // Bỏ qua trùng lặp
              seenStems.add(stemKey);

              // Kiểm tra cách ly chuyên đề nghiêm ngặt: nếu Este mà có điện phân thì loại bỏ
              if (isTopicAboutEster(topic) && isQuestionOffTopicForEster(q)) {
                console.warn("⚠️ [AI Exam Generator] Đã loại câu hỏi lạc đề điện phân khỏi chuyên đề Este:", q.stem);
                continue;
              }

              sanitizedQuestions.push({
                ...q,
                topicTitle: q.topicTitle || topic,
              });
            }

            if (sanitizedQuestions.length > 0) {
              aiGeneratedQuestions = sanitizedQuestions;
              aiModelUsed = modelCandidate;
              break; // Thành công với model này!
            }
          }
        }
      } catch (err: any) {
        lastError = err;
        console.warn(`⚠️ [AI Exam Generator] Model ${modelCandidate} chưa khả dụng (${err?.message || err}), thử model tiếp theo...`);
      }
    }

    if (!aiGeneratedQuestions && lastError) {
      console.warn("⚠️ [AI Exam Generator] Tất cả model Gemini đều không phản hồi, chuyển sang Smart Fallback Bank:", lastError?.message || lastError);
      warningMessage = `Chưa thể kết nối trực tiếp Gemini AI API (${lastError?.message || "Lỗi mạng hoặc hạn mức"}). Hệ thống đã kích hoạt Ngân hàng Câu hỏi Chuẩn Ma trận 2025 dự phòng.`;
    }
  } else {
    warningMessage = "Chưa cấu hình GEMINI_API_KEY trong hệ thống. Hệ thống tự động kích hoạt Ngân hàng Câu hỏi Chuẩn Ma trận 2025 dự phòng.";
  }

  // Xử lý câu hỏi hoàn chỉnh: Nếu AI sinh được một phần hoặc thiếu câu do deduplication/filter,
  // bổ sung các câu độc nhất từ Smart Fallback Bank chuyên đề tương ứng
  let finalQuestions: GeneratedQuestion[] = [];

  if (aiGeneratedQuestions && aiGeneratedQuestions.length > 0) {
    const aiP1 = aiGeneratedQuestions.filter((q) => q.partNumber === 1);
    const aiP2 = aiGeneratedQuestions.filter((q) => q.partNumber === 2);
    const aiP3 = aiGeneratedQuestions.filter((q) => q.partNumber === 3);

    // Lấy pool dự phòng theo đúng chuyên đề để bù nếu thiếu
    const fbPool = FALLBACK_QUESTION_BANK.filter((q) => isQuestionMatchingTopic(q, topic));
    const fbP1 = fbPool.filter((q) => q.partNumber === 1);
    const fbP2 = fbPool.filter((q) => q.partNumber === 2);
    const fbP3 = fbPool.filter((q) => q.partNumber === 3);

    const existingStems = new Set(
      aiGeneratedQuestions.map((q) => q.stem.trim().toLowerCase().replace(/\s+/g, " "))
    );

    // Bổ sung Part 1 nếu thiếu
    for (const cand of fbP1) {
      if (aiP1.length >= part1Count) break;
      const key = cand.stem.trim().toLowerCase().replace(/\s+/g, " ");
      if (!existingStems.has(key)) {
        existingStems.add(key);
        aiP1.push({ ...cand, partNumber: 1, topicTitle: topic });
      }
    }

    // Bổ sung Part 2 nếu thiếu
    for (const cand of fbP2) {
      if (aiP2.length >= part2Count) break;
      const key = cand.stem.trim().toLowerCase().replace(/\s+/g, " ");
      if (!existingStems.has(key)) {
        existingStems.add(key);
        aiP2.push({ ...cand, partNumber: 2, topicTitle: topic });
      }
    }

    // Bổ sung Part 3 nếu thiếu
    for (const cand of fbP3) {
      if (aiP3.length >= part3Count) break;
      const key = cand.stem.trim().toLowerCase().replace(/\s+/g, " ");
      if (!existingStems.has(key)) {
        existingStems.add(key);
        aiP3.push({ ...cand, partNumber: 3, topicTitle: topic });
      }
    }

    // Kiểm tra xem đã đủ số lượng chưa
    if (aiP1.length >= part1Count && aiP2.length >= part2Count && aiP3.length >= part3Count) {
      finalQuestions = [
        ...aiP1.slice(0, part1Count),
        ...aiP2.slice(0, part2Count),
        ...aiP3.slice(0, part3Count),
      ];
      fallbackUsed = false;
    } else {
      // Nếu AI sinh quá ít câu, dùng Fallback Bank hoàn chỉnh
      fallbackUsed = true;
      finalQuestions = buildFallbackExamQuestions({
        grade,
        topic,
        part1Count,
        part2Count,
        part3Count,
      });
    }
  } else {
    fallbackUsed = true;
    finalQuestions = buildFallbackExamQuestions({
      grade,
      topic,
      part1Count,
      part2Count,
      part3Count,
    });
  }

  // Đảm bảo thứ tự orderIndex chạy liên tục 1..N
  let currentIndex = 1;
  finalQuestions = finalQuestions.map((q) => {
    const adjusted = { ...q, orderIndex: currentIndex++ };
    return adjusted;
  });

  // Thống kê phân bố
  const p1 = finalQuestions.filter((q) => q.partNumber === 1);
  const p2 = finalQuestions.filter((q) => q.partNumber === 2);
  const p3 = finalQuestions.filter((q) => q.partNumber === 3);

  const cognitiveCounts = {
    NHAN_BIET: finalQuestions.filter((q) => q.cognitiveLevel === "NHAN_BIET").length,
    THONG_HIEU: finalQuestions.filter((q) => q.cognitiveLevel === "THONG_HIEU").length,
    VAN_DUNG: finalQuestions.filter((q) => q.cognitiveLevel === "VAN_DUNG").length,
  };

  let savedExamInfo: { id: string; code: string; createdById?: string } | undefined = undefined;

  // Nếu giáo viên yêu cầu lưu đề trực tiếp vào CSDL
  if (saveToDatabase) {
    try {
      savedExamInfo = await saveExamToPrismaDatabase({
        title: examTitle,
        description: examDesc,
        grade,
        textbookSeries,
        durationMinutes: 50,
        totalScore: 10.0,
        isAiGenerated: !fallbackUsed,
        teacherUserId,
        questions: finalQuestions,
      });
    } catch (dbError: any) {
      console.error("❌ Lỗi lưu đề vào CSDL:", dbError);
    }
  }

  return {
    ok: true,
    title: examTitle,
    description: examDesc,
    grade,
    topic,
    textbookSeries,
    durationMinutes: 50,
    totalScore: 10.0,
    isAiGenerated: !fallbackUsed,
    aiModel: aiModelUsed,
    fallbackUsed,
    warning: warningMessage,
    stats: {
      totalQuestions: finalQuestions.length,
      part1Count: p1.length,
      part2Count: p2.length,
      part3Count: p3.length,
      cognitiveCounts,
    },
    questions: finalQuestions,
    savedExam: savedExamInfo,
  };
}

// ----------------------------------------------------------------------------
// 5. BỘ LỌC VÀ TRÍCH XUẤT CÂU HỎI TỪ NGÂN HÀNG DỰ PHÒNG (KHÔNG TRÙNG LẶP & ĐÚNG CHUYÊN ĐỀ)
// ----------------------------------------------------------------------------

export function buildFallbackExamQuestions(params: {
  grade: number;
  topic: string;
  part1Count: number;
  part2Count: number;
  part3Count: number;
}): GeneratedQuestion[] {
  const { grade, topic, part1Count, part2Count, part3Count } = params;

  // Lọc chặt chẽ: Chỉ chọn câu hỏi thuộc đúng chuyên đề, TUYỆT ĐỐI không lẫn lộn chuyên đề khác
  let candidatePool = FALLBACK_QUESTION_BANK.filter((q) => isQuestionMatchingTopic(q, topic));

  // Nếu không có câu hỏi nào khớp chuyên đề và chuyên đề là Ester -> lấy toàn bộ câu hỏi Ester
  if (candidatePool.length === 0) {
    if (isTopicAboutEster(topic)) {
      candidatePool = FALLBACK_QUESTION_BANK.filter(
        (q) => !isQuestionOffTopicForEster(q) && isQuestionMatchingTopic(q, "Ester")
      );
    } else {
      // Đối với chuyên đề khác chưa có nhiều trong bank, lọc theo từ khóa nhưng KHÔNG lấy câu Ester/Điện phân chéo
      candidatePool = FALLBACK_QUESTION_BANK.filter((q) => {
        const title = (q.topicTitle || "").toLowerCase();
        return title.includes(topic.toLowerCase().slice(0, 6));
      });
      if (candidatePool.length === 0) {
        // Fallback an toàn cuối cùng: lọc câu hỏi không chứa từ khóa điện phân nếu đang yêu cầu hữu cơ
        candidatePool = FALLBACK_QUESTION_BANK.filter((q) => !isQuestionOffTopicForEster(q));
      }
    }
  }

  const p1Pool = candidatePool.filter((q) => q.partNumber === 1);
  const p2Pool = candidatePool.filter((q) => q.partNumber === 2);
  const p3Pool = candidatePool.filter((q) => q.partNumber === 3);

  const selectedP1: GeneratedQuestion[] = [];
  const selectedP2: GeneratedQuestion[] = [];
  const selectedP3: GeneratedQuestion[] = [];

  // Lấy câu hỏi Part 1: ưu tiên các câu độc nhất (unique)
  const usedP1Stems = new Set<string>();
  for (let i = 0; i < part1Count; i++) {
    // Tìm câu chưa dùng trong pool
    let candidate = p1Pool.find((q) => !usedP1Stems.has(q.stem));
    if (!candidate) {
      // Nếu hết câu độc nhất, lấy từ pool theo chỉ số modulo
      candidate = p1Pool[i % Math.max(1, p1Pool.length)];
    }
    if (candidate) {
      usedP1Stems.add(candidate.stem);
      selectedP1.push({
        ...candidate,
        orderIndex: i + 1,
        topicTitle: candidate.topicTitle || topic,
      });
    }
  }

  // Lấy câu hỏi Part 2: ưu tiên các câu độc nhất
  const usedP2Stems = new Set<string>();
  for (let i = 0; i < part2Count; i++) {
    let candidate = p2Pool.find((q) => !usedP2Stems.has(q.stem));
    if (!candidate) {
      candidate = p2Pool[i % Math.max(1, p2Pool.length)];
    }
    if (candidate) {
      usedP2Stems.add(candidate.stem);
      selectedP2.push({
        ...candidate,
        orderIndex: part1Count + i + 1,
        topicTitle: candidate.topicTitle || topic,
      });
    }
  }

  // Lấy câu hỏi Part 3: ưu tiên các câu độc nhất
  const usedP3Stems = new Set<string>();
  for (let i = 0; i < part3Count; i++) {
    let candidate = p3Pool.find((q) => !usedP3Stems.has(q.stem));
    if (!candidate) {
      candidate = p3Pool[i % Math.max(1, p3Pool.length)];
    }
    if (candidate) {
      usedP3Stems.add(candidate.stem);
      selectedP3.push({
        ...candidate,
        orderIndex: part1Count + part2Count + i + 1,
        topicTitle: candidate.topicTitle || topic,
      });
    }
  }

  return [...selectedP1, ...selectedP2, ...selectedP3];
}

// ----------------------------------------------------------------------------
// 6. LƯU ĐỀ THI VÀO DATABASE (PRISMA ORM)
// ----------------------------------------------------------------------------

export async function saveExamToPrismaDatabase(data: {
  title: string;
  description: string;
  grade: number;
  textbookSeries: TextbookSeries;
  durationMinutes: number;
  totalScore: number;
  isAiGenerated: boolean;
  teacherUserId?: string;
  questions: GeneratedQuestion[];
}): Promise<{ id: string; code: string; createdById?: string }> {
  const code = `AI-THPT2025-${Date.now().toString().slice(-6)}`;

  // Tìm topic tương ứng trong DB: ưu tiên khớp đúng title + grade trước khi fallback theo grade
  const firstTopicTitle = (data.questions[0]?.topicTitle || "").trim();
  let matchedTopic = firstTopicTitle
    ? await prisma.topic.findFirst({
        where: {
          grade: data.grade,
          title: { contains: firstTopicTitle },
        },
      })
    : null;

  if (!matchedTopic && firstTopicTitle) {
    matchedTopic = await prisma.topic.findFirst({
      where: {
        title: { contains: firstTopicTitle },
      },
    });
  }

  if (!matchedTopic) {
    matchedTopic = await prisma.topic.findFirst({
      where: { grade: data.grade },
      orderBy: { orderIndex: "asc" },
    });
  }

  const createdExam = await prisma.exam.create({
    data: {
      code,
      title: data.title,
      description: data.description,
      grade: data.grade,
      textbookSeries: data.textbookSeries,
      durationMinutes: data.durationMinutes,
      totalScore: data.totalScore,
      isPublished: true,
      isAiGenerated: data.isAiGenerated,
      createdById: data.teacherUserId || null,
      questions: {
        create: data.questions.map((q) => {
          if (q.partNumber === 1) {
            return {
              type: QuestionType.MULTIPLE_CHOICE,
              partNumber: 1,
              orderIndex: q.orderIndex,
              cognitiveLevel: q.cognitiveLevel,
              stem: q.stem,
              optionsJson: JSON.stringify(q.options),
              correctOption: q.correctOption,
              explanation: q.explanation,
              conservationMethod: q.conservationMethod || null,
              commonMisconception: q.commonMisconception || null,
              topicId: matchedTopic?.id || null,
            };
          } else if (q.partNumber === 2) {
            return {
              type: QuestionType.TRUE_FALSE_GROUP,
              partNumber: 2,
              orderIndex: q.orderIndex,
              cognitiveLevel: q.cognitiveLevel,
              stem: q.stem,
              statementsJson: JSON.stringify(q.statements),
              explanation: q.explanation,
              conservationMethod: q.conservationMethod || null,
              commonMisconception: q.commonMisconception || null,
              topicId: matchedTopic?.id || null,
            };
          } else {
            return {
              type: QuestionType.SHORT_ANSWER,
              partNumber: 3,
              orderIndex: q.orderIndex,
              cognitiveLevel: q.cognitiveLevel,
              stem: q.stem,
              shortAnswerValue: q.shortAnswerValue,
              shortAnswerTolerance: q.shortAnswerTolerance || 0.05,
              shortAnswerUnit: q.shortAnswerUnit || "",
              explanation: q.explanation,
              conservationMethod: q.conservationMethod,
              commonMisconception: q.commonMisconception || null,
              topicId: matchedTopic?.id || null,
            };
          }
        }),
      },
    },
  });

  return {
    id: createdExam.id,
    code: createdExam.code,
    createdById: createdExam.createdById || undefined,
  };
}
