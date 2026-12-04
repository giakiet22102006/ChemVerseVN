"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Droplets, FlaskConical, RotateCcw, Sliders, Sparkles, Zap } from "lucide-react";
import { ChemFormula } from "@/components/chem/ChemFormula";
import { completeQuest, setActiveGamificationUser } from "@/lib/gamification";
import { useSessionGuard } from "@/components/security/SessionGuardProvider";
import {
  EXPERIMENTS,
  computeSensorData,
  type AiLabAction,
  type LabCategory,
  type SensorType,
} from "./_data/experiments";
import { LabHeaderSelector } from "./_components/LabHeaderSelector";
import { ElectrolysisApparatus } from "./_components/ElectrolysisApparatus";
import { GalvanicCellApparatus } from "./_components/GalvanicCellApparatus";
import { TitrationApparatus } from "./_components/TitrationApparatus";
import { TestTubeApparatus } from "./_components/TestTubeApparatus";
import { LabSensorsPanel } from "./_components/LabSensorsPanel";
import { LabGraphAndEquations } from "./_components/LabGraphAndEquations";

export type { LabCategory };

const TITRATION_NET_IONIC_EQ = "$\\ce{H+ + OH- -> H2O}$";

export default function VirtualLabPage() {
  const { user } = useSessionGuard();
  const [activeCategory, setActiveCategory] = useState<LabCategory>("all");
  const [selectedExpId, setSelectedExpId] = useState<string>("alcl3-naoh");
  const [reagentMol, setReagentMol] = useState<number>(1.5);
  const [isDripping, setIsDripping] = useState<boolean>(false);
  const [activeSensor, setActiveSensor] = useState<SensorType>("ph");
  const [aiLabQuestion, setAiLabQuestion] = useState("");
  const [aiLabReply, setAiLabReply] = useState<string | null>(null);
  const [aiLabActions, setAiLabActions] = useState<AiLabAction[]>([]);
  const [aiLabLoading, setAiLabLoading] = useState(false);
  const [aiLabConvId, setAiLabConvId] = useState<string | null>(null);
  const [labQuestToast, setLabQuestToast] = useState<number | null>(null);

  useEffect(() => {
    if (user?.id) setActiveGamificationUser(user.id);
  }, [user?.id]);

  useEffect(() => {
    setAiLabReply(null);
    setAiLabActions([]);
    setAiLabConvId(null);
  }, [selectedExpId]);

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

  const sensorData = useMemo(
    () => computeSensorData(experiment.id, reagentMol, state.precipitateMol),
    [experiment.id, reagentMol, state.precipitateMol]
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
  }, [experiment.id, experiment.reagentMaxMol, reagentMol, user?.id]);

  const isElectrolysis = experiment.id === "electrolysis-cuso4";
  const isGalvanic = experiment.id === "galvanic-zn-cu";
  const isTitration = experiment.id === "titration-hcl-naoh";

  const effectiveNetIonicEquation = isTitration
    ? TITRATION_NET_IONIC_EQ
    : state.netIonicEquation;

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

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 pb-24 space-y-8 relative">
      {labQuestToast && (
        <div className="fixed top-20 right-5 z-50 px-4 py-3 rounded-2xl bg-emerald-500/95 border border-emerald-300 text-slate-950 font-black text-xs shadow-2xl flex items-center gap-2 animate-in fade-in">
          <Sparkles className="w-4 h-4 shrink-0" />
          <span>Hoàn thành Nhiệm vụ Virtual Lab! +{labQuestToast} XP Nguyên Tố</span>
        </div>
      )}

      <LabHeaderSelector
        totalExperiments={EXPERIMENTS.length}
        selectedExperiment={experiment}
        activeCategory={activeCategory}
        filteredExperiments={filteredExperiments}
        onSelectCategory={setActiveCategory}
        onSelectExperiment={(expId) => {
          setSelectedExpId(expId);
          setReagentMol(0);
        }}
      />

      {/* Main Experiment Workbench: Left Apparatus + Right Dynamic Graph */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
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
                  Chứa ban đầu:{" "}
                  <strong className="text-white">
                    <ChemFormula content={experiment.initialSolution} className="inline-block" />
                  </strong>
                </span>
              </div>
              <button
                type="button"
                onClick={() => setReagentMol(0)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-slate-300 transition cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5 text-[#00F5D4]" /> Đặt Lại
              </button>
            </div>

            {isElectrolysis ? (
              <ElectrolysisApparatus q={reagentMol} solutionColor={state.solutionColor} />
            ) : isGalvanic ? (
              <GalvanicCellApparatus t={reagentMol} />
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

            <LabSensorsPanel
              activeSensor={activeSensor}
              onSelectSensor={setActiveSensor}
              sensorData={sensorData}
              precipitateMol={state.precipitateMol}
              precipitateName={state.precipitateName}
            />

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

              <input
                type="range"
                min="0"
                max={experiment.reagentMaxMol}
                step={experiment.reagentMaxMol > 50 ? "1" : "0.05"}
                value={reagentMol}
                onChange={(e) => setReagentMol(parseFloat(e.target.value))}
                className="w-full accent-[#00F5D4] cursor-pointer"
              />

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

        <LabGraphAndEquations
          experiment={experiment}
          reagentMol={reagentMol}
          state={state}
          netIonicEquation={effectiveNetIonicEquation}
          aiLabQuestion={aiLabQuestion}
          onAiLabQuestionChange={setAiLabQuestion}
          aiLabReply={aiLabReply}
          aiLabActions={aiLabActions}
          aiLabLoading={aiLabLoading}
          onAskAi={handleAskVirtualLabAi}
        />
      </div>
    </main>
  );
}
