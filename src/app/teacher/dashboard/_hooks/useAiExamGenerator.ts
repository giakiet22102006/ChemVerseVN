import { useCallback, useState } from "react";
import {
  AI_TOPICS_BY_GRADE,
  GeneratedExamState,
  getErrorMessage,
} from "../_types";

export function useAiExamGenerator(onExamGenerated: () => void) {
  const [genGrade, setGenGrade] = useState<number>(12);
  const [genTopic, setGenTopic] = useState<string>(AI_TOPICS_BY_GRADE[12][0].value);
  const [genP1Count, setGenP1Count] = useState<number>(18);
  const [genP2Count, setGenP2Count] = useState<number>(4);
  const [genP3Count, setGenP3Count] = useState<number>(6);
  const [ratioNhanBiet, setRatioNhanBiet] = useState<number>(40);
  const [ratioThongHieu, setRatioThongHieu] = useState<number>(40);
  const [ratioVanDung, setRatioVanDung] = useState<number>(20);
  const [autoSaveToDb, setAutoSaveToDb] = useState<boolean>(true);
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [generatedExam, setGeneratedExam] = useState<GeneratedExamState | null>(null);
  const [examPartFilter, setExamPartFilter] = useState<number>(0);
  const [genCustomTitle, setGenCustomTitle] = useState<string>("");
  const [genError, setGenError] = useState<string | null>(null);

  const handleChangeGenGrade = useCallback((grade: number) => {
    setGenGrade(grade);
    const topicsForGrade = AI_TOPICS_BY_GRADE[grade] || [];
    if (topicsForGrade.length > 0) {
      setGenTopic(topicsForGrade[0].value);
    }
  }, []);

  const handleCognitiveRatioChange = useCallback(
    (field: "nhanBiet" | "thongHieu" | "vanDung", rawValue: number) => {
      const clamped = Math.max(0, Math.min(100, Math.round(rawValue)));
      const remaining = 100 - clamped;

      const splitRemaining = (curA: number, curB: number): [number, number] => {
        const sum = curA + curB;
        if (sum === 0) {
          const half = Math.floor(remaining / 2);
          return [half, remaining - half];
        }
        const nextA = Math.round((curA / sum) * remaining);
        return [nextA, remaining - nextA];
      };

      if (field === "nhanBiet") {
        const [nextThongHieu, nextVanDung] = splitRemaining(
          ratioThongHieu,
          ratioVanDung
        );
        setRatioNhanBiet(clamped);
        setRatioThongHieu(nextThongHieu);
        setRatioVanDung(nextVanDung);
      } else if (field === "thongHieu") {
        const [nextNhanBiet, nextVanDung] = splitRemaining(
          ratioNhanBiet,
          ratioVanDung
        );
        setRatioThongHieu(clamped);
        setRatioNhanBiet(nextNhanBiet);
        setRatioVanDung(nextVanDung);
      } else {
        const [nextNhanBiet, nextThongHieu] = splitRemaining(
          ratioNhanBiet,
          ratioThongHieu
        );
        setRatioVanDung(clamped);
        setRatioNhanBiet(nextNhanBiet);
        setRatioThongHieu(nextThongHieu);
      }
    },
    [ratioNhanBiet, ratioThongHieu, ratioVanDung]
  );

  const handleGenerateExam = useCallback(async () => {
    setIsGenerating(true);
    setGenError(null);
    try {
      const res = await fetch("/api/ai/generate-exam", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          grade: genGrade,
          topic: genTopic,
          part1Count: genP1Count,
          part2Count: genP2Count,
          part3Count: genP3Count,
          cognitiveDistribution: {
            nhanBiet: ratioNhanBiet,
            thongHieu: ratioThongHieu,
            vanDung: ratioVanDung,
          },
          title: genCustomTitle.trim() || undefined,
          saveToDatabase: autoSaveToDb,
        }),
      });
      const result: GeneratedExamState & { ok?: boolean; error?: string } =
        await res.json();
      if (result.ok) {
        setGeneratedExam(result);
        onExamGenerated();
      } else {
        const message = `Lỗi sinh đề: ${result.error || "Không xác định"}`;
        setGenError(message);
        alert(message);
      }
    } catch (err: unknown) {
      const message = `Lỗi kết nối máy chủ: ${getErrorMessage(err)}`;
      setGenError(message);
      alert(message);
    } finally {
      setIsGenerating(false);
    }
  }, [
    autoSaveToDb,
    genCustomTitle,
    genGrade,
    genP1Count,
    genP2Count,
    genP3Count,
    genTopic,
    onExamGenerated,
    ratioNhanBiet,
    ratioThongHieu,
    ratioVanDung,
  ]);

  return {
    genGrade,
    genTopic,
    setGenTopic,
    genP1Count,
    setGenP1Count,
    genP2Count,
    setGenP2Count,
    genP3Count,
    setGenP3Count,
    ratioNhanBiet,
    ratioThongHieu,
    ratioVanDung,
    autoSaveToDb,
    setAutoSaveToDb,
    isGenerating,
    generatedExam,
    setGeneratedExam,
    examPartFilter,
    setExamPartFilter,
    genCustomTitle,
    setGenCustomTitle,
    genError,
    handleChangeGenGrade,
    handleCognitiveRatioChange,
    handleGenerateExam,
  };
}
