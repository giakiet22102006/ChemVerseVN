"use client";

import React, { useState } from "react";
import {
  GitFork,
  ArrowRight,
  Flame,
  Droplet,
  Sparkles,
  Info,
  CheckCircle2,
  XCircle,
  HelpCircle,
  FlaskConical,
} from "lucide-react";
import { ChemFormula } from "@/components/chem/ChemFormula";

interface ReactionStep {
  stepIndex: number;
  fromName: string;
  fromFormula: string;
  toName: string;
  toFormula: string;
  conditionLabel: string;
  balancedEquation: string;
  conditions: string;
  reactionType: string;
  phenomenon: string;
  practiceQuestion: {
    question: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  };
}

interface ReactionChain {
  id: string;
  title: string;
  category: "HỮU CƠ" | "VÔ CƠ";
  colorAccent: string;
  description: string;
  nodes: Array<{ formula: string; name: string; state: string }>;
  steps: ReactionStep[];
}

const REACTION_CHAINS: ReactionChain[] = [
  {
    id: "organic-carb-ester",
    title: "Chuỗi Hữu Cơ 1: Tinh Bột ➔ Glucose ➔ Ethanol ➔ Acetic Acid ➔ Ethyl Ethanoate",
    category: "HỮU CƠ",
    colorAccent: "#00F5D4",
    description: "Chuỗi chuyển hóa hữu cơ kinh điển từ polysaccharide thiên nhiên đến ester thơm và alkane.",
    nodes: [
      { formula: "\\ce{(C6H10O5)_n}", name: "Tinh bột", state: "Rắn" },
      { formula: "\\ce{C6H12O6}", name: "Glucose", state: "Dung dịch" },
      { formula: "\\ce{C2H5OH}", name: "Ethanol", state: "Lỏng" },
      { formula: "\\ce{CH3COOH}", name: "Ethanoic acid", state: "Lỏng" },
      { formula: "\\ce{CH3COOC2H5}", name: "Ethyl ethanoate", state: "Lỏng (mùi thơm)" },
      { formula: "\\ce{CH3COONa}", name: "Sodium ethanoate", state: "Dung dịch" },
      { formula: "\\ce{CH4}", name: "Methane", state: "Khí" },
    ],
    steps: [
      {
        stepIndex: 1,
        fromName: "Tinh bột",
        fromFormula: "\\ce{(C6H10O5)_n}",
        toName: "Glucose",
        toFormula: "\\ce{C6H12O6}",
        conditionLabel: "H2SO4, t° hoặc Enzyme",
        balancedEquation: "\\ce{(C6H10O5)_n + n H2O ->[H+, t^\\circ] n C6H12O6}",
        conditions: "Nhiệt độ đun nóng nhẹ, xúc tác acid vô cơ (H2SO4 loãng) hoặc enzyme amylase trong nước bọt/nấm men.",
        reactionType: "Phản ứng thủy phân polysaccharide",
        phenomenon: "Hồ tinh bột đục chuyển thành dung dịch trong suốt có vị ngọt thanh của glucose, mất màu xanh tím với dung dịch iodine.",
        practiceQuestion: {
          question: "Để thử xem tinh bột đã bị thủy phân hoàn toàn hay chưa, ta dùng dung dịch nào sau đây?",
          options: ["Dung dịch AgNO3 trong NH3", "Dung dịch I2 (Iodine)", "Dung dịch quỳ tím", "Dung dịch NaCl"],
          correctIndex: 1,
          explanation: "Dung dịch Iodine (I2) tạo màu xanh tím với tinh bột; nếu tinh bột đã thủy phân hoàn toàn thành glucose thì không còn đổi màu I2.",
        },
      },
      {
        stepIndex: 2,
        fromName: "Glucose",
        fromFormula: "\\ce{C6H12O6}",
        toName: "Ethanol",
        toFormula: "\\ce{C2H5OH}",
        conditionLabel: "Men rượu, 30-35°C",
        balancedEquation: "\\ce{C6H12O6 ->[men rượu, 30-35^\\circ C] 2C2H5OH + 2CO2 ^}",
        conditions: "Men bia/rượu (zymase), nhiệt độ thích hợp 30 - 35°C trong điều kiện yếm khí.",
        reactionType: "Phản ứng lên men rượu (Alcohol fermentation)",
        phenomenon: "Sủi bọt khí không màu CO2 làm đục nước vôi trong; dung dịch có mùi cồn rượu đặc trưng.",
        practiceQuestion: {
          question: "Lên men 1 mol Glucose thu được bao nhiêu mol khí CO2 và bao nhiêu mol Ethanol?",
          options: ["1 mol CO2 và 1 mol Ethanol", "2 mol CO2 và 2 mol Ethanol", "2 mol CO2 và 1 mol Ethanol", "1 mol CO2 và 2 mol Ethanol"],
          correctIndex: 1,
          explanation: "Phương trình: C6H12O6 -> 2 C2H5OH + 2 CO2 (tỉ lệ mol 1 : 2 : 2).",
        },
      },
      {
        stepIndex: 3,
        fromName: "Ethanol",
        fromFormula: "\\ce{C2H5OH}",
        toName: "Ethanoic acid",
        toFormula: "\\ce{CH3COOH}",
        conditionLabel: "Men giấm, 25-30°C",
        balancedEquation: "\\ce{C2H5OH + O2 ->[men giấm, 25-30^\\circ C] CH3COOH + H2O}",
        conditions: "Lên men hiếu khí nhờ vi khuẩn lên men giấm (Acetobacter) ở 25 - 30°C.",
        reactionType: "Phản ứng lên men giấm (Oxi hóa sinh học)",
        phenomenon: "Dung dịch chuyển từ mùi cồn sang mùi chua gắt đặc trưng của acid giấm ăn; quỳ tím chuyển sang màu đỏ nhạt.",
        practiceQuestion: {
          question: "Quá trình lên men giấm từ rượu etylic cần yếu tố môi trường nào sau đây?",
          options: ["Hoàn toàn không có không khí", "Có mặt oxygen (không khí)", "Nhiệt độ trên 100°C", "Có mặt dung dịch NaOH"],
          correctIndex: 1,
          explanation: "Lên men giấm là quá trình oxi hóa hiếu khí cần có mặt khí O2 trong không khí.",
        },
      },
      {
        stepIndex: 4,
        fromName: "Ethanoic acid",
        fromFormula: "\\ce{CH3COOH}",
        toName: "Ethyl ethanoate",
        toFormula: "\\ce{CH3COOC2H5}",
        conditionLabel: "C2H5OH, H2SO4 đ, t°",
        balancedEquation: "\\ce{CH3COOH + C2H5OH <=>[H2SO4 đặc, t^\\circ] CH3COOC2H5 + H2O}",
        conditions: "H2SO4 đặc đóng vai trò chất xúc tác và hút nước để dịch chuyển cân bằng thuận; đun cách thủy ở 65 - 70°C.",
        reactionType: "Phản ứng ester hóa (Thuận nghịch)",
        phenomenon: "Xuất hiện lớp chất lỏng nhẹ hơn nước, nổi lên trên có mùi thơm dễ chịu của hoa quả chín (mùi chuối, táo).",
        practiceQuestion: {
          question: "Trong phản ứng ester hóa, H2SO4 đặc đóng vai trò gì?",
          options: [
            "Chất khử và tạo màu",
            "Chất xúc tác và hút nước làm cân bằng dịch chuyển theo chiều thuận",
            "Chất oxi hóa hòa tan ester",
            "Làm giảm nhiệt độ sôi của dung dịch",
          ],
          correctIndex: 1,
          explanation: "H2SO4 đặc vừa xúc tác làm tăng tốc độ phản ứng, vừa hút H2O giúp cân bằng dịch chuyển theo chiều tạo thành ester.",
        },
      },
      {
        stepIndex: 5,
        fromName: "Ethyl ethanoate",
        fromFormula: "\\ce{CH3COOC2H5}",
        toName: "Sodium ethanoate",
        toFormula: "\\ce{CH3COONa}",
        conditionLabel: "NaOH, t°",
        balancedEquation: "\\ce{CH3COOC2H5 + NaOH ->[t^\\circ] CH3COONa + C2H5OH}",
        conditions: "Đun nóng với dung dịch base NaOH.",
        reactionType: "Phản ứng thủy phân trong môi trường kiềm (Xà phòng hóa)",
        phenomenon: "Chất lỏng ban đầu phân lớp dần dần trở nên đồng nhất hoàn toàn khi đun nóng.",
        practiceQuestion: {
          question: "Phản ứng thủy phân ester trong môi trường kiềm (NaOH) có đặc điểm gì?",
          options: ["Là phản ứng thuận nghịch 2 chiều", "Là phản ứng một chiều hoàn toàn", "Luôn sinh ra khí H2", "Không cần nhiệt độ đun nóng"],
          correctIndex: 1,
          explanation: "Phản ứng thủy phân ester trong môi trường kiềm là phản ứng một chiều và không thuận nghịch.",
        },
      },
      {
        stepIndex: 6,
        fromName: "Sodium ethanoate",
        fromFormula: "\\ce{CH3COONa}",
        toName: "Methane",
        toFormula: "\\ce{CH4}",
        conditionLabel: "CaO, NaOH, t° (Vôi tôi xút)",
        balancedEquation: "\\ce{CH3COONa + NaOH(rắn) ->[CaO, t^\\circ] CH4 ^ + Na2CO3}",
        conditions: "Hỗn hợp vôi tôi xút rắn (NaOH + CaO) ở nhiệt độ cao.",
        reactionType: "Phản ứng vôi tôi xút (Decarboxylation)",
        phenomenon: "Khí Methane (CH4) không màu, nhẹ hơn không khí bay lên, có thể đốt cháy tạo ngọn lửa xanh nhạt.",
        practiceQuestion: {
          question: "Vai trò của CaO trong hỗn hợp vôi tôi xút điều chế methane là gì?",
          options: [
            "Chất xúc tác làm đổi màu khí",
            "Ngăn không cho NaOH chảy dính làm vỡ ống nghiệm thủy tinh",
            "Oxi hóa methane thành CO2",
            "Tăng độ tan của muối CH3COONa",
          ],
          correctIndex: 1,
          explanation: "CaO giúp hỗn hợp xốp, không bị chảy lỏng bám dính vào thành ống nghiệm thủy tinh ở nhiệt độ cao.",
        },
      },
    ],
  },
  {
    id: "inorganic-iron",
    title: "Chuỗi Vô Cơ 1: Iron (Sắt) ➔ FeCl2 ➔ Fe(OH)2 ➔ Fe(OH)3 ➔ Fe2O3 ➔ Fe",
    category: "VÔ CƠ",
    colorAccent: "#38BDF8",
    description: "Chuỗi chuyển dịch số oxi hóa của Iron giữa Fe(0), Fe(+2) và Fe(+3) với các hiện tượng màu sắc đặc trưng.",
    nodes: [
      { formula: "\\ce{Fe}", name: "Iron (Sắt)", state: "Rắn (xám trắng)" },
      { formula: "\\ce{FeCl2}", name: "Iron(II) chloride", state: "Dung dịch xanh nhạt" },
      { formula: "\\ce{Fe(OH)2}", name: "Iron(II) hydroxide", state: "Kết tủa trắng xanh" },
      { formula: "\\ce{Fe(OH)3}", name: "Iron(III) hydroxide", state: "Kết tủa nâu đỏ" },
      { formula: "\\ce{Fe2O3}", name: "Iron(III) oxide", state: "Rắn nâu đỏ" },
      { formula: "\\ce{Fe}", name: "Iron (hoàn nguyên)", state: "Rắn" },
    ],
    steps: [
      {
        stepIndex: 1,
        fromName: "Iron",
        fromFormula: "\\ce{Fe}",
        toName: "FeCl2",
        toFormula: "\\ce{FeCl2}",
        conditionLabel: "HCl loãng",
        balancedEquation: "\\ce{Fe + 2HCl -> FeCl2 + H2 ^}",
        conditions: "Dung dịch acid HCl loãng ở nhiệt độ phòng.",
        reactionType: "Phản ứng thế kim loại với acid (tạo muối Fe+2)",
        phenomenon: "Mẩu sắt tan dần, sủi bọt khí không màu H2 thoát ra mạnh, dung dịch chuyển sang màu xanh lục nhạt.",
        practiceQuestion: {
          question: "Nếu thay dung dịch HCl bằng khí Cl2 đun nóng thì sản phẩm thu được là gì?",
          options: ["FeCl2", "FeCl3", "Hỗn hợp FeCl2 và FeCl3", "Fe(OH)3"],
          correctIndex: 1,
          explanation: "Khí Cl2 là chất oxi hóa rất mạnh nên đưa Fe lên thẳng số oxi hóa cao nhất là Fe+3 (FeCl3).",
        },
      },
      {
        stepIndex: 2,
        fromName: "FeCl2",
        fromFormula: "\\ce{FeCl2}",
        toName: "Fe(OH)2",
        toFormula: "\\ce{Fe(OH)2}",
        conditionLabel: "NaOH không có không khí",
        balancedEquation: "\\ce{FeCl2 + 2NaOH -> Fe(OH)2 v + 2NaCl}",
        conditions: "Nhỏ dung dịch kiềm NaOH vào dung dịch muối Fe2+ trong điều kiện yếm khí (không có O2).",
        reactionType: "Phản ứng trao đổi ion tạo kết tủa",
        phenomenon: "Xuất hiện kết tủa màu trắng xanh Fe(OH)2 lắng xuống đáy ống nghiệm.",
        practiceQuestion: {
          question: "Để quan sát được kết tủa Fe(OH)2 màu trắng xanh không bị hóa nâu, người ta thường làm gì?",
          options: [
            "Đun nóng thật mạnh ống nghiệm",
            "Phủ một lớp dầu hỏa lên bề mặt dung dịch để ngăn tiếp xúc với O2 không khí",
            "Cho thêm dung dịch HNO3",
            "Sục khí Cl2 vào dung dịch",
          ],
          correctIndex: 1,
          explanation: "Lớp dầu hỏa nhẹ hơn nước giúp ngăn cản oxygen trong không khí khuếch tán vào oxi hóa Fe(OH)2.",
        },
      },
      {
        stepIndex: 3,
        fromName: "Fe(OH)2",
        fromFormula: "\\ce{Fe(OH)2}",
        toName: "Fe(OH)3",
        toFormula: "\\ce{Fe(OH)3}",
        conditionLabel: "O2 không khí + H2O",
        balancedEquation: "\\ce{4Fe(OH)2 + O2 + 2H2O -> 4Fe(OH)3 v}",
        conditions: "Tiếp xúc với oxygen trong không khí ẩm.",
        reactionType: "Phản ứng oxi hóa - khử",
        phenomenon: "Kết tủa màu trắng xanh nhanh chóng chuyển dần sang màu nâu đỏ đặc trưng của Fe(OH)3.",
        practiceQuestion: {
          question: "Hiện tượng nào sau đây diễn ra khi để kết tủa Fe(OH)2 ngoài không khí?",
          options: [
            "Kết tủa tan hoàn toàn tạo dung dịch không màu",
            "Kết tủa trắng xanh chuyển dần thành kết tủa màu nâu đỏ",
            "Có khí màu vàng lục bay lên",
            "Kết tủa chuyển sang màu xanh thẫm",
          ],
          correctIndex: 1,
          explanation: "Fe(OH)2 bị oxi hóa bởi O2 và H2O tạo thành Fe(OH)3 kết tủa màu nâu đỏ.",
        },
      },
      {
        stepIndex: 4,
        fromName: "Fe(OH)3",
        fromFormula: "\\ce{Fe(OH)3}",
        toName: "Fe2O3",
        toFormula: "\\ce{Fe2O3}",
        conditionLabel: "Nung ở nhiệt độ cao (t°)",
        balancedEquation: "\\ce{2Fe(OH)3 ->[t^\\circ] Fe2O3 + 3H2O}",
        conditions: "Nung trong lò ở nhiệt độ khoảng 500 - 600°C.",
        reactionType: "Phản ứng nhiệt phân base không tan",
        phenomenon: "Chất rắn màu nâu đỏ mất nước chuyển thành bột mịn Iron(III) oxide (Fe2O3).",
        practiceQuestion: {
          question: "Nung Fe(OH)3 đến khối lượng không đổi trong không khí thu được chất rắn nào?",
          options: ["FeO", "Fe3O4", "Fe2O3", "Fe"],
          correctIndex: 2,
          explanation: "2 Fe(OH)3 -> Fe2O3 + 3 H2O (chất rắn thu được là Fe2O3 màu nâu đỏ).",
        },
      },
      {
        stepIndex: 5,
        fromName: "Fe2O3",
        fromFormula: "\\ce{Fe2O3}",
        toName: "Fe",
        toFormula: "\\ce{Fe}",
        conditionLabel: "CO dư, t° cao",
        balancedEquation: "\\ce{Fe2O3 + 3CO ->[t^\\circ] 2Fe + 3CO2 ^}",
        conditions: "Dẫn khí khử CO (hoặc H2, Al) qua bột Fe2O3 nung nóng trong lò cao.",
        reactionType: "Phản ứng nhiệt luyện (Khử oxide kim loại)",
        phenomenon: "Bột màu nâu đỏ Fe2O3 chuyển dần thành chất rắn màu xám đen có từ tính (bị nam châm hút mạnh).",
        practiceQuestion: {
          question: "Để khử 1 mol Fe2O3 thành Fe hoàn toàn cần tối thiểu bao nhiêu mol khí CO?",
          options: ["1 mol", "2 mol", "3 mol", "4 mol"],
          correctIndex: 2,
          explanation: "Phương trình: Fe2O3 + 3 CO -> 2 Fe + 3 CO2 (cần đúng 3 mol CO để lấy 3 nguyên tử Oxygen).",
        },
      },
    ],
  },
  {
    id: "inorganic-aluminium",
    title: "Chuỗi Vô Cơ 2: Aluminium ➔ Na[Al(OH)4] ➔ Al(OH)3 ➔ Al2O3 ➔ AlCl3",
    category: "VÔ CƠ",
    colorAccent: "#10B981",
    description: "Tính chất lưỡng tính đặc trưng của Aluminium, Al(OH)3 và phức chất Tetrahydroxidoaluminate.",
    nodes: [
      { formula: "\\ce{Al}", name: "Aluminium", state: "Kim loại" },
      { formula: "\\ce{Na[Al(OH)4]}", name: "Sodium aluminate", state: "Dung dịch" },
      { formula: "\\ce{Al(OH)3}", name: "Aluminium hydroxide", state: "Kết tủa keo trắng" },
      { formula: "\\ce{Al2O3}", name: "Alumina", state: "Rắn trắng" },
      { formula: "\\ce{AlCl3}", name: "Aluminium chloride", state: "Dung dịch" },
    ],
    steps: [
      {
        stepIndex: 1,
        fromName: "Al",
        fromFormula: "\\ce{Al}",
        toName: "Na[Al(OH)4]",
        toFormula: "\\ce{Na[Al(OH)4]}",
        conditionLabel: "NaOH dư + H2O",
        balancedEquation: "\\ce{2Al + 2NaOH + 6H2O -> 2Na[Al(OH)4] + 3H2 ^}",
        conditions: "Dung dịch kiềm NaOH ở nhiệt độ thường.",
        reactionType: "Phản ứng khử nước của kim loại có màng oxide bị kiềm hòa tan",
        phenomenon: "Lá nhôm tan nhanh, sủi bọt khí H2 thoát ra mãnh liệt, tỏa nhiều nhiệt.",
        practiceQuestion: {
          question: "Khi cho 1 mol Al tác dụng hoàn toàn với dung dịch NaOH dư, thể tích khí H2 sinh ra ở đkc là:",
          options: ["1,5 mol", "1,0 mol", "3,0 mol", "0,5 mol"],
          correctIndex: 0,
          explanation: "Phương trình: Al + NaOH + 3 H2O -> Na[Al(OH)4] + 1,5 H2 ^.",
        },
      },
      {
        stepIndex: 2,
        fromName: "Na[Al(OH)4]",
        fromFormula: "\\ce{Na[Al(OH)4]}",
        toName: "Al(OH)3",
        toFormula: "\\ce{Al(OH)3}",
        conditionLabel: "Sục CO2 dư",
        balancedEquation: "\\ce{Na[Al(OH)4] + CO2 -> Al(OH)3 v + NaHCO3}",
        conditions: "Sục từ từ khí CO2 đến dư vào dung dịch.",
        reactionType: "Phản ứng tạo kết tủa của acid yếu với muối aluminate",
        phenomenon: "Xuất hiện kết tủa dạng keo trắng Al(OH)3 và kết tủa KHÔNG bị tan ngay cả khi CO2 dư.",
        practiceQuestion: {
          question: "Tại sao khi sục CO2 dư vào dung dịch Na[Al(OH)4] thì kết tủa Al(OH)3 không bị hòa tan?",
          options: [
            "Vì Al(OH)3 là base mạnh",
            "Vì acid H2CO3 có tính acid quá yếu, không thể hòa tan được Al(OH)3",
            "Vì CO2 không phản ứng",
            "Vì sinh ra muối kết tủa CaCO3",
          ],
          correctIndex: 1,
          explanation: "Al(OH)3 là hydroxide lưỡng tính chỉ tan trong acid mạnh (HCl, H2SO4) và base mạnh (NaOH), không tan trong acid yếu H2CO3.",
        },
      },
      {
        stepIndex: 3,
        fromName: "Al(OH)3",
        fromFormula: "\\ce{Al(OH)3}",
        toName: "Al2O3",
        toFormula: "\\ce{Al2O3}",
        conditionLabel: "Nung ở nhiệt độ cao",
        balancedEquation: "\\ce{2Al(OH)3 ->[t^\\circ] Al2O3 + 3H2O}",
        conditions: "Nhiệt độ trên 1000°C.",
        reactionType: "Phản ứng nhiệt phân hydroxide",
        phenomenon: "Kết tủa keo trắng mất nước hoàn toàn tạo thành bột oxide trắng Al2O3.",
        practiceQuestion: {
          question: "Chất rắn Al2O3 có tính chất hóa học nổi bật nào sau đây?",
          options: ["Chỉ có tính acid", "Chỉ có tính base", "Có tính lưỡng tính", "Chỉ có tính oxi hóa mạnh"],
          correctIndex: 2,
          explanation: "Al2O3 là oxide lưỡng tính tác dụng được với cả acid mạnh và kiềm mạnh.",
        },
      },
      {
        stepIndex: 4,
        fromName: "Al2O3",
        fromFormula: "\\ce{Al2O3}",
        toName: "AlCl3",
        toFormula: "\\ce{AlCl3}",
        conditionLabel: "HCl loãng",
        balancedEquation: "\\ce{Al2O3 + 6HCl -> 2AlCl3 + 3H2O}",
        conditions: "Dung dịch acid HCl khuấy đều.",
        reactionType: "Phản ứng acid - base (oxit lưỡng tính tan trong acid mạnh)",
        phenomenon: "Bột Al2O3 tan dần tạo thành dung dịch trong suốt không màu của Aluminium chloride.",
        practiceQuestion: {
          question: "Để hòa tan hoàn toàn 0,1 mol Al2O3 cần bao nhiêu mol acid HCl?",
          options: ["0,3 mol", "0,6 mol", "0,2 mol", "0,1 mol"],
          correctIndex: 1,
          explanation: "Phương trình: Al2O3 + 6 HCl -> 2 AlCl3 + 3 H2O (0,1 mol Al2O3 cần 0,6 mol HCl).",
        },
      },
    ],
  },
];

export default function ReactionChainsPage() {
  const [selectedChainId, setSelectedChainId] = useState<string>("organic-carb-ester");
  const [activeStep, setActiveStep] = useState<ReactionStep | null>(
    REACTION_CHAINS[0].steps[0]
  );
  const [userQuizChoice, setUserQuizChoice] = useState<number | null>(null);
  const [quizSubmitted, setQuizSubmitted] = useState(false);

  const currentChain =
    REACTION_CHAINS.find((c) => c.id === selectedChainId) || REACTION_CHAINS[0];

  const handleSelectStep = (step: ReactionStep) => {
    setActiveStep(step);
    setUserQuizChoice(null);
    setQuizSubmitted(false);
  };

  const handleSelectChain = (id: string) => {
    setSelectedChainId(id);
    const chain = REACTION_CHAINS.find((c) => c.id === id) || REACTION_CHAINS[0];
    setActiveStep(chain.steps[0]);
    setUserQuizChoice(null);
    setQuizSubmitted(false);
  };

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* Header */}
      <section className="lab-glass-card rounded-3xl p-6 sm:p-8 border border-sky-500/35 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-mono font-bold bg-sky-500/15 text-sky-400 border border-sky-500/40">
              <GitFork className="w-3.5 h-3.5" />
              DYNAMIC CHEMICAL REACTION GRAPHS • GDPT 2018
            </span>
            <h1 className="text-2xl sm:text-3xl font-black text-white">
              Sơ Đồ Chuỗi Phản Ứng Động
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 max-w-3xl">
              Khám phá các chuỗi phản ứng vô cơ &amp; hữu cơ thông qua sơ đồ nút tương tác. Bấm vào từng
              mũi tên chuyển hóa để xem chi tiết phương trình cân bằng, điều kiện nhiệt độ/chất xúc tác,
              hiện tượng phòng thí nghiệm và câu hỏi luyện tập trực tiếp.
            </p>
          </div>
        </div>

        {/* Tab switcher chuỗi phản ứng */}
        <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-800">
          {REACTION_CHAINS.map((chain) => (
            <button
              key={chain.id}
              type="button"
              onClick={() => handleSelectChain(chain.id)}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
                selectedChainId === chain.id
                  ? "bg-slate-900 border text-white shadow-lg"
                  : "bg-slate-950/60 text-slate-400 hover:text-slate-200 border border-slate-800 hover:border-slate-700"
              }`}
              style={
                selectedChainId === chain.id
                  ? {
                      borderColor: chain.colorAccent,
                      color: chain.colorAccent,
                      boxShadow: `0 0 16px ${chain.colorAccent}25`,
                    }
                  : {}
              }
            >
              <span
                className="w-2 h-2 rounded-full"
                style={{ backgroundColor: chain.colorAccent }}
              />
              <span>{chain.title.split(":")[0]}</span>
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-300">
                {chain.category}
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* Interactive Graph Canvas */}
      <section className="lab-glass-card rounded-3xl p-6 sm:p-8 border border-slate-800 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
              <span
                className="w-3 h-3 rounded-full"
                style={{ backgroundColor: currentChain.colorAccent }}
              />
              {currentChain.title}
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">{currentChain.description}</p>
          </div>
          <div className="text-xs font-mono text-slate-400">
            {currentChain.steps.length} Giai đoạn chuyển hóa
          </div>
        </div>

        {/* Dynamic Nodes & Arrows Flow */}
        <div className="p-4 sm:p-6 rounded-2xl bg-slate-950/90 border border-slate-800/90 overflow-x-auto scrollbar-none">
          <div className="flex items-center gap-2 sm:gap-3 min-w-max py-4">
            {currentChain.nodes.map((node, idx) => {
              const matchingStep = currentChain.steps.find((s) => s.stepIndex === idx + 1);
              const isSourceActive = activeStep?.stepIndex === idx + 1;
              const isTargetActive = activeStep?.stepIndex === idx;

              return (
                <React.Fragment key={idx}>
                  {/* Molecule Node */}
                  <div
                    className={`flex flex-col items-center justify-center p-3 sm:p-4 rounded-2xl border transition-all text-center min-w-[120px] sm:min-w-[130px] ${
                      isSourceActive || isTargetActive
                        ? "bg-slate-900 border-[#00F5D4] shadow-lg shadow-[#00F5D4]/20 scale-105"
                        : "bg-slate-900/60 border-slate-800 hover:border-slate-700"
                    }`}
                  >
                    <div className="text-xs font-mono text-slate-400 mb-1">({idx + 1})</div>
                    <div className="text-sm sm:text-base font-bold text-white font-mono my-1">
                      <ChemFormula content={node.formula} />
                    </div>
                    <div className="text-[11px] font-semibold text-slate-300">{node.name}</div>
                    <div className="text-[10px] text-slate-500 mt-1">{node.state}</div>
                  </div>

                  {/* Transition Arrow Button */}
                  {matchingStep && (
                    <button
                      type="button"
                      onClick={() => handleSelectStep(matchingStep)}
                      className={`group flex flex-col items-center justify-center px-2 py-1.5 rounded-xl border transition-all cursor-pointer ${
                        activeStep?.stepIndex === matchingStep.stepIndex
                          ? "bg-[#00F5D4]/15 border-[#00F5D4] text-[#00F5D4] shadow-md shadow-[#00F5D4]/30 scale-105"
                          : "bg-slate-900 hover:bg-slate-800 border-slate-800 text-slate-400 hover:text-white"
                      }`}
                      title={`Bấm để xem phản ứng Bước ${matchingStep.stepIndex}: ${matchingStep.fromName} -> ${matchingStep.toName}`}
                    >
                      <span className="text-[9px] font-mono font-bold uppercase tracking-wider mb-0.5 text-center px-1 truncate max-w-[90px]">
                        {matchingStep.conditionLabel}
                      </span>
                      <div className="flex items-center gap-1 font-mono text-xs font-black">
                        <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition" />
                      </div>
                      <span className="text-[9px] font-mono opacity-60">Bước {matchingStep.stepIndex}</span>
                    </button>
                  )}
                </React.Fragment>
              );
            })}
          </div>
        </div>
      </section>

      {/* Reaction Inspector Detail Modal/Card */}
      {activeStep && (
        <section className="lab-glass-card rounded-3xl p-6 sm:p-8 border border-cyan-500/40 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-800">
            <div className="flex items-center gap-3">
              <span className="w-9 h-9 rounded-xl bg-[#00F5D4]/15 border border-[#00F5D4]/40 flex items-center justify-center text-[#00F5D4] font-mono font-black text-sm">
                #{activeStep.stepIndex}
              </span>
              <div>
                <h3 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
                  <span>
                    Giai Đoạn {activeStep.stepIndex}: {activeStep.fromName} ➔ {activeStep.toName}
                  </span>
                </h3>
                <span className="text-xs text-cyan-300 font-mono">
                  Phân loại: {activeStep.reactionType}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1.5 bg-slate-900 px-3 py-1.5 rounded-xl border border-slate-800 text-xs font-mono text-slate-300">
              <Flame className="w-3.5 h-3.5 text-amber-400" />
              <span>{activeStep.conditionLabel}</span>
            </div>
          </div>

          {/* Balanced Chemical Equation Box */}
          <div className="p-5 rounded-2xl bg-slate-950/90 border border-slate-800 space-y-2">
            <div className="text-xs font-mono font-bold text-[#00F5D4] uppercase tracking-wider flex items-center gap-2">
              <Sparkles className="w-3.5 h-3.5" />
              PHƯƠNG TRÌNH HÓA HỌC CHUẨN CÂN BẰNG:
            </div>
            <div className="text-base sm:text-lg text-white font-mono overflow-x-auto py-2">
              <ChemFormula content={activeStep.balancedEquation} block />
            </div>
          </div>

          {/* Condition & Phenomenon Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800/80 space-y-1.5">
              <div className="text-xs font-bold text-amber-400 flex items-center gap-1.5">
                <Flame className="w-3.5 h-3.5" /> Điều kiện phản ứng &amp; Xúc tác:
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">{activeStep.conditions}</p>
            </div>

            <div className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800/80 space-y-1.5">
              <div className="text-xs font-bold text-emerald-400 flex items-center gap-1.5">
                <Droplet className="w-3.5 h-3.5" /> Hiện tượng quan sát trong phòng thí nghiệm:
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">{activeStep.phenomenon}</p>
            </div>
          </div>

          {/* Practice Challenge for this Reaction Step */}
          <div className="p-5 rounded-2xl bg-slate-900/90 border border-purple-500/30 space-y-4">
            <div className="flex items-center justify-between">
              <div className="text-xs font-bold text-purple-300 flex items-center gap-2">
                <HelpCircle className="w-4 h-4 text-purple-400" />
                Câu hỏi thử thách kiểm tra bước {activeStep.stepIndex}:
              </div>
              <span className="text-[11px] font-mono text-slate-400">Tự luyện kiến thức</span>
            </div>

            <div className="text-xs sm:text-sm font-semibold text-white">
              {activeStep.practiceQuestion.question}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {activeStep.practiceQuestion.options.map((opt, oIdx) => {
                const isSelected = userQuizChoice === oIdx;
                const isCorrect = oIdx === activeStep.practiceQuestion.correctIndex;

                let btnStyle = "bg-slate-950/80 border-slate-800 text-slate-300 hover:border-slate-700";
                if (quizSubmitted) {
                  if (isCorrect) {
                    btnStyle = "bg-emerald-500/20 border-emerald-500 text-emerald-300 font-bold";
                  } else if (isSelected) {
                    btnStyle = "bg-rose-500/20 border-rose-500 text-rose-300";
                  }
                } else if (isSelected) {
                  btnStyle = "bg-purple-500/20 border-purple-500 text-purple-200 font-bold";
                }

                return (
                  <button
                    key={oIdx}
                    type="button"
                    onClick={() => {
                      if (!quizSubmitted) setUserQuizChoice(oIdx);
                    }}
                    className={`p-3 rounded-xl border text-left text-xs transition cursor-pointer flex items-center justify-between ${btnStyle}`}
                  >
                    <span>
                      <strong className="mr-2 font-mono">
                        {String.fromCharCode(65 + oIdx)}.
                      </strong>
                      {opt}
                    </span>
                    {quizSubmitted && isCorrect && (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    )}
                    {quizSubmitted && isSelected && !isCorrect && (
                      <XCircle className="w-4 h-4 text-rose-400 shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>

            {!quizSubmitted ? (
              <button
                type="button"
                disabled={userQuizChoice === null}
                onClick={() => setQuizSubmitted(true)}
                className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white text-xs font-bold transition cursor-pointer"
              >
                Kiểm tra đáp án
              </button>
            ) : (
              <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 text-xs space-y-1">
                <div className="font-bold flex items-center gap-1.5 text-purple-300">
                  <Info className="w-3.5 h-3.5" /> Giải thích chi tiết:
                </div>
                <div className="text-slate-300 leading-relaxed">
                  {activeStep.practiceQuestion.explanation}
                </div>
              </div>
            )}
          </div>
        </section>
      )}
    </main>
  );
}
