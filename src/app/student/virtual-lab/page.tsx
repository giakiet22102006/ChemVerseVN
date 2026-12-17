"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { CheckCircle2, Droplets, FlaskConical, RotateCcw, Sliders, Zap } from "lucide-react";
import { ChemFormula } from "@/components/chem/ChemFormula";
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
  const labQuestClaimedRef = useRef(false);
  const labToastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    labQuestClaimedRef.current = false;
  }, [user?.id]);

  useEffect(() => {
    return () => {
      if (labToastTimerRef.current) clearTimeout(labToastTimerRef.current);
    };
  }, []);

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

  // Hoàn thành thí nghiệm -> thưởng Daily Quest "quest-lab" đồng bộ CSDL
  useEffect(() => {
    if (!user?.id || labQuestClaimedRef.current) return;

    const isCompletedStage =
      (experiment.id === "titration-hcl-naoh" && reagentMol >= 100) ||
      (experiment.id === "electrolysis-cuso4" && reagentMol >= 2.0) ||
      (experiment.id === "galvanic-zn-cu" && reagentMol >= 5.0) ||
      reagentMol >= experiment.reagentMaxMol * 0.85;

    if (!isCompletedStage) return;

    labQuestClaimedRef.current = true;
    let cancelled = false;

    const claimLabQuest = async () => {
      try {
        const res = await fetch("/api/student/gamification/quest", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ questId: "quest-lab" }),
        });
        if (!res.ok) return;
        const json = (await res.json()) as {
          ok?: boolean;
          awarded?: number;
          alreadyDone?: boolean;
        };
        if (!cancelled && json.ok && !json.alreadyDone && (json.awarded ?? 0) > 0) {
          setLabQuestToast(json.awarded ?? 0);
          if (labToastTimerRef.current) clearTimeout(labToastTimerRef.current);
          labToastTimerRef.current = setTimeout(() => {
            setLabQuestToast(null);
            labToastTimerRef.current = null;
          }, 4000);
        }
      } catch {
        labQuestClaimedRef.current = false;
      }
    };

    void claimLabQuest();
    return () => {
      cancelled = true;
    };
  }, [experiment.id, experiment.reagentMaxMol, reagentMol, user?.id]);

  const isElectrolysis = experiment.id === "electrolysis-cuso4";
  const isGalvanic = experiment.id === "galvanic-zn-cu";
  const isTitration = experiment.id === "titration-hcl-naoh";

  const effectiveNetIonicEquation = isTitration
    ? TITRATION_NET_IONIC_EQ
    : state.netIonicEquation;

  const apparatusTitle = isElectrolysis
    ? "Bình điện phân dung dịch & nguồn điện 1 chiều"
    : isGalvanic
      ? "Mô hình pin điện hóa Galvani (Zn - Cu)"
      : isTitration
        ? "Hệ chuẩn độ Buret & bình tam giác Erlenmeyer"
        : "Ống nghiệm thủy tinh & nhỏ giọt thuốc thử";

  const sliderLabel = isElectrolysis
    ? "Điện lượng truyền qua (Faraday)"
    : isGalvanic
      ? "Thời gian đóng mạch phóng điện"
      : isTitration
        ? "Thể tích NaOH đã nhỏ vào"
        : "Lượng thuốc thử thêm vào";

  const actionButtonText = isElectrolysis
    ? "Cấp xung điện (+0.2 F)"
    : isGalvanic
      ? "Đóng mạch phóng điện (+0.5p)"
      : isTitration
        ? "Nhỏ 1 giọt NaOH (+1.0 mL)"
        : `Thêm 1 giọt (+${(experiment.reagentMaxMol * 0.05).toFixed(
            experiment.reagentMaxMol > 50 ? 0 : 1
          )} ${experiment.reagentUnit || "mol"})`;

  const fullActionButtonText = isElectrolysis
    ? "Điện phân toàn phần (4.0 F)"
    : isGalvanic
      ? "Phóng điện 10 phút"
      : isTitration
        ? "Chuẩn độ đến dư"
        : "Cho dư thuốc thử";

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
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 pb-24 space-y-6 relative text-ink">
      {labQuestToast && (
        <div
          role="status"
          className="fixed top-20 right-5 z-50 px-4 py-3 rounded-2xl bg-surface border border-success/40 text-success-ink font-semibold text-sm shadow-sm flex items-center gap-2.5 animate-panel-in tabular-nums"
        >
          <CheckCircle2 className="w-5 h-5 text-success shrink-0" />
          <span>Hoàn thành nhiệm vụ phòng lab ảo (+{labQuestToast} XP)</span>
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

      {/* Main Experiment Workbench: Left Apparatus (Optical Chamber) + Right Dynamic Graph */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-6 space-y-4">
          <div className="surface-card rounded-3xl p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
              <div>
                <h2 className="font-display text-base sm:text-lg font-bold text-ink flex items-center gap-2">
                  {isElectrolysis || isGalvanic ? (
                    <Zap className="w-4 h-4 text-warning shrink-0" />
                  ) : isTitration ? (
                    <FlaskConical className="w-4 h-4 text-phenol shrink-0" />
                  ) : (
                    <Droplets className="w-4 h-4 text-copper shrink-0" />
                  )}
                  <span>{apparatusTitle}</span>
                </h2>
                <span className="text-xs sm:text-sm text-ink-secondary">
                  Chứa ban đầu:{" "}
                  <strong className="text-ink font-semibold">
                    <ChemFormula content={experiment.initialSolution} className="inline-block" />
                  </strong>
                </span>
              </div>
              <button
                type="button"
                onClick={() => setReagentMol(0)}
                className="btn-secondary text-xs py-1.5 px-3 min-h-9"
              >
                <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                <span>Đặt lại</span>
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
            <div className="p-4 rounded-2xl bg-subtle border border-line space-y-4">
              <div className="flex flex-wrap items-center justify-between text-xs sm:text-sm gap-2">
                <span className="font-semibold text-ink flex items-center gap-1.5">
                  <Sliders className="w-4 h-4 text-accent shrink-0" />
                  <span>{sliderLabel}</span>
                </span>
                <span className="text-sm font-semibold text-accent-ink tabular-nums">
                  {reagentMol.toFixed(2)} / {experiment.reagentMaxMol.toFixed(1)}{" "}
                  {experiment.reagentUnit || "mol"}{" "}
                  <ChemFormula content={experiment.reagentFormula} className="inline text-ink" />
                </span>
              </div>

              <input
                type="range"
                min="0"
                max={experiment.reagentMaxMol}
                step={experiment.reagentMaxMol > 50 ? "1" : "0.05"}
                value={reagentMol}
                onChange={(e) => setReagentMol(parseFloat(e.target.value))}
                aria-label={sliderLabel}
                className="w-full accent-accent cursor-pointer"
              />

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={handleDripOneDrop}
                  disabled={isDripping || reagentMol >= experiment.reagentMaxMol}
                  className="btn-primary sm:col-span-2 text-xs sm:text-sm py-2 px-3 min-h-10 tabular-nums"
                >
                  {isElectrolysis || isGalvanic ? (
                    <Zap className="w-4 h-4 shrink-0" />
                  ) : (
                    <Droplets className="w-4 h-4 shrink-0" />
                  )}
                  <span>{actionButtonText}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setReagentMol(experiment.reagentMaxMol)}
                  className="btn-secondary text-xs sm:text-sm py-2 px-3 min-h-10"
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
