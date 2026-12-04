import type { LabExperiment } from "./types";

export const ORGANIC_AND_ELECTROCHEM_EXPERIMENTS: LabExperiment[] = [
  // ==========================================================================
  // NHÓM 3: HÓA HỌC HỮU CƠ & THUỐC THỬ ĐẶC TRƯNG
  // ==========================================================================
  {
    id: "glucose-tollens",
    name: "Glucose + Thuốc thử Tollens (Phản ứng tráng bạc tạo gương Ag)",
    shortName: "Glucose + Tollens",
    category: "organic",
    grade: 12,
    initialSolution: "Dung dịch Glucose 1M (C₆H₁₂O₆)",
    initialFormula: "\\ce{C6H12O6}",
    reagent: "Thuốc thử Tollens ([Ag(NH₃)₂]OH)",
    reagentFormula: "\\ce{[Ag(NH3)2]OH}",
    reagentMaxMol: 3.0,
    initialColor: "rgba(148, 163, 184, 0.15)",
    initialDescription: "Dung dịch Glucose không màu trong suốt, thử với thuốc thử Tollens đun nóng.",
    yAxisLabel: "n(Ag) (mol)",
    xAxisLabel: "n(Tollens) (mol)",
    calculateState: (x) => {
      const agPpt = Math.min(2.0, x);
      let stage = "";
      let mirror = false;

      if (x <= 0.05) {
        stage = "Dung dịch Glucose và thuốc thử Tollens chưa đun nóng.";
      } else if (x < 2.0) {
        stage = "Khi đun nóng nhẹ, nhóm aldehyde (-CHO) của Glucose khử ion [Ag(NH₃)₂]⁺ giải phóng kim loại Silver (Ag) sáng bóng.";
        mirror = true;
      } else {
        stage = "1 mol Glucose đã khử hoàn toàn tạo 2 mol kim loại Silver (Ag) bám dính sáng loáng như gương soi trên thành ống nghiệm!";
        mirror = true;
      }

      return {
        precipitateMol: agPpt / 2.0,
        metricValue: `${agPpt.toFixed(2)} mol Ag`,
        precipitateName: "Silver (Ag - Gương bạc)",
        precipitateColor: "rgba(226, 232, 240, 0.95)",
        solutionColor: "rgba(148, 163, 184, 0.2)",
        gasBubbles: false,
        silverMirror: mirror,
        stageDescription: stage,
        currentEquation: "$\\ce{C6H12O6 + 2[Ag(NH3)2]OH ->[t^\\circ] C6H11O7NH4 + 2Ag v + 3NH3 + H2O}$ (tráng gương bạc)",
        netIonicEquation: "$\\ce{R-CHO + 2[Ag(NH3)2]+ + 3OH- ->[t^\\circ] R-COO- + 2Ag v + 4NH3 + 2H2O}$",
      };
    },
    graphPoints: [
      { x: 0, y: 0 },
      { x: 2, y: 1.0, label: "Tạo 2 mol Ag tráng gương (2 mol Tollens)" },
      { x: 3, y: 1.0, label: "Lượng bạc không đổi khi dư thuốc thử" },
    ],
  },
  {
    id: "biuret-protein",
    name: "Phản ứng màu Biuret: Lòng trắng trứng (Protein) + Cu(OH)₂ tím",
    shortName: "Protein + Biuret",
    category: "organic",
    grade: 12,
    initialSolution: "Dung dịch lòng trắng trứng (Albumin/Protein)",
    initialFormula: "\\ce{Albumin (Protein)}",
    reagent: "Dung dịch CuSO₄ trong môi trường NaOH",
    reagentFormula: "\\ce{CuSO4 + NaOH}",
    reagentMaxMol: 2.0,
    initialColor: "rgba(241, 245, 249, 0.25)",
    initialDescription: "Dung dịch lòng trắng trứng (protein) hơi sánh, có sẵn môi trường kiềm NaOH.",
    yAxisLabel: "Độ đậm phức màu tím",
    xAxisLabel: "Lượng Cu²⁺ nhỏ vào (mol)",
    calculateState: (x) => {
      let stage = "";
      let solColor = "rgba(241, 245, 249, 0.25)";

      if (x <= 0.05) {
        stage = "Dung dịch protein trong môi trường kiềm chưa nhỏ CuSO₄.";
      } else if (x < 1.0) {
        stage = "Nhỏ vài giọt CuSO₄, Cu(OH)₂ sinh ra lập tức phản ứng với các liên kết peptide (-CO-NH-) của protein tạo phức chất màu tím nhạt.";
        solColor = "rgba(168, 85, 247, 0.6)";
      } else {
        stage = "Các liên kết peptide đã tạo phức hoàn toàn với ion đồng, dung dịch chuyển sang MÀU TÍM ĐẶC TRƯNG (Phản ứng màu Biuret nhận biết protein)!";
        solColor = "rgba(126, 34, 206, 0.95)";
      }

      return {
        precipitateMol: Math.min(1.0, x),
        metricValue: x >= 1.0 ? "Màu tím Biuret đặc trưng" : "Đang tạo phức",
        precipitateName: "Phức màu Biuret",
        precipitateColor: "rgba(147, 51, 234, 0.9)",
        solutionColor: solColor,
        gasBubbles: false,
        silverMirror: false,
        stageDescription: stage,
        currentEquation: "Protein + $\\ce{Cu(OH)2}$ $\\xrightarrow{\\text{NaOH}}$ Phức chất màu tím Biuret đặc trưng",
        netIonicEquation: "Peptide ($\\ce{-CO-NH-}$) + $\\ce{Cu^{2+}}$ + $\\ce{OH-}$ $\\rightarrow$ Phức chất màu tím",
      };
    },
    graphPoints: [
      { x: 0, y: 0 },
      { x: 1, y: 1.0, label: "Tạo phức màu tím cực đại (1 mol Cu²⁺)" },
      { x: 2, y: 1.0, label: "Màu tím ổn định không đổi" },
    ],
  },
  {
    id: "starch-iodine",
    name: "Hồ tinh bột + Dung dịch I₂ (Tạo phức màu xanh tím đặc trưng)",
    shortName: "Tinh bột + I₂",
    category: "organic",
    grade: 12,
    initialSolution: "Dung dịch hồ tinh bột",
    initialFormula: "\\ce{(C6H10O5)_n}",
    reagent: "Dung dịch Iodine (I₂)",
    reagentFormula: "\\ce{I2}",
    reagentMaxMol: 2.0,
    initialColor: "rgba(248, 250, 252, 0.2)",
    initialDescription: "Dung dịch hồ tinh bột màu trắng sữa mờ.",
    yAxisLabel: "Cường độ màu xanh tím",
    xAxisLabel: "Lượng I₂ nhỏ vào (giọt)",
    calculateState: (x) => {
      let stage = "";
      let solColor = "rgba(248, 250, 252, 0.2)";

      if (x <= 0.05) {
        stage = "Dung dịch hồ tinh bột ban đầu.";
      } else if (x < 1.0) {
        stage = "Phân tử Iodine (I₂) chui vào các ống xoắn của Amylose trong tinh bột, tạo phức màu xanh tím bắt mắt.";
        solColor = "rgba(30, 58, 138, 0.7)";
      } else {
        stage = "Toàn bộ cấu trúc xoắn của tinh bột đã hấp phụ I₂, tạo MÀU XANH TÍM ĐẬM ĐẶC TRƯNG! (Nếu đun nóng thì mất màu, để nguội màu xanh tím xuất hiện lại).";
        solColor = "rgba(30, 27, 75, 0.95)";
      }

      return {
        precipitateMol: Math.min(1.0, x),
        metricValue: x >= 1.0 ? "Xanh tím đậm" : "Xanh tím nhạt",
        precipitateName: "Phức Amylose - I₂",
        precipitateColor: "rgba(30, 27, 75, 0.95)",
        solutionColor: solColor,
        gasBubbles: false,
        silverMirror: false,
        stageDescription: stage,
        currentEquation: "Hồ tinh bột + $\\ce{I2}$ $\\rightarrow$ Phức chất hấp phụ màu xanh tím",
        netIonicEquation: "Amylose (mạch xoắn) + $\\ce{I2}$ $\\rightleftharpoons$ Phức màu xanh tím (mất màu khi đun nóng)",
      };
    },
    graphPoints: [
      { x: 0, y: 0 },
      { x: 1, y: 1.0, label: "Màu xanh tím cực đại" },
      { x: 2, y: 1.0, label: "Độ đậm bão hòa" },
    ],
  },
  {
    id: "ethylene-bromine",
    name: "Khí Ethylene (C₂H₄) làm mất màu nước Bromine da cam",
    shortName: "Ethylene + Br₂",
    category: "organic",
    grade: 11,
    initialSolution: "Nước Bromine da cam (1 mol Br₂)",
    initialFormula: "$\\ce{Br2}$ (dung dịch da cam)",
    reagent: "Khí Ethylene (C₂H₄)",
    reagentFormula: "\\ce{C2H4}",
    reagentMaxMol: 2.0,
    initialColor: "rgba(234, 88, 12, 0.85)",
    initialDescription: "Dung dịch nước Bromine (Br₂) có màu vàng da cam đặc trưng.",
    yAxisLabel: "Độ đậm màu dung dịch Br₂",
    xAxisLabel: "n(C₂H₄) sục vào (mol)",
    calculateState: (x) => {
      const reacted = Math.min(1.0, x);
      const remainingColor = 1.0 - reacted;
      let stage = "";

      if (x <= 0.05) {
        stage = "Dung dịch nước Bromine màu da cam ban đầu chưa sục khí.";
      } else if (x < 1.0) {
        stage = "Khí Ethylene sục vào phá vỡ liên kết pi (C=C), dung dịch da cam nhạt màu dần do Br₂ phản ứng tạo 1,2-dibromoethane.";
      } else {
        stage = "Dung dịch nước Bromine đã BỊ MẤT MÀU HOÀN TOÀN, trở nên trong suốt không màu!";
      }

      return {
        precipitateMol: remainingColor,
        metricValue: x >= 1.0 ? "Mất màu hoàn toàn" : `Còn ${(remainingColor * 100).toFixed(0)}% màu`,
        precipitateName: "1,2-dibromoethane không màu",
        precipitateColor: "rgba(255, 255, 255, 0.1)",
        solutionColor: `rgba(234, 88, 12, ${Math.max(0.08, remainingColor * 0.85)})`,
        gasBubbles: x > 0.05,
        silverMirror: false,
        stageDescription: stage,
        currentEquation: "$\\ce{CH2=CH2 + Br2 -> CH2Br-CH2Br}$ (mất màu da cam tạo 1,2-dibromoethane)",
        netIonicEquation: "$\\ce{C2H4 + Br2 -> C2H4Br2}$ (làm mất màu nước Bromine)",
      };
    },
    graphPoints: [
      { x: 0, y: 1.0, label: "Br₂ nguyên vẹn (100% màu da cam)" },
      { x: 1, y: 0, label: "Mất màu hoàn toàn (1 mol C₂H₄ → 0 mol Br₂)" },
      { x: 2, y: 0, label: "Dung dịch trong suốt" },
    ],
  },

  // ==========================================================================
  // NHÓM 4: CHUYÊN ĐỀ ĐIỆN HÓA & PIN ĐIỆN (TRỌNG TÂM HÓA 12 MỚI)
  // ==========================================================================
  {
    id: "galvanic-zn-cu",
    name: "Pin điện hóa Galvani Zn - Cu (Sức điện động chuẩn E° = 1.10 V)",
    shortName: "Pin Galvani Zn-Cu",
    category: "electrochem",
    grade: 12,
    initialSolution: "Điện cực Kẽm (Zn) nhúng trong ZnSO₄ 1M",
    initialFormula: "\\ce{Zn | ZnSO4 (1M) || CuSO4 (1M) | Cu}",
    reagent: "Cầu muối KCl & Đóng mạch điện",
    reagentFormula: "\\ce{KCl}",
    reagentMaxMol: 10.0,
    reagentUnit: "phút",
    initialColor: "rgba(14, 165, 233, 0.45)",
    initialDescription: "Hai nửa pin Zn/Zn²⁺ và Cu/Cu²⁺ nối qua cầu muối KCl và vôn kế.",
    yAxisLabel: "Sức điện động Pin E (V)",
    xAxisLabel: "Thời gian phóng điện (phút)",
    calculateState: (t) => {
      const voltage = t > 0.05 ? 1.1 : 0.0;
      let stage = "";

      if (t <= 0.05) {
        stage = "Mạch hở: Chưa cắm cầu muối, điện thế kế chỉ 0.00 V.";
      } else if (t < 5.0) {
        stage = "ĐÓNG MẠCH ĐIỆN: Vôn kế đo được sức điện động E° = 1.10 V. Dòng electron dịch chuyển từ cực âm Zn sang cực dương Cu qua dây dẫn!";
      } else {
        stage = "Phản ứng tiếp diễn: Cực âm Zn tan dần (Zn → Zn²⁺ + 2e), cực dương Cu có kim loại đồng đỏ bám dày thêm (Cu²⁺ + 2e → Cu).";
      }

      return {
        precipitateMol: voltage / 1.5,
        metricValue: `E = ${voltage.toFixed(2)} V`,
        precipitateName: "Kim loại Cu đỏ bám cực Cathode",
        precipitateColor: "rgba(225, 29, 72, 0.95)",
        solutionColor: "rgba(14, 165, 233, 0.35)",
        gasBubbles: false,
        silverMirror: false,
        stageDescription: stage,
        currentEquation: "$\\ce{Zn(s) + Cu^{2+}(aq) -> Zn^{2+}(aq) + Cu(s) v}$ ($E^\\circ = 1.10\\text{ V}$)",
        netIonicEquation: "Anode (-): $\\ce{Zn -> Zn^{2+} + 2e}$ | Cathode (+): $\\ce{Cu^{2+} + 2e -> Cu}$",
      };
    },
    graphPoints: [
      { x: 0, y: 0, label: "Mạch hở (0V)" },
      { x: 0.2, y: 1.1 / 1.5, label: "Sức điện động chuẩn E° = 1.10 V" },
      { x: 10, y: 1.1 / 1.5, label: "Duy trì ổn định 1.10 V" },
    ],
  },
  {
    id: "electrolysis-cuso4",
    name: "Điện phân dung dịch CuSO₄ điện cực trơ (Thoát khí O₂ & bám Cu đỏ)",
    shortName: "Điện phân CuSO₄",
    category: "electrochem",
    grade: 12,
    initialSolution: "Dung dịch Copper(II) sulfate (1 mol CuSO₄)",
    initialFormula: "\\ce{CuSO4}",
    reagent: "Dòng điện 1 chiều (Điện áp U)",
    reagentFormula: "\\ce{e^{-}}",
    reagentMaxMol: 4.0,
    reagentUnit: "F",
    initialColor: "rgba(14, 165, 233, 0.65)",
    initialDescription: "Dung dịch CuSO₄ màu xanh lam với 2 điện cực than chì (Graphite).",
    yAxisLabel: "Khối lượng Cu bám (mol)",
    xAxisLabel: "Điện lượng q (F)",
    calculateState: (q) => {
      const cuMol = Math.min(1.0, q / 2.0);
      const remainingCu = 1.0 - cuMol;
      let stage = "";

      if (q <= 0.05) {
        stage = "Dung dịch CuSO₄ xanh lam ban đầu chưa bật dòng điện.";
      } else if (q < 2.0) {
        stage = "Đang điện phân: Cathode (-) bám kim loại Đồng (Cu) màu đỏ; Anode (+) sủi bọt khí Oxygen (O₂) không màu. Dung dịch nhạt màu dần.";
      } else {
        stage = "Cu²⁺ đã điện phân hết hoàn toàn! Dung dịch chuyển thành H₂SO₄ trong suốt. Tiếp tục điện phân sẽ chỉ điện phân nước (H₂O).";
      }

      return {
        precipitateMol: cuMol,
        metricValue: `${(cuMol * 64).toFixed(1)} g Cu đỏ`,
        precipitateName: "Kim loại Đồng (Cu đỏ)",
        precipitateColor: "rgba(225, 29, 72, 0.95)",
        solutionColor: `rgba(14, 165, 233, ${Math.max(0.1, remainingCu * 0.65)})`,
        gasBubbles: q > 0.05,
        silverMirror: false,
        stageDescription: stage,
        currentEquation: "$\\ce{2CuSO4 + 2H2O ->[dpdd] 2Cu v + O2 ^ + 2H2SO4}$ ($\\ce{Cu}$ đỏ ở Cathode, $\\ce{O2}$ ở Anode)",
        netIonicEquation: "$\\ce{2Cu^{2+} + 2H2O ->[dpdd] 2Cu v + O2 ^ + 4H+}$",
      };
    },
    graphPoints: [
      { x: 0, y: 0 },
      { x: 2, y: 1.0, label: "1 mol Cu bám (64g) khi truyền 2 Faraday" },
      { x: 4, y: 1.0, label: "Lượng Cu bão hòa, bắt đầu điện phân H₂O" },
    ],
  },
];
