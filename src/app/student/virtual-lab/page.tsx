"use client";

import React, { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import {
  FlaskConical,
  Droplets,
  RotateCcw,
  Sparkles,
  Info,
  TrendingUp,
  Sliders,
  Play,
  Flame,
  CheckCircle2,
  Atom,
  Zap,
  Layers,
  Thermometer,
  TestTube,
  Activity,
  Scale,
  Bot,
  ArrowRight,
  RefreshCw,
  Send,
} from "lucide-react";
import { ChemFormula } from "@/components/chem/ChemFormula";
import { completeQuest, setActiveGamificationUser } from "@/lib/gamification";
import { useSessionGuard } from "@/components/security/SessionGuardProvider";

export type LabCategory = "all" | "inorganic" | "titration" | "organic" | "electrochem";

function computeTitrationPh(vMl: number): number {
  const v = Math.max(0, Math.min(200, vMl));
  if (v < 100) {
    const concH = ((100 - v) * 0.1) / (100 + v);
    return Math.max(0, Math.min(7, -Math.log10(Math.max(concH, 1e-7))));
  }
  if (v === 100) return 7.0;
  const concOh = ((v - 100) * 0.1) / (100 + v);
  return Math.max(7, Math.min(14, 14 + Math.log10(Math.max(concOh, 1e-7))));
}

interface LabExperiment {
  id: string;
  name: string;
  shortName: string;
  category: "inorganic" | "titration" | "organic" | "electrochem";
  grade: number;
  initialSolution: string;
  initialFormula: string;
  reagent: string;
  reagentFormula: string;
  reagentMaxMol: number;
  reagentUnit?: string;
  initialColor: string;
  initialDescription: string;
  yAxisLabel?: string;
  xAxisLabel?: string;
  calculateState: (reagentMol: number) => {
    precipitateMol: number; // 0..1 scale for visual height / metric
    metricValue?: string; // e.g. "pH = 8.3" or "E = 1.10 V"
    precipitateName: string;
    precipitateColor: string;
    solutionColor: string;
    gasBubbles: boolean;
    silverMirror: boolean;
    stageDescription: string;
    currentEquation: string;
    netIonicEquation: string;
  };
  graphPoints: Array<{ x: number; y: number; label?: string }>;
}

const EXPERIMENTS: LabExperiment[] = [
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
        // Cả 2 kết tủa tạo thành: 1 mol BaSO4 + x mol Zn(OH)2 -> cực đại 2 mol tại x = 1
        ppt = 2 * x;
        stage = "Xuất hiện đồng thời 2 kết tủa trắng: BaSO₄ và Zn(OH)₂. Đạt cực đại 2.0 mol kết tủa tại 1 mol Ba(OH)₂.";
        eq = "$\\ce{ZnSO4 + Ba(OH)2 -> BaSO4 v + Zn(OH)2 v}$ (2 kết tủa trắng)";
        net = "$\\ce{Ba^{2+} + SO4^{2-} + Zn^{2+} + 2OH- -> BaSO4 v + Zn(OH)2 v}$";
      } else if (x < 2.0) {
        // Ba(OH)2 hòa tan Zn(OH)2: Zn(OH)2 + Ba(OH)2 -> Ba[Zn(OH)4]. BaSO4 không đổi = 1 mol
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
        precipitateMol: Math.max(0, 1.0 - reacted), // Kim loại Fe tan dần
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
    reagentMaxMol: 200, // mL
    reagentUnit: "mL",
    initialColor: "rgba(148, 163, 184, 0.15)",
    initialDescription: "Dung dịch acid HCl có sẵn vài giọt chỉ thị Phenolphthalein (không màu trong acid).",
    yAxisLabel: "Giá trị pH dung dịch",
    xAxisLabel: "V(NaOH) nhỏ vào (mL)",
    calculateState: (v) => {
      // v (mL) từ 0 đến 200 (100 mL HCl 0.1M chuẩn độ bằng NaOH 0.1M -> điểm tương đương tại 100 mL)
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
        solColor = "rgba(168, 85, 247, 0.6)"; // Tím nhạt
      } else {
        stage = "Các liên kết peptide đã tạo phức hoàn toàn với ion đồng, dung dịch chuyển sang MÀU TÍM ĐẶC TRƯNG (Phản ứng màu Biuret nhận biết protein)!";
        solColor = "rgba(126, 34, 206, 0.95)"; // Tím đậm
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
    initialColor: "rgba(234, 88, 12, 0.85)", // Da cam đỏ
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
        stage = `Khí Ethylene sục vào phá vỡ liên kết pi (C=C), dung dịch da cam nhạt màu dần do Br₂ phản ứng tạo 1,2-dibromoethane.`;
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
    reagentMaxMol: 10.0, // phút hoạt động
    reagentUnit: "phút",
    initialColor: "rgba(14, 165, 233, 0.45)",
    initialDescription: "Hai nửa pin Zn/Zn²⁺ và Cu/Cu²⁺ nối qua cầu muối KCl và vôn kế.",
    yAxisLabel: "Sức điện động Pin E (V)",
    xAxisLabel: "Thời gian phóng điện (phút)",
    calculateState: (t) => {
      const voltage = t > 0.05 ? 1.10 : 0.0;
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
    reagentMaxMol: 4.0, // Faraday
    reagentUnit: "F",
    initialColor: "rgba(14, 165, 233, 0.65)", // Xanh lam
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
        stage = `Đang điện phân: Cathode (-) bám kim loại Đồng (Cu) màu đỏ; Anode (+) sủi bọt khí Oxygen (O₂) không màu. Dung dịch nhạt màu dần.`;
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

// ============================================================================
// CHUYÊN BIỆT HÓA MÔ HÌNH THÍ NGHIỆM THEO TỪNG THỂ LOẠI (MODULAR APPARATUS)
// ============================================================================

/** 1. MÔ HÌNH BÌNH ĐIỆN PHÂN DUNG DỊCH CUSO4 & NGUỒN ĐIỆN 1 CHIỀU (HYPER-REALISTIC) */
function ElectrolysisApparatus({
  q,
  solutionColor,
}: {
  q: number;
  solutionColor: string;
}) {
  const isOperating = q > 0.05;
  const cuDepositionRatio = Math.min(1.0, q / 2.0); // 0 đến 1.0 (1 mol Cu)
  const isDepleted = q >= 2.0;
  const voltage = isOperating ? "6.00 V" : "0.00 V";
  const current = isOperating ? (isDepleted ? "1.20 A" : "2.85 A") : "0.00 A";

  return (
    <div className="relative w-full h-80 sm:h-96 flex flex-col items-center justify-between p-4 bg-gradient-to-b from-slate-950 via-[#0a0f1d] to-slate-950 rounded-2xl border border-slate-800 overflow-hidden select-none shadow-2xl">
      {/* Background Studio Lighting & Grid */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-blue-900/15 via-transparent to-transparent pointer-events-none" />

      {/* 1. TRẠM NGUỒN ĐIỆN 1 CHIỀU CHUYÊN NGHIỆP (DC POWER SUPPLY BENCH) */}
      <div className="relative z-20 w-72 sm:w-80 bg-gradient-to-b from-slate-800 via-slate-900 to-slate-950 border-2 border-slate-600 rounded-xl p-3 shadow-2xl flex items-center justify-between">
        {/* Nút nguồn & Đèn LED chỉ thị */}
        <div className="flex items-center gap-2">
          <div className="relative flex items-center justify-center">
            <div
              className={`w-3.5 h-3.5 rounded-full ${
                isOperating
                  ? "bg-emerald-400 shadow-lg shadow-emerald-400/90 animate-pulse"
                  : "bg-rose-500/80 shadow-inner"
              }`}
            />
            {isOperating && (
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
            )}
          </div>
          <div>
            <span className="text-[10px] font-mono font-black text-white block leading-tight">
              DC POWER STATION
            </span>
            <span className="text-[8px] font-mono text-slate-400">
              {isOperating ? "MẠCH KÍN • ĐANG ĐIỆN PHÂN" : "MẠCH HỞ • CHƯA BẬT NGUỒN"}
            </span>
          </div>
        </div>

        {/* Màn hình hiển thị số LED Digital Dual Display */}
        <div className="bg-black/95 px-3 py-1 rounded-lg border border-emerald-500/40 shadow-inner flex items-center gap-3">
          <div className="text-center font-mono">
            <span className="text-[8px] text-slate-400 block font-bold">VOLT</span>
            <span className="text-xs font-black text-emerald-400 tracking-wider">
              {voltage}
            </span>
          </div>
          <div className="w-[1px] h-5 bg-slate-800" />
          <div className="text-center font-mono">
            <span className="text-[8px] text-slate-400 block font-bold">AMPERE</span>
            <span className="text-xs font-black text-cyan-400 tracking-wider">
              {current}
            </span>
          </div>
        </div>

        {/* 2 Cọc cắm giắc bắp chuối: Cực Dương Đỏ (+) & Cực Âm Đen (-) */}
        <div className="flex items-center gap-2.5">
          <div className="flex flex-col items-center gap-0.5" title="Cực Dương Anode (+)">
            <span className="text-[9px] font-black text-rose-400">+</span>
            <div className="w-4 h-4 rounded-full bg-gradient-to-br from-rose-500 to-rose-700 border border-rose-300 shadow-md flex items-center justify-center">
              <div className="w-1.5 h-1.5 rounded-full bg-black/80" />
            </div>
          </div>
          <div className="flex flex-col items-center gap-0.5" title="Cực Âm Cathode (-)">
            <span className="text-[9px] font-black text-slate-300">-</span>
            <div className="w-4 h-4 rounded-full bg-gradient-to-br from-slate-700 to-slate-950 border border-slate-500 shadow-md flex items-center justify-center">
              <div className="w-1.5 h-1.5 rounded-full bg-black/80" />
            </div>
          </div>
        </div>
      </div>

      {/* 2. DÂY DẪN ĐIỆN MỀM CÓ DÒNG ELECTRON CHẠY XUỐNG ĐIỆN CỰC */}
      <div className="relative w-60 sm:w-68 h-10 pointer-events-none z-10 flex justify-between px-6 -mt-1">
        {/* Dây Dương Đỏ (+) nối Anode */}
        <svg className="w-1/2 h-full overflow-visible">
          <path
            d="M 16 0 C 16 18, 30 20, 32 40"
            fill="none"
            stroke="#ef4444"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          {isOperating && (
            <circle cx="24" cy="20" r="3" fill="#fca5a5" className="animate-ping" />
          )}
        </svg>

        {/* Dây Âm Đen (-) nối Cathode kèm electron e- */}
        <svg className="w-1/2 h-full overflow-visible">
          <path
            d="M 68 0 C 68 18, 54 20, 52 40"
            fill="none"
            stroke="#64748b"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          {isOperating && (
            <circle cx="60" cy="20" r="3" fill="#38bdf8" className="animate-ping" />
          )}
        </svg>
      </div>

      {/* 3. CỐC THỦY TINH BEAKER CHUYÊN NGHIỆP CHỨA DUNG DỊCH & ĐIỆN CỰC */}
      <div className="relative w-64 sm:w-72 h-48 sm:h-54 rounded-b-3xl border-4 border-slate-300/50 bg-slate-900/25 backdrop-blur-md shadow-2xl flex flex-col justify-end overflow-hidden">
        {/* Vành miệng cốc Beaker mạ thủy tinh bóng */}
        <div className="absolute top-0 inset-x-0 h-2.5 bg-slate-200/40 border-b border-white/20 z-20 pointer-events-none" />

        {/* Vạch chia độ thể tích thủy tinh 50, 100, 150, 200 mL */}
        <div className="absolute top-8 right-2 flex flex-col justify-between h-32 text-[7px] font-mono text-slate-300/80 pointer-events-none z-20 border-r border-white/30 pr-1 select-none">
          <span>- 200 mL</span>
          <span>- 150 mL</span>
          <span>- 100 mL</span>
          <span>- 50 mL</span>
        </div>

        {/* Vệt phản quang thủy tinh Specular Glare */}
        <div className="absolute top-0 left-2 w-2 h-full bg-white/25 rounded-full z-20 pointer-events-none" />
        <div className="absolute top-0 right-3 w-1 h-full bg-white/10 rounded-full z-20 pointer-events-none" />

        {/* KHUNG CẮM 2 ĐIỆN CỰC GRAPHITE (THAN CHÌ) */}
        <div className="absolute inset-0 z-15 flex justify-between px-10 pt-2 pointer-events-none">
          {/* ANODE (+) TRÁI: Than chì trơ thoát khí O2 */}
          <div className="relative flex flex-col items-center w-10">
            <span className="text-[9px] font-mono font-black text-rose-300 bg-slate-950/95 px-2 py-0.5 rounded-full border border-rose-500/50 -mt-2 shadow-md">
              ANODE (+)
            </span>
            {/* Đầu kẹp kim loại cực dương */}
            <div className="w-5 h-3.5 bg-gradient-to-r from-rose-600 to-rose-700 rounded-t border border-rose-400 shadow mt-0.5" />
            {/* Thân điện cực than chì Graphite đen mờ */}
            <div className="w-5 h-40 bg-gradient-to-r from-slate-800 via-slate-700 to-slate-900 rounded-b shadow-2xl border border-slate-600 relative overflow-hidden flex flex-col justify-around items-center">
              {/* Luồng bọt khí Oxygen sủi tăm liên tục khi có dòng điện */}
              {isOperating && (
                <div className="absolute inset-0 flex flex-col justify-around items-center overflow-hidden">
                  <div className="w-2 h-2 rounded-full bg-white animate-bounce delay-75 shadow-sm" />
                  <div className="w-2.5 h-2.5 rounded-full bg-cyan-100/90 animate-ping delay-150 shadow-sm" />
                  <div className="w-2 h-2 rounded-full bg-white animate-bounce delay-300 shadow-sm" />
                  <div className="w-1.5 h-1.5 rounded-full bg-white animate-ping delay-200 shadow-sm" />
                  <div className="w-2.5 h-2.5 rounded-full bg-white animate-bounce delay-500 shadow-sm" />
                </div>
              )}
            </div>
            {/* Nhãn khí O2 sủi bọt */}
            {isOperating && (
              <span className="absolute bottom-3 -left-4 text-[9px] font-mono font-bold text-cyan-300 bg-slate-950/90 px-2 py-0.5 rounded-full border border-cyan-500/50 shadow-lg whitespace-nowrap animate-pulse">
                O₂ ↑ sủi bọt
              </span>
            )}
          </div>

          {/* CATHODE (-) PHẢI: Than chì bám kim loại Đồng đỏ sáng bóng */}
          <div className="relative flex flex-col items-center w-10">
            <span className="text-[9px] font-mono font-black text-cyan-300 bg-slate-950/95 px-2 py-0.5 rounded-full border border-cyan-500/50 -mt-2 shadow-md">
              CATHODE (-)
            </span>
            {/* Đầu kẹp kim loại cực âm */}
            <div className="w-5 h-3.5 bg-gradient-to-r from-slate-700 to-slate-800 rounded-t border border-slate-500 shadow mt-0.5" />
            {/* Thân điện cực than chì bám đồng đỏ */}
            <div className="w-5 h-40 bg-gradient-to-r from-slate-800 via-slate-700 to-slate-900 rounded-b shadow-2xl border border-slate-600 relative overflow-hidden flex flex-col justify-end">
              {/* Lớp kim loại Đồng (Cu) kết tinh bám màu đỏ cam kim loại */}
              <div
                className="w-full bg-gradient-to-r from-amber-700 via-red-600 to-orange-600 transition-all duration-700 shadow-2xl relative"
                style={{
                  height: `${cuDepositionRatio * 86}%`,
                  opacity: cuDepositionRatio > 0 ? 0.98 : 0,
                  boxShadow: cuDepositionRatio > 0 ? "0 0 16px rgba(220, 38, 38, 0.85)" : "none",
                }}
              >
                {/* Vân kết tinh kim loại đồng */}
                <div className="absolute inset-0 bg-[radial-gradient(#f97316_1px,transparent_1px)] [background-size:4px_4px] opacity-40" />
              </div>
            </div>
            {/* Nhãn lượng Đồng bám */}
            {cuDepositionRatio > 0 && (
              <span className="absolute bottom-3 -right-6 text-[9px] font-mono font-bold text-amber-300 bg-slate-950/90 px-2 py-0.5 rounded-full border border-amber-500/50 shadow-lg whitespace-nowrap">
                Cu bám đỏ ({(cuDepositionRatio * 64).toFixed(1)}g)
              </span>
            )}
          </div>
        </div>

        {/* LỚP DUNG DỊCH ĐIỆN PHÂN (MÀU XANH LAM NHẠT DẦN KHI ĐIỆN PHÂN HẾT CU2+) */}
        <div
          className="w-full transition-all duration-1000 flex flex-col justify-end relative z-10"
          style={{
            height: "75%",
            backgroundColor: solutionColor,
            boxShadow: `inset 0 0 24px ${solutionColor}`,
          }}
        >
          {/* Bề mặt Meniscus chất lỏng */}
          <div className="w-full h-3 bg-white/30 rounded-full absolute -top-1.5 left-0 shadow-sm" />

          {/* Dải thông tin dung dịch đáy cốc */}
          <div className="w-full text-center pb-2 text-[10px] font-mono font-bold text-slate-200 bg-slate-950/60 backdrop-blur-sm py-1 border-t border-white/10">
            {isDepleted ? (
              <span className="text-emerald-300 font-black">
                Dung dịch H₂SO₄ không màu (Cu²⁺ đã điện phân hết hoàn toàn)
              </span>
            ) : (
              <span className="text-cyan-200">
                Dung dịch CuSO₄ màu xanh lam • [Cu²⁺] giảm dần
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/** 2. MÔ HÌNH PIN ĐIỆN HÓA GALVANI (ZN - CU & CẦU MUỐI KCL) CHÂN THỰC 3D */
function GalvanicCellApparatus({
  t,
}: {
  t: number;
}) {
  const isOperating = t > 0.05;
  const voltage = isOperating ? "1.10 V" : "0.00 V";

  return (
    <div className="relative w-full h-80 sm:h-96 flex flex-col items-center justify-between p-4 bg-gradient-to-b from-slate-950 via-[#0a0f1d] to-slate-950 rounded-2xl border border-slate-800 overflow-hidden select-none shadow-2xl">
      {/* Background Ambient Studio Lighting */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-amber-900/15 via-transparent to-transparent pointer-events-none" />

      {/* 1. ĐIỆN THẾ KẾ / VÔN KẾ KỸ THUẬT SỐ ĐỈNH CAO (HIGH-PRECISION VOLTMETER) */}
      <div className="relative z-20 w-64 sm:w-72 bg-gradient-to-b from-slate-800 via-slate-900 to-slate-950 border-2 border-amber-500/50 rounded-xl p-3 shadow-2xl flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400 shadow-md">
            <Zap className="w-4 h-4 animate-bounce" />
          </div>
          <div>
            <span className="text-[10px] font-mono font-black text-amber-300 block leading-tight">
              DIGITAL VOLTMETER
            </span>
            <span className="text-[8px] font-mono text-slate-400">
              {isOperating ? "MẠCH KÍN • ĐO SỨC ĐIỆN ĐỘNG" : "MẠCH HỞ • CHƯA NỐI CẦU MUỐI"}
            </span>
          </div>
        </div>

        {/* LED Màn hình đo điện thế pin */}
        <div className="bg-black/95 px-3 py-1 rounded-lg border border-amber-500/40 shadow-inner flex flex-col items-center">
          <span className="text-[8px] font-mono text-slate-400 font-bold">SỨC ĐIỆN ĐỘNG (E°)</span>
          <span className="text-sm font-mono font-black text-amber-400 tracking-wider">
            {voltage}
          </span>
        </div>
      </div>

      {/* 2. DÂY NỐI TỪ VÔN KẾ XUỐNG 2 THANH KIM LOẠI KÈM DÒNG ELECTRON DI CHUYỂN */}
      <div className="relative w-full max-w-md h-9 flex justify-between px-12 pointer-events-none z-10 -mt-1">
        {/* Dây Trái nối cực Kẽm (Zn) */}
        <svg className="w-1/3 h-full overflow-visible">
          <path d="M 45 0 C 45 15, 25 20, 25 36" fill="none" stroke="#94a3b8" strokeWidth="3" />
        </svg>

        {/* Mũi tên và hoạt ảnh dòng hạt electron (e-) di chuyển từ Trái (Zn) sang Phải (Cu) */}
        {isOperating ? (
          <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-950/90 border border-cyan-500/50 self-center shadow-lg animate-pulse">
            <span className="text-[9px] font-mono font-black text-cyan-300">DÒNG e⁻</span>
            <div className="flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-yellow-400 animate-ping" />
              <span className="text-cyan-400 font-bold text-xs">➔ ➔ ➔</span>
            </div>
          </div>
        ) : (
          <div className="px-2.5 py-0.5 rounded-full bg-slate-900 border border-slate-700 self-center text-[9px] font-mono text-slate-400">
            Chưa có dòng e⁻
          </div>
        )}

        {/* Dây Phải nối cực Đồng (Cu) */}
        <svg className="w-1/3 h-full overflow-visible">
          <path d="M 55 0 C 55 15, 75 20, 75 36" fill="none" stroke="#ea580c" strokeWidth="3" />
        </svg>
      </div>

      {/* 3. HAI BÌNH NỬA PIN (HALF-CELLS) & CẦU MUỐI CHỮ U THỦY TINH */}
      <div className="relative w-full max-w-md flex items-end justify-center gap-6 sm:gap-8 pb-1">
        {/* NỬA PIN TRÁI: CỰC ÂM ANODE (Zn / ZnSO4 1M) */}
        <div className="relative w-32 sm:w-36 h-40 sm:h-44 rounded-b-2xl border-4 border-slate-400/50 bg-slate-900/30 backdrop-blur-md shadow-2xl flex flex-col justify-end overflow-hidden">
          {/* Thanh kim loại Kẽm Zn (Bị ăn mòn, tan dần giải phóng Zn2+) */}
          <div className="absolute top-2 left-4 w-6 h-32 bg-gradient-to-r from-slate-400 via-slate-200 to-slate-500 rounded-b border border-slate-300 z-15 shadow-xl flex flex-col items-center justify-between py-1">
            <span className="text-[9px] font-black text-slate-900 bg-white/80 px-1 rounded">Zn</span>
            {isOperating && (
              <span className="text-[7px] font-mono text-slate-800 font-bold leading-none text-center">
                Zn → Zn²⁺
              </span>
            )}
          </div>

          {/* Vạch chia độ thủy tinh */}
          <div className="absolute top-4 right-1 flex flex-col gap-2 text-[7px] font-mono text-slate-400/70 border-r border-white/20 pr-1">
            <span>- 100mL</span>
            <span>- 50mL</span>
          </div>

          {/* Dung dịch ZnSO4 không màu */}
          <div className="w-full h-[68%] bg-slate-400/15 border-t border-white/25 relative flex flex-col justify-end">
            <div className="w-full text-center pb-1 text-[8px] font-mono font-bold text-slate-300 bg-slate-950/60 py-0.5">
              ZnSO₄ 1M (Cực âm Anode)
            </div>
          </div>
        </div>

        {/* CẦU MUỐI THỦY TINH CHỮ U NGƯỢC (SALT BRIDGE CHỨA GEL KCL) */}
        <div className="absolute top-2 z-30 pointer-events-none flex flex-col items-center">
          <svg width="120" height="85" viewBox="0 0 120 85" className="overflow-visible drop-shadow-xl">
            {/* Vỏ thủy tinh cầu muối */}
            <path
              d="M 20 80 L 20 20 Q 20 6, 35 6 L 85 6 Q 100 6, 100 20 L 100 80"
              fill="none"
              stroke="rgba(255, 255, 255, 0.75)"
              strokeWidth="14"
              strokeLinecap="round"
            />
            {/* Lớp thạch Agar chứa muối KCl màu tím phát sáng */}
            <path
              d="M 20 80 L 20 20 Q 20 6, 35 6 L 85 6 Q 100 6, 100 20 L 100 80"
              fill="none"
              stroke="#a855f7"
              strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray={isOperating ? "6,6" : "none"}
              className={isOperating ? "animate-pulse" : ""}
            />
          </svg>
          <div className="px-2 py-0.5 rounded-full bg-slate-950/95 border border-purple-500/60 text-[8px] font-mono font-black text-purple-300 -mt-2 shadow-xl flex items-center gap-1">
            <span>Cầu muối KCl</span>
            {isOperating && (
              <span className="w-1.5 h-1.5 rounded-full bg-purple-400 animate-ping" />
            )}
          </div>
        </div>

        {/* NỬA PIN PHẢI: CỰC DƯƠNG CATHODE (Cu / CuSO4 1M) */}
        <div className="relative w-32 sm:w-36 h-40 sm:h-44 rounded-b-2xl border-4 border-slate-400/50 bg-slate-900/30 backdrop-blur-md shadow-2xl flex flex-col justify-end overflow-hidden">
          {/* Thanh kim loại Đồng Cu (Đồng đỏ bám dày thêm) */}
          <div className="absolute top-2 right-4 w-6 h-32 bg-gradient-to-r from-orange-600 via-amber-500 to-red-700 rounded-b border border-amber-400 z-15 shadow-xl flex flex-col items-center justify-between py-1">
            <span className="text-[9px] font-black text-white bg-black/60 px-1 rounded">Cu</span>
            {isOperating && (
              <span className="text-[7px] font-mono text-white font-bold leading-none text-center">
                Cu²⁺ → Cu
              </span>
            )}
          </div>

          {/* Vạch chia độ thủy tinh */}
          <div className="absolute top-4 left-1 flex flex-col gap-2 text-[7px] font-mono text-slate-400/70 border-l border-white/20 pl-1">
            <span>- 100mL</span>
            <span>- 50mL</span>
          </div>

          {/* Dung dịch CuSO4 màu xanh lam đậm đà */}
          <div className="w-full h-[68%] bg-sky-500/40 border-t border-white/25 relative flex flex-col justify-end shadow-inner">
            <div className="w-full text-center pb-1 text-[8px] font-mono font-bold text-cyan-200 bg-slate-950/60 py-0.5">
              CuSO₄ 1M (Cực dương Cathode)
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/** 3. MÔ HÌNH HỆ CHUẨN ĐỘ BURET & BÌNH TAM GIÁC ERLENMEYER (LAB CHUẨN ĐỘ TỰ ĐỘNG) */
function TitrationApparatus({
  reagentMol,
  reagentMaxMol,
  isDripping,
  solutionColor,
}: {
  reagentMol: number;
  reagentMaxMol: number;
  isDripping: boolean;
  solutionColor: string;
}) {
  const buretteFill = Math.max(8, 88 - (reagentMol / reagentMaxMol) * 75);
  const isEndpoint = reagentMol >= 100;

  return (
    <div className="relative w-full h-80 sm:h-96 flex flex-col items-center justify-between p-4 bg-gradient-to-b from-slate-950 via-[#0a0f1d] to-slate-950 rounded-2xl border border-slate-800 overflow-hidden select-none shadow-2xl">
      {/* Background Lab Grid & Lighting */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-cyan-900/15 via-transparent to-transparent pointer-events-none" />

      {/* 1. GIÁ SẮT PHÒNG THÍ NGHIỆM (RETORT STAND & CLAMP) */}
      <div className="absolute left-8 sm:left-14 top-4 bottom-4 w-2 bg-gradient-to-r from-slate-600 via-slate-400 to-slate-700 rounded-full shadow-lg z-0 pointer-events-none">
        {/* Khớp nối kẹp giữ Buret */}
        <div className="absolute top-16 -left-2 w-14 h-4 bg-gradient-to-r from-slate-700 to-slate-600 rounded-md border border-slate-500 shadow-md flex items-center justify-end pr-1">
          <div className="w-2.5 h-2.5 rounded-full bg-amber-400/90 border border-amber-300 shadow-inner" />
        </div>
        {/* Khớp nối kẹp giữ Cổ bình */}
        <div className="absolute bottom-28 -left-2 w-12 h-3.5 bg-gradient-to-r from-slate-700 to-slate-600 rounded-md border border-slate-500 shadow-md" />
        {/* Chân đế sắt nặng */}
        <div className="absolute -bottom-1 -left-6 w-28 h-3.5 bg-gradient-to-b from-slate-700 to-slate-900 rounded-t-lg border border-slate-600 shadow-2xl" />
      </div>

      {/* 2. CỘT BURET CHUẨN ĐỘ CHIA VẠCH CHÍNH XÁC (50 ML) */}
      <div className="relative z-10 flex flex-col items-center ml-12 sm:ml-16">
        {/* Miệng loe Buret */}
        <div className="w-10 h-2 rounded-full bg-slate-300/40 border-2 border-slate-300/80 shadow-md mb-[-2px]" />

        {/* Ống Buret thủy tinh trong suốt */}
        <div className="relative w-7 sm:w-8 h-40 sm:h-44 rounded-t-sm border-2 border-slate-300/60 bg-slate-900/30 backdrop-blur-md shadow-2xl flex flex-col justify-end overflow-hidden">
          {/* Ánh sáng phản chiếu thủy tinh */}
          <div className="absolute top-0 left-1 w-1 h-full bg-white/25 rounded-full z-20 pointer-events-none" />
          <div className="absolute top-0 right-1 w-0.5 h-full bg-white/10 rounded-full z-20 pointer-events-none" />

          {/* Dung dịch NaOH trong buret */}
          <div
            className="w-full bg-gradient-to-b from-cyan-400/30 via-cyan-300/40 to-cyan-400/50 transition-all duration-300 relative"
            style={{ height: `${buretteFill}%` }}
          >
            {/* Mặt khum Meniscus chất lỏng Buret */}
            <div className="w-full h-2 rounded-full bg-cyan-200/60 absolute -top-1 shadow-sm" />
          </div>

          {/* Vạch chia thể tích Buret 0 - 50 mL */}
          <div className="absolute inset-0 flex flex-col justify-between py-2 px-1 text-[7px] font-mono font-bold text-slate-300 pointer-events-none select-none">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="flex items-center justify-between">
                <span className="w-2.5 h-[1.5px] bg-white/70" />
                <span className="text-[7px] text-cyan-200/90">{i * 10}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Khóa van Buret thủy tinh / Teflon (Stopcock) */}
        <div className="relative w-8 h-4 bg-gradient-to-r from-slate-700 via-slate-600 to-slate-800 border border-slate-500 rounded-sm flex items-center justify-center -mt-0.5 z-20 shadow-md">
          {/* Cần vặn khóa Teflon */}
          <div
            className={`w-5 h-2 bg-gradient-to-r from-amber-400 to-yellow-500 rounded-full border border-amber-300 shadow transition-transform duration-300 ${
              isDripping ? "rotate-90" : "rotate-0"
            }`}
          />
        </div>

        {/* Đầu kim mao dẫn nhỏ giọt */}
        <div className="w-1.5 h-3 bg-slate-300/80 rounded-b-full border-x border-slate-400" />

        {/* Giọt chất chuẩn rơi tự do với hiệu ứng gia tốc */}
        {isDripping && (
          <div className="relative w-2 h-8 flex flex-col items-center">
            <div className="w-2 h-3 bg-cyan-300 rounded-full animate-bounce shadow-lg shadow-cyan-400/80" />
          </div>
        )}
      </div>

      {/* 3. BÌNH TAM GIÁC ERLENMEYER & MÁY KHUẤY TỪ PHÒNG LAB */}
      <div className="relative z-10 flex flex-col items-center ml-12 sm:ml-16">
        {/* Bình tam giác Erlenmeyer chứa dung dịch */}
        <div className="relative w-36 sm:w-44 h-28 sm:h-32 flex flex-col items-center justify-end">
          <svg viewBox="0 0 160 120" className="w-full h-full overflow-visible drop-shadow-2xl">
            {/* Cổ bình thủy tinh */}
            <rect
              x="66"
              y="0"
              width="28"
              height="25"
              fill="rgba(15, 23, 42, 0.35)"
              stroke="rgba(203, 213, 225, 0.7)"
              strokeWidth="3.5"
            />
            {/* Vành loe miệng bình */}
            <path d="M 62 2 L 98 2" stroke="rgba(255, 255, 255, 0.85)" strokeWidth="3" strokeLinecap="round" />

            {/* Thân bình nón thủy tinh Erlenmeyer */}
            <polygon
              points="66,25 16,114 144,114 94,25"
              fill="rgba(15, 23, 42, 0.3)"
              stroke="rgba(203, 213, 225, 0.65)"
              strokeWidth="3.5"
              strokeLinejoin="round"
            />

            {/* Tia phản chiếu ánh sáng thủy tinh thành bình */}
            <line x1="28" y1="106" x2="72" y2="30" stroke="rgba(255, 255, 255, 0.25)" strokeWidth="3" strokeLinecap="round" />

            {/* Vạch chia độ 50, 100, 150ml trên bình */}
            <line x1="42" y1="92" x2="56" y2="92" stroke="rgba(255, 255, 255, 0.45)" strokeWidth="1.5" />
            <line x1="52" y1="72" x2="64" y2="72" stroke="rgba(255, 255, 255, 0.45)" strokeWidth="1.5" />
            <line x1="62" y1="52" x2="72" y2="52" stroke="rgba(255, 255, 255, 0.45)" strokeWidth="1.5" />

            {/* Dung dịch bên trong bình tam giác đổi màu */}
            <polygon
              points="56,52 20,111 140,111 104,52"
              fill={solutionColor}
              className="transition-colors duration-700 ease-out"
              style={{
                filter: isEndpoint ? "drop-shadow(0 0 14px rgba(255, 42, 133, 0.65))" : "none",
              }}
            />

            {/* Sóng xoáy nước ở bề mặt khi khuấy từ */}
            <ellipse cx="80" cy="53" rx="24" ry="4" fill="rgba(255, 255, 255, 0.35)" />

            {/* Con cá từ (Magnetic Stir Bar) xoay ở đáy bình */}
            <rect
              x="72"
              y="105"
              width="16"
              height="4"
              rx="2"
              fill="#ffffff"
              stroke="#94a3b8"
              strokeWidth="0.8"
              className="animate-spin origin-center"
              style={{ transformOrigin: "80px 107px", animationDuration: "1.2s" }}
            />
          </svg>

          {/* Nhãn hóa chất ở đáy bình */}
          <div className="absolute bottom-1 px-2.5 py-0.5 rounded-full bg-slate-950/90 border border-slate-700 text-[9px] font-mono font-bold text-slate-200 flex items-center gap-1.5 shadow-md">
            <span>HCl + Chỉ thị Phenolphthalein</span>
            {isEndpoint && (
              <span className="w-2 h-2 rounded-full bg-[#FF2A85] animate-ping" />
            )}
          </div>
        </div>

        {/* Máy khuấy từ (Magnetic Stirrer Plate) ở dưới đáy bình */}
        <div className="w-44 sm:w-52 h-4 bg-gradient-to-r from-slate-800 via-slate-700 to-slate-800 rounded-b-lg border-t-2 border-slate-400 border-x border-b border-slate-700 shadow-xl flex items-center justify-between px-3">
          <div className="flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-[7px] font-mono text-slate-300">STIRRER: 600 RPM</span>
          </div>
          <span className="text-[7px] font-mono text-cyan-300 font-bold">DIGITAL LAB</span>
        </div>
      </div>
    </div>
  );
}

/** 4. MÔ HÌNH ỐNG NGHIỆM THỦY TINH & GIÁ ĐỠ CHUYÊN NGHIỆP (HYPER-REALISTIC TEST TUBE) */
function TestTubeApparatus({
  reagentMol,
  reagentMaxMol,
  isDripping,
  state,
}: {
  reagentMol: number;
  reagentMaxMol: number;
  isDripping: boolean;
  state: {
    precipitateMol: number;
    precipitateName: string;
    precipitateColor: string;
    solutionColor: string;
    gasBubbles: boolean;
    silverMirror: boolean;
  };
}) {
  const liquidHeightPercent = Math.min(82, 38 + (reagentMol / reagentMaxMol) * 44);
  const pptHeightPercent = Math.min(70, state.precipitateMol * 62);

  return (
    <div className="relative h-80 sm:h-96 flex flex-col items-center justify-between p-4 bg-gradient-to-b from-slate-950 via-[#0a0f1d] to-slate-950 rounded-2xl border border-slate-800 overflow-hidden shadow-2xl select-none">
      {/* Background Lab Glow */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-cyan-900/10 via-transparent to-transparent pointer-events-none" />

      {/* 1. PIPETTE THỦY TINH VỚI BÓNG HÚT CAO SU & HIỆU ỨNG NHỎ GIỌT */}
      <div className="relative z-20 flex flex-col items-center">
        {/* Bóng hút cao su màu xanh */}
        <div className="w-6 h-6 rounded-t-full bg-gradient-to-b from-rose-500 to-rose-700 border border-rose-400 shadow-md" />
        {/* Khớp nối nhựa */}
        <div className="w-4 h-2 bg-slate-700 border-x border-slate-500" />
        {/* Thân ống Pipette thủy tinh */}
        <div className="w-2.5 h-12 bg-slate-200/40 border border-slate-300/80 rounded-b-sm flex flex-col justify-end overflow-hidden shadow-inner">
          {/* Dung dịch thuốc thử trong pipette */}
          <div className="w-full h-8 bg-cyan-400/40" />
        </div>
        {/* Đầu mao dẫn vuốt nhọn */}
        <div className="w-1 h-3 bg-slate-300/90 rounded-b-full border-x border-slate-400" />

        {/* Giọt nhỏ rơi tự do có gia tốc */}
        {isDripping && (
          <div className="relative w-2.5 h-8 flex flex-col items-center animate-bounce">
            <div className="w-2.5 h-3.5 bg-gradient-to-b from-cyan-200 to-cyan-400 rounded-full shadow-lg shadow-cyan-400/80" />
          </div>
        )}
      </div>

      {/* 2. ỐNG NGHIỆM THỦY TINH TRONG SUỐT TRÊN GIÁ ĐỠ */}
      <div className="relative z-10 flex flex-col items-center my-auto">
        {/* Vành miệng ống nghiệm (Glass Lip) uốn cong nổi 3D */}
        <div className="w-24 sm:w-28 h-3 rounded-full bg-slate-200/50 border-2 border-slate-200/90 shadow-lg z-20 mb-[-3px]" />

        {/* Thân ống nghiệm thủy tinh */}
        <div className="relative w-20 sm:w-24 h-48 sm:h-54 rounded-b-[40px] border-x-4 border-b-4 border-slate-300/55 bg-slate-900/25 backdrop-blur-md shadow-2xl overflow-hidden flex flex-col justify-end">
          {/* Vạch chia thể tích thủy tinh 5ml, 10ml, 15ml, 20ml */}
          <div className="absolute top-6 right-1 flex flex-col justify-between h-28 text-[7px] font-mono text-slate-300/80 pointer-events-none z-20 border-r border-white/30 pr-1">
            <span>- 20ml</span>
            <span>- 15ml</span>
            <span>- 10ml</span>
            <span>- 5ml</span>
          </div>

          {/* Vệt phản chiếu ánh sáng thủy tinh (Specular Highlights) */}
          <div className="absolute top-0 left-1.5 w-1.5 h-full bg-white/30 rounded-full z-20 pointer-events-none" />
          <div className="absolute top-0 right-1.5 w-0.5 h-full bg-white/15 rounded-full z-20 pointer-events-none" />

          {/* Hiệu ứng Tráng Bạc Sáng Bóng (Silver Mirror Reaction) */}
          {state.silverMirror && (
            <div
              className="absolute inset-0 bg-gradient-to-tr from-slate-300 via-slate-100 to-slate-200 z-15 transition-opacity duration-700 flex flex-col items-center justify-center shadow-inner"
              style={{ opacity: Math.min(1.0, state.precipitateMol + 0.3) }}
            >
              <div className="text-[10px] font-mono font-black text-slate-950 uppercase tracking-widest text-center px-1">
                ✨ LỚP GƯƠNG BẠC (Ag) ✨
              </div>
              <span className="text-[8px] font-mono text-slate-700 font-bold mt-1">
                Bám sáng bóng thành ống
              </span>
            </div>
          )}

          {/* Lớp Dung dịch (Solution Liquid Body) */}
          <div
            className="w-full transition-all duration-700 flex flex-col justify-end relative z-10"
            style={{
              height: `${liquidHeightPercent}%`,
              backgroundColor: state.solutionColor,
              boxShadow: `inset 0 0 16px ${state.solutionColor}`,
            }}
          >
            {/* Mặt khum cong tự nhiên (Concave Meniscus) */}
            <div className="w-full h-3 rounded-full bg-white/35 absolute -top-1.5 left-0 shadow-sm" />

            {/* Sóng tròn lan tỏa trên bề mặt khi có giọt nhỏ xuống */}
            {isDripping && (
              <div className="w-8 h-2 rounded-full bg-white/70 absolute -top-1 left-1/2 -translate-x-1/2 animate-ping" />
            )}

            {/* Bọt khí sủi tăm liên tục (Gas Bubbles Effervescence) */}
            {state.gasBubbles && (
              <div className="absolute inset-0 flex justify-around pointer-events-none overflow-hidden">
                <div className="w-2 h-2 rounded-full bg-white/90 animate-bounce delay-100 self-end mb-4" />
                <div className="w-1.5 h-1.5 rounded-full bg-cyan-100/90 animate-ping delay-300 self-end mb-10" />
                <div className="w-2 h-2 rounded-full bg-white/80 animate-bounce delay-200 self-end mb-2" />
                <div className="w-1.5 h-1.5 rounded-full bg-white/90 animate-ping delay-500 self-end mb-14" />
                <div className="w-2.5 h-2.5 rounded-full bg-white/75 animate-bounce delay-150 self-end mb-6" />
              </div>
            )}

            {/* Các hạt kết tủa keo lơ lửng trong dung dịch (Colloidal Particles) */}
            {state.precipitateMol > 0 && !state.silverMirror && (
              <div className="absolute inset-x-0 top-3 bottom-8 flex flex-wrap justify-around items-center opacity-65 pointer-events-none">
                <div className="w-2 h-2 rounded-full bg-white animate-pulse" style={{ backgroundColor: state.precipitateColor }} />
                <div className="w-2.5 h-2.5 rounded-full bg-white animate-ping delay-200" style={{ backgroundColor: state.precipitateColor }} />
                <div className="w-1.5 h-1.5 rounded-full bg-white animate-pulse delay-500" style={{ backgroundColor: state.precipitateColor }} />
              </div>
            )}

            {/* Lớp kết tủa lắng đọng ở đáy cong ống nghiệm (Sediment Layer) */}
            {state.precipitateMol > 0 && !state.silverMirror && (
              <div
                className="w-full transition-all duration-500 rounded-b-[36px] relative flex flex-col items-center justify-center shadow-2xl overflow-hidden"
                style={{
                  height: `${pptHeightPercent}%`,
                  backgroundColor: state.precipitateColor,
                  boxShadow: `0 0 20px ${state.precipitateColor}`,
                }}
              >
                {/* Viền phân lớp kết tủa */}
                <div className="w-full h-2 rounded-full bg-white/30 absolute top-0" />
                <span className="text-[9px] font-mono font-black text-slate-950 px-1 text-center truncate drop-shadow-sm z-10">
                  {state.precipitateName}
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 3. GIÁ ĐỂ ỐNG NGHIỆM PHÒNG THÍ NGHIỆM (LAB TEST TUBE RACK) */}
      <div className="relative z-0 w-44 sm:w-52 h-7 bg-gradient-to-r from-slate-800 via-slate-700 to-slate-800 rounded-xl border border-slate-600 shadow-2xl flex items-center justify-between px-3">
        <div className="flex items-center gap-1.5">
          <div className="w-2 h-2 rounded-full bg-cyan-400 shadow-sm shadow-cyan-400" />
          <span className="text-[8px] font-mono font-bold text-slate-300">ỐNG NGHIỆM CHUẨN LAB</span>
        </div>
        <span className="text-[8px] font-mono text-cyan-300 font-bold">25 mL BOROSILICATE</span>
      </div>
    </div>
  );
}

export default function VirtualLabPage() {
  const { user } = useSessionGuard();
  const [activeCategory, setActiveCategory] = useState<LabCategory>("all");

  useEffect(() => {
    if (user?.id) setActiveGamificationUser(user.id);
  }, [user?.id]);
  const [selectedExpId, setSelectedExpId] = useState<string>("alcl3-naoh");
  const [reagentMol, setReagentMol] = useState<number>(1.5);
  const [isDripping, setIsDripping] = useState<boolean>(false);
  const [activeSensor, setActiveSensor] = useState<"ph" | "temp" | "balance" | "litmus" | null>("ph");
  const [aiLabQuestion, setAiLabQuestion] = useState("");
  const [aiLabReply, setAiLabReply] = useState<string | null>(null);
  const [aiLabActions, setAiLabActions] = useState<
    Array<{ label: string; href: string; type?: string }>
  >([]);
  const [aiLabLoading, setAiLabLoading] = useState(false);
  const [aiLabConvId, setAiLabConvId] = useState<string | null>(null);
  const [labQuestToast, setLabQuestToast] = useState<number | null>(null);

  useEffect(() => {
    setAiLabReply(null);
    setAiLabActions([]);
    setAiLabConvId(null);
  }, [selectedExpId]);

  // Filter experiments by category
  const filteredExperiments = useMemo(() => {
    if (activeCategory === "all") return EXPERIMENTS;
    return EXPERIMENTS.filter((e) => e.category === activeCategory);
  }, [activeCategory]);

  const experiment =
    EXPERIMENTS.find((e) => e.id === selectedExpId) || EXPERIMENTS[0];

  const state = useMemo(
    () => experiment.calculateState(reagentMol),
    [experiment, reagentMol]
  );

  const handleAskVirtualLabAi = async (customPrompt?: string) => {
    if (aiLabLoading) return;
    const messageText =
      (customPrompt ?? aiLabQuestion).trim() ||
      `Hãy giải thích hiện tượng và phương trình hóa học của thí nghiệm "${experiment.name}" ở giai đoạn hiện tại.`;

    setAiLabLoading(true);
    try {
      const res = await fetch("/api/student/ai-tutor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "chat",
          conversationId: aiLabConvId,
          message: messageText,
          pageContext: {
            route: "/student/virtual-lab",
            entityType: "virtual-lab",
            entityId: experiment.id,
            title: experiment.name,
            clientSnapshot: {
              currentEquation: state.currentEquation,
              stageDescription: state.stageDescription,
            },
          },
        }),
      });
      if (res.status === 401) {
        setAiLabReply("Bạn cần đăng nhập để sử dụng Gia sư AI trong Phòng thí nghiệm ảo.");
        return;
      }
      const json = await res.json();
      if (json.conversationId) {
        setAiLabConvId(json.conversationId);
      }
      setAiLabReply(
        json.replyText || "Gia sư AI hiện chưa thể phản hồi. Vui lòng thử lại sau."
      );
      setAiLabActions(Array.isArray(json.actions) ? json.actions : []);
      if (!customPrompt && aiLabQuestion.trim()) {
        setAiLabQuestion("");
      }
    } catch {
      setAiLabReply("Lỗi kết nối khi hỏi Gia sư AI về thí nghiệm này.");
    } finally {
      setAiLabLoading(false);
    }
  };

  // Dynamic sensor calculations across all experiments & stages
  const sensorData = useMemo(() => {
    let pH = 7.0;
    let tempC = 25.0;
    let massG = 0;
    let litmusColor = "#8B5CF6";
    let litmusText = "Trung tính (pH ~ 7)";

    if (experiment.id === "titration-hcl-naoh") {
      pH = computeTitrationPh(reagentMol);
      tempC = 25.0 + Math.min(100, reagentMol) * 0.08;
      massG = (Math.min(100, reagentMol) * 0.1 * 58.44) / 1000;
    } else if (experiment.id === "alcl3-naoh") {
      if (reagentMol <= 0.05) pH = 3.2;
      else if (reagentMol <= 3.0) pH = 3.2 + (reagentMol / 3.0) * 3.8;
      else pH = 7.0 + Math.min(6.0, (reagentMol - 3.0) * 5.6);
      tempC = 25.0 + reagentMol * 3.2;
      massG = state.precipitateMol * 78.0;
    } else if (experiment.id === "caoh2-co2") {
      if (reagentMol <= 0.05) pH = 12.4;
      else if (reagentMol <= 1.0) pH = 12.4 - reagentMol * 5.4;
      else pH = Math.max(5.6, 7.0 - (reagentMol - 1.0) * 1.2);
      tempC = 25.0 + Math.min(1.0, reagentMol) * 2.8;
      massG = state.precipitateMol * 100.09;
    } else if (experiment.id === "znso4-baoh2") {
      if (reagentMol <= 0.05) pH = 5.2;
      else if (reagentMol <= 1.0) pH = 5.2 + reagentMol * 1.8;
      else if (reagentMol <= 2.0) pH = 7.0 + (reagentMol - 1.0) * 5.3;
      else pH = 12.3 + Math.min(0.9, (reagentMol - 2.0) * 0.7);
      tempC = 25.0 + Math.min(2.0, reagentMol) * 2.6;
      massG = (state.precipitateMol * 2.0) * 166.0;
    } else if (experiment.id === "cuso4-nh3") {
      if (reagentMol <= 0.05) pH = 4.5;
      else if (reagentMol <= 2.0) pH = 4.5 + (reagentMol / 2.0) * 3.0;
      else pH = 7.5 + ((reagentMol - 2.0) / 4.0) * 3.7;
      tempC = 25.0 + Math.min(6.0, reagentMol) * 1.2;
      massG = state.precipitateMol * 97.56;
    } else if (experiment.id === "fecl3-naoh") {
      if (reagentMol <= 0.05) pH = 2.1;
      else if (reagentMol <= 3.0) pH = 2.1 + (reagentMol / 3.0) * 4.9;
      else pH = 7.0 + Math.min(6.0, (reagentMol - 3.0) * 3.0);
      tempC = 25.0 + Math.min(3.0, reagentMol) * 2.5;
      massG = state.precipitateMol * 106.87;
    } else if (experiment.id === "fe-h2so4") {
      if (reagentMol <= 0.05) pH = 7.0;
      else if (reagentMol <= 1.0) pH = Math.max(1.4, 2.2 - reagentMol * 0.6);
      else pH = Math.max(0.9, 1.6 - (reagentMol - 1.0) * 0.5);
      tempC = 25.0 + Math.min(1.0, reagentMol) * 14.0;
      massG = Math.max(0, (1.0 - Math.min(1.0, reagentMol)) * 55.85);
    } else if (experiment.id === "halogen-agno3") {
      pH = 6.8;
      tempC = 25.0 + Math.min(3.0, reagentMol) * 1.1;
      massG = Math.min(3.0, reagentMol) * 187.5;
    } else if (experiment.id === "glucose-tollens") {
      pH = reagentMol <= 0.05 ? 7.0 : Math.min(11.6, 10.2 + reagentMol * 0.45);
      tempC = reagentMol > 0.05 ? 65.0 : 25.0; // Đun nóng nhẹ phản ứng tráng bạc
      massG = Math.min(2.0, reagentMol) * 107.87;
    } else if (experiment.id === "biuret-protein") {
      pH = 12.5; // Môi trường kiềm NaOH sẵn có
      tempC = 25.0 + Math.min(1.0, reagentMol) * 1.5;
      massG = 0;
    } else if (experiment.id === "starch-iodine") {
      pH = 7.0;
      tempC = 25.0;
      massG = 0;
    } else if (experiment.id === "ethylene-bromine") {
      pH = reagentMol <= 0.05 ? 4.2 : 4.2 + Math.min(1.0, reagentMol) * 1.2;
      tempC = 25.0 + Math.min(1.0, reagentMol) * 5.0;
      massG = Math.min(1.0, reagentMol) * 187.86;
    } else if (experiment.id === "galvanic-zn-cu") {
      pH = 5.0;
      tempC = 25.0 + (reagentMol > 0.05 ? 1.8 : 0);
      massG = (reagentMol / 10.0) * 32.0;
    } else if (experiment.id === "electrolysis-cuso4") {
      pH = reagentMol <= 0.05 ? 4.2 : Math.max(1.0, 4.2 - Math.min(2.0, reagentMol) * 1.6);
      tempC = 25.0 + Math.min(4.0, reagentMol) * 3.5;
      massG = Math.min(1.0, reagentMol / 2.0) * 63.55;
    }

    if (pH < 3) {
      litmusColor = "#EF4444";
      litmusText = "Acid mạnh (Hóa đỏ tươi)";
    } else if (pH < 6.5) {
      litmusColor = "#F87171";
      litmusText = "Acid yếu (Hóa hồng nhạt)";
    } else if (pH <= 7.5) {
      litmusColor = "#8B5CF6";
      litmusText = "Môi trường trung tính (Giữ màu tím)";
    } else if (pH <= 10) {
      litmusColor = "#3B82F6";
      litmusText = "Base yếu (Hóa xanh lam)";
    } else {
      litmusColor = "#1D4ED8";
      litmusText = "Base mạnh (Hóa xanh đậm)";
    }

    return {
      pH: Math.max(0, Math.min(14, pH)),
      tempC: Math.round(tempC * 10) / 10,
      massG: Math.round(massG * 100) / 100,
      litmusColor,
      litmusText,
    };
  }, [experiment.id, reagentMol, state.precipitateMol]);

  // Hoàn thành thí nghiệm -> thưởng Daily Quest "quest-lab"
  useEffect(() => {
    const isCompletedStage =
      (experiment.id === "titration-hcl-naoh" && reagentMol >= 100) ||
      (experiment.id === "electrolysis-cuso4" && reagentMol >= 2.0) ||
      (experiment.id === "galvanic-zn-cu" && reagentMol >= 5.0) ||
      reagentMol >= experiment.reagentMaxMol * 0.85;

    if (isCompletedStage) {
      const res = completeQuest("quest-lab", user?.id);
      if (!res.alreadyDone && res.reward > 0) {
        setLabQuestToast(res.reward);
        const timer = setTimeout(() => setLabQuestToast(null), 4000);
        return () => clearTimeout(timer);
      }
    }
  }, [experiment.id, experiment.reagentMaxMol, reagentMol]);

  const isElectrolysis = experiment.id === "electrolysis-cuso4";
  const isGalvanic = experiment.id === "galvanic-zn-cu";
  const isTitration = experiment.id === "titration-hcl-naoh";

  const apparatusTitle = isElectrolysis
    ? "Bình Điện Phân Dung Dịch & Nguồn Điện 1 Chiều"
    : isGalvanic
    ? "Mô Hình Pin Điện Hóa Galvani (Zn - Cu)"
    : isTitration
    ? "Hệ Chuẩn Độ Buret & Bình Tam Giác Erlenmeyer"
    : "Ống Nghiệm Kính Mờ & Nhỏ Giọt Thuốc Thử";

  const sliderLabel = isElectrolysis
    ? "Điện Lượng Truyền Qua (Faraday):"
    : isGalvanic
    ? "Thời Gian Đóng Mạch Phóng Điện:"
    : isTitration
    ? "Thể Tích NaOH Đã Nhỏ Vào:"
    : "Lượng Thuốc Thử Thêm Vào:";

  const actionButtonText = isElectrolysis
    ? "Cấp Xung Điện (+0.2 F)"
    : isGalvanic
    ? "Đóng Mạch Phóng Điện (+0.5p)"
    : isTitration
    ? "Nhỏ 1 Giọt NaOH (+1.0 ml)"
    : `Thêm 1 Giọt (+${(experiment.reagentMaxMol * 0.05).toFixed(
        experiment.reagentMaxMol > 50 ? 0 : 1
      )} ${experiment.reagentUnit || "mol"})`;

  const fullActionButtonText = isElectrolysis
    ? "Điện Phân Hoàn Toàn (4.0 F)"
    : isGalvanic
    ? "Phóng Điện 10 Phút"
    : isTitration
    ? "Chuẩn Độ Đến Dư"
    : "Cho Dư Thuốc Thử";

  const handleDripOneDrop = () => {
    setIsDripping(true);
    const stepSize = isTitration ? 1.0 : experiment.reagentMaxMol * 0.05;
    setTimeout(() => {
      setIsDripping(false);
      setReagentMol((prev) =>
        Math.min(
          experiment.reagentMaxMol,
          Math.round((prev + stepSize) * 100) / 100
        )
      );
    }, 350);
  };

  const handleReset = () => {
    setReagentMol(0);
  };

  // SVG Graph Coordinate Mapping
  const graphWidth = 380;
  const graphHeight = 210;
  const padding = 42;

  const toSvgX = (x: number) => {
    return padding + (x / experiment.reagentMaxMol) * (graphWidth - padding * 2);
  };
  const toSvgY = (y: number) => {
    return graphHeight - padding - y * (graphHeight - padding * 2);
  };

  // Build SVG path for theoretical graph points
  const graphSvgPath = useMemo(() => {
    const pts = experiment.graphPoints;
    if (pts.length < 2) return "";
    return pts
      .map((p, idx) => `${idx === 0 ? "M" : "L"} ${toSvgX(p.x)} ${toSvgY(p.y)}`)
      .join(" ");
  }, [experiment]);

  const currentGraphX = toSvgX(reagentMol);
  const currentGraphY = toSvgY(state.precipitateMol);

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 pb-24 space-y-8 relative">
      {labQuestToast && (
        <div className="fixed top-20 right-5 z-50 px-4 py-3 rounded-2xl bg-emerald-500/95 border border-emerald-300 text-slate-950 font-black text-xs shadow-2xl flex items-center gap-2 animate-in fade-in">
          <Sparkles className="w-4 h-4 shrink-0" />
          <span>Hoàn thành Nhiệm vụ Virtual Lab! +{labQuestToast} XP Nguyên Tố</span>
        </div>
      )}

      {/* Header */}
      <section className="lab-glass-card rounded-3xl p-6 sm:p-8 border border-emerald-500/35 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-mono font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/40">
              <FlaskConical className="w-3.5 h-3.5" />
              INTERACTIVE CHEMICAL VIRTUAL LAB • GDPT 2018 ({EXPERIMENTS.length} THÍ NGHIỆM)
            </span>
            <h1 className="text-2xl sm:text-3xl font-black text-white">
              Phòng Thí Nghiệm Hóa Học Ảo Tương Tác
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 max-w-3xl">
              Mô phỏng chân thực và đầy đủ toàn bộ các thí nghiệm trọng tâm THPT: Phản ứng kết tủa &amp; đồ thị,
              chuẩn độ Acid - Base bước nhảy pH, phản ứng tráng bạc, phản ứng màu Biuret, hồ tinh bột,
              làm mất màu nước Bromine và Pin điện hóa Galvani.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-slate-300 font-bold">
              Đang chọn: <span className="text-[#00F5D4]">{experiment.shortName}</span>
            </span>
          </div>
        </div>

        {/* Category Tabs */}
        <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-800">
          <button
            type="button"
            onClick={() => setActiveCategory("all")}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
              activeCategory === "all"
                ? "bg-[#00F5D4] text-slate-950 shadow-md shadow-[#00F5D4]/20"
                : "bg-slate-900 text-slate-400 hover:text-white border border-slate-800"
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Tất cả ({EXPERIMENTS.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveCategory("inorganic")}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
              activeCategory === "inorganic"
                ? "bg-[#00F5D4] text-slate-950 shadow-md shadow-[#00F5D4]/20"
                : "bg-slate-900 text-slate-400 hover:text-white border border-slate-800"
            }`}
          >
            <FlaskConical className="w-3.5 h-3.5" />
            <span>Vô cơ &amp; Đồ thị (7)</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveCategory("titration")}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
              activeCategory === "titration"
                ? "bg-pink-500 text-white shadow-md shadow-pink-500/20"
                : "bg-slate-900 text-slate-400 hover:text-white border border-slate-800"
            }`}
          >
            <Droplets className="w-3.5 h-3.5" />
            <span>Chuẩn độ Acid - Base &amp; pH</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveCategory("organic")}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
              activeCategory === "organic"
                ? "bg-purple-500 text-white shadow-md shadow-purple-500/20"
                : "bg-slate-900 text-slate-400 hover:text-white border border-slate-800"
            }`}
          >
            <Atom className="w-3.5 h-3.5" />
            <span>Hóa học Hữu cơ (4)</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveCategory("electrochem")}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
              activeCategory === "electrochem"
                ? "bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20"
                : "bg-slate-900 text-slate-400 hover:text-white border border-slate-800"
            }`}
          >
            <Zap className="w-3.5 h-3.5" />
            <span>Pin điện &amp; Điện phân (2)</span>
          </button>
        </div>

        {/* Experiment Selector Chips */}
        <div className="flex flex-wrap gap-2 pt-2">
          {filteredExperiments.map((exp) => (
            <button
              key={exp.id}
              type="button"
              onClick={() => {
                setSelectedExpId(exp.id);
                setReagentMol(0);
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
                selectedExpId === exp.id
                  ? "bg-emerald-500/20 border-emerald-500 text-emerald-300 shadow-md shadow-emerald-500/20"
                  : "bg-slate-900/90 text-slate-400 hover:text-slate-200 border border-slate-800"
              }`}
            >
              <TestTube className="w-3.5 h-3.5 shrink-0" />
              <span>{exp.shortName}</span>
              <span className="text-[10px] px-1.5 py-0.5 whitespace-nowrap shrink-0 rounded bg-slate-800 text-slate-400">
                Lớp {exp.grade}
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* Main Experiment Workbench: Left Test Tube Animation + Right Dynamic Graph */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT: 3D Animated Test Tube / Electrolysis / Galvanic Apparatus (6 Cols) */}
        <div className="lg:col-span-6 space-y-4">
          <div className="lab-glass-card rounded-3xl p-6 sm:p-7 border border-slate-800 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
              <div>
                <h3 className="text-sm sm:text-base font-bold text-white flex items-center gap-2">
                  {isElectrolysis || isGalvanic ? (
                    <Zap className="w-4 h-4 text-amber-400" />
                  ) : isTitration ? (
                    <FlaskConical className="w-4 h-4 text-purple-400" />
                  ) : (
                    <Droplets className="w-4 h-4 text-[#00F5D4]" />
                  )}
                  {apparatusTitle}
                </h3>
                <span className="text-xs text-slate-400 font-mono">
                  Chứa ban đầu: <strong className="text-white"><ChemFormula content={experiment.initialSolution} className="inline-block" /></strong>
                </span>
              </div>
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-slate-300 transition cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5 text-[#00F5D4]" /> Đặt Lại
              </button>
            </div>

            {/* Visual Graphic Container theo loại thí nghiệm */}
            {isElectrolysis ? (
              <ElectrolysisApparatus
                q={reagentMol}
                solutionColor={state.solutionColor}
              />
            ) : isGalvanic ? (
              <GalvanicCellApparatus
                t={reagentMol}
              />
            ) : isTitration ? (
              <TitrationApparatus
                reagentMol={reagentMol}
                reagentMaxMol={experiment.reagentMaxMol}
                isDripping={isDripping}
                solutionColor={state.solutionColor}
              />
            ) : (
              <TestTubeApparatus
                reagentMol={reagentMol}
                reagentMaxMol={experiment.reagentMaxMol}
                isDripping={isDripping}
                state={state}
              />
            )}

            {/* DIGITAL SENSORS & PROBES SUITE (BỘ CẢM BIẾN THỰC NGHIỆM ĐIỆN TỬ) */}
            <div className="p-4 rounded-2xl bg-slate-950/90 border border-slate-800 space-y-3.5 shadow-xl">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-2">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-200">
                    Cảm Biến Thực Nghiệm Số (IoT Probes)
                  </span>
                </div>
                <span className="text-[11px] font-mono text-cyan-400 font-medium">
                  Chuẩn STEM GDPT 2018
                </span>
              </div>

              {/* Sensor Selector Chips */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <button
                  type="button"
                  onClick={() => setActiveSensor(activeSensor === "ph" ? null : "ph")}
                  className={`p-2 rounded-xl border text-xs font-bold transition flex items-center gap-1.5 justify-center cursor-pointer ${
                    activeSensor === "ph"
                      ? "bg-cyan-500/20 border-cyan-400 text-cyan-300 shadow-sm shadow-cyan-500/20"
                      : "bg-slate-900 border-slate-800 text-slate-400 hover:text-white"
                  }`}
                >
                  <Activity className="w-3.5 h-3.5" />
                  <span>Bút Đo pH</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveSensor(activeSensor === "temp" ? null : "temp")}
                  className={`p-2 rounded-xl border text-xs font-bold transition flex items-center gap-1.5 justify-center cursor-pointer ${
                    activeSensor === "temp"
                      ? "bg-rose-500/20 border-rose-400 text-rose-300 shadow-sm shadow-rose-500/20"
                      : "bg-slate-900 border-slate-800 text-slate-400 hover:text-white"
                  }`}
                >
                  <Thermometer className="w-3.5 h-3.5" />
                  <span>Nhiệt Kế (°C)</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveSensor(activeSensor === "balance" ? null : "balance")}
                  className={`p-2 rounded-xl border text-xs font-bold transition flex items-center gap-1.5 justify-center cursor-pointer ${
                    activeSensor === "balance"
                      ? "bg-amber-500/20 border-amber-400 text-amber-300 shadow-sm shadow-amber-500/20"
                      : "bg-slate-900 border-slate-800 text-slate-400 hover:text-white"
                  }`}
                >
                  <Scale className="w-3.5 h-3.5" />
                  <span>Cân Điện Tử</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveSensor(activeSensor === "litmus" ? null : "litmus")}
                  className={`p-2 rounded-xl border text-xs font-bold transition flex items-center gap-1.5 justify-center cursor-pointer ${
                    activeSensor === "litmus"
                      ? "bg-purple-500/20 border-purple-400 text-purple-300 shadow-sm shadow-purple-500/20"
                      : "bg-slate-900 border-slate-800 text-slate-400 hover:text-white"
                  }`}
                >
                  <Droplets className="w-3.5 h-3.5" />
                  <span>Giấy Quỳ Tím</span>
                </button>
              </div>

              {/* Active Instrument Display Screen */}
              {activeSensor === "ph" && (
                <div className="p-3.5 rounded-xl bg-slate-900 border border-cyan-500/30 flex flex-wrap items-center justify-between gap-3 animate-in fade-in duration-150">
                  <div className="flex items-center gap-3">
                    <div className="px-3 py-2 rounded-lg bg-black/80 border border-cyan-500/50 text-cyan-300 font-mono text-xl font-black tracking-widest shadow-inner">
                      pH = {sensorData.pH.toFixed(2)}
                    </div>
                    <div className="text-xs">
                      <div className="font-bold text-white">Bút Đo pH Kỹ Thuật Số</div>
                      <div className="text-[11px] text-slate-400">
                        {sensorData.pH < 7 ? "Môi trường Acid" : sensorData.pH === 7 ? "Môi trường Trung tính" : "Môi trường Kiềm (Base)"}
                      </div>
                    </div>
                  </div>
                  {/* pH Rainbow Color Bar Indicator */}
                  <div className="w-full sm:w-44 space-y-1">
                    <div className="h-2 rounded-full w-full bg-gradient-to-r from-red-500 via-yellow-400 via-green-400 via-cyan-400 to-indigo-600 relative">
                      <div
                        className="w-3 h-3 rounded-full bg-white border-2 border-slate-950 absolute -top-0.5 shadow-md transition-all duration-200"
                        style={{ left: `calc(${(sensorData.pH / 14) * 100}% - 6px)` }}
                      />
                    </div>
                    <div className="flex justify-between text-[9px] font-mono text-slate-500">
                      <span>0 (Acid)</span>
                      <span>7</span>
                      <span>14 (Base)</span>
                    </div>
                  </div>
                </div>
              )}

              {activeSensor === "temp" && (
                <div className="p-3.5 rounded-xl bg-slate-900 border border-rose-500/30 flex items-center justify-between gap-3 animate-in fade-in duration-150">
                  <div className="flex items-center gap-3">
                    <div className="px-3 py-2 rounded-lg bg-black/80 border border-rose-500/50 text-rose-300 font-mono text-xl font-black tracking-widest shadow-inner">
                      {sensorData.tempC.toFixed(1)}°C
                    </div>
                    <div className="text-xs">
                      <div className="font-bold text-white">Nhiệt Kế Cảm Biến Cặp Nhiệt Điện</div>
                      <div className="text-[11px] text-slate-400">
                        {sensorData.tempC > 25.5 ? (
                          <span className="text-rose-400 font-bold">Phản ứng tỏa nhiệt (ΔH &lt; 0, +{(sensorData.tempC - 25).toFixed(1)}°C)</span>
                        ) : (
                          "Nhiệt độ phòng ổn định 25.0°C"
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="hidden sm:block text-right font-mono text-[11px] text-slate-400">
                    <div>T ban đầu = 25.0°C</div>
                    <div>ΔT = +{(sensorData.tempC - 25.0).toFixed(1)}°C</div>
                  </div>
                </div>
              )}

              {activeSensor === "balance" && (
                <div className="p-3.5 rounded-xl bg-slate-900 border border-amber-500/30 flex items-center justify-between gap-3 animate-in fade-in duration-150">
                  <div className="flex items-center gap-3">
                    <div className="px-3 py-2 rounded-lg bg-black/80 border border-amber-500/50 text-amber-300 font-mono text-xl font-black tracking-widest shadow-inner">
                      {sensorData.massG.toFixed(2)} g
                    </div>
                    <div className="text-xs">
                      <div className="font-bold text-white">Cân Phân Tích Điện Tử 4 Số Lẻ</div>
                      <div className="text-[11px] text-slate-400">
                        {state.precipitateMol > 0
                          ? `Khối lượng ${state.precipitateName} tạo thành`
                          : "Khối lượng hệ chất đo lường"}
                      </div>
                    </div>
                  </div>
                  <div className="hidden sm:block text-right font-mono text-[11px] text-slate-400">
                    <div>Độ nhạy: ±0.01 g</div>
                    <div>Chuẩn Tare tự động</div>
                  </div>
                </div>
              )}

              {activeSensor === "litmus" && (
                <div className="p-3.5 rounded-xl bg-slate-900 border border-purple-500/30 flex items-center justify-between gap-3 animate-in fade-in duration-150">
                  <div className="flex items-center gap-3">
                    {/* Physical Paper Strip Simulation */}
                    <div
                      className="w-6 h-12 rounded border border-white/40 shadow-md transition-colors duration-300"
                      style={{ backgroundColor: sensorData.litmusColor }}
                      title="Dải giấy quỳ tím nhúng vào dung dịch"
                    />
                    <div className="text-xs">
                      <div className="font-bold text-white">Chỉ Thị Giấy Quỳ Tím &amp; Vạn Năng</div>
                      <div className="text-[11px] font-bold" style={{ color: sensorData.litmusColor }}>
                        {sensorData.litmusText}
                      </div>
                    </div>
                  </div>
                  <div className="text-right text-[11px] text-slate-400 font-mono">
                    Nhúng trực tiếp vào mẫu thử
                  </div>
                </div>
              )}
            </div>

            {/* Reagent Dropper Slider Controls */}
            <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-4">
              <div className="flex flex-wrap items-start justify-between text-xs gap-2">
                <span className="font-bold text-slate-200 flex items-center gap-1.5">
                  <Sliders className="w-3.5 h-3.5 text-[#00F5D4] shrink-0" />
                  <span>{sliderLabel}</span>
                </span>
                <span className="font-mono text-sm font-bold text-[#00F5D4]">
                  {reagentMol.toFixed(2)} / {experiment.reagentMaxMol.toFixed(1)}{" "}
                  {experiment.reagentUnit || "mol"}{" "}
                  <ChemFormula content={experiment.reagentFormula} className="inline text-white" />
                </span>
              </div>

              {/* Range Slider */}
              <input
                type="range"
                min="0"
                max={experiment.reagentMaxMol}
                step={experiment.reagentMaxMol > 50 ? "1" : "0.05"}
                value={reagentMol}
                onChange={(e) => setReagentMol(parseFloat(e.target.value))}
                className="w-full accent-[#00F5D4] cursor-pointer"
              />

              {/* Action Buttons */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleDripOneDrop}
                  disabled={isDripping || reagentMol >= experiment.reagentMaxMol}
                  className="sm:col-span-2 py-2 px-3 rounded-xl bg-cyan-500 hover:bg-cyan-400 disabled:opacity-40 text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer whitespace-nowrap"
                >
                  {isElectrolysis || isGalvanic ? (
                    <Zap className="w-3.5 h-3.5 shrink-0" />
                  ) : (
                    <Droplets className="w-3.5 h-3.5 shrink-0" />
                  )}
                  <span>{actionButtonText}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setReagentMol(experiment.reagentMaxMol)}
                  className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold transition cursor-pointer whitespace-nowrap"
                >
                  {fullActionButtonText}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT: Dynamic Graph & Equations (6 Cols) */}
        <div className="lg:col-span-6 space-y-4">
          <div className="lab-glass-card rounded-3xl p-6 sm:p-7 border border-slate-800 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
              <h3 className="text-sm sm:text-base font-bold text-white flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-amber-400 shrink-0" />
                Đồ Thị Biến Thiên Theo Thời Gian Thực
              </h3>
              <span className="text-xs font-mono text-amber-400 font-bold whitespace-nowrap">
                {state.metricValue || `n(kết tủa) = ${state.precipitateMol.toFixed(2)} mol`}
              </span>
            </div>

            {/* SVG Dynamic Graph */}
            <div className="p-4 rounded-2xl bg-slate-950/90 border border-slate-800 flex justify-center">
              <svg
                viewBox={`0 0 ${graphWidth} ${graphHeight}`}
                className="w-full max-w-[380px] h-auto overflow-visible select-none"
              >
                {/* Axes */}
                <line
                  x1={padding}
                  y1={graphHeight - padding}
                  x2={graphWidth - 15}
                  y2={graphHeight - padding}
                  stroke="#64748B"
                  strokeWidth="2"
                />
                <line
                  x1={padding}
                  y1={graphHeight - padding}
                  x2={padding}
                  y2={15}
                  stroke="#64748B"
                  strokeWidth="2"
                />

                {/* Arrow heads */}
                <polygon
                  points={`${graphWidth - 15},${graphHeight - padding - 4} ${graphWidth - 5},${graphHeight - padding} ${graphWidth - 15},${graphHeight - padding + 4}`}
                  fill="#64748B"
                />
                <polygon
                  points={`${padding - 4},15 ${padding},5 ${padding + 4},15`}
                  fill="#64748B"
                />

                {/* Axis Labels */}
                <text
                  x={graphWidth - 20}
                  y={graphHeight - padding + 20}
                  fill="#94A3B8"
                  fontSize="10"
                  textAnchor="end"
                  fontFamily="monospace"
                >
                  {experiment.xAxisLabel || "n(thuốc thử)"}
                </text>
                <text
                  x={8}
                  y={16}
                  fill="#94A3B8"
                  fontSize="10"
                  textAnchor="start"
                  fontFamily="monospace"
                >
                  {experiment.yAxisLabel || "n(kết tủa)"}
                </text>

                {/* Theoretical Curve Line */}
                <path
                  d={graphSvgPath}
                  fill="none"
                  stroke="#38BDF8"
                  strokeWidth="3"
                  className="drop-shadow-lg"
                />

                {/* Milestone Points */}
                {experiment.graphPoints.map((pt, idx) => (
                  <circle
                    key={idx}
                    cx={toSvgX(pt.x)}
                    cy={toSvgY(pt.y)}
                    r="4"
                    fill="#38BDF8"
                    stroke="#0A0F1D"
                    strokeWidth="2"
                  />
                ))}

                {/* Real-time Dynamic Cursor Tracking Point */}
                <circle
                  cx={currentGraphX}
                  cy={currentGraphY}
                  r="7"
                  fill="#FF2A85"
                  stroke="#FFFFFF"
                  strokeWidth="2"
                  className="transition-all duration-150 animate-pulse"
                />
                <line
                  x1={currentGraphX}
                  y1={graphHeight - padding}
                  x2={currentGraphX}
                  y2={currentGraphY}
                  stroke="#FF2A85"
                  strokeWidth="1.5"
                  strokeDasharray="3,3"
                />
              </svg>
            </div>

            {/* Current Stage Explanation */}
            <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-2">
              <div className="text-xs font-bold text-amber-300 flex items-start gap-1.5">
                <Info className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                <span>
                  Hiện tượng quan sát ở {reagentMol.toFixed(2)} {experiment.reagentUnit || "mol"}{" "}
                  <ChemFormula content={experiment.reagentFormula} className="inline text-white" />:
                </span>
              </div>
              <p className="text-xs text-slate-200 leading-relaxed">
                {state.stageDescription}
              </p>
            </div>

            {/* Chemical & Net Ionic Equations */}
            <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-3 font-mono text-xs">
              <div>
                <span className="text-[#00F5D4] font-bold block mb-1">
                  PHƯƠNG TRÌNH PHÂN TỬ:
                </span>
                <div className="text-sm text-white overflow-x-auto py-1">
                  <ChemFormula content={state.currentEquation} block />
                </div>
              </div>

              <div className="pt-2 border-t border-slate-800">
                <span className="text-[#8B5CF6] font-bold block mb-1">
                  PHƯƠNG TRÌNH ION THU GỌN:
                </span>
                <div className="text-sm text-white overflow-x-auto py-1">
                  <ChemFormula content={state.netIonicEquation} block />
                </div>
              </div>
            </div>

            {/* Virtual Lab AI Tutor Card */}
            <div className="p-4 rounded-2xl bg-purple-950/30 border border-purple-500/35 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-bold text-purple-300">
                  <Bot className="w-4 h-4 text-[#00F5D4]" />
                  <span>Gia Sư AI Phòng Thí Nghiệm</span>
                </div>
                <button
                  type="button"
                  onClick={() => handleAskVirtualLabAi()}
                  disabled={aiLabLoading}
                  className="px-3.5 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white font-bold text-xs flex items-center gap-1.5 transition cursor-pointer shadow-md shadow-purple-600/20"
                >
                  {aiLabLoading ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="w-3.5 h-3.5" />
                  )}
                  <span>Hỏi Gia sư AI về thí nghiệm này</span>
                </button>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (aiLabQuestion.trim()) {
                    handleAskVirtualLabAi(aiLabQuestion);
                  }
                }}
                className="flex items-center gap-2"
              >
                <input
                  type="text"
                  value={aiLabQuestion}
                  onChange={(e) => setAiLabQuestion(e.target.value)}
                  placeholder="Hoặc nhập câu hỏi riêng về thí nghiệm đang chạy..."
                  disabled={aiLabLoading}
                  className="flex-1 h-9 min-w-0 px-3 rounded-xl bg-slate-950/80 border border-slate-800 text-white text-xs focus:outline-none focus:border-purple-500 transition disabled:opacity-50"
                />
                <button
                  type="submit"
                  disabled={aiLabLoading || !aiLabQuestion.trim()}
                  className="h-9 px-3.5 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-purple-200 font-bold text-xs inline-flex items-center justify-center gap-1.5 transition cursor-pointer shrink-0 whitespace-nowrap"
                >
                  <Send className="w-3.5 h-3.5 shrink-0" />
                  <span>Hỏi</span>
                </button>
              </form>

              {aiLabReply && (
                <div className="p-3.5 rounded-xl bg-slate-950/90 border border-purple-500/30 text-xs text-slate-200 leading-relaxed space-y-2.5">
                  <ChemFormula content={aiLabReply} />
                  {aiLabActions.length > 0 && (
                    <div className="pt-2 border-t border-slate-800 flex flex-wrap gap-2">
                      {aiLabActions.map((a, idx) => (
                        <Link
                          key={idx}
                          href={a.href}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#00F5D4]/15 hover:bg-[#00F5D4]/25 border border-[#00F5D4]/40 text-[#00F5D4] text-[11px] font-bold transition"
                        >
                          <ArrowRight className="w-3 h-3 shrink-0" />
                          <span>{a.label}</span>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
