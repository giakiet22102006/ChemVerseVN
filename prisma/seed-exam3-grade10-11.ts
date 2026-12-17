import { Exam, PrismaClient, QuestionType, TextbookSeries, Topic } from "@prisma/client";
import type {
  ExamPart1QuestionSeed,
  ExamPart2QuestionSeed,
  ExamPart3QuestionSeed,
} from "./seed-exam2";

export const EXAM3_META = {
  code: "THPT2025-HOA-003",
  title: "Đề Tổng Ôn Nền Tảng Hóa Học Lớp 10 & 11 — Chuẩn Cấu Trúc THPT 2025 (Số 03)",
  description:
    "Cấu trúc chuẩn Bộ GD&ĐT 2025 gồm 28 câu (50 phút, thang 10.0đ): Phần I (18 câu trắc nghiệm), Phần II (4 câu Đúng/Sai lũy tiến), Phần III (6 câu trả lời ngắn). Phủ trọn 7 chuyên đề Hóa 10 & 11 (CTST/GDPT 2018) với 100% danh pháp IUPAC.",
  grade: 11,
  textbookSeries: TextbookSeries.CTST,
  durationMinutes: 50,
  totalScore: 10.0,
} as const;

export const EXAM3_PART1_QUESTIONS: readonly ExamPart1QuestionSeed[] = [
  {
    orderIndex: 1,
    topicCode: "CHEM10-CH1-ATOM",
    cognitiveLevel: "NHAN_BIET",
    stem: "Trong nguyên tử, orbital nguyên tử (AO) $s$ có hình dạng nào sau đây?",
    options: {
      A: "Hình cầu",
      B: "Hình số tám nổi",
      C: "Hình lập phương",
      D: "Hình tứ diện đều",
    },
    correctOption: "A",
    explanation: "Mọi AO $s$ ($1s, 2s, 3s, \\dots$) đều có dạng **hình cầu** đối xứng quanh hạt nhân; các AO $p$ có dạng hình số tám nổi.",
    conservationMethod: "Nhận diện hình dạng không gian của orbital nguyên tử s và p.",
    commonMisconception: "Nhầm hình dạng của AO s với AO p (hình số tám nổi).",
  },
  {
    orderIndex: 2,
    topicCode: "CHEM10-CH1-ATOM",
    cognitiveLevel: "NHAN_BIET",
    stem: "Cấu hình electron lớp ngoài cùng của các nguyên tử nguyên tố nhóm VIIA (nhóm Halogen: $\\ce{F, Cl, Br, I}$) ở trạng thái cơ bản là:",
    options: {
      A: "$ns^2 np^3$",
      B: "$ns^2 np^4$",
      C: "$ns^2 np^5$",
      D: "$ns^2 np^6$",
    },
    correctOption: "C",
    explanation: "Các nguyên tố nhóm VIIA có $7$ electron hóa trị ở lớp ngoài cùng với cấu hình chung $ns^2 np^5$, dễ nhận thêm $1$ electron để đạt cấu hình bền khí hiếm.",
    conservationMethod: "Mối quan hệ giữa số thứ tự nhóm A và số electron lớp ngoài cùng.",
    commonMisconception: "Nhầm nhóm VIIA với khí hiếm nhóm VIIIA (ns2 np6).",
  },
  {
    orderIndex: 3,
    topicCode: "CHEM10-CH2-BOND",
    cognitiveLevel: "NHAN_BIET",
    stem: "Theo thang độ âm điện Pauling, nếu hiệu độ âm điện giữa hai nguyên tử tham gia liên kết thỏa mãn $\\Delta \\chi \\ge 1,7$ thì liên kết hóa học thường thuộc loại nào?",
    options: {
      A: "Liên kết cộng hóa trị không cực",
      B: "Liên kết ion",
      C: "Liên kết cộng hóa trị có cực",
      D: "Liên kết hydrogen",
    },
    correctOption: "B",
    explanation: "Quy ước phân loại liên kết theo hiệu độ âm điện Pauling: $0 \\le \\Delta \\chi < 0,4$ (CHT không cực), $0,4 \\le \\Delta \\chi < 1,7$ (CHT có cực), $\\Delta \\chi \\ge 1,7$ (**liên kết ion**).",
    conservationMethod: "Tiêu chuẩn hiệu độ âm điện Pauling dự đoán bản chất liên kết.",
    commonMisconception: "Nhầm mốc 1,7 với mốc 0,4.",
  },
  {
    orderIndex: 4,
    topicCode: "CHEM10-CH2-BOND",
    cognitiveLevel: "THONG_HIEU",
    stem: "Chất nào sau đây có khả năng tạo **liên kết hydrogen** giữa các phân tử cùng loại với nhau?",
    options: {
      A: "$\\ce{CH4}$",
      B: "$\\ce{HCl}$",
      C: "$\\ce{CO2}$",
      D: "$\\ce{NH3}$",
    },
    correctOption: "D",
    explanation: "Phân tử **Ammonia ($\\ce{NH3}$)** có nguyên tử H gắn trực tiếp với nguyên tử Nitrogen (độ âm điện lớn, còn cặp electron hóa trị riêng) nên hình thành liên kết hydrogen liên phân tử.",
    conservationMethod: "Điều kiện tạo liên kết hydrogen: nguyên tử H liên kết với F, O hoặc N.",
    commonMisconception: "Cho rằng HCl cũng tạo liên kết hydrogen mạnh như HF.",
  },
  {
    orderIndex: 5,
    topicCode: "CHEM10-CH1-THERMO",
    cognitiveLevel: "NHAN_BIET",
    stem: "Dấu hiệu nhận biết một **phản ứng tỏa nhiệt** dựa trên giá trị biến thiên enthalpy chuẩn $\\Delta_r H^\\circ_{298}$ là:",
    options: {
      A: "$\\Delta_r H^\\circ_{298} < 0$",
      B: "$\\Delta_r H^\\circ_{298} > 0$",
      C: "$\\Delta_r H^\\circ_{298} = 0$",
      D: "$\\Delta_r H^\\circ_{298} \\ge +100\\text{ kJ}$",
    },
    correctOption: "A",
    explanation: "Khi hệ phản ứng giải phóng nhiệt năng ra môi trường, năng lượng của sản phẩm thấp hơn chất đầu nên $\\Delta_r H^\\circ_{298} < 0$.",
    conservationMethod: "Quy ước dấu của biến thiên Enthalpy chuẩn.",
    commonMisconception: "Nhầm phản ứng tỏa nhiệt có dấu dương (+).",
  },
  {
    orderIndex: 6,
    topicCode: "CHEM10-CH4-KINETICS",
    cognitiveLevel: "NHAN_BIET",
    stem: "Khi thêm bột **Manganese(IV) oxide** ($\\ce{MnO2}$) vào dung dịch $\\ce{H2O2}$, bọt khí $\\ce{O2}$ thoát ra rất mạnh. Nguyên nhân chính là do $\\ce{MnO2}$:",
    options: {
      A: "Làm tăng nhiệt độ dung dịch lên trên $100^\\circ\\text{C}$",
      B: "Đóng vai trò chất xúc tác làm giảm năng lượng hoạt hóa của phản ứng",
      C: "Tác dụng trực tiếp với $\\ce{H2O2}$ tạo ra thêm lượng $\\ce{O2}$ lớn hơn",
      D: "Làm tăng nồng độ của $\\ce{H2O2}$ trong dung dịch",
    },
    correctOption: "B",
    explanation: "$\\ce{MnO2}$ là chất xúc tác dị thể làm giảm năng lượng hoạt hóa $E_a$ của phản ứng phân hủy $\\ce{2H2O2 ->[MnO2] 2H2O + O2 ^}$ mà không bị tiêu hao.",
    conservationMethod: "Cơ chế tác dụng của chất xúc tác lên năng lượng hoạt hóa.",
    commonMisconception: "Nghĩ rằng MnO2 trực tiếp phản ứng sinh ra O2 và bị hòa tan hết.",
  },
  {
    orderIndex: 7,
    topicCode: "CHEM10-CH4-KINETICS",
    cognitiveLevel: "NHAN_BIET",
    stem: "Số oxi hóa của nguyên tố **Manganese** ($\\ce{Mn}$) trong phân tử **Potassium permanganate** ($\\ce{KMnO4}$) là:",
    options: {
      A: "$+2$",
      B: "$+4$",
      C: "$+6$",
      D: "$+7$",
    },
    correctOption: "D",
    explanation: "Đặt số oxi hóa của Mn là $x$: $(+1) + x + 4 \\times (-2) = 0 \\Rightarrow x = +7$.",
    conservationMethod: "Tổng số oxi hóa các nguyên tử trong phân tử trung hòa bằng 0.",
    commonMisconception: "Nhầm với số oxi hóa +6 trong K2MnO4 hoặc +4 trong MnO2.",
  },
  {
    orderIndex: 8,
    topicCode: "CHEM11-CH1-EQUIL",
    cognitiveLevel: "NHAN_BIET",
    stem: "Biểu thức hằng số cân bằng $K_c$ của phản ứng thuận nghịch $\\ce{N2(g) + 3H2(g) <=> 2NH3(g)}$ là:",
    options: {
      A: "$K_c = \\dfrac{[\\ce{NH3}]^2}{[\\ce{N2}][\\ce{H2}]^3}$",
      B: "$K_c = \\dfrac{[\\ce{N2}][\\ce{H2}]^3}{[\\ce{NH3}]^2}$",
      C: "$K_c = \\dfrac{2[\\ce{NH3}]}{[\\ce{N2}] + 3[\\ce{H2}]}$",
      D: "$K_c = \\dfrac{[\\ce{NH3}]}{[\\ce{N2}][\\ce{H2}]}$",
    },
    correctOption: "A",
    explanation: "Hằng số cân bằng $K_c$ bằng tích nồng độ các chất sản phẩm chia cho tích nồng độ các chất đầu với số mũ là hệ số tỉ lượng tương ứng.",
    conservationMethod: "Biểu thức định luật tác dụng khối lượng ở trạng thái cân bằng.",
    commonMisconception: "Viết ngược tử số và mẫu số hoặc quên số mũ hệ số tỉ lượng.",
  },
  {
    orderIndex: 9,
    topicCode: "CHEM11-CH1-EQUIL",
    cognitiveLevel: "NHAN_BIET",
    stem: "Chất nào sau đây là **chất điện li mạnh** khi hòa tan trong nước?",
    options: {
      A: "$\\ce{CH3COOH}$ (Ethanoic acid)",
      B: "$\\ce{HNO3}$ (Nitric acid)",
      C: "$\\ce{HF}$ (Hydrofluoric acid)",
      D: "$\\ce{C2H5OH}$ (Ethanol)",
    },
    correctOption: "B",
    explanation: "**Nitric acid ($\\ce{HNO3}$)** là acid mạnh phân li hoàn toàn thành $\\ce{H+}$ và $\\ce{NO3-}$ trong nước. $\\ce{CH3COOH}$ và $\\ce{HF}$ là chất điện li yếu; $\\ce{C2H5OH}$ không điện li.",
    conservationMethod: "Phân loại chất điện li mạnh, chất điện li yếu và chất không điện li.",
    commonMisconception: "Nhầm HF là acid mạnh giống HCl, HBr, HI.",
  },
  {
    orderIndex: 10,
    topicCode: "CHEM11-CH1-EQUIL",
    cognitiveLevel: "THONG_HIEU",
    stem: "Theo thuyết acid - base **Bronsted - Lowry**, ion nào sau đây có tính **lưỡng tính** (vừa có thể nhường $\\ce{H+}$, vừa có thể nhận $\\ce{H+}$)?",
    options: {
      A: "$\\ce{NH4+}$",
      B: "$\\ce{CO3^{2-}}$",
      C: "$\\ce{HCO3-}$",
      D: "$\\ce{Cl-}$",
    },
    correctOption: "C",
    explanation: "Ion hydrogencarbonate ($\\ce{HCO3-}$) vừa nhường $\\ce{H+}$ tạo $\\ce{CO3^{2-}}$, vừa nhận $\\ce{H+}$ tạo $\\ce{H2CO3}$ ($\\ce{CO2 + H2O}$) nên có tính lưỡng tính.",
    conservationMethod: "Cân bằng nhường và nhận proton theo thuyết Bronsted - Lowry.",
    commonMisconception: "Nhầm CO3(2-) là ion lưỡng tính (CO3(2-) chỉ nhận H+, là base).",
  },
  {
    orderIndex: 11,
    topicCode: "CHEM11-CH2-NITRO",
    cognitiveLevel: "NHAN_BIET",
    stem: "Khí $X$ không màu, mùi khai và xốc, nhẹ hơn không khí, tan rất tốt trong nước tạo dung dịch làm giấy quỳ tím ẩm chuyển sang màu xanh. Khí $X$ là:",
    options: {
      A: "$\\ce{NH3}$ (Ammonia)",
      B: "$\\ce{SO2}$ (Sulfur dioxide)",
      C: "$\\ce{NO2}$ (Nitrogen dioxide)",
      D: "$\\ce{N2}$ (Nitrogen)",
    },
    correctOption: "A",
    explanation: "**Ammonia ($\\ce{NH3}$)** có $M = 17 < 29$ (nhẹ hơn không khí), tan nhiều trong nước và có tính base yếu làm quỳ tím ẩm hóa xanh.",
    conservationMethod: "Tính chất vật lí và nhận biết khí Ammonia.",
    commonMisconception: "Nhầm mùi khai của NH3 với mùi hắc của SO2 (làm quỳ ẩm hóa đỏ).",
  },
  {
    orderIndex: 12,
    topicCode: "CHEM11-CH2-NITRO",
    cognitiveLevel: "NHAN_BIET",
    stem: "**Hiện tượng phú dưỡng (Eutrophication)** gây bùng phát tảo xanh và thiếu oxygen hòa tan trong các ao hồ chủ yếu do nguồn nước bị dư thừa hợp chất của hai nguyên tố nào sau đây?",
    options: {
      A: "Sodium ($\\ce{Na}$) và Chlorine ($\\ce{Cl}$)",
      B: "Nitrogen ($\\ce{N}$) và Phosphorus ($\\ce{P}$)",
      C: "Calcium ($\\ce{Ca}$) và Magnesium ($\\ce{Mg}$)",
      D: "Iron ($\\ce{Fe}$) và Copper ($\\ce{Cu}$)",
    },
    correctOption: "B",
    explanation: "Dư thừa dinh dưỡng chứa ion **nitrate ($\\ce{NO3-}$), ammonium ($\\ce{NH4+}$)** và **phosphate ($\\ce{PO4^{3-}}$)** từ nước thải sinh hoạt và phân bón hóa học gây hiện tượng phú dưỡng.",
    conservationMethod: "Hóa học môi trường: nguyên nhân hiện tượng phú dưỡng.",
    commonMisconception: "Nhầm tác nhân gây phú dưỡng với ion gây nước cứng Ca2+, Mg2+.",
  },
  {
    orderIndex: 13,
    topicCode: "CHEM11-CH2-NITRO",
    cognitiveLevel: "THONG_HIEU",
    stem: "Phát biểu nào sau đây đúng khi nói về tính chất oxi hóa - khử của khí **Sulfur dioxide** ($\\ce{SO2}$)?",
    options: {
      A: "Chỉ có tính oxi hóa mạnh",
      B: "Chỉ có tính khử mạnh",
      C: "Vừa có tính oxi hóa vừa có tính khử vì Sulfur có số oxi hóa trung gian $+4$",
      D: "Không có tính oxi hóa cũng không có tính khử",
    },
    correctOption: "C",
    explanation: "Trong $\\ce{SO2}$, nguyên tử S có số oxi hóa $+4$ (nằm giữa $-2, 0$ và $+6$) nên vừa giảm được xuống $0$ (tính oxi hóa khi gặp $\\ce{H2S}$), vừa tăng được lên $+6$ (tính khử khi gặp $\\ce{Br2, KMnO4, O2}$).",
    conservationMethod: "Dự đoán tính oxi hóa - khử dựa trên bậc số oxi hóa trung gian.",
    commonMisconception: "Nghĩ rằng SO2 giống CO2 không có tính khử.",
  },
  {
    orderIndex: 14,
    topicCode: "CHEM11-CH6-CARBONYL",
    cognitiveLevel: "NHAN_BIET",
    stem: "Theo danh pháp thay thế IUPAC, carboxylic acid có công thức $\\ce{CH3COOH}$ (thành phần tạo vị chua của giấm ăn) có tên gọi là:",
    options: {
      A: "Ethanoic acid",
      B: "Methanoic acid",
      C: "Propanoic acid",
      D: "Ethanal",
    },
    correctOption: "A",
    explanation: "$\\ce{CH3COOH}$ có mạch chính $2$ nguyên tử carbon kèm nhóm $-\\ce{COOH}$ nên tên thay thế IUPAC là **Ethanoic acid** (tên thông thường là Acetic acid).",
    conservationMethod: "Danh pháp thay thế IUPAC carboxylic acid: Tên alkane (bỏ e) + oic acid.",
    commonMisconception: "Bỏ sót nguyên tử C trong nhóm -COOH nên gọi nhầm thành methanoic acid.",
  },
  {
    orderIndex: 15,
    topicCode: "CHEM11-CH6-CARBONYL",
    cognitiveLevel: "NHAN_BIET",
    stem: "Hợp chất nào sau đây là **Methanal** (Formaldehyde), dung dịch $37-40\\%$ trong nước gọi là formol dùng để ngâm mẫu vật sinh học?",
    options: {
      A: "$\\ce{CH3CHO}$",
      B: "$\\ce{CH3COCH3}$",
      C: "$\\ce{HCOOH}$",
      D: "$\\ce{HCHO}$",
    },
    correctOption: "D",
    explanation: "**Methanal** là aldehyde đơn giản nhất có 1 nguyên tử C: $\\ce{HCHO}$.",
    conservationMethod: "Nhận diện cấu tạo và ứng dụng của Methanal.",
    commonMisconception: "Nhầm HCHO với HCOOH (methanoic acid).",
  },
  {
    orderIndex: 16,
    topicCode: "CHEM10-CH4-KINETICS",
    cognitiveLevel: "VAN_DUNG",
    stem: "Một phản ứng hóa học có hệ số nhiệt độ Van't Hoff $\\gamma = 3$. Khi tăng nhiệt độ từ $25^\\circ\\text{C}$ lên $45^\\circ\\text{C}$ thì tốc độ phản ứng tăng lên bao nhiêu lần?",
    options: {
      A: "$6$ lần",
      B: "$9$ lần",
      C: "$27$ lần",
      D: "$3$ lần",
    },
    correctOption: "B",
    explanation: "Áp dụng công thức Van't Hoff: $\\frac{v_{45}}{v_{25}} = \\gamma^{\\frac{45 - 25}{10}} = 3^2 = 9$ lần.",
    conservationMethod: "Quy tắc hệ số nhiệt độ Van't Hoff.",
    commonMisconception: "Nhân nhầm 3 * 2 = 6 thay vì tính lũy thừa 3^2 = 9.",
  },
  {
    orderIndex: 17,
    topicCode: "CHEM11-CH1-EQUIL",
    cognitiveLevel: "VAN_DUNG",
    stem: "Dung dịch **Sulfuric acid** ($\\ce{H2SO4}$) loãng có nồng độ $0,005\\text{ M}$ (giả sử phân li hoàn toàn cả hai nấc ở $25^\\circ\\text{C}$). Giá trị $\\text{pH}$ của dung dịch là:",
    options: {
      A: "$1$",
      B: "$2$",
      C: "$2,3$",
      D: "$12$",
    },
    correctOption: "B",
    explanation: "Phân li hoàn toàn: $\\ce{H2SO4 -> 2H+ + SO4^{2-}} \\Rightarrow [\\ce{H+}] = 2 \\times 0,005 = 0,01 = 10^{-2}\\text{ M} \\Rightarrow \\text{pH} = -\\log(10^{-2}) = 2$.",
    conservationMethod: "Bảo toàn mol ion H+ từ đa acid mạnh H2SO4.",
    commonMisconception: "Quên nhân 2 vào nồng độ H2SO4 nên tính ra -log(0.005) ≈ 2,3.",
  },
  {
    orderIndex: 18,
    topicCode: "CHEM11-CH6-CARBONYL",
    cognitiveLevel: "VAN_DUNG",
    stem: "Cho $4,4\\text{ gam}$ **Ethanal** ($\\ce{CH3CHO}$, $M = 44$) phản ứng hoàn toàn với lượng dư thuốc thử Tollens ($\\ce{[Ag(NH3)2]OH}$) đun nóng. Khối lượng **Silver** ($\\ce{Ag}$, $M = 108$) thu được là:",
    options: {
      A: "$10,8\\text{ gam}$",
      B: "$43,2\\text{ gam}$",
      C: "$21,6\\text{ gam}$",
      D: "$16,2\\text{ gam}$",
    },
    correctOption: "C",
    explanation: "Số mol $\\ce{CH3CHO} = \\frac{4,4}{44} = 0,10\\text{ mol}$. Phản ứng tráng bạc tỉ lệ $1:2 \\Rightarrow n_{\\ce{Ag}} = 0,20\\text{ mol} \\Rightarrow m_{\\ce{Ag}} = 0,20 \\times 108 = 21,6\\text{ gam}$.",
    conservationMethod: "Bảo toàn electron phản ứng tráng bạc: 1 RCHO -> 2 Ag (R != H).",
    commonMisconception: "Nhầm tỉ lệ 1:4 của HCHO ra 43,2 gam.",
  },
] as const;

export const EXAM3_PART2_QUESTIONS: readonly ExamPart2QuestionSeed[] = [
  {
    orderIndex: 19,
    topicCode: "CHEM10-CH1-ATOM",
    cognitiveLevel: "THONG_HIEU",
    stem: "**Câu 1 (Phần II - Đúng/Sai):** Xét hai nguyên tố hóa học ở chu kì 3 của Bảng tuần hoàn: nguyên tố $X$ (**Chlorine**, $Z = 17$) và nguyên tố $Y$ (**Sodium**, $Z = 11$).",
    statements: [
      {
        key: "a",
        text: "Cấu hình electron của nguyên tử $X$ ở trạng thái cơ bản là $1s^2 2s^2 2p^6 3s^2 3p^5$, thuộc chu kì 3, nhóm VIIA.",
        isTrue: true,
        trapExplanation: "Mệnh đề ĐÚNG: Tổng số e = 17, có 3 lớp e (chu kì 3) và 7 e lớp ngoài cùng (nhóm VIIA).",
      },
      {
        key: "b",
        text: "Nguyên tố $Y$ là kim loại kiềm điển hình có $1$ electron ở lớp ngoài cùng, dễ nhường $1$ electron tạo cation $\\ce{Y+}$.",
        isTrue: true,
        trapExplanation: "Mệnh đề ĐÚNG: Sodium (Z = 11) có cấu hình [Ne]3s1, dễ nhường 1e tạo Na+.",
      },
      {
        key: "c",
        text: "Hợp chất tạo bởi $X$ và $Y$ có công thức phân tử $\\ce{YX}$ ($\\ce{NaCl}$), được hình thành chủ yếu bằng liên kết cộng hóa trị không cực.",
        isTrue: false,
        trapExplanation: "BẪY SAI: NaCl là hợp chất ION điển hình tạo bởi lực hút tĩnh điện giữa Na+ và Cl- (Δχ = 2,23 >= 1,7)!",
      },
      {
        key: "d",
        text: "Hydroxide ứng với hóa trị cao nhất của $X$ là $\\ce{HClO4}$ (Perchloric acid), có tính acid mạnh hơn $\\ce{H2SO4}$.",
        isTrue: true,
        trapExplanation: "Mệnh đề ĐÚNG: Trong chu kì 3 từ trái sang phải, tính acid của oxide và hydroxide cao nhất tăng dần: H2SiO3 < H3PO4 < H2SO4 < HClO4.",
      },
    ],
    explanation:
      "Sodium ($Z=11$, nhóm IA) và Chlorine ($Z=17$, nhóm VIIA) kết hợp tạo hợp chất ion $\\ce{NaCl}$. Tính phi kim và tính acid của hydroxide cao nhất tăng dần theo chiều tăng $Z$ trong cùng chu kì 3.",
    conservationMethod: "Cấu hình electron, vị trí bảng tuần hoàn và bản chất liên kết hóa học.",
    commonMisconception: "Nhầm hợp chất giữa kim loại kiềm và halogen thành liên kết cộng hóa trị.",
  },
  {
    orderIndex: 20,
    topicCode: "CHEM10-CH1-THERMO",
    cognitiveLevel: "THONG_HIEU",
    stem: "**Câu 2 (Phần II - Đúng/Sai):** Khí **Propane** ($\\ce{C3H8}$) là một thành phần chính của khí dầu mỏ hóa lỏng (LPG) dùng làm nhiên liệu đun nấu. Phương trình nhiệt hóa học đốt cháy hoàn toàn propane ở điều kiện chuẩn: $\\ce{C3H8(g) + 5O2(g) ->[t^\\circ] 3CO2(g) + 4H2O(l)} \\quad \\Delta_r H^\\circ_{298} = -2220\\text{ kJ}$.",
    statements: [
      {
        key: "a",
        text: "Phản ứng đốt cháy propane là phản ứng tỏa nhiệt mạnh, giải phóng năng lượng dưới dạng nhiệt ra môi trường.",
        isTrue: true,
        trapExplanation: "Mệnh đề ĐÚNG: ΔrH°298 = -2220 kJ < 0 là phản ứng tỏa nhiệt rất mạnh.",
      },
      {
        key: "b",
        text: "Tổng enthalpy tạo thành chuẩn của các sản phẩm ($\\ce{3CO2 + 4H2O}$) lớn hơn tổng enthalpy tạo thành chuẩn của các chất đầu ($\\ce{C3H8 + 5O2}$).",
        isTrue: false,
        trapExplanation: "BẪY SAI: Vì ΔrH°298 = ΣΔfH°(sản phẩm) - ΣΔfH°(chất đầu) < 0 nên tổng enthalpy tạo thành của sản phẩm phải NHỎ hơn của chất đầu!",
      },
      {
        key: "c",
        text: "Khi đốt cháy hoàn toàn $0,5\\text{ mol}$ khí $\\ce{C3H8}$ ở điều kiện chuẩn, nhiệt lượng tỏa ra môi trường là $1110\\text{ kJ}$.",
        isTrue: true,
        trapExplanation: "Mệnh đề ĐÚNG: Q = 0,5 * 2220 = 1110 kJ.",
      },
      {
        key: "d",
        text: "Ở điều kiện chuẩn ($25^\\circ\\text{C}, 1\\text{ bar}$), enthalpy tạo thành chuẩn của khí $\\ce{O2(g)}$ có giá trị bằng $0\\text{ kJ/mol}$.",
        isTrue: true,
        trapExplanation: "Mệnh đề ĐÚNG: O2(g) là đơn chất bền nhất của nguyên tố Oxygen ở điều kiện chuẩn.",
      },
    ],
    explanation:
      "Phản ứng đốt cháy $\\ce{C3H8}$ tỏa nhiệt mạnh ($\\Delta_r H^\\circ_{298} = -2220\\text{ kJ/mol}$), năng lượng sản phẩm thấp hơn chất đầu và nhiệt lượng tỉ lệ thuận với số mol nhiên liệu đốt cháy.",
    conservationMethod: "Bảo toàn năng lượng và phương trình nhiệt hóa học.",
    commonMisconception: "Đảo ngược bất đẳng thức so sánh tổng enthalpy sản phẩm với chất đầu.",
  },
  {
    orderIndex: 21,
    topicCode: "CHEM11-CH1-EQUIL",
    cognitiveLevel: "VAN_DUNG",
    stem: "**Câu 3 (Phần II - Đúng/Sai):** Xét cân bằng hóa học trong bình kín có piston di động: $\\ce{2NO2(g, nâu đỏ) <=> N2O4(g, không màu)} \\quad \\Delta_r H^\\circ_{298} = -58\\text{ kJ}$.",
    statements: [
      {
        key: "a",
        text: "Chiều thuận của cân bằng là chiều tỏa nhiệt và làm giảm tổng số mol khí trong hệ.",
        isTrue: true,
        trapExplanation: "Mệnh đề ĐÚNG: ΔrH < 0 (tỏa nhiệt) và số mol khí giảm từ 2 mol xuống 1 mol.",
      },
      {
        key: "b",
        text: "Khi ngâm bình chứa hỗn hợp cân bằng vào chậu nước đá (hạ nhiệt độ), màu nâu đỏ trong bình nhạt dần.",
        isTrue: true,
        trapExplanation: "Mệnh đề ĐÚNG: Hạ nhiệt độ làm cân bằng chuyển dịch theo chiều tỏa nhiệt (chiều thuận) tạo thêm N2O4 không màu.",
      },
      {
        key: "c",
        text: "Khi nén piston để tăng áp suất chung của hệ ở nhiệt độ không đổi, cân bằng chuyển dịch theo chiều nghịch.",
        isTrue: false,
        trapExplanation: "BẪY SAI: Tăng áp suất làm cân bằng chuyển dịch theo chiều GIẢM số mol khí, tức là chiều THUẬN (từ 2 mol NO2 về 1 mol N2O4)!",
      },
      {
        key: "d",
        text: "Nếu thêm chất xúc tác thích hợp vào bình ở cùng nhiệt độ, giá trị hằng số cân bằng $K_c$ tăng lên gấp đôi.",
        isTrue: false,
        trapExplanation: "BẪY SAI: Chất xúc tác không làm chuyển dịch cân bằng và KHÔNG làm thay đổi hằng số cân bằng Kc!",
      },
    ],
    explanation:
      "Theo nguyên lý Le Chatelier: hạ nhiệt độ hoặc tăng áp suất đều đẩy cân bằng $\\ce{2NO2 <=> N2O4}$ theo chiều thuận (tạo $\\ce{N2O4}$ không màu). Hằng số $K_c$ chỉ phụ thuộc vào nhiệt độ.",
    conservationMethod: "Nguyên lý chuyển dịch cân bằng Le Chatelier.",
    commonMisconception: "Nghĩ rằng tăng áp suất đẩy về phía nhiều mol khí hơn hoặc xúc tác làm đổi Kc.",
  },
  {
    orderIndex: 22,
    topicCode: "CHEM11-CH2-NITRO",
    cognitiveLevel: "THONG_HIEU",
    stem: "**Câu 4 (Phần II - Đúng/Sai):** Trong phòng thí nghiệm, cho vài mảnh **Copper** ($\\ce{Cu}$) vào ống nghiệm chứa $2\\text{ mL}$ dung dịch $\\ce{H2SO4}$ đặc, đun nóng nhẹ trên ngọn lửa đèn cồn và nút miệng ống nghiệm bằng bông tẩm dung dịch $\\ce{NaOH}$.",
    statements: [
      {
        key: "a",
        text: "Mảnh đồng tan dần, dung dịch chuyển sang màu xanh lam và có khí $\\ce{SO2}$ mùi hắc thoát ra.",
        isTrue: true,
        trapExplanation: "Mệnh đề ĐÚNG: Cu + 2H2SO4(đặc) ->[t°] CuSO4 (xanh lam) + SO2 ^ + 2H2O.",
      },
      {
        key: "b",
        text: "Trong phản ứng giữa $\\ce{Cu}$ và $\\ce{H2SO4}$ đặc nóng, $\\ce{H2SO4}$ chỉ đóng vai trò làm môi trường tạo muối.",
        isTrue: false,
        trapExplanation: "BẪY SAI: H2SO4 đặc vừa đóng vai trò CHẤT OXI HÓA (S+6 -> S+4 trong SO2) vừa đóng vai trò MÔI TRƯỜNG (tạo muối CuSO4)!",
      },
      {
        key: "c",
        text: "Bông tẩm dung dịch $\\ce{NaOH}$ dùng để hấp thụ khí $\\ce{SO2}$ độc hại, ngăn không cho khí thoát ra môi trường phòng thí nghiệm.",
        isTrue: true,
        trapExplanation: "Mệnh đề ĐÚNG: SO2 là acidic oxide bị dung dịch kiềm NaOH hấp thụ tạo muối sulfite (Na2SO3/NaHSO3).",
      },
      {
        key: "d",
        text: "Nếu thay dung dịch $\\ce{H2SO4}$ đặc nóng bằng dung dịch $\\ce{H2SO4}$ loãng nguội thì khí $\\ce{H2}$ thoát ra càng mãnh liệt hơn.",
        isTrue: false,
        trapExplanation: "BẪY SAI: Copper (Cu) đứng sau Hydrogen trong dãy hoạt động kim loại nên KHÔNG phản ứng với dung dịch H2SO4 loãng!",
      },
    ],
    explanation:
      "Đồng ($\\ce{Cu}$) không phản ứng với $\\ce{H2SO4}$ loãng nhưng phản ứng với $\\ce{H2SO4}$ đặc nóng tạo $\\ce{CuSO4}$ xanh lam và khí $\\ce{SO2}$ (được hấp thụ an toàn bởi bông tẩm $\\ce{NaOH}$).",
    conservationMethod: "Tính oxi hóa mạnh của H2SO4 đặc và quy tắc an toàn thu khí độc.",
    commonMisconception: "Nghĩ rằng kim loại Cu phản ứng với H2SO4 loãng giải phóng H2.",
  },
] as const;

export const EXAM3_PART3_QUESTIONS: readonly ExamPart3QuestionSeed[] = [
  {
    orderIndex: 23,
    topicCode: "CHEM10-CH1-ATOM",
    cognitiveLevel: "THONG_HIEU",
    stem: "**Câu 1 (Phần III - Trả lời ngắn):** Trong tự nhiên, nguyên tố **Copper** ($\\ce{Cu}$) có hai đồng vị bền là $\\ce{^{63}Cu}$ (chiếm $73\\%$ số nguyên tử) và $\\ce{^{65}Cu}$ (chiếm $27\\%$ số nguyên tử). Tính nguyên tử khối trung bình của Copper? *(Làm tròn đến hai chữ số thập phân)*",
    shortAnswerValue: 63.54,
    shortAnswerTolerance: 0.05,
    shortAnswerUnit: "u",
    explanation:
      "Áp dụng công thức nguyên tử khối trung bình: $\\overline{A}_{\\ce{Cu}} = \\frac{63 \\times 73 + 65 \\times 27}{100} = \\frac{4599 + 1755}{100} = \\frac{6354}{100} = 63,54\\text{ u}$.",
    conservationMethod: "Công thức tính nguyên tử khối trung bình theo tỉ lệ đồng vị.",
    commonMisconception: "Lấy trung bình cộng (63 + 65)/2 = 64 mà quên trọng số phần trăm đồng vị.",
  },
  {
    orderIndex: 24,
    topicCode: "CHEM10-CH1-THERMO",
    cognitiveLevel: "VAN_DUNG",
    stem: "**Câu 2 (Phần III - Trả lời ngắn):** Cho năng lượng liên kết ($E_b$) ở điều kiện chuẩn: $E_{\\ce{N#N}} = 945\\text{ kJ/mol}$, $E_{\\ce{H-H}} = 436\\text{ kJ/mol}$, $E_{\\ce{N-H}} = 391\\text{ kJ/mol}$. Tính biến thiên enthalpy chuẩn $\\Delta_r H^\\circ_{298}$ của phản ứng $\\ce{N2(g) + 3H2(g) -> 2NH3(g)}$ (theo đơn vị $\\text{kJ}$)? *(Ghi rõ dấu âm nếu phản ứng tỏa nhiệt)*",
    shortAnswerValue: -93,
    shortAnswerTolerance: 0.5,
    shortAnswerUnit: "kJ",
    explanation:
      "Tổng năng lượng liên kết chất đầu: $\\sum E_b(\\text{đầu}) = 945 + 3 \\times 436 = 2253\\text{ kJ}$. Trong $2\\text{ mol}$ $\\ce{NH3}$ có $2 \\times 3 = 6$ liên kết $\\ce{N-H}$: $\\sum E_b(\\text{sản phẩm}) = 6 \\times 391 = 2346\\text{ kJ}$. Vậy $\\Delta_r H^\\circ_{298} = 2253 - 2346 = -93\\text{ kJ}$.",
    conservationMethod: "Tính ΔrH°298 theo năng lượng liên kết: ΣEb(chất đầu) - ΣEb(sản phẩm).",
    commonMisconception: "Đếm thiếu số liên kết N-H (nhân 3 thay vì nhân 6 cho 2 phân tử NH3).",
  },
  {
    orderIndex: 25,
    topicCode: "CHEM10-CH4-KINETICS",
    cognitiveLevel: "THONG_HIEU",
    stem: "**Câu 3 (Phần III - Trả lời ngắn):** Cho phản ứng đơn giản xảy ra trong bình kín: $\\ce{2NO(g) + O2(g) -> 2NO2(g)}$ có biểu thức tốc độ $v = k \\cdot C_{\\ce{NO}}^2 \\cdot C_{\\ce{O2}}$. Nếu giữ nguyên nồng độ $\\ce{O2}$ và tăng nồng độ khí $\\ce{NO}$ lên $3$ lần ở nhiệt độ không đổi thì tốc độ phản ứng tăng lên bao nhiêu lần?",
    shortAnswerValue: 9,
    shortAnswerTolerance: 0.1,
    shortAnswerUnit: "lần",
    explanation:
      "Ta có $v' = k \\cdot (3 C_{\\ce{NO}})^2 \\cdot C_{\\ce{O2}} = 9 \\cdot k \\cdot C_{\\ce{NO}}^2 \\cdot C_{\\ce{O2}} = 9v$. Vậy tốc độ phản ứng tăng lên $9$ lần.",
    conservationMethod: "Định luật tác dụng khối lượng cho phản ứng đơn giản.",
    commonMisconception: "Nhân tuyến tính thành 3 lần mà quên số mũ bậc 2 của nồng độ NO.",
  },
  {
    orderIndex: 26,
    topicCode: "CHEM11-CH1-EQUIL",
    cognitiveLevel: "VAN_DUNG",
    stem: "**Câu 4 (Phần III - Trả lời ngắn):** Xét phản ứng thuận nghịch ở $700\\text{ K}$: $\\ce{H2(g) + I2(g) <=> 2HI(g)}$. Tại trạng thái cân bằng trong bình dung tích $1\\text{ L}$, nồng độ các chất đo được là $[\\ce{H2}] = 0,2\\text{ M}$, $[\\ce{I2}] = 0,2\\text{ M}$ và $[\\ce{HI}] = 1,4\\text{ M}$. Tính giá trị hằng số cân bằng $K_c$ của phản ứng ở nhiệt độ trên?",
    shortAnswerValue: 49,
    shortAnswerTolerance: 0.2,
    shortAnswerUnit: "",
    explanation:
      "Biểu thức hằng số cân bằng: $K_c = \\frac{[\\ce{HI}]^2}{[\\ce{H2}][\\ce{I2}]} = \\frac{(1,4)^2}{0,2 \\times 0,2} = \\frac{1,96}{0,04} = 49$.",
    conservationMethod: "Thay trực tiếp nồng độ cân bằng vào biểu thức Kc.",
    commonMisconception: "Quên bình phương nồng độ [HI] = 1,4 dẫn đến kết quả sai 35.",
  },
  {
    orderIndex: 27,
    topicCode: "CHEM11-CH2-NITRO",
    cognitiveLevel: "VAN_DUNG",
    stem: "**Câu 5 (Phần III - Trả lời ngắn):** Trong công nghiệp sản xuất phân bón, người ta đốt cháy hoàn toàn $24\\text{ kg}$ quặng pyrite sắt chứa $80\\%$ khối lượng $\\ce{FeS2}$ ($M = 120$, tạp chất không chứa sulfur) rồi chuyển hóa toàn bộ lượng $\\ce{SO2}$ thu được thành $\\ce{H2SO4}$ ($M = 98$) với hiệu suất cả quá trình đạt $75\\%$. Tính khối lượng dung dịch $\\ce{H2SO4}$ $98\\%$ thu được (theo đơn vị $\\text{kg}$)?",
    shortAnswerValue: 24,
    shortAnswerTolerance: 0.1,
    shortAnswerUnit: "kg",
    explanation:
      "Khối lượng $\\ce{FeS2}$ nguyên chất $= 24 \\times 80\\% = 19,2\\text{ kg} \\Rightarrow n_{\\ce{FeS2}} = \\frac{19,2}{120} = 0,16\\text{ kmol}$. Bảo toàn nguyên tố Sulfur ($\\ce{FeS2 -> 2SO2 -> 2H2SO4}$) kết hợp hiệu suất $75\\%$: $n_{\\ce{H2SO4}} = 2 \\times 0,16 \\times 75\\% = 0,24\\text{ kmol} \\Rightarrow m_{\\ce{H2SO4}} = 0,24 \\times 98 = 23,52\\text{ kg}$. Khối lượng dung dịch $\\ce{H2SO4}$ $98\\%$: $m_{\\text{dd}} = \\frac{23,52}{0,98} = 24\\text{ kg}$.",
    conservationMethod: "Bảo toàn nguyên tố Sulfur (1 FeS2 -> 2 H2SO4) kết hợp hiệu suất và nồng độ C%.",
    commonMisconception: "Quên nhân hệ số 2 cho 2 nguyên tử S trong FeS2 hoặc quên chia cho nồng độ 98%.",
  },
  {
    orderIndex: 28,
    topicCode: "CHEM11-CH6-CARBONYL",
    cognitiveLevel: "VAN_DUNG",
    stem: "**Câu 6 (Phần III - Trả lời ngắn):** Để trung hòa hoàn toàn $15,0\\text{ gam}$ dung dịch **Ethanoic acid** ($\\ce{CH3COOH}$, $M = 60$) cần dùng vừa đủ $25,0\\text{ mL}$ dung dịch $\\ce{NaOH}$ $1,0\\text{ M}$. Tính nồng độ phần trăm ($C\\%$) của dung dịch Ethanoic acid ban đầu?",
    shortAnswerValue: 10,
    shortAnswerTolerance: 0.1,
    shortAnswerUnit: "%",
    explanation:
      "Phương trình trung hòa: $\\ce{CH3COOH + NaOH -> CH3COONa + H2O}$. Số mol $\\ce{NaOH} = 0,025 \\times 1,0 = 0,025\\text{ mol} \\Rightarrow n_{\\ce{CH3COOH}} = 0,025\\text{ mol} \\Rightarrow m_{\\ce{CH3COOH}} = 0,025 \\times 60 = 1,5\\text{ gam}$. Vậy $C\\% = \\frac{1,5}{15,0} \\times 100\\% = 10\\%$.",
    conservationMethod: "Bảo toàn mol phản ứng chuẩn độ carboxylic acid đơn chức bằng NaOH.",
    commonMisconception: "Quên đổi 25,0 mL sang 0,025 L khi tính số mol NaOH.",
  },
] as const;

export async function seedExam3Grade1011(
  prisma: PrismaClient,
  teacherUserId: string | null,
  options: { preserveExisting?: boolean; topicByCode?: Record<string, Topic> } = {}
): Promise<{ exam: Exam; created: boolean }> {
  const { preserveExisting = true, topicByCode } = options;

  const existing = await prisma.exam.findUnique({ where: { code: EXAM3_META.code } });
  if (existing && preserveExisting) {
    return { exam: existing, created: false };
  }
  if (existing) {
    await prisma.question.deleteMany({ where: { examId: existing.id } });
    await prisma.exam.delete({ where: { id: existing.id } });
  }

  const topicIdByCode = topicByCode
    ? Object.fromEntries(Object.entries(topicByCode).map(([code, t]) => [code, t.id]))
    : Object.fromEntries(
        (await prisma.topic.findMany({ select: { id: true, code: true } })).map((t) => [t.code, t.id])
      );

  console.log("📝 Khởi tạo Đề thi số 03 (THPT2025-HOA-003 — Tổng ôn Lớp 10 & 11, CTST)...");

  const exam = await prisma.exam.create({
    data: {
      code: EXAM3_META.code,
      title: EXAM3_META.title,
      description: EXAM3_META.description,
      grade: EXAM3_META.grade,
      textbookSeries: EXAM3_META.textbookSeries,
      durationMinutes: EXAM3_META.durationMinutes,
      totalScore: EXAM3_META.totalScore,
      isPublished: true,
      isAiGenerated: false,
      createdById: teacherUserId,
    },
  });

  for (const q of EXAM3_PART1_QUESTIONS) {
    const topicId = topicIdByCode[q.topicCode];
    if (!topicId) {
      throw new Error(`Thiếu topicId cho "${q.topicCode}" ở Đề 03 câu ${q.orderIndex}.`);
    }
    await prisma.question.create({
      data: {
        examId: exam.id,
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

  for (const q of EXAM3_PART2_QUESTIONS) {
    const topicId = topicIdByCode[q.topicCode];
    if (!topicId) {
      throw new Error(`Thiếu topicId cho "${q.topicCode}" ở Đề 03 câu ${q.orderIndex}.`);
    }
    await prisma.question.create({
      data: {
        examId: exam.id,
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

  for (const q of EXAM3_PART3_QUESTIONS) {
    const topicId = topicIdByCode[q.topicCode];
    if (!topicId) {
      throw new Error(`Thiếu topicId cho "${q.topicCode}" ở Đề 03 câu ${q.orderIndex}.`);
    }
    await prisma.question.create({
      data: {
        examId: exam.id,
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

  console.log("✅ Đã hoàn tất khởi tạo Đề thi số 03 (THPT2025-HOA-003) với 28 câu chuẩn!");
  return { exam, created: true };
}
