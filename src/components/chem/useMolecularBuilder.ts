import { useState } from "react";
import {
  FALLBACK_MOLECULES,
  INITIAL_BUILDER_ATOMS,
  INITIAL_BUILDER_BONDS,
  MOLECULES_LIBRARY,
  computeAutoHydrogens,
  createNextBuilderAtom,
  type AtomData,
  type BondData,
  type BuilderElement,
  type MoleculeDefinition,
} from "./molecular-presets";

interface UseMolecularBuilderOptions {
  selectedAtomIndex: number | null;
  setSelectedAtomIndex: (idx: number | null) => void;
}

export function useMolecularBuilder({
  selectedAtomIndex,
  setSelectedAtomIndex,
}: UseMolecularBuilderOptions) {
  const [builderAtoms, setBuilderAtoms] = useState<AtomData[]>(INITIAL_BUILDER_ATOMS);
  const [builderBonds, setBuilderBonds] = useState<BondData[]>(INITIAL_BUILDER_BONDS);
  const [bondFromIndex, setBondFromIndex] = useState<number | null>(0);
  const [bondToIndex, setBondToIndex] = useState<number | null>(1);
  const [bondOrderToAdd, setBondOrderToAdd] = useState<1 | 2 | 3>(1);
  const [aiAnalysis, setAiAnalysis] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const handleAddAtom = (el: BuilderElement) => {
    const newIdx = builderAtoms.length;
    const newAtom = createNextBuilderAtom(el, builderAtoms, selectedAtomIndex);
    setBuilderAtoms((prev) => [...prev, newAtom]);
    if (selectedAtomIndex !== null) {
      setBuilderBonds((prev) => [...prev, { atomA: selectedAtomIndex, atomB: newIdx, order: 1 }]);
    }
    setSelectedAtomIndex(newIdx);
  };

  const handleCreateBond = () => {
    if (bondFromIndex === null || bondToIndex === null || bondFromIndex === bondToIndex) return;
    if (!builderAtoms[bondFromIndex] || !builderAtoms[bondToIndex]) return;
    setBuilderBonds((prev) => {
      const exists = prev.findIndex(
        (b) =>
          (b.atomA === bondFromIndex && b.atomB === bondToIndex) ||
          (b.atomA === bondToIndex && b.atomB === bondFromIndex)
      );
      if (exists >= 0) {
        const copy = [...prev];
        copy[exists] = { ...copy[exists], order: bondOrderToAdd };
        return copy;
      }
      return [...prev, { atomA: bondFromIndex, atomB: bondToIndex, order: bondOrderToAdd }];
    });
  };

  const handleDeleteSelectedAtom = () => {
    if (selectedAtomIndex === null) return;
    const targetIdx = selectedAtomIndex;
    setBuilderAtoms((prev) => prev.filter((_, idx) => idx !== targetIdx));
    setBuilderBonds((prev) =>
      prev
        .filter((b) => b.atomA !== targetIdx && b.atomB !== targetIdx)
        .map((b) => ({
          ...b,
          atomA: b.atomA > targetIdx ? b.atomA - 1 : b.atomA,
          atomB: b.atomB > targetIdx ? b.atomB - 1 : b.atomB,
        }))
    );
    setSelectedAtomIndex(null);
    setBondFromIndex(null);
    setBondToIndex(null);
  };

  const handleAutoHydrogens = () => {
    const { atoms, bonds } = computeAutoHydrogens(builderAtoms, builderBonds);
    setBuilderAtoms(atoms);
    setBuilderBonds(bonds);
  };

  const handleLoadPreset = (type: "methane" | "ethanol" | "water" | "clear") => {
    if (type === "clear") {
      setBuilderAtoms([]);
      setBuilderBonds([]);
      setSelectedAtomIndex(null);
      return;
    }
    const idMap = { water: "h2o", methane: "ch4", ethanol: "c2h5oh" } as const;
    const preset = MOLECULES_LIBRARY.find((m) => m.id === idMap[type]) || FALLBACK_MOLECULES[0];
    setBuilderAtoms([...preset.atoms]);
    setBuilderBonds([...preset.bonds]);
    setSelectedAtomIndex(null);
  };

  const handleAskAiAnalyze = async (currentMolecule: MoleculeDefinition) => {
    setIsAnalyzing(true);
    setAiAnalysis(null);
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000);
    try {
      const res = await fetch("/api/student/ai-tutor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          mode: "chat",
          message: "Hãy định danh phân tử 3D em vừa lắp và nêu 2 tính chất hóa học nổi bật.",
          pageContext: {
            route: "/student/molecular-3d",
            entityType: "molecular-3d",
            entityId: currentMolecule.id,
            title: currentMolecule.name,
            clientSnapshot: {
              formula: currentMolecule.formula,
              atomCount: builderAtoms.length,
              bondCount: builderBonds.length,
            },
          },
        }),
      });
      if (res.status === 401) {
        setAiAnalysis("__AUTH_REQUIRED__");
        return;
      }
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setAiAnalysis(json.detail || json.error || "Gia sư AI đang bận, vui lòng thử lại sau ít giây.");
        return;
      }
      setAiAnalysis(json.replyText || "Không nhận được phản hồi từ AI.");
    } catch (err) {
      setAiAnalysis(
        err instanceof DOMException && err.name === "AbortError"
          ? "Yêu cầu quá thời gian chờ (15s). Vui lòng kiểm tra mạng và thử lại."
          : "Lỗi kết nối khi nhờ AI phân tích phân tử."
      );
    } finally {
      clearTimeout(timeoutId);
      setIsAnalyzing(false);
    }
  };

  return {
    builderAtoms,
    builderBonds,
    bondFromIndex,
    setBondFromIndex,
    bondToIndex,
    setBondToIndex,
    bondOrderToAdd,
    setBondOrderToAdd,
    aiAnalysis,
    isAnalyzing,
    handleAddAtom,
    handleCreateBond,
    handleDeleteSelectedAtom,
    handleAutoHydrogens,
    handleLoadPreset,
    handleAskAiAnalyze,
  };
}
