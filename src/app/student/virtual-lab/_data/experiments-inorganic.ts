import type { LabExperiment } from "./types";
import { computeTitrationPh } from "./physics";

export const INORGANIC_AND_TITRATION_EXPERIMENTS: LabExperiment[] = [
  // ==========================================================================
  // NHÓM 1: HÓA HỌC VÔ CƠ & ĐỒ THỊ KẾT TỦA KINH ĐIỂN
  // ==========================================================================
  {
    id: "alcl3-naoh",
    name: "AlCl₃ + NaOH (Tạo kết tủa keo trắng Al(OH)₃ và tan trong kiềm dư)",
    shortName: "AlCl₃ + NaOH",
    category: "inorganic",
    grade: 12,
    initialSolution: "Aluminium chloride (1 mol AlCl₃)",
    initialFormula: "\\ce{AlCl3}",
    reagent: "Sodium hydroxide (NaOH)",
    reagentFormula: "\\ce{NaOH}",
    reagentMaxMol: 4.0,
    initialColor: "rgba(148, 163, 184, 0.15)",
    initialDescription: "Dung dịch AlCl₃ 1M trong suốt, không màu trong ống nghiệm.",
    yAxisLabel: "n(kết tủa) (mol)",
    xAxisLabel: "n(NaOH) (mol)",
    calculateState: (x) => {
      let ppt = 0;
      let stage = "";
      let eq = "";
      let net = "";

      if (x <= 0.05) {
        ppt = 0;
        stage = "Dung dịch AlCl₃ ban đầu trong suốt, chưa có phản ứng.";
        eq = "$\\ce{AlCl3 + NaOH}$ (chưa nhỏ thuốc thử)";
        net = "$\\ce{Al^{3+} + 3Cl-}$";
      } else if (x <= 3.0) {
        ppt = x / 3.0;
        stage = "Xuất hiện kết tủa keo trắng Al(OH)₃ tăng dần theo số mol NaOH nhỏ vào (đạt cực đại 1 mol tại 3 mol NaOH).";
        eq = "$\\ce{AlCl3 + 3NaOH -> Al(OH)3 v + 3NaCl}$ (kết tủa keo trắng)";
        net = "$\\ce{Al^{3+} + 3OH- -> Al(OH)3 v}$";
      } else if (x < 4.0) {
        ppt = Math.max(0, 1.0 - (x - 3.0));
        stage = "NaOH dư hòa tan dần kết tủa keo trắng tạo phức tan Sodium tetrahydroxidoaluminate Na[Al(OH)₄].";
        eq = "$\\ce{Al(OH)3 + NaOH -> Na[Al(OH)4]}$";
        net = "$\\ce{Al(OH)3 + OH- -> [Al(OH)4]-}$";
      } else {
        ppt = 0;
        stage = "Kết tủa keo trắng Al(OH)₃ đã tan hoàn toàn, dung dịch trở lại trong suốt đồng nhất.";
        eq = "$\\ce{AlCl3 + 4NaOH -> Na[Al(OH)4] + 3NaCl}$";
        net = "$\\ce{Al^{3+} + 4OH- -> [Al(OH)4]-}$";
      }

      return {
        precipitateMol: Math.min(1.0, Math.max(0, ppt)),
        precipitateName: "Al(OH)₃ (Keo trắng)",
        precipitateColor: "rgba(255, 255, 255, 0.9)",
        solutionColor: "rgba(148, 163, 184, 0.15)",
        gasBubbles: false,
        silverMirror: false,
        stageDescription: stage,
        currentEquation: eq,
        netIonicEquation: net,
      };
    },
    graphPoints: [
      { x: 0, y: 0, label: "Gốc O (0, 0)" },
      { x: 3, y: 1.0, label: "Cực đại: 3 mol NaOH → 1 mol Al(OH)₃" },
      { x: 4, y: 0, label: "Tan hết: 4 mol NaOH → 0 mol" },
    ],
  },
  {
    id: "caoh2-co2",
    name: "Ca(OH)₂ + CO₂ (Sục khí CO₂ vào nước vôi trong và tan khi dư)",
    shortName: "Ca(OH)₂ + CO₂",
    category: "inorganic",
    grade: 11,
    initialSolution: "Nước vôi trong (1 mol Ca(OH)₂)",
    initialFormula: "\\ce{Ca(OH)2}",
    reagent: "Khí Carbon dioxide (CO₂)",
    reagentFormula: "\\ce{CO2}",
    reagentMaxMol: 2.5,
    initialColor: "rgba(148, 163, 184, 0.15)",
    initialDescription: "Dung dịch Ca(OH)₂ (nước vôi trong) trong suốt.",
    yAxisLabel: "n(kết tủa) (mol)",
    xAxisLabel: "n(CO₂) (mol)",
    calculateState: (x) => {
      let ppt = 0;
      let stage = "";
      let eq = "";
      let net = "";

      if (x <= 0.05) {
        ppt = 0;
        stage = "Dung dịch Ca(OH)₂ trong suốt chưa sục khí CO₂.";
        eq = "$\\ce{Ca(OH)2 + CO2}$ (bắt đầu sục khí)";
        net = "$\\ce{Ca^{2+} + 2OH-}$";
      } else if (x <= 1.0) {
        ppt = x;
        stage = "Nước vôi trong vẩn đục do tạo kết tủa trắng mịn CaCO₃, đạt cực đại tại 1 mol CO₂.";
        eq = "$\\ce{CO2 + Ca(OH)2 -> CaCO3 v + H2O}$ (kết tủa trắng)";
        net = "$\\ce{CO2 + Ca^{2+} + 2OH- -> CaCO3 v + H2O}$";
      } else if (x < 2.0) {
        ppt = Math.max(0, 1.0 - (x - 1.0));
        stage = "Khí CO₂ dư tiếp tục sục vào hòa tan kết tủa CaCO₃ tạo muối tan Calcium hydrogencarbonate Ca(HCO₃)₂.";
        eq = "$\\ce{CaCO3 + CO2 + H2O -> Ca(HCO3)2}$";
        net = "$\\ce{CaCO3 + CO2 + H2O -> Ca^{2+} + 2HCO3-}$";
      } else {
        ppt = 0;
        stage = "Toàn bộ kết tủa CaCO₃ đã bị hòa tan hết, dung dịch nước vôi trong trong suốt trở lại.";
        eq = "$\\ce{2CO2 + Ca(OH)2 -> Ca(HCO3)2}$";
        net = "$\\ce{2CO2 + Ca^{2+} + 2OH- -> Ca^{2+} + 2HCO3-}$";
      }

      return {
        precipitateMol: Math.min(1.0, Math.max(0, ppt)),
        precipitateName: "CaCO₃ (Trắng)",
        precipitateColor: "rgba(248, 250, 252, 0.9)",
        solutionColor: "rgba(148, 163, 184, 0.15)",
        gasBubbles: x > 0.05,
        silverMirror: false,
        stageDescription: stage,
        currentEquation: eq,
        netIonicEquation: net,
      };
    },
    graphPoints: [
      { x: 0, y: 0, label: "Bắt đầu (0, 0)" },
      { x: 1, y: 1.0, label: "Vẩn đục cực đại (1 mol CO₂ → 1 mol CaCO₃)" },
      { x: 2, y: 0, label: "Tan hoàn toàn (2 mol CO₂ → 0 mol)" },
    ],
  },
  {
    id: "znso4-baoh2",
    name: "ZnSO₄ + Ba(OH)₂ (Đồ thị 2 kết tủa đồng thời và tan kết tủa lưỡng tính)",
    shortName: "ZnSO₄ + Ba(OH)₂",
    category: "inorganic",
    grade: 12,
    initialSolution: "Zinc sulfate (1 mol ZnSO₄)",
    initialFormula: "\\ce{ZnSO4}",
    reagent: "Barium hydroxide (Ba(OH)₂)",
    reagentFormula: "\\ce{Ba(OH)2}",
    reagentMaxMol: 3.0,
    initialColor: "rgba(148, 163, 184, 0.15)",
    initialDescription: "Dung dịch ZnSO₄ trong suốt không màu.",
    yAxisLabel: "Tổng n(kết tủa) (mol)",
    xAxisLabel: "n(Ba(OH)₂) (mol)",
    calculateState: (x) => {
      let ppt = 0;
      let stage = "";
      let eq = "";
      let net = "";

      if (x <= 0.05) {
        ppt = 0;
        stage = "Dung dịch ZnSO₄ trong suốt ban đầu.";
        eq = "$\\ce{ZnSO4 + Ba(OH)2}$ (chưa nhỏ)";
        net = "$\\ce{Zn^{2+} + SO4^{2-}}$";
      } else if (x <= 1.0) {
        ppt = 2 * x;
        stage = "Xuất hiện đồng thời 2 kết tủa trắng: BaSO₄ và Zn(OH)₂. Đạt cực đại 2.0 mol kết tủa tại 1 mol Ba(OH)₂.";
        eq = "$\\ce{ZnSO4 + Ba(OH)2 -> BaSO4 v + Zn(OH)2 v}$ (2 kết tủa trắng)";
        net = "$\\ce{Ba^{2+} + SO4^{2-} + Zn^{2+} + 2OH- -> BaSO4 v + Zn(OH)2 v}$";
      } else if (x < 2.0) {
        ppt = 2.0 - (x - 1.0);
        stage = "Ba(OH)₂ dư hòa tan dần kết tủa Zn(OH)₂ tạo phức chất tan Ba[Zn(OH)₄]. Kết tủa BaSO₄ giữ nguyên không tan.";
        eq = "$\\ce{Zn(OH)2 + Ba(OH)2 -> Ba[Zn(OH)4]}$";
        net = "$\\ce{Zn(OH)2 + 2OH- -> [Zn(OH)4]^{2-}}$";
      } else {
        ppt = 1.0;
        stage = "Zn(OH)₂ đã tan hết hoàn toàn. Lượng kết tủa cố định không đổi là 1.0 mol BaSO₄.";
        eq = "$\\ce{ZnSO4 + 2Ba(OH)2 -> BaSO4 v + Ba[Zn(OH)4]}$";
        net = "$\\ce{Zn^{2+} + SO4^{2-} + Ba^{2+} + 4OH- -> BaSO4 v + [Zn(OH)4]^{2-}}$";
      }

      return {
        precipitateMol: Math.min(1.0, ppt / 2.0),
        metricValue: `${ppt.toFixed(2)} mol`,
        precipitateName: ppt > 1.0 ? "BaSO₄ + Zn(OH)₂ (Trắng)" : "BaSO₄ (Trắng không tan)",
        precipitateColor: "rgba(241, 245, 249, 0.95)",
        solutionColor: "rgba(148, 163, 184, 0.15)",
        gasBubbles: false,
        silverMirror: false,
        stageDescription: stage,
        currentEquation: eq,
        netIonicEquation: net,
      };
    },
    graphPoints: [
      { x: 0, y: 0, label: "(0, 0)" },
      { x: 1, y: 1.0, label: "Cực đại 2 mol kết tủa (BaSO₄ + Zn(OH)₂)" },
      { x: 2, y: 0.5, label: "Zn(OH)₂ tan hết, còn 1 mol BaSO₄" },
      { x: 3, y: 0.5, label: "Không đổi khi dư Ba(OH)₂" },
    ],
  },
  {
    id: "cuso4-nh3",
    name: "CuSO₄ + NH₃ (Kết tủa xanh lam Cu(OH)₂ tan tạo phức xanh thẫm)",
    shortName: "CuSO₄ + NH₃",
    category: "inorganic",
    grade: 12,
    initialSolution: "Copper(II) sulfate (1 mol CuSO₄)",
    initialFormula: "\\ce{CuSO4}",
    reagent: "Dung dịch Ammonia (NH₃)",
    reagentFormula: "\\ce{NH3}",
    reagentMaxMol: 6.0,
    initialColor: "rgba(14, 165, 233, 0.45)",
    initialDescription: "Dung dịch CuSO₄ màu xanh lam đặc trưng của ion Cu²⁺.",
    yAxisLabel: "n(kết tủa) (mol)",
    xAxisLabel: "n(NH₃) (mol)",
    calculateState: (x) => {
      let ppt = 0;
      let stage = "";
      let solColor = "rgba(14, 165, 233, 0.45)";

      if (x <= 0.05) {
        ppt = 0;
        stage = "Dung dịch CuSO₄ xanh lam ban đầu.";
      } else if (x <= 2.0) {
        ppt = x / 2.0;
        stage = "Tạo kết tủa màu xanh lam Cu(OH)₂ tăng dần khi nhỏ dung dịch NH₃.";
      } else if (x < 6.0) {
        ppt = Math.max(0, 1.0 - (x - 2.0) / 4.0);
        stage = "NH₃ dư hòa tan dần kết tủa Cu(OH)₂ tạo phức chất tetraamminecopper(II) [Cu(NH₃)₄]²⁺ có màu xanh thẫm (lam đậm).";
        solColor = "rgba(30, 58, 138, 0.85)";
      } else {
        ppt = 0;
        stage = "Kết tủa Cu(OH)₂ tan hoàn toàn, thu được dung dịch phức chất [Cu(NH₃)₄]SO₄ màu xanh thẫm trong suốt.";
        solColor = "rgba(30, 58, 138, 0.95)";
      }

      return {
        precipitateMol: Math.min(1.0, Math.max(0, ppt)),
        precipitateName: "Cu(OH)₂ (Xanh lam)",
        precipitateColor: "rgba(6, 182, 212, 0.95)",
        solutionColor: solColor,
        gasBubbles: false,
        silverMirror: false,
        stageDescription: stage,
        currentEquation:
          x <= 2.0
            ? "$\\ce{CuSO4 + 2NH3 + 2H2O -> Cu(OH)2 v + (NH4)2SO4}$ (kết tủa xanh lam)"
            : "$\\ce{Cu(OH)2 + 4NH3 -> [Cu(NH3)4](OH)2}$ (phức xanh thẫm)",
        netIonicEquation:
          x <= 2.0
            ? "$\\ce{Cu^{2+} + 2NH3 + 2H2O -> Cu(OH)2 v + 2NH4+}$"
            : "$\\ce{Cu(OH)2 + 4NH3 -> [Cu(NH3)4]^{2+} + 2OH-}$",
      };
    },
    graphPoints: [
      { x: 0, y: 0 },
      { x: 2, y: 1.0, label: "Cực đại kết tủa xanh lam (2 mol NH₃)" },
      { x: 6, y: 0, label: "Tan hết tạo phức xanh thẫm (6 mol NH₃)" },
    ],
  },
  {
    id: "fecl3-naoh",
    name: "FeCl₃ + NaOH (Tạo kết tủa nâu đỏ Fe(OH)₃ không tan trong kiềm dư)",
    shortName: "FeCl₃ + NaOH",
    category: "inorganic",
    grade: 12,
    initialSolution: "Iron(III) chloride (1 mol FeCl₃)",
    initialFormula: "\\ce{FeCl3}",
    reagent: "Sodium hydroxide (NaOH)",
    reagentFormula: "\\ce{NaOH}",
    reagentMaxMol: 5.0,
    initialColor: "rgba(217, 119, 6, 0.4)",
    initialDescription: "Dung dịch FeCl₃ màu vàng nâu của ion Fe³⁺.",
    yAxisLabel: "n(kết tủa) (mol)",
    xAxisLabel: "n(NaOH) (mol)",
    calculateState: (x) => {
      const ppt = Math.min(1.0, x / 3.0);
      let stage = "";
      if (x <= 0.05) {
        stage = "Dung dịch FeCl₃ màu vàng nâu ban đầu.";
      } else if (x < 3.0) {
        stage = "Nhỏ NaOH xuất hiện kết tủa màu nâu đỏ Fe(OH)₃ tăng dần.";
      } else {
        stage = "Đạt lượng kết tủa cực đại (1 mol Fe(OH)₃). Vì Fe(OH)₃ không có tính lưỡng tính nên kết tủa KHÔNG tan trong NaOH dư!";
      }

      return {
        precipitateMol: ppt,
        precipitateName: "Fe(OH)₃ (Nâu đỏ)",
        precipitateColor: "rgba(180, 83, 9, 0.95)",
        solutionColor: x >= 3.0 ? "rgba(148, 163, 184, 0.15)" : "rgba(217, 119, 6, 0.3)",
        gasBubbles: false,
        silverMirror: false,
        stageDescription: stage,
        currentEquation: "$\\ce{FeCl3 + 3NaOH -> Fe(OH)3 v + 3NaCl}$ (kết tủa nâu đỏ)",
        netIonicEquation: "$\\ce{Fe^{3+} + 3OH- -> Fe(OH)3 v}$",
      };
    },
    graphPoints: [
      { x: 0, y: 0 },
      { x: 3, y: 1.0, label: "Cực đại kết tủa nâu đỏ (3 mol NaOH)" },
      { x: 5, y: 1.0, label: "Kết tủa không đổi khi NaOH dư" },
    ],
  },
  {
    id: "fe-h2so4",
    name: "Fe + H₂SO₄ loãng (Phản ứng sinh bọt khí H₂ mãnh liệt & tạo Fe²⁺)",
    shortName: "Fe + H₂SO₄ loãng",
    category: "inorganic",
    grade: 10,
    initialSolution: "Đinh sắt / Bột sắt (1 mol Fe)",
    initialFormula: "\\ce{Fe}",
    reagent: "Dung dịch Sulfuric acid loãng (H₂SO₄)",
    reagentFormula: "\\ce{H2SO4}",
    reagentMaxMol: 2.0,
    initialColor: "rgba(148, 163, 184, 0.15)",
    initialDescription: "Mảnh kim loại sắt (Fe) màu xám ở đáy ống nghiệm.",
    yAxisLabel: "V(khí H₂) (Lít đkc)",
    xAxisLabel: "n(H₂SO₄) (mol)",
    calculateState: (x) => {
      const reacted = Math.min(1.0, x);
      const litH2 = reacted * 24.79;
      let stage = "";

      if (x <= 0.05) {
        stage = "Chưa nhỏ acid H₂SO₄ vào ống nghiệm.";
      } else if (x < 1.0) {
        stage = `Bọt khí Hydrogen (H₂) sủi bọt mãnh liệt trên bề mặt kim loại Fe. Dung dịch chuyển dần sang màu xanh rêu nhạt của ion Fe²⁺. Thu được ${(reacted * 24.79).toFixed(1)} Lít H₂ (đkc).`;
      } else {
        stage = "1 mol Fe đã tan hết hoàn toàn! Thu được tối đa 24.79 Lít khí H₂ (đkc). Acid dư không làm khí sinh thêm.";
      }

      return {
        precipitateMol: Math.max(0, 1.0 - reacted),
        metricValue: `${litH2.toFixed(1)} L H₂`,
        precipitateName: reacted >= 1.0 ? "Đã tan hết" : "Kim loại Fe (xám)",
        precipitateColor: "rgba(71, 85, 105, 0.95)",
        solutionColor: reacted > 0.05 ? "rgba(16, 185, 129, 0.35)" : "rgba(148, 163, 184, 0.15)",
        gasBubbles: x > 0.05 && reacted < 1.0,
        silverMirror: false,
        stageDescription: stage,
        currentEquation: "$\\ce{Fe + H2SO4 -> FeSO4 + H2 ^}$ (acid loãng, dung dịch xanh rêu nhạt)",
        netIonicEquation: "$\\ce{Fe + 2H+ -> Fe^{2+} + H2 ^}$",
      };
    },
    graphPoints: [
      { x: 0, y: 0 },
      { x: 1, y: 1.0, label: "Tan hết 1 mol Fe → 24.79 L khí H₂" },
      { x: 2, y: 1.0, label: "Lượng khí không đổi khi acid dư" },
    ],
  },
  {
    id: "halogen-agno3",
    name: "Phân biệt ion Halide (Cl⁻, Br⁻, I⁻) với dung dịch AgNO₃",
    shortName: "Halide + AgNO₃",
    category: "inorganic",
    grade: 10,
    initialSolution: "Dung dịch hỗn hợp ion Halide (1 mol Cl⁻, Br⁻, I⁻)",
    initialFormula: "\\ce{NaCl + NaBr + NaI}",
    reagent: "Silver nitrate (AgNO₃)",
    reagentFormula: "\\ce{AgNO3}",
    reagentMaxMol: 3.0,
    initialColor: "rgba(148, 163, 184, 0.15)",
    initialDescription: "Dung dịch muối Halide trong suốt không màu.",
    yAxisLabel: "Tổng n(kết tủa) (mol)",
    xAxisLabel: "n(AgNO₃) (mol)",
    calculateState: (x) => {
      let stage = "";
      let pptName = "AgX";
      let pptColor = "rgba(255, 255, 255, 0.9)";

      if (x <= 0.05) {
        stage = "Dung dịch Halide ban đầu chưa nhỏ thuốc thử.";
      } else if (x <= 1.0) {
        stage = "Ion I⁻ kết tủa trước tiên tạo AgI kết tủa màu vàng đậm không tan trong NH₃.";
        pptName = "AgI (Vàng đậm)";
        pptColor = "rgba(234, 179, 8, 0.95)";
      } else if (x <= 2.0) {
        stage = "Ion Br⁻ tiếp tục kết tủa tạo AgBr kết tủa màu vàng nhạt (ít tan trong NH₃).";
        pptName = "AgI + AgBr (Vàng nhạt)";
        pptColor = "rgba(253, 224, 71, 0.95)";
      } else {
        stage = "Ion Cl⁻ kết tủa tạo AgCl kết tủa màu trắng (tan hoàn toàn trong NH₃ dư tạo phức).";
        pptName = "AgI + AgBr + AgCl (Trắng)";
        pptColor = "rgba(248, 250, 252, 0.95)";
      }

      return {
        precipitateMol: Math.min(1.0, x / 3.0),
        metricValue: `${Math.min(3, x).toFixed(2)} mol AgX`,
        precipitateName: pptName,
        precipitateColor: pptColor,
        solutionColor: "rgba(148, 163, 184, 0.15)",
        gasBubbles: false,
        silverMirror: false,
        stageDescription: stage,
        currentEquation: "$\\ce{AgNO3 + NaX -> AgX v + NaNO3}$ (kết tủa màu đặc trưng)",
        netIonicEquation: "$\\ce{Ag+ + X- -> AgX v}$ ($\\ce{Cl-}$ trắng, $\\ce{Br-}$ vàng nhạt, $\\ce{I-}$ vàng đậm)",
      };
    },
    graphPoints: [
      { x: 0, y: 0 },
      { x: 1, y: 0.33, label: "1 mol AgI (Vàng đậm)" },
      { x: 2, y: 0.67, label: "Thêm 1 mol AgBr (Vàng nhạt)" },
      { x: 3, y: 1.0, label: "Thêm 1 mol AgCl (Trắng)" },
    ],
  },

  // ==========================================================================
  // NHÓM 2: CHUẨN ĐỘ ACID - BASE (BƯỚC NHẢY pH & ĐỔI MÀU CHỈ THỊ)
  // ==========================================================================
  {
    id: "titration-hcl-naoh",
    name: "Chuẩn độ dung dịch HCl bằng NaOH (Chỉ thị Phenolphthalein hồng)",
    shortName: "Chuẩn độ HCl + NaOH",
    category: "titration",
    grade: 11,
    initialSolution: "Dung dịch HCl 0.1M (100 mL, 0.01 mol H⁺)",
    initialFormula: "\\ce{HCl (100 mL, 0.1M)}",
    reagent: "Dung dịch chuẩn NaOH 0.1M",
    reagentFormula: "\\ce{NaOH 0.1M}",
    reagentMaxMol: 200,
    reagentUnit: "mL",
    initialColor: "rgba(148, 163, 184, 0.15)",
    initialDescription: "Dung dịch acid HCl có sẵn vài giọt chỉ thị Phenolphthalein (không màu trong acid).",
    yAxisLabel: "Giá trị pH dung dịch",
    xAxisLabel: "V(NaOH) nhỏ vào (mL)",
    calculateState: (v) => {
      const pH = computeTitrationPh(v);
      let solColor = "rgba(148, 163, 184, 0.15)";
      let stage = "";

      if (v < 90) {
        solColor = "rgba(148, 163, 184, 0.15)";
        stage = `pH = ${pH.toFixed(2)}: Dung dịch có tính acid mạnh, chỉ thị Phenolphthalein hoàn toàn không màu.`;
      } else if (v < 100) {
        solColor = "rgba(148, 163, 184, 0.15)";
        stage = `pH = ${pH.toFixed(2)}: Tiến sát điểm tương đương (100 mL), dung dịch vẫn chưa đổi màu.`;
      } else if (v <= 101) {
        solColor = "rgba(244, 114, 182, 0.75)";
        stage = `ĐIỂM TƯƠNG ĐƯƠNG (100 mL, pH = ${pH.toFixed(2)}): Điểm bước nhảy chuẩn độ! Chỉ thị Phenolphthalein chuyển sang MÀU HỒNG CÁNH SEN.`;
      } else {
        solColor = "rgba(236, 72, 153, 0.9)";
        stage = `pH = ${pH.toFixed(2)}: NaOH dư mạnh, dung dịch giữ màu hồng cánh sen đậm ổn định.`;
      }

      return {
        precipitateMol: pH / 14.0,
        metricValue: `pH = ${pH.toFixed(2)}`,
        precipitateName: v >= 100 ? "Phenolphthalein hồng cánh sen" : "Không màu",
        precipitateColor: "rgba(244, 114, 182, 0.95)",
        solutionColor: solColor,
        gasBubbles: false,
        silverMirror: false,
        stageDescription: stage,
        currentEquation: "$\\ce{HCl + NaOH -> NaCl + H2O}$",
        netIonicEquation: "$\\ce{H+ + OH- -> H2O}$",
      };
    },
    graphPoints: [
      { x: 0, y: computeTitrationPh(0) / 14, label: "pH=1.00 (Ban đầu)" },
      { x: 50, y: computeTitrationPh(50) / 14, label: "pH=1.48" },
      { x: 90, y: computeTitrationPh(90) / 14, label: "pH=2.28" },
      { x: 99, y: computeTitrationPh(99) / 14, label: "pH=3.30" },
      { x: 100, y: 0.5, label: "Điểm tương đương (100 mL, pH=7.00)" },
      { x: 101, y: computeTitrationPh(101) / 14, label: "pH=10.70 (Vọt qua 8.3 hồng)" },
      { x: 110, y: computeTitrationPh(110) / 14, label: "pH=11.68" },
      { x: 200, y: computeTitrationPh(200) / 14, label: "pH=12.52 (Kiềm dư)" },
    ],
  },
];
