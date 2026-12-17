import { Exam, PrismaClient, QuestionType, TextbookSeries, Topic } from "@prisma/client";
import type {
  ExamPart1QuestionSeed,
  ExamPart2QuestionSeed,
  ExamPart3QuestionSeed,
} from "./seed-exam2";

export const EXAM4_META = {
  code: "THPT2025-HOA-004",
  title: "Đề Thi Thử Tốt Nghiệp THPT 2025 — Môn Hóa Học (Tổng Hợp Nâng Cao 13 Chuyên Đề - Số 04)",
  description:
    "Cấu trúc chuẩn Bộ GD&ĐT 2025 gồm 28 câu (50 phút, thang 10.0đ): Phần I (18 câu trắc nghiệm - 4.5đ), Phần II (4 câu Đúng/Sai lũy tiến - 4.0đ), Phần III (6 câu trả lời ngắn - 1.5đ). Phủ trọn 13/13 chuyên đề Hóa THPT (KNTT) theo danh pháp IUPAC.",
  grade: 12,
  textbookSeries: TextbookSeries.KNTT,
  durationMinutes: 50,
  totalScore: 10.0,
} as const;

export const EXAM4_PART1_QUESTIONS: readonly ExamPart1QuestionSeed[] = [
  {
    orderIndex: 1,
    topicCode: "CHEM10-CH1-ATOM",
    cognitiveLevel: "NHAN_BIET",
    stem: "Nguyên tử **Aluminium** ($\\ce{Al}$, $Z = 13$) có cấu hình electron ở trạng thái cơ bản là:",
    options: {
      A: "$1s^2 2s^2 2p^6 3s^2$",
      B: "$1s^2 2s^2 2p^6 3s^2 3p^1$",
      C: "$1s^2 2s^2 2p^6 3s^2 3p^3$",
      D: "$1s^2 2s^2 2p^6 3s^1 3p^2$",
    },
    correctOption: "B",
    explanation: "Aluminium có $Z = 13$ nên có $13$ electron phân bố theo mức năng lượng: $1s^2 2s^2 2p^6 3s^2 3p^1$ (chu kì 3, nhóm IIIA).",
    conservationMethod: "Nguyên lí vững bền và quy tắc phân bố electron vào phân lớp.",
    commonMisconception: "Nhầm cấu hình Al (Z=13) với Mg (Z=12) hoặc P (Z=15).",
  },
  {
    orderIndex: 2,
    topicCode: "CHEM10-CH2-BOND",
    cognitiveLevel: "THONG_HIEU",
    stem: "Trong số các hợp chất hữu cơ sau đây, chất nào có **nhiệt độ sôi cao nhất** ở áp suất $1\\text{ bar}$ nhờ tạo liên kết hydrogen liên phân tử bền vững nhất?",
    options: {
      A: "Ethanoic acid ($\\ce{CH3COOH}$, $M = 60$)",
      B: "Ethanol ($\\ce{C2H5OH}$, $M = 46$)",
      C: "Methyl methanoate ($\\ce{HCOOCH3}$, $M = 60$)",
      D: "Ethanal ($\\ce{CH3CHO}$, $M = 44$)",
    },
    correctOption: "A",
    explanation: "Nhờ nhóm $-\\ce{COOH}$ phân cực mạnh tạo liên kết hydrogen dạng vòng đôi (dimer) rất bền, **Ethanoic acid** có nhiệt độ sôi $118^\\circ\\text{C}$, cao hơn hẳn Ethanol ($78,4^\\circ\\text{C}$), Methyl methanoate ($32^\\circ\\text{C}$) và Ethanal ($20,2^\\circ\\text{C}$).",
    conservationMethod: "So sánh độ bền liên kết hydrogen: Carboxylic acid > Alcohol > Ester / Aldehyde.",
    commonMisconception: "Nghĩ rằng Ester HCOOCH3 đồng phân với CH3COOH nên có nhiệt độ sôi tương đương.",
  },
  {
    orderIndex: 3,
    topicCode: "CHEM10-CH1-THERMO",
    cognitiveLevel: "NHAN_BIET",
    stem: "Phản ứng nào sau đây là **phản ứng thu nhiệt** ($\\Delta_r H^\\circ_{298} > 0$)?",
    options: {
      A: "Đốt cháy khí methane $\\ce{CH4}$ trong không khí",
      B: "Phản ứng trung hòa giữa dung dịch $\\ce{HCl}$ và dung dịch $\\ce{NaOH}$",
      C: "Phản ứng nhiệt phân đá vôi: $\\ce{CaCO3(s) ->[t^\\circ] CaO(s) + CO2(g)}$",
      D: "Phản ứng nhiệt nhôm giữa bột $\\ce{Al}$ và $\\ce{Fe2O3}$",
    },
    correctOption: "C",
    explanation: "Nhiệt phân đá vôi ($\\Delta_r H^\\circ_{298} = +178,2\\text{ kJ}$) hấp thụ nhiệt liên tục từ môi trường nên là phản ứng **thu nhiệt**. Các phản ứng đốt cháy, trung hòa và nhiệt nhôm đều tỏa nhiệt mạnh.",
    conservationMethod: "Phân loại phản ứng tỏa nhiệt và thu nhiệt trong thực tiễn.",
    commonMisconception: "Nhầm phản ứng nhiệt nhôm là thu nhiệt vì cần đốt dây Mg mồi ban đầu.",
  },
  {
    orderIndex: 4,
    topicCode: "CHEM10-CH4-KINETICS",
    cognitiveLevel: "NHAN_BIET",
    stem: "Cho một lá **Zinc** ($\\ce{Zn}$) vào cốc chứa dung dịch $\\ce{HCl}$ $1,0\\text{ M}$ ở nhiệt độ phòng. Yếu tố nào sau đây **không làm tăng** tốc độ thoát khí $\\ce{H2}$?",
    options: {
      A: "Nghiền nhỏ lá $\\ce{Zn}$ thành dạng bột mịn",
      B: "Thay dung dịch $\\ce{HCl}$ $1,0\\text{ M}$ bằng dung dịch $\\ce{HCl}$ $2,0\\text{ M}$",
      C: "Đun nóng nhẹ hỗn hợp phản ứng",
      D: "Thêm thêm nước cất vào cốc phản ứng để pha loãng dung dịch",
    },
    correctOption: "D",
    explanation: "Thêm nước cất làm **giảm nồng độ** dung dịch $\\ce{HCl}$, dẫn đến giảm tần suất va chạm hiệu quả và **làm giảm** tốc độ phản ứng.",
    conservationMethod: "5 yếu tố ảnh hưởng đến tốc độ phản ứng hóa học.",
    commonMisconception: "Nghĩ rằng tăng thể tích dung dịch bằng nước cất sẽ làm tăng tốc độ phản ứng.",
  },
  {
    orderIndex: 5,
    topicCode: "CHEM11-CH1-EQUIL",
    cognitiveLevel: "THONG_HIEU",
    stem: "Dung dịch muối nào sau đây có môi trường kiềm ($\\text{pH} > 7$) ở $25^\\circ\\text{C}$ do quá trình thủy phân anion tạo ion $\\ce{OH-}$?",
    options: {
      A: "$\\ce{NaCl}$",
      B: "$\\ce{Na2CO3}$",
      C: "$\\ce{NH4Cl}$",
      D: "$\\ce{KNO3}$",
    },
    correctOption: "B",
    explanation: "Trong dung dịch $\\ce{Na2CO3}$, ion $\\ce{CO3^{2-}}$ (base liên hợp của acid yếu) thủy phân nhận proton của nước: $\\ce{CO3^{2-} + H2O <=> HCO3- + OH-}$, tạo môi trường kiềm ($\\text{pH} > 7$).",
    conservationMethod: "Thủy phân ion theo thuyết acid - base Bronsted - Lowry.",
    commonMisconception: "Nghĩ rằng mọi muối trung hòa không chứa H hay OH đều có pH = 7.",
  },
  {
    orderIndex: 6,
    topicCode: "CHEM11-CH2-NITRO",
    cognitiveLevel: "THONG_HIEU",
    stem: "Sục khí **Sulfur dioxide** ($\\ce{SO2}$) vào dung dịch thuốc tím ($\\ce{KMnO4}$) thấy dung dịch mất màu tím. Trong phản ứng này, $\\ce{SO2}$ thể hiện tính chất gì?",
    options: {
      A: "Tính khử",
      B: "Tính oxi hóa",
      C: "Tính base",
      D: "Tính háo nước",
    },
    correctOption: "A",
    explanation: "Phương trình: $\\ce{5SO2 + 2KMnO4 + 2H2O -> K2SO4 + 2MnSO4 + 2H2SO4}$. Số oxi hóa của Sulfur tăng từ $+4$ lên $+6$ nên $\\ce{SO2}$ đóng vai trò **chất khử**.",
    conservationMethod: "Xác định vai trò chất khử/chất oxi hóa qua biến đổi số oxi hóa.",
    commonMisconception: "Nhầm SO2 là chất oxi hóa khi tác dụng với KMnO4.",
  },
  {
    orderIndex: 7,
    topicCode: "CHEM11-CH6-CARBONYL",
    cognitiveLevel: "THONG_HIEU",
    stem: "Cặp hợp chất carbonyl nào sau đây **đều** tham gia phản ứng với $\\ce{I2}$ trong dung dịch $\\ce{NaOH}$ tạo kết tủa màu vàng **Iodoform** ($\\ce{CHI3}$)?",
    options: {
      A: "$\\ce{HCHO}$ và $\\ce{CH3CHO}$",
      B: "$\\ce{HCHO}$ và $\\ce{CH3COCH3}$",
      C: "$\\ce{CH3CHO}$ và $\\ce{CH3COCH3}$",
      D: "$\\ce{CH3CH2CHO}$ và $\\ce{C2H5COC2H5}$",
    },
    correctOption: "C",
    explanation: "Cả **Ethanal ($\\ce{CH3CHO}$)** và **Propanone ($\\ce{CH3COCH3}$)** đều chứa nhóm cấu trúc $\\ce{CH3-C(=O)-}$ nên đều tham gia phản ứng tạo kết tủa vàng $\\ce{CHI3}$.",
    conservationMethod: "Điều kiện cấu trúc phản ứng Iodoform: có nhóm CH3-CO-.",
    commonMisconception: "Loại trừ CH3CHO vì nghĩ chỉ có ketone mới có phản ứng iodoform.",
  },
  {
    orderIndex: 8,
    topicCode: "CHEM12-CH1-ESTER",
    cognitiveLevel: "NHAN_BIET",
    stem: "Công thức cấu tạo thu gọn của **Triolein** (một chất béo không no tồn tại ở trạng thái lỏng trong dầu thực vật) là:",
    options: {
      A: "$\\ce{(C17H33COO)3C3H5}$",
      B: "$\\ce{(C17H35COO)3C3H5}$",
      C: "$\\ce{(C15H31COO)3C3H5}$",
      D: "$\\ce{(C17H31COO)3C3H5}$",
    },
    correctOption: "A",
    explanation: "Oleic acid là $\\ce{C17H33COOH}$ (có $1$ nối đôi $\\ce{C=C}$) nên **Triolein** có công thức $\\ce{(C17H33COO)3C3H5}$. $\\ce{(C17H35COO)3C3H5}$ là Tristearin; $\\ce{(C15H31COO)3C3H5}$ là Tripalmitin.",
    conservationMethod: "Ghi nhớ công thức 4 acid béo trọng tâm: Palmitic (C15H31), Stearic (C17H35), Oleic (C17H33), Linoleic (C17H31).",
    commonMisconception: "Nhầm số nguyên tử H của gốc oleate (33) với stearate (35) hoặc linoleate (31).",
  },
  {
    orderIndex: 9,
    topicCode: "CHEM12-CH2-CARB",
    cognitiveLevel: "NHAN_BIET",
    stem: "Phân tử **Cellulose** có cấu tạo mạch không phân nhánh, gồm nhiều đơn vị nào sau đây liên kết với nhau qua liên kết $\\beta$-1,4-glycoside?",
    options: {
      A: "$\\alpha$-glucose",
      B: "$\\beta$-glucose",
      C: "$\\beta$-fructose",
      D: "$\\alpha$-fructose",
    },
    correctOption: "B",
    explanation: "**Cellulose** được tạo từ các đơn vị **$\\beta$-glucose** qua liên kết $\\beta$-1,4-glycoside (khác với tinh bột được tạo từ các đơn vị $\\alpha$-glucose).",
    conservationMethod: "So sánh cấu trúc phân tử Tinh bột (α-glucose) và Cellulose (β-glucose).",
    commonMisconception: "Nhầm đơn vị cấu tạo của Cellulose là α-glucose giống tinh bột.",
  },
  {
    orderIndex: 10,
    topicCode: "CHEM12-CH3-AMINE",
    cognitiveLevel: "NHAN_BIET",
    stem: "Chất lỏng $X$ ít tan trong nước, không làm đổi màu giấy quỳ tím, nhưng phản ứng rất nhanh với nước bromine tạo kết tủa trắng. Chất $X$ là:",
    options: {
      A: "Methanamine ($\\ce{CH3NH2}$)",
      B: "Ethanamine ($\\ce{C2H5NH2}$)",
      C: "Dimethylamine ($\\ce{(CH3)2NH}$)",
      D: "Aniline ($\\ce{C6H5NH2}$)",
    },
    correctOption: "D",
    explanation: "**Aniline ($\\ce{C6H5NH2}$)** là chất lỏng không màu, ít tan trong nước, tính base rất yếu không đổi màu quỳ tím, và phản ứng với nước $\\ce{Br2}$ tạo kết tủa trắng 2,4,6-tribromoaniline.",
    conservationMethod: "Tính chất vật lí và phản ứng thế vòng thơm đặc trưng của Aniline.",
    commonMisconception: "Nghĩ rằng các alkylamine mạch ngắn là chất lỏng và tạo kết tủa trắng với Br2.",
  },
  {
    orderIndex: 11,
    topicCode: "CHEM12-CH4-POLY",
    cognitiveLevel: "NHAN_BIET",
    stem: "Polymer trong suốt, cứng và bền dùng để chế tạo **thủy tinh hữu cơ (Plexiglas)** được tổng hợp bằng phản ứng trùng hợp methyl methacrylate là:",
    options: {
      A: "Poly(vinyl chloride) (PVC)",
      B: "Poly(methyl methacrylate) (PMMA)",
      C: "Polystyrene (PS)",
      D: "Polypropylene (PP)",
    },
    correctOption: "B",
    explanation: "Trùng hợp $\\ce{CH2=C(CH3)-COOCH3}$ (methyl methacrylate) thu được **Poly(methyl methacrylate) (PMMA)** hay thủy tinh hữu cơ.",
    conservationMethod: "Ứng dụng thực tiễn của các chất dẻo polymer phổ biến.",
    commonMisconception: "Nhầm thủy tinh hữu cơ PMMA với nhựa PS (polystyrene).",
  },
  {
    orderIndex: 12,
    topicCode: "CHEM12-CH5-ELEC",
    cognitiveLevel: "THONG_HIEU",
    stem: "Trong cấu tạo của một **pin điện hóa Galvani** $\\ce{Zn - Cu}$, vai trò chính của **cầu muối** (ống chữ U chứa dung dịch $\\ce{KCl}$ hoặc $\\ce{KNO3}$ bão hòa) là:",
    options: {
      A: "Khép kín mạch điện và trung hòa điện tích hai dung dịch bán pin bằng sự di chuyển của các ion",
      B: "Dẫn trực tiếp dòng electron từ cực dương sang cực âm trong dung dịch",
      C: "Tăng thế điện cực chuẩn của thanh Zinc",
      D: "Ngăn hoàn toàn không cho dòng điện chạy qua mạch ngoài",
    },
    correctOption: "A",
    explanation: "Cầu muối giúp **khép kín mạch điện** và duy trì trung hòa điện tích ở hai cốc dung dịch nhờ dòng cation ($\\ce{K+}$) đi về cathode và anion ($\\ce{Cl-}$) đi về anode. Electron chỉ đi ở dây dẫn mạch ngoài!",
    conservationMethod: "Cơ chế chuyển tải ion trong cầu muối của pin điện hóa.",
    commonMisconception: "Nghĩ rằng electron chạy qua cầu muối.",
  },
  {
    orderIndex: 13,
    topicCode: "CHEM12-CH6-METAL",
    cognitiveLevel: "THONG_HIEU",
    stem: "Để làm mềm một mẫu **nước có tính cứng toàn phần** (chứa các ion $\\ce{Ca^{2+}}$, $\\ce{Mg^{2+}}$, $\\ce{HCO3-}$, $\\ce{Cl-}$, $\\ce{SO4^{2-}}$), hóa chất nào sau đây có thể kết tủa được cả độ cứng tạm thời lẫn vĩnh cửu?",
    options: {
      A: "Dung dịch $\\ce{HCl}$",
      B: "Dung dịch $\\ce{NaCl}$",
      C: "Dung dịch $\\ce{Na2CO3}$",
      D: "Chỉ cần đun sôi mẫu nước",
    },
    correctOption: "C",
    explanation: "**Sodium carbonate ($\\ce{Na2CO3}$)** cung cấp ion $\\ce{CO3^{2-}}$ kết tủa hoàn toàn $\\ce{Ca^{2+}}$ và $\\ce{Mg^{2+}}$ thành $\\ce{CaCO3 v}$ và $\\ce{MgCO3 v}$, làm mềm được cả nước cứng tạm thời, vĩnh cửu và toàn phần.",
    conservationMethod: "Nguyên tắc làm mềm nước cứng: giảm nồng độ Ca2+ và Mg2+ bằng kết tủa hoặc trao đổi ion.",
    commonMisconception: "Nghĩ rằng đun sôi xử lý được cả nước cứng toàn phần (đun sôi chỉ xử lý được nước cứng tạm thời).",
  },
  {
    orderIndex: 14,
    topicCode: "CHEM12-CH6-METAL",
    cognitiveLevel: "THONG_HIEU",
    stem: "Khi nhỏ từ từ đến dư dung dịch $\\ce{NH3}$ vào ống nghiệm chứa dung dịch $\\ce{CuSO4}$, lúc đầu xuất hiện kết tủa xanh nhạt, sau đó kết tủa tan tạo dung dịch phức chất $\\ce{[Cu(NH3)4(H2O)2]^{2+}}$ có màu gì đặc trưng?",
    options: {
      A: "Màu nâu đỏ",
      B: "Màu xanh lam thẫm",
      C: "Màu vàng chanh",
      D: "Không màu",
    },
    correctOption: "B",
    explanation: "Ban đầu tạo kết tủa $\\ce{Cu(OH)2}$ xanh nhạt; khi $\\ce{NH3}$ dư, phối tử $\\ce{NH3}$ thay thế tạo phức chất $\\ce{[Cu(NH3)4(H2O)2]^{2+}}$ có **màu xanh lam thẫm** đặc trưng.",
    conservationMethod: "Phản ứng thay thế phối tử của phức chất kim loại chuyển tiếp dãy thứ nhất.",
    commonMisconception: "Nhầm màu xanh lam thẫm của phức đồng-ammonia với màu tím biuret.",
  },
  {
    orderIndex: 15,
    topicCode: "CHEM12-CH1-ESTER",
    cognitiveLevel: "VAN_DUNG",
    stem: "Xà phòng hóa hoàn toàn $14,8\\text{ gam}$ **Methyl ethanoate** ($\\ce{CH3COOCH3}$, $M = 74$) bằng dung dịch $\\ce{NaOH}$ vừa đủ đun nóng. Khối lượng muối **Sodium ethanoate** ($\\ce{CH3COONa}$, $M = 82$) thu được sau khi cô cạn là:",
    options: {
      A: "$16,4\\text{ gam}$",
      B: "$14,8\\text{ gam}$",
      C: "$8,2\\text{ gam}$",
      D: "$13,6\\text{ gam}$",
    },
    correctOption: "A",
    explanation: "Số mol $\\ce{CH3COOCH3} = \\frac{14,8}{74} = 0,20\\text{ mol}$. Bảo toàn gốc ethanoate: $n_{\\ce{CH3COONa}} = 0,20\\text{ mol} \\Rightarrow m_{\\text{muối}} = 0,20 \\times 82 = 16,4\\text{ gam}$.",
    conservationMethod: "Bảo toàn mol gốc acid RCOO- trong phản ứng xà phòng hóa.",
    commonMisconception: "Nhầm công thức methyl ethanoate thành ethyl methanoate (muối HCOONa, M = 68 -> 13,6 gam).",
  },
  {
    orderIndex: 16,
    topicCode: "CHEM12-CH2-CARB",
    cognitiveLevel: "VAN_DUNG",
    stem: "Lên men $90\\text{ gam}$ **Glucose** ($\\ce{C6H12O6}$, $M = 180$) tạo **Ethanol** ($\\ce{C2H5OH}$, $M = 46$) với hiệu suất đạt $80\\%$. Khối lượng Ethanol thu được là:",
    options: {
      A: "$46,0\\text{ gam}$",
      B: "$18,4\\text{ gam}$",
      C: "$36,8\\text{ gam}$",
      D: "$57,5\\text{ gam}$",
    },
    correctOption: "C",
    explanation: "Phương trình: $\\ce{C6H12O6 ->[enzyme] 2C2H5OH + 2CO2 ^}$. Số mol Glucose $= \\frac{90}{180} = 0,50\\text{ mol}$. Với hiệu suất $80\\%$: $n_{\\ce{C2H5OH}} = 2 \\times 0,50 \\times 0,80 = 0,80\\text{ mol} \\Rightarrow m = 0,80 \\times 46 = 36,8\\text{ gam}$.",
    conservationMethod: "Bảo toàn số mol theo hệ số phản ứng lên men rượu kết hợp hiệu suất.",
    commonMisconception: "Quên nhân hệ số 2 trước C2H5OH hoặc chia ngược hiệu suất.",
  },
  {
    orderIndex: 17,
    topicCode: "CHEM12-CH5-ELEC",
    cognitiveLevel: "VAN_DUNG",
    stem: "Cho thế điện cực chuẩn của các cặp oxi hóa - khử: $E^\\circ_{\\ce{Fe^{2+}/Fe}} = -0,440\\text{ V}$ và $E^\\circ_{\\ce{Ag+/Ag}} = +0,799\\text{ V}$. Sức điện động chuẩn của pin Galvani $\\ce{Fe - Ag}$ là:",
    options: {
      A: "$1,239\\text{ V}$",
      B: "$0,359\\text{ V}$",
      C: "$-1,239\\text{ V}$",
      D: "$1,158\\text{ V}$",
    },
    correctOption: "A",
    explanation: "Vì $E^\\circ_{\\ce{Fe^{2+}/Fe}} < E^\\circ_{\\ce{Ag+/Ag}}$ nên Fe là anode ($-$), Ag là cathode ($+$). Sức điện động chuẩn: $E^\\circ_{\\text{pin}} = E^\\circ_{\\text{cathode}} - E^\\circ_{\\text{anode}} = +0,799 - (-0,440) = 1,239\\text{ V}$.",
    conservationMethod: "Công thức sức điện động chuẩn E°pin = E°cathode - E°anode.",
    commonMisconception: "Nhân đôi E°(Ag+/Ag) khi cân bằng 2 electron (lưu ý: thế điện cực chuẩn là đại lượng cường độ, KHÔNG nhân theo hệ số cân bằng!).",
  },
  {
    orderIndex: 18,
    topicCode: "CHEM12-CH6-METAL",
    cognitiveLevel: "VAN_DUNG",
    stem: "Khử hoàn toàn $16,0\\text{ gam}$ bột **Iron(III) oxide** ($\\ce{Fe2O3}$, $M = 160$) bằng luồng khí $\\ce{CO}$ dư ở nhiệt độ cao. Khối lượng kim loại **Iron** ($\\ce{Fe}$, $M = 56$) thu được là:",
    options: {
      A: "$5,6\\text{ gam}$",
      B: "$11,2\\text{ gam}$",
      C: "$8,4\\text{ gam}$",
      D: "$16,8\\text{ gam}$",
    },
    correctOption: "B",
    explanation: "Số mol $\\ce{Fe2O3} = \\frac{16,0}{160} = 0,10\\text{ mol}$. Bảo toàn nguyên tố Iron: $n_{\\ce{Fe}} = 2 \\times n_{\\ce{Fe2O3}} = 0,20\\text{ mol} \\Rightarrow m_{\\ce{Fe}} = 0,20 \\times 56 = 11,2\\text{ gam}$.",
    conservationMethod: "Bảo toàn nguyên tố Iron (Fe) trong phương pháp nhiệt luyện.",
    commonMisconception: "Quên nhân hệ số 2 vì trong Fe2O3 có 2 nguyên tử Fe.",
  },
] as const;

export const EXAM4_PART2_QUESTIONS: readonly ExamPart2QuestionSeed[] = [
  {
    orderIndex: 19,
    topicCode: "CHEM12-CH1-ESTER",
    cognitiveLevel: "THONG_HIEU",
    stem: "**Câu 1 (Phần II - Đúng/Sai):** Trong công nghiệp thực phẩm và hóa mỹ phẩm, chất béo **Triolein** ($\\ce{(C17H33COO)3C3H5}$) từ dầu thực vật được dùng để sản xuất bơ thực vật (margarine) và xà phòng.",
    statements: [
      {
        key: "a",
        text: "Phân tử Triolein chứa 3 liên kết đôi $\\ce{C=C}$ trong 3 gốc acid béo không no nên ở điều kiện thường tồn tại ở trạng thái lỏng.",
        isTrue: true,
        trapExplanation: "Mệnh đề ĐÚNG: Mỗi gốc oleate C17H33COO- chứa 1 liên kết đôi C=C nên Triolein là chất béo không no dạng lỏng.",
      },
      {
        key: "b",
        text: "Hydrogen hóa hoàn toàn Triolein (xúc tác $\\ce{Ni}, t^\\circ, p$) thu được chất béo no dạng rắn là **Tristearin** ($\\ce{(C17H35COO)3C3H5}$).",
        isTrue: true,
        trapExplanation: "Mệnh đề ĐÚNG: (C17H33COO)3C3H5 + 3H2 ->[Ni, t°] (C17H35COO)3C3H5.",
      },
      {
        key: "c",
        text: "Khi đun nóng Triolein với dung dịch $\\ce{NaOH}$ dư, sản phẩm thu được gồm muối sodium oleate và **ethylene glycol**.",
        isTrue: false,
        trapExplanation: "BẪY SAI: Thủy phân mọi chất béo (triglyceride) luôn sinh ra alcohol 3 chức là GLYCEROL C3H5(OH)3, không phải ethylene glycol!",
      },
      {
        key: "d",
        text: "Phân tử xà phòng có cấu tạo gồm đầu ưa nước ($-\\ce{COO-}$) và đuôi kị nước (mạch hydrocarbon dài) giúp phân tán vết dầu mỡ vào nước.",
        isTrue: true,
        trapExplanation: "Mệnh đề ĐÚNG: Cơ chế giặt rửa của xà phòng dựa trên cấu trúc lưỡng cực ưa nước - kị nước.",
      },
    ],
    explanation:
      "Triolein là triglyceride không no lỏng, cộng $\\ce{H2}$ thành tristearin rắn và xà phòng hóa tạo muối sodium oleate cùng **glycerol**.",
    conservationMethod: "Cấu tạo chất béo (triglyceride) và cơ chế giặt rửa của xà phòng.",
    commonMisconception: "Nhầm glycerol với ethylene glycol trong phản ứng xà phòng hóa.",
  },
  {
    orderIndex: 20,
    topicCode: "CHEM12-CH3-AMINE",
    cognitiveLevel: "VAN_DUNG",
    stem: "**Câu 2 (Phần II - Đúng/Sai):** Xét hai hợp chất chứa liên kết peptide là tripeptide mạch hở **$\\ce{Gly-Ala-Val}$** và dung dịch lòng trắng trứng (chứa protein albumin).",
    statements: [
      {
        key: "a",
        text: "Phân tử $\\ce{Gly-Ala-Val}$ chứa $2$ liên kết peptide ($-\\ce{CO-NH}-$) với amino acid đầu N là Glycine và amino acid đầu C là Valine.",
        isTrue: true,
        trapExplanation: "Mệnh đề ĐÚNG: Một k-peptide mạch hở có (k - 1) liên kết peptide; tripeptide có 2 liên kết peptide.",
      },
      {
        key: "b",
        text: "Cả dung dịch $\\ce{Gly-Ala-Val}$ và dung dịch lòng trắng trứng đều tác dụng với $\\ce{Cu(OH)2}$ trong môi trường kiềm tạo phức chất **màu tím đặc trưng**.",
        isTrue: true,
        trapExplanation: "Mệnh đề ĐÚNG: Tripeptide trở lên và protein đều có ít nhất 2 liên kết peptide nên cho phản ứng màu biuret.",
      },
      {
        key: "c",
        text: "Khi đun nóng hoặc nhỏ vài giọt dung dịch $\\ce{HNO3}$ đặc vào dung dịch lòng trắng trứng, protein bị đông tụ (và xuất hiện màu vàng với $\\ce{HNO3}$ đặc).",
        isTrue: true,
        trapExplanation: "Mệnh đề ĐÚNG: Nhiệt độ cao và acid mạnh làm biến tính, đông tụ protein; HNO3 đặc tạo hợp chất màu vàng với vòng thơm của protein.",
      },
      {
        key: "d",
        text: "Thủy phân hoàn toàn $1\\text{ mol}$ $\\ce{Gly-Ala-Val}$ trong dung dịch $\\ce{NaOH}$ dư cần tối đa $2\\text{ mol}$ $\\ce{NaOH}$.",
        isTrue: false,
        trapExplanation: "BẪY SAI: Gly, Ala, Val đều có 1 nhóm -COOH nên 1 mol tripeptide Gly-Ala-Val phản ứng với ĐÚNG 3 mol NaOH (tạo 3 mol muối và 1 mol H2O)!",
      },
    ],
    explanation:
      "Tripeptide $\\ce{Gly-Ala-Val}$ có $2$ liên kết peptide (cho phản ứng màu biuret) nhưng chứa $3$ gốc $\\alpha$-amino acid nên tác dụng với $\\ce{NaOH}$ theo tỉ lệ mol $1:3$.",
    conservationMethod: "Đếm liên kết peptide (k - 1) và tỉ lệ phản ứng kiềm (k mol NaOH).",
    commonMisconception: "Nhầm số mol NaOH bằng số liên kết peptide (2) thay vì số gốc amino acid (3).",
  },
  {
    orderIndex: 21,
    topicCode: "CHEM12-CH4-POLY",
    cognitiveLevel: "THONG_HIEU",
    stem: "**Câu 3 (Phần II - Đúng/Sai):** Xét các vật liệu polymer thông dụng trong đời sống: **Polyethylene (PE)**, **Poly(vinyl chloride) (PVC)**, **Tơ Nylon-6,6** và nhựa phân hủy sinh học **PLA**.",
    statements: [
      {
        key: "a",
        text: "Cả PE và PVC đều là chất dẻo nhiệt được tổng hợp bằng phản ứng trùng hợp các monomer chứa liên kết đôi $\\ce{C=C}$.",
        isTrue: true,
        trapExplanation: "Mệnh đề ĐÚNG: PE trùng hợp từ CH2=CH2; PVC trùng hợp từ CH2=CHCl.",
      },
      {
        key: "b",
        text: "Tơ Nylon-6,6 được tổng hợp bằng phản ứng trùng ngưng giữa hexamethylenediamine và adipic acid, giải phóng các phân tử $\\ce{H2O}$.",
        isTrue: true,
        trapExplanation: "Mệnh đề ĐÚNG: Phản ứng giữa hai monomer hai chức tạo liên kết amide -CO-NH- và tách nước.",
      },
      {
        key: "c",
        text: "Do có cấu trúc mạch polymer bền vững nên vải dệt từ tơ Nylon-6,6 rất bền trong dung dịch acid mạnh và dung dịch kiềm mạnh đun nóng.",
        isTrue: false,
        trapExplanation: "BẪY SAI: Tơ polyamide (Nylon-6, Nylon-6,6) chứa liên kết amide -CO-NH- dễ bị THỦY PHÂN trong môi trường acid mạnh hoặc kiềm mạnh!",
      },
      {
        key: "d",
        text: "Phân loại rác thải nhựa để tái chế và chuyển sang sử dụng polymer phân hủy sinh học (như PLA từ tinh bột) là giải pháp thiết thực giảm ô nhiễm vi nhựa.",
        isTrue: true,
        trapExplanation: "Mệnh đề ĐÚNG: Phù hợp định hướng Hóa học xanh và phát triển bền vững GDPT 2018.",
      },
    ],
    explanation:
      "PE và PVC thuộc nhóm polymer trùng hợp; Nylon-6,6 thuộc nhóm polyamide trùng ngưng kém bền trong acid/kiềm mạnh vì có liên kết $-\\ce{CO-NH}-$.",
    conservationMethod: "Cấu trúc liên kết hóa học quyết định độ bền hóa học của vật liệu polymer.",
    commonMisconception: "Nghĩ rằng tơ tổng hợp Nylon-6,6 bền với mọi hóa chất như nhựa PE.",
  },
  {
    orderIndex: 22,
    topicCode: "CHEM12-CH5-ELEC",
    cognitiveLevel: "VAN_DUNG",
    stem: "**Câu 4 (Phần II - Đúng/Sai):** Trong công nghiệp hóa chất cơ bản (công nghiệp xút - chlorine), người ta điện phân dung dịch $\\ce{NaCl}$ bão hòa bằng điện cực trơ có màng ngăn xốp.",
    statements: [
      {
        key: "a",
        text: "Phương trình điện phân tổng quát là: $\\ce{2NaCl + 2H2O ->[dpdd, màng ngăn] 2NaOH + H2 ^ + Cl2 ^}$.",
        isTrue: true,
        trapExplanation: "Mệnh đề ĐÚNG: Điện phân dung dịch NaCl có màng ngăn thu được NaOH, H2 ở cathode và Cl2 ở anode.",
      },
      {
        key: "b",
        text: "Tại cathode (cực âm), ion $\\ce{Na+}$ bị khử thành kim loại $\\ce{Na}$, sau đó $\\ce{Na}$ lập tức phản ứng với nước sinh ra khí $\\ce{H2}$.",
        isTrue: false,
        trapExplanation: "BẪY SAI: Trong dung dịch nước, ion Na+ KHÔNG bị khử ở cathode; chính phân tử H2O bị khử trực tiếp: 2H2O + 2e -> H2 ^ + 2OH-!",
      },
      {
        key: "c",
        text: "Màng ngăn xốp có tác dụng ngăn không cho khí $\\ce{Cl2}$ (sinh ra ở anode) khuếch tán sang tác dụng với dung dịch $\\ce{NaOH}$ (tạo ra ở cathode).",
        isTrue: true,
        trapExplanation: "Mệnh đề ĐÚNG: Nếu không có màng ngăn, Cl2 sẽ phản ứng ngay với NaOH.",
      },
      {
        key: "d",
        text: "Nếu tháo bỏ màng ngăn xốp, phản ứng giữa $\\ce{Cl2}$ và $\\ce{NaOH}$ sẽ tạo ra nước Javel (chứa $\\ce{NaCl}$, $\\ce{NaClO}$, $\\ce{H2O}$) có tính sát trùng và tẩy màu.",
        isTrue: true,
        trapExplanation: "Mệnh đề ĐÚNG: Cl2 + 2NaOH -> NaCl + NaClO + H2O (nước Javel).",
      },
    ],
    explanation:
      "Điện phân dung dịch $\\ce{NaCl}$ có màng ngăn tạo $\\ce{NaOH}$, $\\ce{H2}$ (cathode do khử $\\ce{H2O}$) và $\\ce{Cl2}$ (anode do oxi hóa $\\ce{Cl-}$). Không màng ngăn thu được nước Javel.",
    conservationMethod: "Thứ tự điện phân dung dịch và vai trò màng ngăn xốp.",
    commonMisconception: "Nghĩ rằng trong dung dịch nước ion Na+ bị khử thành kim loại Na trước.",
  },
] as const;

export const EXAM4_PART3_QUESTIONS: readonly ExamPart3QuestionSeed[] = [
  {
    orderIndex: 23,
    topicCode: "CHEM12-CH1-ESTER",
    cognitiveLevel: "VAN_DUNG",
    stem: "**Câu 1 (Phần III - Trả lời ngắn):** Đun nóng $12,0\\text{ gam}$ **Ethanoic acid** ($\\ce{CH3COOH}$, $M = 60$) với $11,5\\text{ gam}$ **Ethanol** ($\\ce{C2H5OH}$, $M = 46$) có xúc tác $\\ce{H2SO4}$ đặc, thu được $13,2\\text{ gam}$ **Ethyl ethanoate** ($\\ce{CH3COOC2H5}$, $M = 88$). Tính hiệu suất phản ứng ester hóa (theo đơn vị $\\%$)?",
    shortAnswerValue: 75,
    shortAnswerTolerance: 0.5,
    shortAnswerUnit: "%",
    explanation:
      "Ta có $n_{\\ce{CH3COOH}} = \\frac{12,0}{60} = 0,20\\text{ mol}$; $n_{\\ce{C2H5OH}} = \\frac{11,5}{46} = 0,25\\text{ mol}$. Vì tỉ lệ phản ứng $1:1$ nên hiệu suất tính theo chất thiếu là $\\ce{CH3COOH}$ ($0,20\\text{ mol}$). Số mol ester thu được: $n_{\\text{ester}} = \\frac{13,2}{88} = 0,15\\text{ mol} \\Rightarrow H = \\frac{0,15}{0,20} \\times 100\\% = 75\\%$.",
    conservationMethod: "Tính hiệu suất phản ứng thuận nghịch theo chất thiếu.",
    commonMisconception: "Chia nhầm cho số mol Ethanol dư (0,25 mol) ra sai 60%.",
  },
  {
    orderIndex: 24,
    topicCode: "CHEM12-CH2-CARB",
    cognitiveLevel: "VAN_DUNG",
    stem: "**Câu 2 (Phần III - Trả lời ngắn):** Thủy phân hoàn toàn $34,2\\text{ gam}$ **Sucrose** ($\\ce{C12H22O11}$, $M = 342$) trong dung dịch acid loãng đun nóng, sau đó trung hòa acid rồi cho toàn bộ dung dịch thu được phản ứng hoàn toàn với lượng dư thuốc thử Tollens. Tính khối lượng kết tủa **Silver** ($\\ce{Ag}$, $M = 108$) thu được (theo đơn vị gam)?",
    shortAnswerValue: 43.2,
    shortAnswerTolerance: 0.1,
    shortAnswerUnit: "gam",
    explanation:
      "Số mol Sucrose $= \\frac{34,2}{342} = 0,10\\text{ mol}$. Thủy phân hoàn toàn: $0,10\\text{ mol Sucrose} \\to 0,10\\text{ mol Glucose} + 0,10\\text{ mol Fructose}$. Trong môi trường kiềm của thuốc thử Tollens, cả Glucose và Fructose đều cho tỉ lệ $1:2\\;\\ce{Ag} \\Rightarrow n_{\\ce{Ag}} = 2 \\times 0,10 + 2 \\times 0,10 = 0,40\\text{ mol} \\Rightarrow m_{\\ce{Ag}} = 0,40 \\times 108 = 43,2\\text{ gam}$.",
    conservationMethod: "Sơ đồ bảo toàn mol tráng bạc: 1 Sucrose -> 1 Glucose + 1 Fructose -> 4 Ag.",
    commonMisconception: "Quên Fructose cũng tráng bạc trong thuốc thử Tollens nên chỉ tính ra 21,6 gam.",
  },
  {
    orderIndex: 25,
    topicCode: "CHEM12-CH3-AMINE",
    cognitiveLevel: "THONG_HIEU",
    stem: "**Câu 3 (Phần III - Trả lời ngắn):** Cho $17,8\\text{ gam}$ **Alanine** ($\\ce{CH3-CH(NH2)-COOH}$, $M = 89$) tác dụng hoàn toàn với dung dịch $\\ce{HCl}$ dư. Cô cạn cẩn thận dung dịch sau phản ứng thu được bao nhiêu gam muối khan?",
    shortAnswerValue: 25.1,
    shortAnswerTolerance: 0.1,
    shortAnswerUnit: "gam",
    explanation:
      "Số mol Alanine $= \\frac{17,8}{89} = 0,20\\text{ mol}$. Phương trình: $\\ce{CH3-CH(NH2)-COOH + HCl -> CH3-CH(NH3Cl)-COOH}$. Áp dụng **Bảo toàn khối lượng**: $m_{\\text{muối}} = m_{\\text{Ala}} + m_{\\ce{HCl}} = 17,8 + 0,20 \\times 36,5 = 17,8 + 7,3 = 25,1\\text{ gam}$.",
    conservationMethod: "Bảo toàn khối lượng phản ứng cộng proton của amino acid với HCl.",
    commonMisconception: "Trừ nhầm khối lượng H2O (phản ứng của nhóm -NH2 với HCl không tách nước!).",
  },
  {
    orderIndex: 26,
    topicCode: "CHEM12-CH4-POLY",
    cognitiveLevel: "THONG_HIEU",
    stem: "**Câu 4 (Phần III - Trả lời ngắn):** Một đoạn mạch **Poly(vinyl chloride)** (PVC, mắt xích $-\\ce{CH2-CHCl}-$, $M_{\\text{mắt xích}} = 62,5$) có phân tử khối trung bình là $31250\\text{ u}$. Tính hệ số polymer hóa (độ trùng hợp $n$) của đoạn mạch PVC đó?",
    shortAnswerValue: 500,
    shortAnswerTolerance: 1,
    shortAnswerUnit: "",
    explanation:
      "Phân tử khối 1 mắt xích vinyl chloride ($\\ce{C2H3Cl}$): $M_{\\text{mắt xích}} = 2 \\times 12 + 3 + 35,5 = 62,5\\text{ u}$. Hệ số polymer hóa: $n = \\frac{31250}{62,5} = 500$.",
    conservationMethod: "Công thức hệ số polymer hóa n = M(polymer) / M(mắt xích).",
    commonMisconception: "Tính sai phân tử khối mắt xích PVC thành 64,5 (nhầm thành C2H5Cl).",
  },
  {
    orderIndex: 27,
    topicCode: "CHEM12-CH5-ELEC",
    cognitiveLevel: "VAN_DUNG",
    stem: "**Câu 5 (Phần III - Trả lời ngắn):** Điện phân dung dịch $\\ce{AgNO3}$ bằng điện cực trơ với cường độ dòng điện không đổi $I = 3,86\\text{ A}$ trong thời gian $2500\\text{ giây}$ (hiệu suất dòng điện đạt $100\\%$). Tính khối lượng kim loại **Silver** ($\\ce{Ag}$, $M = 108$) bám trên bề mặt cathode (theo đơn vị gam)?",
    shortAnswerValue: 10.8,
    shortAnswerTolerance: 0.05,
    shortAnswerUnit: "gam",
    explanation:
      "Áp dụng **Định luật Faraday**: $n_e = \\frac{I \\cdot t}{F} = \\frac{3,86 \\times 2500}{96500} = \\frac{9650}{96500} = 0,10\\text{ mol}$. Tại cathode: $\\ce{Ag+ + 1e -> Ag} \\Rightarrow n_{\\ce{Ag}} = n_e = 0,10\\text{ mol} \\Rightarrow m_{\\ce{Ag}} = 0,10 \\times 108 = 10,8\\text{ gam}$.",
    conservationMethod: "Định luật Faraday & Bảo toàn electron tại cathode.",
    commonMisconception: "Chia nhầm n_e cho 2 (ion Ag+ chỉ nhận 1 electron, không phải 2).",
  },
  {
    orderIndex: 28,
    topicCode: "CHEM12-CH6-METAL",
    cognitiveLevel: "VAN_DUNG",
    stem: "**Câu 6 (Phần III - Trả lời ngắn):** Thực hiện phản ứng nhiệt nhôm hỗn hợp gồm $5,4\\text{ gam}$ bột **Aluminium** ($\\ce{Al}$, $M = 27$) và $16,0\\text{ gam}$ **Iron(III) oxide** ($\\ce{Fe2O3}$, $M = 160$) trong điều kiện không có không khí đến khi phản ứng xảy ra hoàn toàn: $\\ce{2Al + Fe2O3 ->[t^\\circ] Al2O3 + 2Fe}$. Tính khối lượng kim loại **Iron** ($\\ce{Fe}$, $M = 56$) tạo thành sau phản ứng (theo đơn vị gam)?",
    shortAnswerValue: 11.2,
    shortAnswerTolerance: 0.05,
    shortAnswerUnit: "gam",
    explanation:
      "Số mol $\\ce{Al} = \\frac{5,4}{27} = 0,20\\text{ mol}$; số mol $\\ce{Fe2O3} = \\frac{16,0}{160} = 0,10\\text{ mol}$. Hai chất phản ứng vừa đủ theo tỉ lệ $2:1 \\Rightarrow n_{\\ce{Fe}} = 0,20\\text{ mol} \\Rightarrow m_{\\ce{Fe}} = 0,20 \\times 56 = 11,2\\text{ gam}$.",
    conservationMethod: "Bảo toàn nguyên tố Iron & tỉ lệ mol phản ứng nhiệt nhôm.",
    commonMisconception: "Tính số mol Fe bằng số mol Fe2O3 (0,10 mol) mà quên nhân 2.",
  },
] as const;

export async function seedExam4Grade12(
  prisma: PrismaClient,
  teacherUserId: string | null,
  options: { preserveExisting?: boolean; topicByCode?: Record<string, Topic> } = {}
): Promise<{ exam: Exam; created: boolean }> {
  const { preserveExisting = true, topicByCode } = options;

  const existing = await prisma.exam.findUnique({ where: { code: EXAM4_META.code } });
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

  console.log("📝 Khởi tạo Đề thi số 04 (THPT2025-HOA-004 — Tổng hợp nâng cao 13 chuyên đề, KNTT)...");

  const exam = await prisma.exam.create({
    data: {
      code: EXAM4_META.code,
      title: EXAM4_META.title,
      description: EXAM4_META.description,
      grade: EXAM4_META.grade,
      textbookSeries: EXAM4_META.textbookSeries,
      durationMinutes: EXAM4_META.durationMinutes,
      totalScore: EXAM4_META.totalScore,
      isPublished: true,
      isAiGenerated: false,
      createdById: teacherUserId,
    },
  });

  for (const q of EXAM4_PART1_QUESTIONS) {
    const topicId = topicIdByCode[q.topicCode];
    if (!topicId) {
      throw new Error(`Thiếu topicId cho "${q.topicCode}" ở Đề 04 câu ${q.orderIndex}.`);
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

  for (const q of EXAM4_PART2_QUESTIONS) {
    const topicId = topicIdByCode[q.topicCode];
    if (!topicId) {
      throw new Error(`Thiếu topicId cho "${q.topicCode}" ở Đề 04 câu ${q.orderIndex}.`);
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

  for (const q of EXAM4_PART3_QUESTIONS) {
    const topicId = topicIdByCode[q.topicCode];
    if (!topicId) {
      throw new Error(`Thiếu topicId cho "${q.topicCode}" ở Đề 04 câu ${q.orderIndex}.`);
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

  console.log("✅ Đã hoàn tất khởi tạo Đề thi số 04 (THPT2025-HOA-004) với 28 câu chuẩn!");
  return { exam, created: true };
}
