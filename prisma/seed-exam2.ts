import { Exam, PrismaClient, QuestionType, TextbookSeries, Topic } from "@prisma/client";

export interface ExamPart1QuestionSeed {
  orderIndex: number;
  topicCode: string;
  cognitiveLevel: "NHAN_BIET" | "THONG_HIEU" | "VAN_DUNG";
  stem: string;
  options: { A: string; B: string; C: string; D: string };
  correctOption: "A" | "B" | "C" | "D";
  explanation: string;
  conservationMethod: string;
  commonMisconception: string;
}

export interface ExamPart2StatementSeed {
  key: "a" | "b" | "c" | "d";
  text: string;
  isTrue: boolean;
  trapExplanation: string;
}

export interface ExamPart2QuestionSeed {
  orderIndex: number;
  topicCode: string;
  cognitiveLevel: "NHAN_BIET" | "THONG_HIEU" | "VAN_DUNG";
  stem: string;
  statements: ExamPart2StatementSeed[];
  explanation: string;
  conservationMethod: string;
  commonMisconception: string;
}

export interface ExamPart3QuestionSeed {
  orderIndex: number;
  topicCode: string;
  cognitiveLevel: "NHAN_BIET" | "THONG_HIEU" | "VAN_DUNG";
  stem: string;
  shortAnswerValue: number;
  shortAnswerTolerance: number;
  shortAnswerUnit: string;
  explanation: string;
  conservationMethod: string;
  commonMisconception: string;
}

export const EXAM2_META = {
  code: "THPT2025-HOA-002",
  title: "Đề Thi Thử Tốt Nghiệp THPT 2025 — Môn Hóa Học (Đề Đánh Giá Tư Duy & Vận Dụng Cao - Số 02)",
  description:
    "Cấu trúc chuẩn 2025 gồm 28 câu (50 phút): Phần I (18 câu trắc nghiệm 4 lựa chọn - 4.5đ), Phần II (4 câu Đúng/Sai chùm 4 mệnh đề chấm lũy tiến - 4.0đ), Phần III (6 câu trả lời ngắn điền số - 1.5đ). Danh pháp 100% IUPAC mới.",
  grade: 12,
  textbookSeries: TextbookSeries.KNTT,
  durationMinutes: 50,
  totalScore: 10.0,
} as const;

// PHẦN I: 18 CÂU TRẮC NGHIỆM 4 LỰA CHỌN (0.25đ/câu)
export const EXAM2_PART1_QUESTIONS: readonly ExamPart1QuestionSeed[] = [
  {
    orderIndex: 1,
    topicCode: "CHEM12-CH1-ESTER",
    cognitiveLevel: "NHAN_BIET",
    stem: "Theo danh pháp thay thế IUPAC, ester có công thức cấu tạo $\\ce{HCOOCH3}$ có tên gọi là gì?",
    options: {
      A: "Methyl methanoate",
      B: "Ethyl methanoate",
      C: "Methyl ethanoate",
      D: "Dimethyl ether",
    },
    correctOption: "A",
    explanation:
      "Ester $\\ce{HCOOCH3}$ tạo bởi gốc methyl ($-\\ce{CH3}$) và acid formic (methanoic acid $\\ce{HCOOH}$) nên có tên IUPAC là **Methyl methanoate**.",
    conservationMethod: "Nhận diện danh pháp IUPAC gốc Hydrocarbon R' và Carboxylate RCOO-.",
    commonMisconception: "Nhầm tên gốc acid formic thành ethanoate hoặc nhầm thứ tự đọc.",
  },
  {
    orderIndex: 2,
    topicCode: "CHEM12-CH2-CARB",
    cognitiveLevel: "NHAN_BIET",
    stem: "Carbohydrate nào sau đây thuộc loại **monosaccharide** không bị thủy phân trong môi trường acid hay base?",
    options: {
      A: "Sucrose",
      B: "Tinh bột",
      C: "Glucose",
      D: "Cellulose",
    },
    correctOption: "C",
    explanation:
      "**Glucose** ($\\ce{C6H12O6}$) và **Fructose** là các monosaccharide đơn giản nhất, không bị thủy phân.",
    conservationMethod: "Phân loại monosaccharide, disaccharide và polysaccharide.",
    commonMisconception: "Nhầm sucrose là monosaccharide do cũng có vị ngọt thanh.",
  },
  {
    orderIndex: 3,
    topicCode: "CHEM12-CH3-AMINE",
    cognitiveLevel: "NHAN_BIET",
    stem: "Chất nào sau đây là **amine bậc hai** theo định nghĩa số nguyên tử hydrogen trong phân tử $\\ce{NH3}$ bị thay thế?",
    options: {
      A: "$\\ce{CH3-NH2}$",
      B: "$\\ce{(CH3)2NH}$",
      C: "$\\ce{(CH3)3N}$",
      D: "$\\ce{C6H5-NH2}$",
    },
    correctOption: "B",
    explanation:
      "Amine bậc hai có 2 nguyên tử H trong $\\ce{NH3}$ bị thay thế bởi 2 gốc hydrocarbon: $\\ce{(CH3)2NH}$ (Dimethylamine).",
    conservationMethod: "Định nghĩa bậc của amine dựa trên số gốc hydrocarbon liên kết với nguyên tử N.",
    commonMisconception: "Nhầm bậc của amine với bậc của carbon liên kết nhóm amin.",
  },
  {
    orderIndex: 4,
    topicCode: "CHEM12-CH4-POLY",
    cognitiveLevel: "NHAN_BIET",
    stem: "Polymer nào sau đây được điều chế trực tiếp bằng **phản ứng trùng hợp** monomer chứa liên kết đôi $\\ce{C=C}$?",
    options: {
      A: "Poly(hexamethylene adipamide) (Nylon-6,6)",
      B: "Poly(ethylene terephthalate) (Tơ lapsan)",
      C: "Polyethylene (PE)",
      D: "Poly(phenol-formaldehyde)",
    },
    correctOption: "C",
    explanation:
      "**Polyethylene (PE)** được điều chế bằng phản ứng trùng hợp monomer ethylene: $\\ce{n CH2=CH2 ->[t^\\circ, p, xt] -(CH2-CH2)_n-}$. Các polymer còn lại là trùng ngưng.",
    conservationMethod: "Nhận biết điều kiện phản ứng trùng hợp (monomer có liên kết bội C=C hoặc vòng kém bền).",
    commonMisconception: "Nhầm Nylon-6,6 hoặc Lapsan là polymer trùng hợp.",
  },
  {
    orderIndex: 5,
    topicCode: "CHEM12-CH6-METAL",
    cognitiveLevel: "NHAN_BIET",
    stem: "Kim loại nào sau đây có độ dẫn điện và dẫn nhiệt tốt nhất ở nhiệt độ phòng?",
    options: {
      A: "Al (Aluminium)",
      B: "Cu (Copper)",
      C: "Ag (Silver)",
      D: "Au (Gold)",
    },
    correctOption: "C",
    explanation:
      "Thứ tự dẫn điện của kim loại giảm dần: $\\ce{Ag > Cu > Au > Al > Fe}$. Vậy kim loại dẫn điện tốt nhất là **Silver (Ag)**.",
    conservationMethod: "Dãy dẫn điện chuẩn của kim loại.",
    commonMisconception: "Nhiều học sinh chọn Đồng (Copper) vì dây điện thực tế làm bằng đồng do giá thành rẻ hơn bạc.",
  },
  {
    orderIndex: 6,
    topicCode: "CHEM12-CH5-ELEC",
    cognitiveLevel: "THONG_HIEU",
    stem: "Trong quá trình sản xuất nhôm bằng phương pháp điện phân nóng chảy hỗn hợp $\\ce{Al2O3}$ và criolit ($\\ce{Na3AlF6}$), tại điện cực âm (Cathode) xảy ra quá trình nào sau đây?",
    options: {
      A: "Oxi hóa ion $\\ce{Al^{3+}}$ thành $\\ce{Al}$",
      B: "Khử ion $\\ce{Al^{3+}}$ thành $\\ce{Al}$ ($\\ce{Al^{3+} + 3e -> Al}$)",
      C: "Oxi hóa ion $\\ce{O^{2-}}$ thành khí $\\ce{O2}$",
      D: "Khử ion $\\ce{Na+}$ thành kim loại $\\ce{Na}$",
    },
    correctOption: "B",
    explanation:
      "Tại Cathode (cực âm) luôn xảy ra quá trình KHỬ: $\\ce{Al^{3+} + 3e -> Al}$. Tại Anode (cực dương) xảy ra quá trình oxi hóa: $\\ce{2O^{2-} -> O2 + 4e}$.",
    conservationMethod: "Bảo toàn electron tại các điện cực trong bình điện phân.",
    commonMisconception: "Nhầm cực âm Cathode xảy ra quá trình oxi hóa thay vì quá trình khử.",
  },
  {
    orderIndex: 7,
    topicCode: "CHEM11-CH2-NITRO",
    cognitiveLevel: "THONG_HIEU",
    stem: "Dung dịch chất nào sau đây tạo kết tủa màu trắng bền vững không tan trong acid mạnh khi cho vào dung dịch $\\ce{BaCl2}$?",
    options: {
      A: "$\\ce{Na2SO4}$",
      B: "$\\ce{NaNO3}$",
      C: "$\\ce{CH3COONa}$",
      D: "$\\ce{NaCl}$",
    },
    correctOption: "A",
    explanation:
      "Phương trình ion thu gọn: $\\ce{Ba^{2+} + SO4^{2-} -> BaSO4 v}$ (kết tủa trắng không tan trong acid mạnh như $\\ce{HCl}$, $\\ce{HNO3}$).",
    conservationMethod: "Phản ứng trao đổi ion tạo kết tủa BaSO4.",
    commonMisconception: "Nhầm BaSO3 tan được trong acid mạnh còn BaSO4 thì không tan.",
  },
  {
    orderIndex: 8,
    topicCode: "CHEM11-CH1-EQUIL",
    cognitiveLevel: "THONG_HIEU",
    stem: "Dung dịch acid $\\ce{HCl}$ có nồng độ $0,01\\text{ M}$. Biết $\\ce{HCl}$ điện li hoàn toàn, giá trị $\\text{pH}$ của dung dịch ở $25^\\circ\\text{C}$ là:",
    options: {
      A: "1",
      B: "2",
      C: "12",
      D: "7",
    },
    correctOption: "B",
    explanation: "$[\\ce{H+}] = 0,01 = 10^{-2}\\text{ M} \\Rightarrow \\text{pH} = -\\log[\\ce{H+}] = -\\log(10^{-2}) = 2$.",
    conservationMethod: "Định nghĩa nồng độ ion H+ và thang pH.",
    commonMisconception: "Lấy 14 - 2 = 12 (nhầm sang dung dịch base).",
  },
  {
    orderIndex: 9,
    topicCode: "CHEM12-CH6-METAL",
    cognitiveLevel: "THONG_HIEU",
    stem: "Để nhận biết sự có mặt của ion $\\ce{Fe^{3+}}$ trong dung dịch muối sắt, người ta thường dùng thuốc thử nào sau đây và thu được hiện tượng gì?",
    options: {
      A: "Dung dịch $\\ce{NaOH}$, xuất hiện kết tủa màu nâu đỏ",
      B: "Dung dịch $\\ce{NaOH}$, xuất hiện kết tủa màu trắng xanh hóa nâu ngoài không khí",
      C: "Dung dịch $\\ce{AgNO3}$, xuất hiện kết tủa màu vàng nhạt",
      D: "Dung dịch quỳ tím, quỳ tím chuyển màu xanh thẫm",
    },
    correctOption: "A",
    explanation:
      "Ion $\\ce{Fe^{3+}}$ tác dụng với $\\ce{OH-}$ tạo kết tủa nâu đỏ $\\ce{Fe(OH)3}$: $\\ce{Fe^{3+} + 3OH- -> Fe(OH)3 v}$ (nâu đỏ). Kết tủa trắng xanh hóa nâu là của $\\ce{Fe^{2+}}$.",
    conservationMethod: "Hiện tượng màu sắc đặc trưng của ion Fe3+ và Fe2+.",
    commonMisconception: "Nhầm hiện tượng kết tủa trắng xanh hóa nâu của Fe(OH)2 với Fe(OH)3.",
  },
  {
    orderIndex: 10,
    topicCode: "CHEM11-CH1-EQUIL",
    cognitiveLevel: "THONG_HIEU",
    stem: "Cho phản ứng thuận nghịch tổng hợp Ammonia: $\\ce{N2(g) + 3H2(g) <=> 2NH3(g)} \\quad \\Delta_r H^\\circ_{298} = -92\\text{ kJ}$. Biện pháp nào sau đây làm cân bằng chuyển dịch theo chiều thuận?",
    options: {
      A: "Tăng nhiệt độ của hệ phản ứng",
      B: "Tăng áp suất chung của hệ phản ứng",
      C: "Giảm áp suất chung của hệ phản ứng",
      D: "Giảm nồng độ khí $\\ce{N2}$",
    },
    correctOption: "B",
    explanation:
      "Phản ứng có $\\Delta_r H < 0$ (tỏa nhiệt) và giảm số mol khí ($4\\text{ mol} \\rightarrow 2\\text{ mol}$). Theo nguyên lý Le Chatelier, để chuyển dịch theo chiều thuận (chiều làm giảm áp suất và tỏa nhiệt) ta cần **tăng áp suất** hoặc **hạ nhiệt độ**.",
    conservationMethod: "Nguyên lý chuyển dịch cân bằng Le Chatelier.",
    commonMisconception: "Nghĩ rằng tăng nhiệt độ luôn làm tăng tốc độ nên chuyển dịch thuận.",
  },
  {
    orderIndex: 11,
    topicCode: "CHEM12-CH1-ESTER",
    cognitiveLevel: "THONG_HIEU",
    stem: "Khi xà phòng hóa hoàn toàn $1\\text{ mol}$ chất béo Tristearin ($\\ce{(C17H35COO)3C3H5}$) bằng dung dịch $\\ce{KOH}$ đun nóng, số mol muối potassium stearate thu được là:",
    options: {
      A: "$1\\text{ mol}$",
      B: "$2\\text{ mol}$",
      C: "$3\\text{ mol}$",
      D: "$4\\text{ mol}$",
    },
    correctOption: "C",
    explanation:
      "Phương trình: $\\ce{(C17H35COO)3C3H5 + 3KOH ->[t^\\circ] 3C17H35COOK + C3H5(OH)3}$. Do đó $1\\text{ mol}$ tristearin tạo $3\\text{ mol}$ muối potassium stearate.",
    conservationMethod: "Bảo toàn số gốc acid béo trong phân tử chất béo (triglyceride).",
    commonMisconception: "Nhầm số mol muối bằng số mol chất béo (1 mol).",
  },
  {
    orderIndex: 12,
    topicCode: "CHEM10-CH4-KINETICS",
    cognitiveLevel: "THONG_HIEU",
    stem: "Khi cho mẩu đá vôi ($\\text{Calcium carbonate} - \\ce{CaCO3}$) vào ống nghiệm chứa dung dịch $\\ce{HCl}$, hiện tượng quan sát được là:",
    options: {
      A: "Đá vôi tan dần, sủi bọt khí không màu không mùi làm đục nước vôi trong",
      B: "Xuất hiện kết tủa màu vàng tươi lắng dưới đáy ống nghiệm",
      C: "Có khí màu nâu đỏ mùi xốc thoát ra",
      D: "Không có hiện tượng gì xảy ra vì đá vôi không tan trong acid",
    },
    correctOption: "A",
    explanation:
      "Phản ứng: $\\ce{CaCO3 + 2HCl -> CaCl2 + CO2 ^ + H2O}$. Khí $\\ce{CO2}$ không màu, không mùi, khi sục vào nước vôi trong $\\ce{Ca(OH)2}$ tạo kết tủa trắng $\\ce{CaCO3}$.",
    conservationMethod: "Phương trình ion thu gọn và tính chất khí Carbon dioxide.",
    commonMisconception: "Nghĩ rằng CaCO3 không phản ứng với HCl.",
  },
  {
    orderIndex: 13,
    topicCode: "CHEM12-CH3-AMINE",
    cognitiveLevel: "THONG_HIEU",
    stem: "Trong dung dịch nước, amino acid **Glycine** ($\\ce{H2N-CH2-COOH}$) tồn tại chủ yếu ở dạng ion lưỡng cực nào sau đây?",
    options: {
      A: "$\\ce{H3N^+-CH2-COO^-}$",
      B: "$\\ce{H2N-CH2-COO^-}$",
      C: "$\\ce{H3N^+-CH2-COOH}$",
      D: "$\\ce{H2N-CH2-COOH}$ phân tử trung hòa",
    },
    correctOption: "A",
    explanation:
      "Nhóm amino ($-\\ce{NH2}$) có tính base nhận proton $\\ce{H+}$, nhóm carboxyl ($-\\ce{COOH}$) có tính acid nhường proton $\\ce{H+}$, tạo nên dạng ion lưỡng cực $\\ce{H3N^+-CH2-COO^-}$.",
    conservationMethod: "Cân bằng trao đổi proton nội phân tử của amino acid.",
    commonMisconception: "Nghĩ rằng amino acid chỉ tồn tại ở dạng phân tử trung hòa H2N-CH2-COOH.",
  },
  {
    orderIndex: 14,
    topicCode: "CHEM12-CH3-AMINE",
    cognitiveLevel: "THONG_HIEU",
    stem: "Dung dịch của amino acid nào sau đây làm giấy quỳ tím chuyển sang màu đỏ nhạt?",
    options: {
      A: "Lysine ($\\ce{H2N-(CH2)4-CH(NH2)-COOH}$)",
      B: "Alanine ($\\ce{CH3-CH(NH2)-COOH}$)",
      C: "Glutamic acid ($\\ce{HOOC-(CH2)2-CH(NH2)-COOH}$)",
      D: "Glycine ($\\ce{H2N-CH2-COOH}$)",
    },
    correctOption: "C",
    explanation:
      "**Glutamic acid** có 2 nhóm $-\\ce{COOH}$ và 1 nhóm $-\\ce{NH2}$ ($n_{\\ce{COOH}} > n_{\\ce{NH2}}$) nên có tính acid, làm quỳ tím hóa đỏ nhạt. Lysine có $2$ nhóm $-\\ce{NH2}$ làm quỳ tím hóa xanh.",
    conservationMethod: "So sánh số lượng nhóm -COOH và -NH2 trong phân tử amino acid.",
    commonMisconception: "Nghĩ rằng tất cả amino acid đều trung tính không đổi màu quỳ tím.",
  },
  {
    orderIndex: 15,
    topicCode: "CHEM12-CH4-POLY",
    cognitiveLevel: "THONG_HIEU",
    stem: "Tơ nào sau đây thuộc loại **tơ bán tổng hợp (tơ nhân tạo)** có nguồn gốc từ cellulose thiên nhiên?",
    options: {
      A: "Tơ tằm tự nhiên",
      B: "Tơ nilon-6",
      C: "Tơ visco",
      D: "Tơ olon (nitron)",
    },
    correctOption: "C",
    explanation:
      "**Tơ visco** và **tơ cellulose acetate** được chế hóa từ cellulose tự nhiên bằng con đường hóa học nên thuộc loại tơ bán tổng hợp (tơ nhân tạo).",
    conservationMethod: "Phân loại tơ thiên nhiên, tơ bán tổng hợp và tơ tổng hợp.",
    commonMisconception: "Nhầm tơ visco là tơ tổng hợp hoàn toàn.",
  },
  {
    orderIndex: 16,
    topicCode: "CHEM12-CH1-ESTER",
    cognitiveLevel: "VAN_DUNG",
    stem: "Xà phòng hóa hoàn toàn $8,8\\text{ gam}$ ethyl ethanoate ($\\ce{CH3COOC2H5}$, $M = 88$) bằng $150\\text{ mL}$ dung dịch $\\ce{NaOH}$ $1,0\\text{ M}$. Cô cạn cẩn thận dung dịch sau phản ứng thu được $m\\text{ gam}$ chất rắn khan. Giá trị của $m$ là:",
    options: {
      A: "$8,2\\text{ gam}$",
      B: "$10,2\\text{ gam}$",
      C: "$12,2\\text{ gam}$",
      D: "$14,2\\text{ gam}$",
    },
    correctOption: "B",
    explanation:
      "Ta có $n_{\\text{ester}} = \\frac{8,8}{88} = 0,1\\text{ mol}$; $n_{\\ce{NaOH}} = 0,15\\text{ mol}$. Phương trình: $\\ce{CH3COOC2H5 + NaOH -> CH3COONa + C2H5OH}$. $\\ce{NaOH}$ dư: $0,15 - 0,1 = 0,05\\text{ mol}$. Chất rắn khan gồm $\\ce{CH3COONa}$ ($0,1\\text{ mol}$) và $\\ce{NaOH dư}$ ($0,05\\text{ mol}$) $\\Rightarrow m_{\\text{rắn}} = 0,1 \\times 82 + 0,05 \\times 40 = 8,2 + 2,0 = 10,2\\text{ gam}$.",
    conservationMethod: "Bảo toàn khối lượng hoặc tính tổng khối lượng muối và kiềm dư.",
    commonMisconception: "Quên tính lượng NaOH dư sau phản ứng, dẫn đến chọn nhầm 8,2 gam.",
  },
  {
    orderIndex: 17,
    topicCode: "CHEM10-CH1-THERMO",
    cognitiveLevel: "VAN_DUNG",
    stem: "Biến thiên enthalpy chuẩn của phản ứng đốt cháy than chì: $\\ce{C(graphite) + O2(g) -> CO2(g)}$ là $\\Delta_r H^\\circ_{298} = -393,5\\text{ kJ/mol}$. Nhiệt lượng tỏa ra khi đốt cháy hoàn toàn $120\\text{ gam}$ carbon tinh khiết là:",
    options: {
      A: "$393,5\\text{ kJ}$",
      B: "$3935\\text{ kJ}$",
      C: "$7870\\text{ kJ}$",
      D: "$1967,5\\text{ kJ}$",
    },
    correctOption: "B",
    explanation: "Số mol carbon: $n = \\frac{120}{12} = 10\\text{ mol}$. Nhiệt lượng tỏa ra = $10 \\times 393,5 = 3935\\text{ kJ}$.",
    conservationMethod: "Tỉ lệ thuận năng lượng nhiệt tỏa ra theo số mol chất phản ứng.",
    commonMisconception: "Chia nhầm khối lượng mol hoặc quên nhân số mol.",
  },
  {
    orderIndex: 18,
    topicCode: "CHEM12-CH6-METAL",
    cognitiveLevel: "VAN_DUNG",
    stem: "Nhúng một thanh kim loại Iron ($\\ce{Fe}$, $M = 56$) vào $200\\text{ mL}$ dung dịch $\\ce{CuSO4}$ $1,0\\text{ M}$. Sau một thời gian lấy thanh sắt ra rửa sạch làm khô, thấy khối lượng thanh sắt tăng $0,8\\text{ gam}$ (giả sử toàn bộ đồng giải phóng bám vào thanh sắt). Số mol $\\ce{CuSO4}$ đã phản ứng là:",
    options: {
      A: "$0,05\\text{ mol}$",
      B: "$0,10\\text{ mol}$",
      C: "$0,15\\text{ mol}$",
      D: "$0,20\\text{ mol}$",
    },
    correctOption: "B",
    explanation:
      "Phương trình: $\\ce{Fe + CuSO4 -> FeSO4 + Cu v}$. Gọi số mol phản ứng là $x\\text{ mol}$. Độ tăng khối lượng: $\\Delta m = x \\times (M_{\\ce{Cu}} - M_{\\ce{Fe}}) = x \\times (64 - 56) = 8x = 0,8\\text{ gam} \\Rightarrow x = 0,10\\text{ mol}$.",
    conservationMethod: "Phương pháp Tăng giảm khối lượng: Δm(tăng) = n_pư * (M_sau - M_trước).",
    commonMisconception: "Lấy 0.8 chia cho 64 hoặc 56 thay vì chia cho hiệu khối lượng mol (64 - 56 = 8).",
  },
] as const;

// PHẦN II: 4 CÂU ĐÚNG/SAI CHÙM 4 MỆNH ĐỀ (Chấm lũy tiến: 0.1 - 0.25 - 0.5 - 1.0đ)
export const EXAM2_PART2_QUESTIONS: readonly ExamPart2QuestionSeed[] = [
  {
    orderIndex: 19,
    topicCode: "CHEM12-CH2-CARB",
    cognitiveLevel: "THONG_HIEU",
    stem: "**Câu 1 (Phần II - Đúng/Sai):** Tiến hành thí nghiệm thủy phân tinh bột: Cho $2\\text{ mL}$ hồ tinh bột vào ống nghiệm, nhỏ tiếp vài giọt dung dịch $\\ce{H2SO4}$ $20\\%$, đun nóng nhẹ trong $5\\text{ phút}$. Sau đó để nguội, thêm từ từ bột $\\ce{NaHCO3}$ đến khi ngừng sủi bọt khí. Chia dung dịch làm hai phần: Phần 1 nhỏ vài giọt dung dịch $\\ce{I2}$; Phần 2 đun nóng với thuốc thử Tollens.",
    statements: [
      {
        key: "a",
        text: "Trong quá trình đun nóng với xúc tác acid $\\ce{H2SO4}$, tinh bột bị thủy phân tạo thành sản phẩm cuối cùng là Glucose ($\\ce{C6H12O6}$).",
        isTrue: true,
        trapExplanation: "Mệnh đề ĐÚNG: Polysaccharide tinh bột bị thủy phân thành monosaccharide glucose.",
      },
      {
        key: "b",
        text: "Việc thêm bột $\\ce{NaHCO3}$ là để trung hòa lượng acid $\\ce{H2SO4}$ dư vì phản ứng tráng bạc cần môi trường base/kiềm.",
        isTrue: true,
        trapExplanation: "Mệnh đề ĐÚNG: Thuốc thử Tollens không hoạt động trong môi trường acid vì ion [Ag(NH3)2]+ bị phân hủy.",
      },
      {
        key: "c",
        text: "Trước khi đun nóng thủy phân, hồ tinh bột phản ứng với dung dịch $\\ce{I2}$ tạo hợp chất có màu xanh tím đặc trưng.",
        isTrue: true,
        trapExplanation: "Mệnh đề ĐÚNG: Cấu trúc xoắn rỗng của amylose hấp thụ phân tử I2 tạo màu xanh tím.",
      },
      {
        key: "d",
        text: "Ở Phần 1 sau khi đã thủy phân hoàn toàn, nhỏ tiếp dung dịch $\\ce{I2}$ thì dung dịch vẫn xuất hiện màu xanh tím đậm.",
        isTrue: false,
        trapExplanation:
          "BẪY SAI: Tinh bột đã bị thủy phân hoàn toàn thành glucose, glucose không có cấu trúc xoắn rỗng nên KHÔNG tạo màu xanh tím với dung dịch I2!",
      },
    ],
    explanation:
      "Thí nghiệm thủy phân tinh bột: Xúc tác acid làm cắt đứt liên kết glycosidic tạo glucose. Cần trung hòa acid bằng $\\ce{NaHCO3}$ trước khi thử Tollens. Khi thủy phân hoàn toàn, dung dịch không còn tinh bột nên không làm đổi màu dung dịch $\\ce{I2}$.",
    conservationMethod: "Phản ứng thủy phân carbohydrate và nhận biết bằng dung dịch Iodine.",
    commonMisconception: "Nghĩ rằng sản phẩm glucose vẫn phản ứng tạo màu với I2.",
  },
  {
    orderIndex: 20,
    topicCode: "CHEM12-CH5-ELEC",
    cognitiveLevel: "VAN_DUNG",
    stem: "**Câu 2 (Phần II - Đúng/Sai):** Tiến hành điện phân dung dịch $\\ce{CuSO4}$ $1,0\\text{ M}$ với điện cực trơ (graphite), có màng ngăn xốp ở $25^\\circ\\text{C}$ với cường độ dòng điện không đổi.",
    statements: [
      {
        key: "a",
        text: "Tại cathode (cực âm) xảy ra quá trình khử ion $\\ce{Cu^{2+}}$ thành kim loại $\\ce{Cu}$ bám vào bề mặt điện cực.",
        isTrue: true,
        trapExplanation: "Mệnh đề ĐÚNG: Cu2+ có tính oxi hóa mạnh hơn H2O nên bị khử trước: Cu2+ + 2e -> Cu.",
      },
      {
        key: "b",
        text: "Tại anode (cực dương) xảy ra quá trình oxi hóa nước sinh ra khí $\\ce{O2}$ và ion $\\ce{H+}$ theo phương trình: $\\ce{2H2O -> O2 ^ + 4H+ + 4e}$.",
        isTrue: true,
        trapExplanation: "Mệnh đề ĐÚNG: Gốc SO4(2-) không bị oxi hóa trong dung dịch nước, H2O bị oxi hóa sinh O2 và H+.",
      },
      {
        key: "c",
        text: "Trong suốt quá trình điện phân dung dịch $\\ce{CuSO4}$, giá trị $\\text{pH}$ của dung dịch tăng dần do ion $\\ce{Cu^{2+}}$ bị mất đi.",
        isTrue: false,
        trapExplanation:
          "BẪY SAI: Tại anode sinh ra một lượng lớn ion H+ làm dung dịch có tính acid mạnh (H2SO4) nên giá trị pH GIẢM mạnh dần (pH < 7)!",
      },
      {
        key: "d",
        text: "Nếu tiếp tục điện phân sau khi toàn bộ ion $\\ce{Cu^{2+}}$ bị khử hết thì ở cả hai điện cực đều có khí thoát ra.",
        isTrue: true,
        trapExplanation:
          "Mệnh đề ĐÚNG: Sau khi hết Cu2+, ở cathode xảy ra sự khử H2O: 2H2O + 2e -> H2 ^ + 2OH-, do đó cả 2 cực đều có khí (H2 ở cực âm và O2 ở cực dương).",
      },
    ],
    explanation:
      "Phương trình điện phân tổng quát: $\\ce{2CuSO4 + 2H2O ->[dpdd] 2Cu v (cathode) + O2 ^ (anode) + 2H2SO4}$. Dung dịch sinh ra $\\ce{H2SO4}$ nên $\\text{pH}$ giảm mạnh.",
    conservationMethod: "Bảo toàn electron tại 2 điện cực cathode và anode.",
    commonMisconception: "Nhầm lẫn chiều thay đổi pH: nghĩ rằng mất ion kim loại Cu2+ thì pH tăng.",
  },
  {
    orderIndex: 21,
    topicCode: "CHEM12-CH3-AMINE",
    cognitiveLevel: "THONG_HIEU",
    stem: "**Câu 3 (Phần II - Đúng/Sai):** Xét tính chất hóa học và lực base của các amine: **Methylamine** ($\\ce{CH3NH2}$), **Aniline** ($\\ce{C6H5NH2}$) và khí **Ammonia** ($\\ce{NH3}$).",
    statements: [
      {
        key: "a",
        text: "Lực base của các chất được sắp xếp theo chiều giảm dần là: Methylamine > Ammonia > Aniline.",
        isTrue: true,
        trapExplanation:
          "Mệnh đề ĐÚNG: Gốc methyl -CH3 đẩy electron làm tăng mật độ điện tích âm trên N, gốc phenyl -C6H5 hút electron làm giảm mật độ e.",
      },
      {
        key: "b",
        text: "Dung dịch Aniline trong nước làm quỳ tím chuyển sang màu xanh đậm tương tự như dung dịch Methylamine.",
        isTrue: false,
        trapExplanation:
          "BẪY SAI: Aniline có tính base cực kỳ yếu do hiệu ứng liên hợp với vòng benzene, không đủ làm đổi màu quỳ tím hay phenolphthalein!",
      },
      {
        key: "c",
        text: "Nhỏ từ từ nước bromine vào ống nghiệm chứa dung dịch Aniline thấy xuất hiện kết tủa trắng của 2,4,6-tribromoaniline.",
        isTrue: true,
        trapExplanation:
          "Mệnh đề ĐÚNG: Nhóm -NH2 hoạt hóa vòng thơm ở vị trí ortho và para phản ứng thế brom rất nhanh không cần xúc tác.",
      },
      {
        key: "d",
        text: "Khi cho dung dịch $\\ce{HCl}$ vào ống nghiệm chứa Aniline bị đục (ít tan), chất lỏng trở nên trong suốt đồng nhất.",
        isTrue: true,
        trapExplanation: "Mệnh đề ĐÚNG: Aniline phản ứng với HCl tạo muối anilinium chloride C6H5NH3Cl tan tốt trong nước.",
      },
    ],
    explanation:
      "Aniline có tính base rất yếu không làm đổi màu quỳ tím, phản ứng thế brom vào vòng thơm cho kết tủa trắng $\\ce{C6H2Br3NH2}$, và tan trong acid tạo muối ammonium.",
    conservationMethod: "Ảnh hưởng qua lại giữa nhóm chức -NH2 và gốc hydrocarbon.",
    commonMisconception: "Nghĩ rằng mọi amine đều làm quỳ tím hóa xanh.",
  },
  {
    orderIndex: 22,
    topicCode: "CHEM12-CH5-ELEC",
    cognitiveLevel: "VAN_DUNG",
    stem: "**Câu 4 (Phần II - Đúng/Sai):** Quấn một sợi dây đồng (**Copper** - $\\ce{Cu}$) quanh một chiếc đinh sắt (**Iron** - $\\ce{Fe}$) đã cạo sạch gỉ rồi ngâm vào cốc thủy tinh chứa dung dịch $\\ce{NaCl}$ có pha vài giọt chỉ thị phenolphthalein ở điều kiện có tiếp xúc với không khí.",
    statements: [
      {
        key: "a",
        text: "Trong thí nghiệm trên xảy ra hiện tượng ăn mòn điện hóa học kim loại.",
        isTrue: true,
        trapExplanation:
          "Mệnh đề ĐÚNG: Thỏa mãn 3 điều kiện: 2 kim loại khác nhau (Fe và Cu), tiếp xúc trực tiếp, cùng nhúng trong dung dịch chất điện li (NaCl).",
      },
      {
        key: "b",
        text: "Đinh sắt đóng vai trò là cực âm (Anode) và bị oxi hóa hòa tan trước: $\\ce{Fe -> Fe^{2+} + 2e}$.",
        isTrue: true,
        trapExplanation:
          "Mệnh đề ĐÚNG: Vì tính khử của Fe mạnh hơn Cu (E°(Fe2+/Fe) < E°(Cu2+/Cu)) nên Fe đóng vai trò Anode (-).",
      },
      {
        key: "c",
        text: "Tại bề mặt dây đồng (Cathode), oxygen hòa tan bị khử: $\\ce{O2 + 2H2O + 4e -> 4OH-}$, làm dung dịch quanh dây đồng hóa màu hồng phenolphthalein.",
        isTrue: true,
        trapExplanation:
          "Mệnh đề ĐÚNG: Môi trường trung tính có oxygen hòa tan, tại cathode tạo ion OH- làm hồng phenolphthalein.",
      },
      {
        key: "d",
        text: "Nếu thay sợi dây đồng bằng một sợi dây kẽm (**Zinc** - $\\ce{Zn}$) thì tốc độ ăn mòn của đinh sắt sẽ tăng lên gấp nhiều lần.",
        isTrue: false,
        trapExplanation:
          "BẪY SAI: Kim loại Zn có tính khử mạnh hơn Fe, nên khi quấn dây kẽm thì KẼM bị ăn mòn bảo vệ sắt, đinh sắt hoàn toàn KHÔNG bị ăn mòn (phương pháp bảo vệ cathode bằng kim loại hi sinh)!",
      },
    ],
    explanation:
      "Cặp $\\ce{Fe-Cu}$: Fe bị ăn mòn điện hóa. Cặp $\\ce{Fe-Zn}$: Zn bị ăn mòn bảo vệ Fe (phương pháp dùng kim loại hi sinh để chống ăn mòn vỏ tàu biển bằng thép).",
    conservationMethod: "So sánh thế điện cực chuẩn và cơ chế bảo vệ kim loại bằng chất hi sinh.",
    commonMisconception: "Nghĩ rằng kim loại quấn vào luôn làm sắt bị gỉ nhanh hơn.",
  },
] as const;

// PHẦN III: 6 CÂU TRẮC NGHIỆM TRẢ LỜI NGẮN (0.25đ/câu)
export const EXAM2_PART3_QUESTIONS: readonly ExamPart3QuestionSeed[] = [
  {
    orderIndex: 23,
    topicCode: "CHEM12-CH3-AMINE",
    cognitiveLevel: "THONG_HIEU",
    stem: "**Câu 1 (Phần III - Trả lời ngắn):** Thủy phân hoàn toàn $14,6\\text{ gam}$ dipeptide **Glycylalanine** ($\\ce{Gly-Ala}$, $M = 146$) trong dung dịch $\\ce{NaOH}$ vừa đủ. Tính tổng khối lượng muối của amino acid thu được (theo đơn vị gam)? *(Làm tròn đến một chữ số thập phân)*",
    shortAnswerValue: 20.8,
    shortAnswerTolerance: 0.1,
    shortAnswerUnit: "gam",
    explanation:
      "Số mol dipeptide: $n = \\frac{14,6}{146} = 0,1\\text{ mol}$. Phương trình: $\\ce{Gly-Ala + 2NaOH -> H2N-CH2-COONa + CH3-CH(NH2)-COONa + H2O}$. Phản ứng cần $0,2\\text{ mol}$ $\\ce{NaOH}$ và sinh ra $0,1\\text{ mol}$ $\\ce{H2O}$. Áp dụng **Bảo toàn khối lượng**: $m_{\\text{muối}} = m_{\\text{peptide}} + m_{\\ce{NaOH}} - m_{\\ce{H2O}} = 14,6 + 0,2 \\times 40 - 0,1 \\times 18 = 14,6 + 8,0 - 1,8 = 20,8\\text{ gam}$. Hoặc tính trực tiếp: $0,1 \\times 97 (\\text{Gly-Na}) + 0,1 \\times 111 (\\text{Ala-Na}) = 9,7 + 11,1 = 20,8\\text{ gam}$.",
    conservationMethod: "Bảo toàn khối lượng phản ứng thủy phân peptide trong dung dịch kiềm.",
    commonMisconception: "Quên trừ khối lượng nước sinh ra ở phản ứng thủy phân dipeptide.",
  },
  {
    orderIndex: 24,
    topicCode: "CHEM11-CH2-NITRO",
    cognitiveLevel: "VAN_DUNG",
    stem: "**Câu 2 (Phần III - Trả lời ngắn):** Cho $4,8\\text{ gam}$ kim loại Magnesium ($\\ce{Mg}$, $M = 24$) tác dụng hết với dung dịch $\\ce{HNO3}$ loãng dư, thu được $0,04\\text{ mol}$ khí $\\ce{N2O}$ (sản phẩm khử duy nhất của nitrogen dạng khí) và dung dịch $X$ có chứa muối $\\ce{NH4NO3}$. Tính khối lượng muối ammonium nitrate ($\\ce{NH4NO3}$, $M = 80$) tạo thành trong dung dịch $X$ (theo gam)?",
    shortAnswerValue: 0.8,
    shortAnswerTolerance: 0.05,
    shortAnswerUnit: "gam",
    explanation:
      "Số mol $\\ce{Mg} = \\frac{4,8}{24} = 0,2\\text{ mol}$. Quá trình nhường electron: $\\ce{Mg -> Mg^{2+} + 2e} \\Rightarrow n_{e(\\text{nhường})} = 0,2 \\times 2 = 0,4\\text{ mol}$. Quá trình nhận electron: $\\ce{2N^{+5} + 8e -> N2O} \\Rightarrow n_{e(\\text{tạo } N_2O)} = 0,04 \\times 8 = 0,32\\text{ mol}$. Áp dụng **Bảo toàn electron**: $n_{e(\\text{tạo } NH_4NO_3)} = 0,4 - 0,32 = 0,08\\text{ mol}$. Quá trình: $\\ce{N^{+5} + 8e -> N^{-3}} (\\ce{NH4^+}) \\Rightarrow n_{\\ce{NH4NO3}} = \\frac{0,08}{8} = 0,01\\text{ mol} \\Rightarrow m_{\\ce{NH4NO3}} = 0,01 \\times 80 = 0,8\\text{ gam}$.",
    conservationMethod: "Định luật Bảo toàn Electron: Tổng electron Mg nhường = 8*n(N2O) + 8*n(NH4NO3).",
    commonMisconception: "Bỏ quên sản phẩm khử NH4NO3 khi kim loại mạnh như Mg, Al, Zn tác dụng với HNO3.",
  },
  {
    orderIndex: 25,
    topicCode: "CHEM12-CH2-CARB",
    cognitiveLevel: "THONG_HIEU",
    stem: "**Câu 3 (Phần III - Trả lời ngắn):** Lên men rượu $180\\text{ gam}$ Glucose ($\\ce{C6H12O6}$, $M = 180$) với hiệu suất phản ứng đạt $80\\%$. Toàn bộ lượng khí $\\ce{CO2}$ thoát ra được hấp thụ hoàn toàn vào dung dịch $\\ce{Ca(OH)2}$ dư. Tính khối lượng kết tủa $\\ce{CaCO3}$ ($M = 100$) thu được sau phản ứng (theo đơn vị gam)?",
    shortAnswerValue: 160,
    shortAnswerTolerance: 1.0,
    shortAnswerUnit: "gam",
    explanation:
      "Phương trình lên men: $\\ce{C6H12O6 ->[men] 2C2H5OH + 2CO2 ^}$. Ta có $n_{\\text{glucose}} = \\frac{180}{180} = 1,0\\text{ mol}$. Do hiệu suất $80\\%$, số mol $\\ce{CO2}$ sinh ra = $1,0 \\times 2 \\times 80\\% = 1,6\\text{ mol}$. Dẫn vào dung dịch $\\ce{Ca(OH)2}$ dư: $\\ce{CO2 + Ca(OH)2 -> CaCO3 v + H2O} \\Rightarrow n_{\\ce{CaCO3}} = n_{\\ce{CO2}} = 1,6\\text{ mol} \\Rightarrow m_{\\ce{CaCO3}} = 1,6 \\times 100 = 160\\text{ gam}$.",
    conservationMethod: "Bảo toàn nguyên tố Carbon trong quá trình lên men và tạo kết tủa CaCO3.",
    commonMisconception: "Quên nhân 2 vào số mol CO2 hoặc quên nhân hiệu suất 80%.",
  },
  {
    orderIndex: 26,
    topicCode: "CHEM12-CH5-ELEC",
    cognitiveLevel: "VAN_DUNG",
    stem: "**Câu 4 (Phần III - Trả lời ngắn):** Điện phân dung dịch chứa $\\ce{CuSO4}$ với điện cực trơ, cường độ dòng điện $I = 1,93\\text{ A}$ trong thời gian $5000\\text{ giây}$ (hiệu suất dòng điện $100\\%$). Tính khối lượng kim loại Copper ($\\ce{Cu}$, $M = 64$) bám trên bề mặt cathode (theo đơn vị gam)?",
    shortAnswerValue: 3.2,
    shortAnswerTolerance: 0.05,
    shortAnswerUnit: "gam",
    explanation:
      "Áp dụng **Định luật Faraday**: $n_e = \\frac{I \\times t}{F} = \\frac{1,93 \\times 5000}{96500} = \\frac{9650}{96500} = 0,1\\text{ mol}$. Tại cathode: $\\ce{Cu^{2+} + 2e -> Cu} \\Rightarrow n_{\\ce{Cu}} = \\frac{n_e}{2} = \\frac{0,1}{2} = 0,05\\text{ mol} \\Rightarrow m_{\\ce{Cu}} = 0,05 \\times 64 = 3,2\\text{ gam}$.",
    conservationMethod: "Định luật Faraday & Bảo toàn electron tại cathode.",
    commonMisconception: "Chia nhầm n_e cho 1 thay vì chia cho 2 (Cu nhận 2 electron).",
  },
  {
    orderIndex: 27,
    topicCode: "CHEM12-CH3-AMINE",
    cognitiveLevel: "VAN_DUNG",
    stem: "**Câu 5 (Phần III - Trả lời ngắn):** Đốt cháy hoàn toàn $0,1\\text{ mol}$ một amine no đơn chức mạch hở $X$ thu được $0,2\\text{ mol}$ $\\ce{CO2}$ và $0,05\\text{ mol}$ $\\ce{N2}$. Tính phân tử khối ($M$) của amine $X$ (theo đơn vị $\\text{g/mol}$)?",
    shortAnswerValue: 45,
    shortAnswerTolerance: 0.5,
    shortAnswerUnit: "g/mol",
    explanation:
      "Số nguyên tử C trong phân tử: $C = \\frac{n_{\\ce{CO2}}}{n_X} = \\frac{0,2}{0,1} = 2$. Vì $X$ là amine no đơn chức mạch hở nên có công thức phân tử dạng $\\ce{C_n H_{2n+3} N}$. Với $n = 2 \\Rightarrow \\ce{C2H7N} \\Rightarrow M = 2 \\times 12 + 7 + 14 = 45\\text{ g/mol}$ (Ethylamine hoặc Dimethylamine).",
    conservationMethod: "Bảo toàn nguyên tố Carbon và Nitrogen xác định công thức phân tử.",
    commonMisconception: "Áp dụng sai công thức tổng quát của amine no đơn chức (nhầm với CnH2n+1N).",
  },
  {
    orderIndex: 28,
    topicCode: "CHEM11-CH1-EQUIL",
    cognitiveLevel: "VAN_DUNG",
    stem: "**Câu 6 (Phần III - Trả lời ngắn):** Trộn $100\\text{ mL}$ dung dịch $\\ce{Ba(OH)2}$ $0,05\\text{ M}$ với $100\\text{ mL}$ dung dịch $\\ce{HCl}$ $0,08\\text{ M}$ ở $25^\\circ\\text{C}$. Tính giá trị $\\text{pH}$ của dung dịch sau phản ứng? *(Điền số nguyên)*",
    shortAnswerValue: 12,
    shortAnswerTolerance: 0.1,
    shortAnswerUnit: "",
    explanation:
      "Số mol $\\ce{OH-} = 0,1 \\times (0,05 \\times 2) = 0,01\\text{ mol}$. Số mol $\\ce{H+} = 0,1 \\times 0,08 = 0,008\\text{ mol}$. Phản ứng trung hòa: $\\ce{H+ + OH- -> H2O}$. Lượng $\\ce{OH-}$ dư = $0,01 - 0,008 = 0,002\\text{ mol}$. Thể tích dung dịch sau khi trộn: $V = 100 + 100 = 200\\text{ mL} = 0,2\\text{ L}$. Nồng độ $\\ce{OH-}$ dư: $[\\ce{OH-}] = \\frac{0,002}{0,2} = 0,01\\text{ M} = 10^{-2}\\text{ M} \\Rightarrow \\text{pOH} = 2 \\Rightarrow \\text{pH} = 14 - 2 = 12$.",
    conservationMethod: "Định luật bảo toàn điện tích và phản ứng trung hòa ion H+ và OH-.",
    commonMisconception: "Quên nhân 2 với Ba(OH)2 hoặc quên tính pOH trước khi suy ra pH = 14 - pOH.",
  },
] as const;

export const EXAM2_TOPIC_CODE_BY_ORDER: Readonly<Record<number, string>> = Object.fromEntries([
  ...EXAM2_PART1_QUESTIONS.map((q) => [q.orderIndex, q.topicCode] as const),
  ...EXAM2_PART2_QUESTIONS.map((q) => [q.orderIndex, q.topicCode] as const),
  ...EXAM2_PART3_QUESTIONS.map((q) => [q.orderIndex, q.topicCode] as const),
]);

async function resolveTopicIdMap(
  prisma: PrismaClient,
  topicByCode?: Record<string, Topic>
): Promise<Record<string, string>> {
  if (topicByCode) {
    return Object.fromEntries(Object.entries(topicByCode).map(([code, t]) => [code, t.id]));
  }
  const topics = await prisma.topic.findMany({ select: { id: true, code: true } });
  return Object.fromEntries(topics.map((t) => [t.code, t.id]));
}

export interface SeedExam2Options {
  /**
   * When true (production backfill), never delete an existing THPT2025-HOA-002 exam;
   * instead patch missing topicId on all 28 questions and fix Q23 shortAnswerValue = 20.8.
   */
  preserveExisting?: boolean;
  topicByCode?: Record<string, Topic>;
}

export async function seedExam2(
  prisma: PrismaClient,
  teacherUserId: string | null,
  options: SeedExam2Options = {}
): Promise<Exam> {
  const { preserveExisting = false, topicByCode } = options;
  const topicIdByCode = await resolveTopicIdMap(prisma, topicByCode);

  const existingExam = await prisma.exam.findUnique({
    where: { code: EXAM2_META.code },
  });

  if (existingExam && preserveExisting) {
    console.log("🛠️ Đồng bộ topicId (28/28 câu) & sửa đáp án Q23 (20.8) cho Đề thi THPT2025-HOA-002...");
    const existingQuestions = await prisma.question.findMany({
      where: { examId: existingExam.id },
      select: { id: true, orderIndex: true, topicId: true, shortAnswerValue: true },
    });

    for (const q of existingQuestions) {
      const targetTopicCode = EXAM2_TOPIC_CODE_BY_ORDER[q.orderIndex];
      const targetTopicId = targetTopicCode ? topicIdByCode[targetTopicCode] : undefined;
      const updates: { topicId?: string; shortAnswerValue?: number } = {};

      if (targetTopicId && q.topicId !== targetTopicId) {
        updates.topicId = targetTopicId;
      }
      if (q.orderIndex === 23 && q.shortAnswerValue !== 20.8) {
        updates.shortAnswerValue = 20.8;
      }

      if (Object.keys(updates).length > 0) {
        await prisma.question.update({
          where: { id: q.id },
          data: updates,
        });
      }
    }
    return existingExam;
  }

  console.log("📝 Khởi tạo Đề thi thử Tốt nghiệp THPT 2025 — Đề Số 02 (28 câu chuẩn ma trận, đủ topicId)...");

  if (existingExam) {
    await prisma.question.deleteMany({ where: { examId: existingExam.id } });
    await prisma.exam.delete({ where: { id: existingExam.id } });
  }

  const exam2 = await prisma.exam.create({
    data: {
      code: EXAM2_META.code,
      title: EXAM2_META.title,
      description: EXAM2_META.description,
      grade: EXAM2_META.grade,
      textbookSeries: EXAM2_META.textbookSeries,
      durationMinutes: EXAM2_META.durationMinutes,
      totalScore: EXAM2_META.totalScore,
      isPublished: true,
      isAiGenerated: false,
      createdById: teacherUserId,
    },
  });

  for (const q of EXAM2_PART1_QUESTIONS) {
    const topicId = topicIdByCode[q.topicCode];
    if (!topicId) {
      throw new Error(`Thiếu topicId cho mã chuyên đề "${q.topicCode}" ở Đề 02 câu ${q.orderIndex}.`);
    }
    await prisma.question.create({
      data: {
        examId: exam2.id,
        topicId,
        type: QuestionType.MULTIPLE_CHOICE,
        partNumber: 1,
        orderIndex: q.orderIndex,
        cognitiveLevel: q.cognitiveLevel,
        stem: q.stem,
        optionsJson: JSON.stringify(q.options),
        correctOption: q.correctOption,
        explanation: q.explanation,
        conservationMethod: q.conservationMethod,
        commonMisconception: q.commonMisconception,
      },
    });
  }

  for (const q of EXAM2_PART2_QUESTIONS) {
    const topicId = topicIdByCode[q.topicCode];
    if (!topicId) {
      throw new Error(`Thiếu topicId cho mã chuyên đề "${q.topicCode}" ở Đề 02 câu ${q.orderIndex}.`);
    }
    await prisma.question.create({
      data: {
        examId: exam2.id,
        topicId,
        type: QuestionType.TRUE_FALSE_GROUP,
        partNumber: 2,
        orderIndex: q.orderIndex,
        cognitiveLevel: q.cognitiveLevel,
        stem: q.stem,
        statementsJson: JSON.stringify(q.statements),
        explanation: q.explanation,
        conservationMethod: q.conservationMethod,
        commonMisconception: q.commonMisconception,
      },
    });
  }

  for (const q of EXAM2_PART3_QUESTIONS) {
    const topicId = topicIdByCode[q.topicCode];
    if (!topicId) {
      throw new Error(`Thiếu topicId cho mã chuyên đề "${q.topicCode}" ở Đề 02 câu ${q.orderIndex}.`);
    }
    await prisma.question.create({
      data: {
        examId: exam2.id,
        topicId,
        type: QuestionType.SHORT_ANSWER,
        partNumber: 3,
        orderIndex: q.orderIndex,
        cognitiveLevel: q.cognitiveLevel,
        stem: q.stem,
        shortAnswerValue: q.shortAnswerValue,
        shortAnswerTolerance: q.shortAnswerTolerance,
        shortAnswerUnit: q.shortAnswerUnit,
        explanation: q.explanation,
        conservationMethod: q.conservationMethod,
        commonMisconception: q.commonMisconception,
      },
    });
  }

  console.log("✅ Đã hoàn tất khởi tạo Đề thi số 02 (THPT2025-HOA-002) với 28/28 câu đủ topicId & Q23 = 20.8!");
  return exam2;
}
