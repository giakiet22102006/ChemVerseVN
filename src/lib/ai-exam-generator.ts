/**
 * CHEMVERSE VN — AI EXAM GENERATOR SERVICE & EDTECH ENGINE
 * Facade re-exporting types, prompts, fallback bank, parsing/validation, persistence, and generator.
 */

export type {
  CognitiveLevel,
  ExamGenerationOptions,
  ExamGenerationResponse,
  GeneratedQuestion,
  MisconceptionCategory,
  Part1Question,
  Part2Question,
  Part2Statement,
  Part3Question,
} from "./ai-exam-generator/types";

export {
  FALLBACK_QUESTION_BANK,
  buildFallbackExamQuestions,
} from "./ai-exam-generator/fallback-bank";

export {
  cleanAndParseJson,
  isQuestionMatchingTopic,
  isQuestionOffTopicForEster,
  isTopicAboutEster,
  sanitizeJsonString,
} from "./ai-exam-generator/parsing-validation";

export { AI_EXAM_SYSTEM_PROMPT } from "./ai-exam-generator/prompts";
export { saveExamToPrismaDatabase } from "./ai-exam-generator/persistence";
export { generateExamWithAI } from "./ai-exam-generator/generator";
