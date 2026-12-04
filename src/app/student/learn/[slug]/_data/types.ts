export { formatChemicalProse } from "../../_data/types";

export type LessonTab = "THEORY" | "SIMULATION" | "QUIZ" | "AI_TUTOR" | "FLASHCARDS";

export type SimType =
  | "ester-prep"
  | "saponification"
  | "glucose-tollens"
  | "starch-iodine"
  | "biuret-protein"
  | "electrolysis"
  | "galvanic"
  | "equilibrium"
  | "general";

export interface LessonQuestion {
  id: string;
  type: string;
  stem: string;
  optionsJson: string | null;
  correctOption: string | null;
  explanation: string;
  conservationMethod?: string;
  commonMisconception?: string;
}

export interface LessonData {
  id: string;
  title: string;
  slug: string;
  summary: string;
  contentMarkdown: string;
  keyEquationsJson: string;
  iupacGlossaryJson: string;
  conservationTipsJson: string;
  durationMinutes: number;
  orderIndex: number;
  topic: {
    id: string;
    code: string;
    title: string;
    grade: number;
    textbookSeries: string;
    colorAccent: string;
    lessons: Array<{ id: string; title: string; slug: string; orderIndex: number }>;
    questions?: LessonQuestion[];
  };
}

export interface IupacGlossaryItem {
  old: string;
  iupac: string;
  pronunciation?: string;
}

export interface FlashcardItem {
  front: string;
  back: string;
  tag: string;
}

export interface AiChatMessage {
  sender: "user" | "ai";
  text: string;
  actions?: Array<{ label: string; href: string; type?: string }>;
  toolsUsed?: string[];
}

export function resolveSimType(slug: string): SimType {
  const s = slug.toLowerCase();
  if (s.includes("ester") || s.includes("etyl-axetat") || s.includes("polymer") || s.includes("vat-lieu")) {
    return "ester-prep";
  }
  if (s.includes("lipid") || s.includes("xa-phong") || s.includes("chat-beo")) {
    return "saponification";
  }
  if (
    s.includes("glucose") ||
    s.includes("fructose") ||
    s.includes("tollens") ||
    s.includes("aldehyde") ||
    s.includes("carbonyl") ||
    s.includes("carboxylic")
  ) {
    return "glucose-tollens";
  }
  if (s.includes("tinh-bot") || s.includes("iodine") || s.includes("cellulose")) {
    return "starch-iodine";
  }
  if (
    s.includes("peptide") ||
    s.includes("biuret") ||
    s.includes("protein") ||
    s.includes("amine") ||
    s.includes("amino")
  ) {
    return "biuret-protein";
  }
  if (
    s.includes("dien-phan") ||
    s.includes("faraday") ||
    s.includes("ion") ||
    s.includes("sulfur") ||
    s.includes("mua-acid")
  ) {
    return "electrolysis";
  }
  if (
    s.includes("pin-galvani") ||
    s.includes("the-dien-cuc") ||
    s.includes("oxi-hoa-khu") ||
    s.includes("thang-bang")
  ) {
    return "galvanic";
  }
  if (
    s.includes("can-bang") ||
    s.includes("chatelier") ||
    s.includes("nitrogen") ||
    s.includes("ammonia") ||
    s.includes("toc-do") ||
    s.includes("acid-base") ||
    s.includes("ph-") ||
    s.includes("enthalpy") ||
    s.includes("orbital")
  ) {
    return "equilibrium";
  }
  return "general";
}

export function parseJsonArray<T>(raw: string | null | undefined): T[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

export function parseJsonRecord(raw: string | null | undefined): Record<string, string> {
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? (parsed as Record<string, string>)
      : {};
  } catch {
    return {};
  }
}
