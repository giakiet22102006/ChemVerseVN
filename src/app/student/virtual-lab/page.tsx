"use client";

import React, { useState, useMemo } from "react";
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
} from "lucide-react";
import { ChemFormula } from "@/components/chem/ChemFormula";

interface LabExperiment {
  id: string;
  name: string;
  initialSolution: string;
  initialFormula: string;
  reagent: string;
  reagentFormula: string;
  reagentMaxMol: number;
  initialColor: string; // CSS color
  initialDescription: string;
  calculateState: (reagentMol: number) => {
    precipitateMol: number;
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
  {
    id: "alcl3-naoh",
    name: "AlCl3 + NaOH (Hiện tượng tạo kết tủa keo trắng và tan trong kiềm dư)",
    initialSolution: "Aluminium chloride (1 mol AlCl3)",
    initialFormula: "\\ce{AlCl3}",
    reagent: "Sodium hydroxide (NaOH)",
    reagentFormula: "\\ce{NaOH}",
    reagentMaxMol: 4.0,
    initialColor: "rgba(148, 163, 184, 0.15)", // Dung dịch không màu trong suốt
    initialDescription: "Dung dịch AlCl3 1M trong suốt, không màu trong ống nghiệm.",
    calculateState: (x) => {
      // 0 <= x <= 3: Al3+ + 3OH- -> Al(OH)3 (kết tủa tăng dần đến 1 mol)
      // 3 < x <= 4: Al(OH)3 + OH- -> [Al(OH)4]- (kết tủa tan dần từ 1 mol về 0)
      let ppt = 0;
      let stage = "";
      let eq = "";
      let net = "";

      if (x <= 0.05) {
        ppt = 0;
        stage = "Dung dịch AlCl3 ban đầu trong suốt, chưa có phản ứng.";
        eq = "\\ce{AlCl3 + NaOH -> \\text{chưa nhỏ thuốc thử}}";
        net = "\\ce{Al^{3+} + 3Cl-}";
      } else if (x <= 3.0) {
        ppt = x / 3.0;
        stage = `Xuất hiện kết tủa keo trắng Al(OH)3 tăng dần theo số mol NaOH nhỏ vào (đạt cực đại tại 3 mol NaOH).`;
        eq = "\\ce{AlCl3 + 3NaOH -> Al(OH)3 v (keo trắng) + 3NaCl}";
        net = "\\ce{Al^{3+} + 3OH- -> Al(OH)3 v}";
      } else if (x < 4.0) {
        ppt = Math.max(0, 1.0 - (x - 3.0));
        stage = `NaOH dư bắt đầu hòa tan kết tủa keo trắng tạo phức tan Sodium tetrahydroxidoaluminate Na[Al(OH)4].`;
        eq = "\\ce{Al(OH)3 + NaOH -> Na[Al(OH)4]}";
        net = "\\ce{Al(OH)3 + OH- -> [Al(OH)4]^-}";
      } else {
        ppt = 0;
        stage = `Kết tủa keo trắng Al(OH)3 đã tan hoàn toàn, dung dịch trở lại trong suốt đồng nhất.`;
        eq = "\\ce{AlCl3 + 4NaOH -> Na[Al(OH)4] + 3NaCl}";
        net = "\\ce{Al^{3+} + 4OH- -> [Al(OH)4]^-}";
      }

      return {
        precipitateMol: Math.min(1.0, Math.max(0, ppt)),
        precipitateName: "Al(OH)3 (Keo trắng)",
        precipitateColor: "rgba(255, 255, 255, 0.85)",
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
      { x: 3, y: 1.0, label: "Cực đại: 3 mol NaOH -> 1 mol Al(OH)3" },
      { x: 4, y: 0, label: "Tan hết: 4 mol NaOH -> 0 mol" },
    ],
  },
  {
    id: "caoh2-co2",
    name: "Ca(OH)2 + CO2 (Sục khí CO2 vào nước vôi trong và tan khi dư)",
    initialSolution: "Nước vôi trong (1 mol Ca(OH)2)",
    initialFormula: "\\ce{Ca(OH)2}",
    reagent: "Khí Carbon dioxide (CO2)",
    reagentFormula: "\\ce{CO2}",
    reagentMaxMol: 2.5,
    initialColor: "rgba(148, 163, 184, 0.15)",
    initialDescription: "Dung dịch Ca(OH)2 (nước vôi trong) trong suốt.",
    calculateState: (x) => {
      // 0 <= x <= 1: Ca(OH)2 + CO2 -> CaCO3 + H2O (kết tủa tăng từ 0 đến 1)
      // 1 < x <= 2: CaCO3 + CO2 + H2O -> Ca(HCO3)2 (kết tủa tan từ 1 về 0)
      let ppt = 0;
      let stage = "";
      let eq = "";
      let net = "";

      if (x <= 0.05) {
        ppt = 0;
        stage = "Dung dịch Ca(OH)2 trong suốt chưa sục khí CO2.";
        eq = "\\ce{Ca(OH)2 + CO2 -> \\text{bắt đầu sục khí}}";
        net = "\\ce{Ca^{2+} + 2OH-}";
      } else if (x <= 1.0) {
        ppt = x;
        stage = `Nước vôi trong vẩn đục do tạo kết tủa trắng mịn CaCO3, đạt cực đại tại 1 mol CO2.`;
        eq = "\\ce{CO2 + Ca(OH)2 -> CaCO3 v (trắng) + H2O}";
        net = "\\ce{CO2 + Ca^{2+} + 2OH- -> CaCO3 v + H2O}";
      } else if (x < 2.0) {
        ppt = Math.max(0, 1.0 - (x - 1.0));
        stage = `Khí CO2 dư tiếp tục sục vào hòa tan kết tủa CaCO3 tạo muối tan Calcium hydrogencarbonate Ca(HCO3)2.`;
        eq = "\\ce{CaCO3 + CO2 + H2O -> Ca(HCO3)2}";
        net = "\\ce{CaCO3 + CO2 + H2O -> Ca^{2+} + 2HCO3-}";
      } else {
        ppt = 0;
        stage = `Toàn bộ kết tủa CaCO3 đã bị hòa tan hết, dung dịch nước vôi trong trong suốt trở lại.`;
        eq = "\\ce{2CO2 + Ca(OH)2 -> Ca(HCO3)2}";
        net = "\\ce{2CO2 + Ca^{2+} + 2OH- -> Ca^{2+} + 2HCO3-}";
      }

      return {
        precipitateMol: Math.min(1.0, Math.max(0, ppt)),
        precipitateName: "CaCO3 (Trắng)",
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
      { x: 1, y: 1.0, label: "Vẩn đục cực đại (1 mol CO2 -> 1 mol CaCO3)" },
      { x: 2, y: 0, label: "Tan hoàn toàn (2 mol CO2 -> 0 mol)" },
    ],
  },
  {
    id: "cuso4-nh3",
    name: "CuSO4 + NH3 (Kết tủa xanh lam Cu(OH)2 tan tạo phức xanh thẫm)",
    initialSolution: "Copper(II) sulfate (1 mol CuSO4)",
    initialFormula: "\\ce{CuSO4}",
    reagent: "Dung dịch Ammonia (NH3)",
    reagentFormula: "\\ce{NH3}",
    reagentMaxMol: 6.0,
    initialColor: "rgba(14, 165, 233, 0.45)", // Xanh lam nhạt của ion Cu2+
    initialDescription: "Dung dịch CuSO4 màu xanh lam đặc trưng của ion Cu2+.",
    calculateState: (x) => {
      // 0 <= x <= 2: CuSO4 + 2NH3 + 2H2O -> Cu(OH)2 + (NH4)2SO4 (ppt tăng đến 1 mol)
      // 2 < x <= 6: Cu(OH)2 + 4NH3 -> [Cu(NH3)4](OH)2 (ppt tan, dung dịch chuyển sang xanh thẫm)
      let ppt = 0;
      let stage = "";
      let solColor = "rgba(14, 165, 233, 0.45)";

      if (x <= 0.05) {
        ppt = 0;
        stage = "Dung dịch CuSO4 xanh lam ban đầu.";
      } else if (x <= 2.0) {
        ppt = x / 2.0;
        stage = `Tạo kết tủa màu xanh lam Cu(OH)2 tăng dần khi nhỏ dung dịch NH3.`;
      } else if (x < 6.0) {
        ppt = Math.max(0, 1.0 - (x - 2.0) / 4.0);
        stage = `NH3 dư hòa tan dần kết tủa Cu(OH)2 tạo phức chất tetraamminecopper(II) [Cu(NH3)4]2+ có màu xanh thẫm (lam đậm).`;
        solColor = "rgba(30, 58, 138, 0.85)"; // Xanh thẫm
      } else {
        ppt = 0;
        stage = `Kết tủa Cu(OH)2 tan hoàn toàn, thu được dung dịch phức chất [Cu(NH3)4]SO4 màu xanh thẫm trong suốt.`;
        solColor = "rgba(30, 58, 138, 0.95)";
      }

      return {
        precipitateMol: Math.min(1.0, Math.max(0, ppt)),
        precipitateName: "Cu(OH)2 (Xanh lam)",
        precipitateColor: "rgba(6, 182, 212, 0.95)",
        solutionColor: solColor,
        gasBubbles: false,
        silverMirror: false,
        stageDescription: stage,
        currentEquation:
          x <= 2.0
            ? "\\ce{CuSO4 + 2NH3 + 2H2O -> Cu(OH)2 v (xanh lam) + (NH4)2SO4}"
            : "\\ce{Cu(OH)2 + 4NH3 -> [Cu(NH3)4](OH)2 (phức xanh thẫm)}",
        netIonicEquation:
          x <= 2.0
            ? "\\ce{Cu^{2+} + 2NH3 + 2H2O -> Cu(OH)2 v + 2NH4^+}"
            : "\\ce{Cu(OH)2 + 4NH3 -> [Cu(NH3)4]^{2+} + 2OH-}",
      };
    },
    graphPoints: [
      { x: 0, y: 0 },
      { x: 2, y: 1.0, label: "Cực đại kết tủa xanh lam (2 mol NH3)" },
      { x: 6, y: 0, label: "Tan hết tạo phức xanh thẫm (6 mol NH3)" },
    ],
  },
  {
    id: "fecl3-naoh",
    name: "FeCl3 + NaOH (Tạo kết tủa nâu đỏ Fe(OH)3 không tan trong kiềm dư)",
    initialSolution: "Iron(III) chloride (1 mol FeCl3)",
    initialFormula: "\\ce{FeCl3}",
    reagent: "Sodium hydroxide (NaOH)",
    reagentFormula: "\\ce{NaOH}",
    reagentMaxMol: 5.0,
    initialColor: "rgba(217, 119, 6, 0.4)", // Vàng nâu
    initialDescription: "Dung dịch FeCl3 màu vàng nâu của ion Fe3+.",
    calculateState: (x) => {
      const ppt = Math.min(1.0, x / 3.0);
      let stage = "";
      if (x <= 0.05) {
        stage = "Dung dịch FeCl3 màu vàng nâu ban đầu.";
      } else if (x < 3.0) {
        stage = `Nhỏ NaOH xuất hiện kết tủa màu nâu đỏ Fe(OH)3 tăng dần.`;
      } else {
        stage = `Đạt lượng kết tủa cực đại (1 mol Fe(OH)3). Vì Fe(OH)3 không có tính lưỡng tính nên kết tủa KHÔNG tan trong NaOH dư!`;
      }

      return {
        precipitateMol: ppt,
        precipitateName: "Fe(OH)3 (Nâu đỏ)",
        precipitateColor: "rgba(180, 83, 9, 0.95)", // Nâu đỏ
        solutionColor: x >= 3.0 ? "rgba(148, 163, 184, 0.15)" : "rgba(217, 119, 6, 0.3)",
        gasBubbles: false,
        silverMirror: false,
        stageDescription: stage,
        currentEquation: "\\ce{FeCl3 + 3NaOH -> Fe(OH)3 v (nâu đỏ) + 3NaCl}",
        netIonicEquation: "\\ce{Fe^{3+} + 3OH- -> Fe(OH)3 v}",
      };
    },
    graphPoints: [
      { x: 0, y: 0 },
      { x: 3, y: 1.0, label: "Cực đại kết tủa nâu đỏ (3 mol NaOH)" },
      { x: 5, y: 1.0, label: "Kết tủa không đổi khi NaOH dư" },
    ],
  },
  {
    id: "glucose-tollens",
    name: "Glucose + Thuốc thử Tollens (Phản ứng tráng bạc tạo gương)",
    initialSolution: "Dung dịch Glucose 1M (C6H12O6)",
    initialFormula: "\\ce{C6H12O6}",
    reagent: "Thuốc thử Tollens ([Ag(NH3)2]OH)",
    reagentFormula: "\\ce{[Ag(NH3)2]OH}",
    reagentMaxMol: 3.0,
    initialColor: "rgba(148, 163, 184, 0.15)",
    initialDescription: "Dung dịch Glucose không màu trong suốt, thử với thuốc thử Tollens đun nóng.",
    calculateState: (x) => {
      const agPpt = Math.min(2.0, x);
      let stage = "";
      let mirror = false;

      if (x <= 0.05) {
        stage = "Dung dịch Glucose và thuốc thử Tollens chưa đun nóng.";
      } else if (x < 2.0) {
        stage = `Khi đun nóng nhẹ, nhóm aldehyde (-CHO) của Glucose khử ion [Ag(NH3)2]+ giải phóng kim loại Silver (Ag) sáng bóng.`;
        mirror = true;
      } else {
        stage = `1 mol Glucose đã khử hoàn toàn tạo 2 mol kim loại Silver (Ag) bám dính sáng loáng như gương soi trên thành ống nghiệm!`;
        mirror = true;
      }

      return {
        precipitateMol: agPpt / 2.0, // Chuẩn hóa về thang 0-1
        precipitateName: "Silver (Ag - Lớp gương sáng bóng)",
        precipitateColor: "rgba(226, 232, 240, 0.95)",
        solutionColor: "rgba(148, 163, 184, 0.2)",
        gasBubbles: false,
        silverMirror: mirror,
        stageDescription: stage,
        currentEquation:
          "\\ce{C6H12O6 + 2[Ag(NH3)2]OH ->[t^\\circ] C6H11O7NH4 + 2Ag v (tráng gương) + 3NH3 + H2O}",
        netIonicEquation:
          "\\ce{R-CHO + 2[Ag(NH3)2]+ + 3OH- ->[t^\\circ] R-COO- + 2Ag v + 4NH3 + 2H2O}",
      };
    },
    graphPoints: [
      { x: 0, y: 0 },
      { x: 2, y: 1.0, label: "Tạo 2 mol Ag tráng gương (2 mol Tollens)" },
      { x: 3, y: 1.0, label: "Lượng bạc không đổi khi dư thuốc thử" },
    ],
  },
];

export default function VirtualLabPage() {
  const [selectedExpId, setSelectedExpId] = useState<string>("alcl3-naoh");
  const [reagentMol, setReagentMol] = useState<number>(1.5);
  const [isDripping, setIsDripping] = useState<boolean>(false);

  const experiment =
    EXPERIMENTS.find((e) => e.id === selectedExpId) || EXPERIMENTS[0];

  const state = useMemo(
    () => experiment.calculateState(reagentMol),
    [experiment, reagentMol]
  );

  const handleDripOneDrop = () => {
    setIsDripping(true);
    setTimeout(() => {
      setIsDripping(false);
      setReagentMol((prev) =>
        Math.min(experiment.reagentMaxMol, Math.round((prev + 0.2) * 10) / 10)
      );
    }, 400);
  };

  const handleReset = () => {
    setReagentMol(0);
  };

  // SVG Graph Coordinate Mapping
  const graphWidth = 380;
  const graphHeight = 200;
  const padding = 40;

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
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* Header */}
      <section className="lab-glass-card rounded-3xl p-6 sm:p-8 border border-emerald-500/35 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-mono font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/40">
              <FlaskConical className="w-3.5 h-3.5" />
              INTERACTIVE CHEMICAL VIRTUAL LAB • GDPT 2018
            </span>
            <h1 className="text-2xl sm:text-3xl font-black text-white">
              Phòng Thí Nghiệm Hóa Học Ảo Tương Tác
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 max-w-3xl">
              Mô phỏng chân thực phản ứng nhỏ giọt thuốc thử vào ống nghiệm, trực quan hóa sự đổi màu,
              kết tủa tạo thành rồi tan ra, phản ứng tráng bạc và **Đồ thị biến thiên số mol kết tủa động**
              chạy theo thanh trượt thời gian thực.
            </p>
          </div>
        </div>

        {/* Experiment Selector Chips */}
        <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-800">
          {EXPERIMENTS.map((exp) => (
            <button
              key={exp.id}
              type="button"
              onClick={() => {
                setSelectedExpId(exp.id);
                setReagentMol(0);
              }}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
                selectedExpId === exp.id
                  ? "bg-emerald-500/20 border-emerald-500 text-emerald-300 shadow-md shadow-emerald-500/20"
                  : "bg-slate-900 text-slate-400 hover:text-slate-200 border border-slate-800"
              }`}
            >
              <FlaskConical className="w-3.5 h-3.5" />
              <span>{exp.name.split("(")[0]}</span>
            </button>
          ))}
        </div>
      </section>

      {/* Main Experiment Workbench: Left Test Tube Animation + Right Dynamic Graph */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT: 3D Animated Test Tube & Burette Dropper (6 Cols) */}
        <div className="lg:col-span-6 space-y-4">
          <div className="lab-glass-card rounded-3xl p-6 sm:p-7 border border-slate-800 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
              <div>
                <h3 className="text-sm sm:text-base font-bold text-white flex items-center gap-2">
                  <Droplets className="w-4 h-4 text-[#00F5D4]" />
                  Ống Nghiệm Kính Mờ &amp; Nhỏ Giọt Thuốc Thử
                </h3>
                <span className="text-xs text-slate-400 font-mono">
                  Ống chứa: <strong className="text-white">{experiment.initialSolution}</strong>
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

            {/* Test Tube Graphic Container */}
            <div className="relative h-72 sm:h-80 flex flex-col items-center justify-center p-4 bg-slate-950/90 rounded-2xl border border-slate-800 overflow-hidden">
              {/* Dropper / Pipette at the top */}
              <div className="absolute top-2 flex flex-col items-center z-10">
                <div className="w-4 h-12 bg-gradient-to-b from-slate-600 to-slate-400 rounded-t-sm border border-slate-500 shadow-md" />
                <div className="w-1.5 h-4 bg-slate-400 rounded-b-full" />
                {/* Animated Drop */}
                {isDripping && (
                  <div className="w-2.5 h-3.5 bg-cyan-400 rounded-full animate-bounce mt-1 shadow-md shadow-cyan-400" />
                )}
              </div>

              {/* Glass Test Tube Body */}
              <div className="relative w-28 sm:w-32 h-52 sm:h-56 mt-8 rounded-b-[40px] border-4 border-slate-400/50 bg-slate-900/40 backdrop-blur-md shadow-2xl overflow-hidden flex flex-col justify-end">
                {/* Glass reflection highlight */}
                <div className="absolute top-0 left-2 w-2 h-full bg-white/10 rounded-full z-20 pointer-events-none" />

                {/* Silver Mirror Reflection Coating Effect */}
                {state.silverMirror && (
                  <div
                    className="absolute inset-0 bg-gradient-to-b from-slate-200/90 via-slate-100 to-slate-300 z-10 transition-opacity duration-700 flex items-center justify-center shadow-inner"
                    style={{ opacity: Math.min(1.0, state.precipitateMol + 0.2) }}
                  >
                    <div className="text-[10px] font-mono font-black text-slate-800 uppercase tracking-widest text-center px-1">
                      ✨ GƯƠNG BẠC SÁNG BÓNG (Ag) ✨
                    </div>
                  </div>
                )}

                {/* Solution Fluid Layer */}
                <div
                  className="w-full transition-all duration-500 flex flex-col justify-end relative"
                  style={{
                    height: `${40 + (reagentMol / experiment.reagentMaxMol) * 35}%`,
                    backgroundColor: state.solutionColor,
                  }}
                >
                  {/* Meniscus curvature top */}
                  <div className="w-full h-3 bg-white/20 rounded-full absolute -top-1.5 left-0" />

                  {/* Gas Bubbles Animation */}
                  {state.gasBubbles && (
                    <div className="absolute inset-0 flex justify-around pointer-events-none">
                      <div className="w-2 h-2 rounded-full bg-white/60 animate-ping delay-100 self-end mb-4" />
                      <div className="w-1.5 h-1.5 rounded-full bg-white/70 animate-ping delay-300 self-end mb-8" />
                      <div className="w-2 h-2 rounded-full bg-white/60 animate-ping delay-200 self-end mb-2" />
                    </div>
                  )}

                  {/* Precipitate sediment layer at bottom */}
                  {state.precipitateMol > 0 && (
                    <div
                      className="w-full transition-all duration-500 rounded-b-[36px] relative flex items-center justify-center shadow-lg"
                      style={{
                        height: `${Math.min(75, state.precipitateMol * 60)}%`,
                        backgroundColor: state.precipitateColor,
                        boxShadow: `0 0 16px ${state.precipitateColor}`,
                      }}
                    >
                      <span className="text-[9px] font-mono font-bold text-slate-900 px-1 truncate text-center">
                        {state.precipitateName}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Reagent Dropper Slider Controls */}
            <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-4">
              <div className="flex flex-wrap items-center justify-between text-xs gap-2">
                <span className="font-bold text-slate-200 flex items-center gap-1.5">
                  <Sliders className="w-3.5 h-3.5 text-[#00F5D4]" />
                  Số Mol Thuốc Thử Nhỏ Vào:
                </span>
                <span className="font-mono text-sm font-bold text-[#00F5D4]">
                  {reagentMol.toFixed(2)} / {experiment.reagentMaxMol.toFixed(1)} mol {experiment.reagentFormula}
                </span>
              </div>

              {/* Range Slider */}
              <input
                type="range"
                min="0"
                max={experiment.reagentMaxMol}
                step="0.05"
                value={reagentMol}
                onChange={(e) => setReagentMol(parseFloat(e.target.value))}
                className="w-full accent-[#00F5D4] cursor-pointer"
              />

              {/* Action Buttons */}
              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleDripOneDrop}
                  disabled={isDripping || reagentMol >= experiment.reagentMaxMol}
                  className="flex-1 py-2 px-3 rounded-xl bg-cyan-500 hover:bg-cyan-400 disabled:opacity-40 text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer"
                >
                  <Droplets className="w-3.5 h-3.5" />
                  <span>Nhỏ 1 Giọt (+0.2 mol)</span>
                </button>

                <button
                  type="button"
                  onClick={() => setReagentMol(experiment.reagentMaxMol)}
                  className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold transition cursor-pointer"
                >
                  Nhỏ Dư
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT: Dynamic Precipitate Mol Graph & Equations (6 Cols) */}
        <div className="lg:col-span-6 space-y-4">
          <div className="lab-glass-card rounded-3xl p-6 sm:p-7 border border-slate-800 space-y-6">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-sm sm:text-base font-bold text-white flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-amber-400" />
                Đồ Thị Biến Thiên Kết Tủa Động
              </h3>
              <span className="text-xs font-mono text-amber-400 font-bold">
                n_kết tủa = {state.precipitateMol.toFixed(2)} mol
              </span>
            </div>

            {/* SVG Dynamic Graph */}
            <div className="p-4 rounded-2xl bg-slate-950/90 border border-slate-800 flex justify-center">
              <svg width={graphWidth} height={graphHeight} className="overflow-visible select-none">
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
                  fontSize="11"
                  textAnchor="end"
                  fontFamily="monospace"
                >
                  n_thuốc thử (mol)
                </text>
                <text
                  x={padding - 10}
                  y={18}
                  fill="#94A3B8"
                  fontSize="11"
                  textAnchor="end"
                  fontFamily="monospace"
                >
                  n_kết tủa (mol)
                </text>

                {/* Theoretical Curve Line */}
                <path
                  d={graphSvgPath}
                  fill="none"
                  stroke="#38BDF8"
                  strokeWidth="3"
                  strokeDasharray="none"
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
              <div className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                <Info className="w-3.5 h-3.5 text-amber-400" />
                Hiện tượng quan sát ở {reagentMol.toFixed(2)} mol {experiment.reagentFormula}:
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
          </div>
        </div>
      </div>
    </main>
  );
}
