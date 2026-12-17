import { GoogleGenAI } from "@google/genai";
import { TextbookSeries } from "@prisma/client";
import { GEMINI_CANDIDATE_MODELS, raceWithTimeout } from "@/lib/gemini";
import { logStructuredEvent } from "@/lib/observability";
import {
  ExamGenerationOptions,
  ExamGenerationResponse,
  GeneratedQuestion,
} from "./types";
import { FALLBACK_QUESTION_BANK, buildFallbackExamQuestions } from "./fallback-bank";
import {
  cleanAndParseJson,
  isQuestionMatchingTopic,
  isQuestionOffTopicForEster,
  isTopicAboutEster,
} from "./parsing-validation";
import { AI_EXAM_SYSTEM_PROMPT, buildExamGenerationPrompt } from "./prompts";
import { fetchDbTopicGroundingContext, saveExamToPrismaDatabase } from "./persistence";

function getGenAI(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey.trim() === "") return null;
  return new GoogleGenAI({ apiKey });
}

function normalizeStemKey(stem: string): string {
  return stem.trim().toLowerCase().replace(/\s+/g, " ");
}

function sanitizeAiQuestions(rawQuestions: unknown[], topic: string): GeneratedQuestion[] {
  const seenStems = new Set<string>();
  const sanitized: GeneratedQuestion[] = [];
  const esterTopic = isTopicAboutEster(topic);

  for (const rawItem of rawQuestions) {
    const q = rawItem as GeneratedQuestion | null | undefined;
    if (!q || !q.stem) continue;

    const stemKey = normalizeStemKey(q.stem);
    if (seenStems.has(stemKey)) continue;
    seenStems.add(stemKey);

    if (esterTopic && isQuestionOffTopicForEster(q)) {
      logStructuredEvent("warn", "ai_exam_generator_dropped_offtopic_ester_question", {
        topic,
        stemPreview: q.stem.slice(0, 120),
      });
      continue;
    }

    sanitized.push({
      ...q,
      topicTitle: q.topicTitle || topic,
    });
  }

  return sanitized;
}

async function requestExamFromGeminiModels(
  client: GoogleGenAI,
  promptText: string,
  topic: string
): Promise<{
  questions: GeneratedQuestion[] | null;
  modelUsed?: string;
  warning?: string;
}> {
  const deadline = Date.now() + 20000;
  let lastErrorMessage: string | null = null;

  for (const modelCandidate of GEMINI_CANDIDATE_MODELS) {
    const remaining = deadline - Date.now();
    if (remaining < 1500) break;

    try {
      const response = await raceWithTimeout(
        client.models.generateContent({
          model: modelCandidate,
          contents: promptText,
          config: {
            systemInstruction: AI_EXAM_SYSTEM_PROMPT,
            responseMimeType: "application/json",
            maxOutputTokens: 16384,
          },
        }),
        Math.min(remaining, 12000),
        `AI Exam Generator timeout (${modelCandidate})`
      );

      const responseText = response.text?.trim() || "";
      if (!responseText) continue;

      const parsed = cleanAndParseJson(responseText) as { questions?: unknown[] } | null;
      if (!Array.isArray(parsed?.questions) || parsed.questions.length === 0) continue;

      const sanitized = sanitizeAiQuestions(parsed.questions, topic);
      if (sanitized.length > 0) {
        return { questions: sanitized, modelUsed: modelCandidate };
      }
    } catch (err: unknown) {
      lastErrorMessage = err instanceof Error ? err.message : String(err);
      logStructuredEvent("warn", "ai_exam_generator_model_failed", {
        model: modelCandidate,
        error: lastErrorMessage,
      });
    }
  }

  if (lastErrorMessage) {
    logStructuredEvent("warn", "ai_exam_generator_all_models_failed_fallback", {
      error: lastErrorMessage,
    });
    return {
      questions: null,
      warning: `Chưa thể kết nối trực tiếp Gemini AI API (${lastErrorMessage}). Hệ thống đã kích hoạt Ngân hàng Câu hỏi Chuẩn Ma trận 2025 dự phòng.`,
    };
  }

  return { questions: null };
}

function topUpPartFromFallback(
  target: GeneratedQuestion[],
  fallbackPool: GeneratedQuestion[],
  neededCount: number,
  existingStems: Set<string>,
  topic: string
): void {
  for (const cand of fallbackPool) {
    if (target.length >= neededCount) break;
    const key = normalizeStemKey(cand.stem);
    if (!existingStems.has(key)) {
      existingStems.add(key);
      target.push({ ...cand, topicTitle: topic });
    }
  }
}

function assembleFinalQuestions(params: {
  aiGeneratedQuestions: GeneratedQuestion[] | null;
  grade: number;
  topic: string;
  part1Count: number;
  part2Count: number;
  part3Count: number;
}): { questions: GeneratedQuestion[]; fallbackUsed: boolean } {
  const { aiGeneratedQuestions, grade, topic, part1Count, part2Count, part3Count } = params;

  if (aiGeneratedQuestions && aiGeneratedQuestions.length > 0) {
    const aiP1 = aiGeneratedQuestions.filter((q) => q.partNumber === 1);
    const aiP2 = aiGeneratedQuestions.filter((q) => q.partNumber === 2);
    const aiP3 = aiGeneratedQuestions.filter((q) => q.partNumber === 3);

    const fbPool = FALLBACK_QUESTION_BANK.filter((q) => isQuestionMatchingTopic(q, topic));
    const existingStems = new Set(aiGeneratedQuestions.map((q) => normalizeStemKey(q.stem)));

    topUpPartFromFallback(aiP1, fbPool.filter((q) => q.partNumber === 1), part1Count, existingStems, topic);
    topUpPartFromFallback(aiP2, fbPool.filter((q) => q.partNumber === 2), part2Count, existingStems, topic);
    topUpPartFromFallback(aiP3, fbPool.filter((q) => q.partNumber === 3), part3Count, existingStems, topic);

    if (aiP1.length >= part1Count && aiP2.length >= part2Count && aiP3.length >= part3Count) {
      return {
        fallbackUsed: false,
        questions: [
          ...aiP1.slice(0, part1Count),
          ...aiP2.slice(0, part2Count),
          ...aiP3.slice(0, part3Count),
        ],
      };
    }
  }

  return {
    fallbackUsed: true,
    questions: buildFallbackExamQuestions({ grade, topic, part1Count, part2Count, part3Count }),
  };
}

export async function generateExamWithAI(
  options: ExamGenerationOptions
): Promise<ExamGenerationResponse> {
  const {
    grade,
    topic,
    textbookSeries = TextbookSeries.KNTT,
    part1Count = 18,
    part2Count = 4,
    part3Count = 6,
    cognitiveDistribution = { nhanBiet: 40, thongHieu: 40, vanDung: 20 },
    title,
    description,
    saveToDatabase = false,
    isPublished = false,
    teacherUserId,
  } = options;

  const examTitle =
    title ||
    `Đề Khảo Sát Năng Lực Hóa Học Lớp ${grade} — Chuyên Đề ${topic} (Chuẩn THPT 2025)`;
  const examDesc =
    description ||
    `Đề thi cấu trúc ma trận 2025 gồm ${part1Count} câu Trắc nghiệm 4 lựa chọn, ${part2Count} câu Đúng/Sai chùm 4 mệnh đề và ${part3Count} câu Điền số trả lời ngắn. Danh pháp chuẩn IUPAC GDPT 2018.`;

  const client = getGenAI();
  let aiGeneratedQuestions: GeneratedQuestion[] | null = null;
  let aiModelUsed: string | undefined;
  let warningMessage: string | undefined;

  if (client) {
    const dbGroundingContext = await fetchDbTopicGroundingContext(grade, topic);
    const promptText = buildExamGenerationPrompt({
      grade,
      topic,
      textbookSeries,
      dbGroundingContext,
      part1Count,
      part2Count,
      part3Count,
      cognitiveDistribution,
    });
    const aiResult = await requestExamFromGeminiModels(client, promptText, topic);
    aiGeneratedQuestions = aiResult.questions;
    aiModelUsed = aiResult.modelUsed;
    warningMessage = aiResult.warning;
  } else {
    warningMessage =
      "Chưa cấu hình GEMINI_API_KEY trong hệ thống. Hệ thống tự động kích hoạt Ngân hàng Câu hỏi Chuẩn Ma trận 2025 dự phòng.";
  }

  const assembled = assembleFinalQuestions({
    aiGeneratedQuestions,
    grade,
    topic,
    part1Count,
    part2Count,
    part3Count,
  });

  const finalQuestions = assembled.questions.map((q, idx) => ({
    ...q,
    orderIndex: idx + 1,
  }));

  let savedExamInfo: { id: string; code: string; createdById?: string } | undefined;
  if (saveToDatabase) {
    try {
      savedExamInfo = await saveExamToPrismaDatabase({
        title: examTitle,
        description: examDesc,
        grade,
        textbookSeries,
        durationMinutes: 50,
        totalScore: 10.0,
        isAiGenerated: !assembled.fallbackUsed,
        isPublished,
        teacherUserId,
        questions: finalQuestions,
      });
    } catch (dbError: unknown) {
      logStructuredEvent("error", "ai_exam_generator_save_db_failed", {
        title: examTitle,
        error: dbError instanceof Error ? dbError.message : String(dbError),
      });
      throw dbError;
    }
  }

  return {
    ok: true,
    title: examTitle,
    description: examDesc,
    grade,
    topic,
    textbookSeries,
    durationMinutes: 50,
    totalScore: 10.0,
    isAiGenerated: !assembled.fallbackUsed,
    aiModel: aiModelUsed,
    fallbackUsed: assembled.fallbackUsed,
    warning: warningMessage,
    stats: {
      totalQuestions: finalQuestions.length,
      part1Count: finalQuestions.filter((q) => q.partNumber === 1).length,
      part2Count: finalQuestions.filter((q) => q.partNumber === 2).length,
      part3Count: finalQuestions.filter((q) => q.partNumber === 3).length,
      cognitiveCounts: {
        NHAN_BIET: finalQuestions.filter((q) => q.cognitiveLevel === "NHAN_BIET").length,
        THONG_HIEU: finalQuestions.filter((q) => q.cognitiveLevel === "THONG_HIEU").length,
        VAN_DUNG: finalQuestions.filter((q) => q.cognitiveLevel === "VAN_DUNG").length,
      },
    },
    questions: finalQuestions,
    savedExam: savedExamInfo,
  };
}
