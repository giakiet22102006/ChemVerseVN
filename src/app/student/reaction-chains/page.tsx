"use client";

import React, { useCallback, useMemo, useState } from "react";
import {
  MYSTERY_DISTRACTORS,
  REACTION_CHAINS,
  maskChainText,
  shuffleQuizQuestion,
  type ActiveMysteryData,
  type ChainCategory,
  type ReactionStep,
} from "./_data/chains";
import { ChainHeaderSelector } from "./_components/ChainHeaderSelector";
import { ChainGraphCanvas } from "./_components/ChainGraphCanvas";
import { MysteryChallengeCard } from "./_components/MysteryChallengeCard";
import { StepInspectorCard } from "./_components/StepInspectorCard";

export type { ChainCategory };

export default function ReactionChainsPage() {
  const [selectedChainId, setSelectedChainId] = useState<string>("organic-carb-ester");
  const [activeCategory, setActiveCategory] = useState<ChainCategory>("ALL");
  const [isMysteryMode, setIsMysteryMode] = useState(false);
  const [revealedNodes, setRevealedNodes] = useState<Record<string, boolean>>({});
  const [mysteryChallenge, setMysteryChallenge] = useState<{
    chainId: string;
    nodeIndex: number;
  } | null>(null);
  const [mysteryChoiceFormula, setMysteryChoiceFormula] = useState<string | null>(null);
  const [mysteryFeedback, setMysteryFeedback] = useState<"idle" | "wrong" | "correct">("idle");

  const [activeStep, setActiveStep] = useState<ReactionStep | null>(
    REACTION_CHAINS[0].steps[0]
  );
  const [userQuizChoice, setUserQuizChoice] = useState<number | null>(null);
  const [quizSubmitted, setQuizSubmitted] = useState(false);

  // AI Chain Search Assistant State
  const [aiStartCompound, setAiStartCompound] = useState("");
  const [aiTargetCompound, setAiTargetCompound] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiResult, setAiResult] = useState<string | null>(null);
  const [isAiBoxOpen, setIsAiBoxOpen] = useState(false);

  const totalChainsCount = REACTION_CHAINS.length;
  const organicChainsCount = useMemo(
    () => REACTION_CHAINS.filter((c) => c.category === "HỮU CƠ").length,
    []
  );
  const inorganicChainsCount = useMemo(
    () => REACTION_CHAINS.filter((c) => c.category === "VÔ CƠ").length,
    []
  );

  const filteredChains = useMemo(() => {
    if (activeCategory === "ALL") return REACTION_CHAINS;
    if (activeCategory === "ORGANIC") return REACTION_CHAINS.filter((c) => c.category === "HỮU CƠ");
    if (activeCategory === "INORGANIC") return REACTION_CHAINS.filter((c) => c.category === "VÔ CƠ");
    if (activeCategory === "GRADE_10") return REACTION_CHAINS.filter((c) => c.grade === 10);
    if (activeCategory === "GRADE_11") return REACTION_CHAINS.filter((c) => c.grade === 11);
    if (activeCategory === "GRADE_12") return REACTION_CHAINS.filter((c) => c.grade === 12);
    return REACTION_CHAINS;
  }, [activeCategory]);

  const currentChain =
    REACTION_CHAINS.find((c) => c.id === selectedChainId) || filteredChains[0] || REACTION_CHAINS[0];

  const isCurrentChainMasked = Boolean(
    isMysteryMode &&
      currentChain.mysteryMaskIndex &&
      !revealedNodes[`${currentChain.id}-${currentChain.mysteryMaskIndex}`]
  );

  const maskedNode = useMemo(() => {
    if (!isCurrentChainMasked || !currentChain.mysteryMaskIndex) return null;
    return currentChain.nodes[currentChain.mysteryMaskIndex - 1] ?? null;
  }, [isCurrentChainMasked, currentChain]);

  const displayedHeaderTitle = useMemo(() => {
    if (!isCurrentChainMasked || !currentChain.mysteryMaskIndex) return currentChain.title;
    const prefix = currentChain.title.split(":")[0];
    const maskedChainStr = currentChain.nodes
      .map((n, idx) => (idx + 1 === currentChain.mysteryMaskIndex ? "[X]" : n.name))
      .join(" ➔ ");
    return `${prefix}: ${maskedChainStr}`;
  }, [isCurrentChainMasked, currentChain]);

  const displayedHeaderDescription = useMemo(() => {
    if (!isCurrentChainMasked || !maskedNode) return currentChain.description;
    return maskChainText(currentChain.description, maskedNode);
  }, [isCurrentChainMasked, currentChain.description, maskedNode]);

  const displayedQuiz = useMemo(() => {
    if (!activeStep) return null;
    const shuffled = shuffleQuizQuestion(
      activeStep.practiceQuestion,
      `${currentChain.id}:${activeStep.stepIndex}`
    );
    if (!isCurrentChainMasked || !maskedNode) return shuffled;
    return {
      ...shuffled,
      question: maskChainText(shuffled.question, maskedNode),
      options: shuffled.options.map((o) => maskChainText(o, maskedNode)),
      explanation: maskChainText(shuffled.explanation, maskedNode),
    };
  }, [activeStep, currentChain.id, isCurrentChainMasked, maskedNode]);

  const getMaskedStepEndpoints = useCallback(
    (step: ReactionStep) => {
      if (!isCurrentChainMasked || !currentChain.mysteryMaskIndex) {
        return { fromName: step.fromName, toName: step.toName };
      }
      const maskIdx = currentChain.mysteryMaskIndex;
      return {
        fromName: step.stepIndex === maskIdx ? "[X]" : step.fromName,
        toName: step.stepIndex === maskIdx - 1 ? "[X]" : step.toName,
      };
    },
    [isCurrentChainMasked, currentChain.mysteryMaskIndex]
  );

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
    setMysteryChallenge(null);
    setMysteryChoiceFormula(null);
    setMysteryFeedback("idle");
  };

  const handleRevealMysteryNode = (chainId: string, index: number) => {
    setRevealedNodes((prev) => ({
      ...prev,
      [`${chainId}-${index}`]: true,
    }));
  };

  const handleOpenMysteryChallenge = (chainId: string, nodeIndex: number) => {
    setMysteryChallenge({ chainId, nodeIndex });
    setMysteryChoiceFormula(null);
    setMysteryFeedback("idle");
  };

  const handleCloseMysteryChallenge = () => {
    setMysteryChallenge(null);
    setMysteryChoiceFormula(null);
    setMysteryFeedback("idle");
  };

  const activeMysteryData: ActiveMysteryData | null = useMemo(() => {
    if (!mysteryChallenge || !isMysteryMode || mysteryChallenge.chainId !== currentChain.id) {
      return null;
    }
    const targetNode = currentChain.nodes[mysteryChallenge.nodeIndex - 1];
    if (!targetNode) return null;

    const prevNode =
      mysteryChallenge.nodeIndex > 1 ? currentChain.nodes[mysteryChallenge.nodeIndex - 2] : null;
    const nextNode =
      mysteryChallenge.nodeIndex < currentChain.nodes.length
        ? currentChain.nodes[mysteryChallenge.nodeIndex]
        : null;
    const incomingStep = currentChain.steps.find(
      (s) => s.stepIndex === mysteryChallenge.nodeIndex - 1
    );
    const outgoingStep = currentChain.steps.find(
      (s) => s.stepIndex === mysteryChallenge.nodeIndex
    );

    const distractors = MYSTERY_DISTRACTORS[currentChain.id] || [];
    const sorted = [
      { formula: targetNode.formula, name: targetNode.name },
      ...distractors.filter((d) => d.formula !== targetNode.formula).slice(0, 3),
    ].sort((a, b) => a.name.localeCompare(b.name));

    const shift = (currentChain.id.length + mysteryChallenge.nodeIndex) % sorted.length;
    const options = [...sorted.slice(shift), ...sorted.slice(0, shift)];

    return {
      targetNode,
      prevNode,
      nextNode,
      incomingStep,
      outgoingStep,
      options,
    };
  }, [mysteryChallenge, isMysteryMode, currentChain]);

  const handleAiSolveChain = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!aiStartCompound.trim() || !aiTargetCompound.trim()) return;

    setAiLoading(true);
    setAiResult(null);
    try {
      const res = await fetch("/api/student/ai-tutor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "reaction-chain",
          startCompound: aiStartCompound.trim(),
          targetCompound: aiTargetCompound.trim(),
        }),
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        setAiResult(data.replyText);
      } else {
        setAiResult(
          "Gia sư AI hiện chưa thể phân tích chuỗi này. Vui lòng thử lại với tên hóa chất khác."
        );
      }
    } catch {
      setAiResult("Lỗi kết nối tới Trí tuệ nhân tạo Gemini Socratic.");
    } finally {
      setAiLoading(false);
    }
  };

  const activeStepView = useMemo(() => {
    if (!activeStep) return null;
    const maskIdx = currentChain.mysteryMaskIndex ?? 0;
    const touchesMasked =
      isCurrentChainMasked &&
      Boolean(currentChain.mysteryMaskIndex) &&
      (activeStep.stepIndex === maskIdx || activeStep.stepIndex === maskIdx - 1);

    return {
      endpoints: getMaskedStepEndpoints(activeStep),
      touchesMasked,
      previewEquation: touchesMasked
        ? maskChainText(activeStep.balancedEquation, maskedNode)
        : activeStep.balancedEquation,
      previewConditions: touchesMasked
        ? maskChainText(activeStep.conditions, maskedNode)
        : activeStep.conditions,
      previewPhenomenon: touchesMasked
        ? maskChainText(activeStep.phenomenon, maskedNode)
        : activeStep.phenomenon,
    };
  }, [activeStep, currentChain.mysteryMaskIndex, getMaskedStepEndpoints, isCurrentChainMasked, maskedNode]);

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 pb-24 space-y-6 text-ink">
      <ChainHeaderSelector
        totalChainsCount={totalChainsCount}
        organicChainsCount={organicChainsCount}
        inorganicChainsCount={inorganicChainsCount}
        activeCategory={activeCategory}
        filteredChains={filteredChains}
        selectedChainId={selectedChainId}
        isMysteryMode={isMysteryMode}
        revealedNodes={revealedNodes}
        isAiBoxOpen={isAiBoxOpen}
        aiStartCompound={aiStartCompound}
        aiTargetCompound={aiTargetCompound}
        aiLoading={aiLoading}
        aiResult={aiResult}
        onToggleAiBox={() => setIsAiBoxOpen((v) => !v)}
        onToggleMysteryMode={() => {
          setIsMysteryMode((v) => {
            const next = !v;
            if (!next) {
              handleCloseMysteryChallenge();
            }
            return next;
          });
        }}
        onSelectCategory={setActiveCategory}
        onSelectChain={handleSelectChain}
        onAiStartChange={setAiStartCompound}
        onAiTargetChange={setAiTargetCompound}
        onAiSubmit={handleAiSolveChain}
      />

      <ChainGraphCanvas
        currentChain={currentChain}
        displayedHeaderTitle={displayedHeaderTitle}
        displayedHeaderDescription={displayedHeaderDescription}
        activeStep={activeStep}
        isMysteryMode={isMysteryMode}
        revealedNodes={revealedNodes}
        getMaskedStepEndpoints={getMaskedStepEndpoints}
        onSelectStep={handleSelectStep}
        onOpenMysteryChallenge={handleOpenMysteryChallenge}
      />

      {isMysteryMode &&
        mysteryChallenge &&
        activeMysteryData &&
        !revealedNodes[`${mysteryChallenge.chainId}-${mysteryChallenge.nodeIndex}`] && (
          <MysteryChallengeCard
            chainId={mysteryChallenge.chainId}
            nodeIndex={mysteryChallenge.nodeIndex}
            activeMysteryData={activeMysteryData}
            selectedFormula={mysteryChoiceFormula}
            feedback={mysteryFeedback}
            onSelectFormula={(formula) => {
              setMysteryChoiceFormula(formula);
              setMysteryFeedback("idle");
            }}
            onClose={handleCloseMysteryChallenge}
            onReveal={handleRevealMysteryNode}
            onCheckAnswer={() => {
              if (mysteryChoiceFormula === activeMysteryData.targetNode.formula) {
                handleRevealMysteryNode(mysteryChallenge.chainId, mysteryChallenge.nodeIndex);
                setMysteryFeedback("correct");
              } else {
                setMysteryFeedback("wrong");
              }
            }}
          />
        )}

      {activeStep && activeStepView && (
        <StepInspectorCard
          activeStep={activeStep}
          endpoints={activeStepView.endpoints}
          touchesMasked={activeStepView.touchesMasked}
          previewEquation={activeStepView.previewEquation}
          previewConditions={activeStepView.previewConditions}
          previewPhenomenon={activeStepView.previewPhenomenon}
          displayedQuiz={displayedQuiz}
          userQuizChoice={userQuizChoice}
          quizSubmitted={quizSubmitted}
          onSelectQuizChoice={setUserQuizChoice}
          onSubmitQuiz={() => setQuizSubmitted(true)}
        />
      )}
    </main>
  );
}
