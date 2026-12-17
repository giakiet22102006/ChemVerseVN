export interface TopicIupacTerm {
  symbol: string;
  oldName: string;
  iupacName: string;
}

export interface LessonGlossaryItem {
  old: string;
  iupac: string;
  pronunciation: string;
}

export interface LessonSummaryItem {
  id: string;
  title: string;
  slug: string;
  summary: string;
  durationMinutes: number;
  orderIndex: number;
}

export interface LessonFullItem extends LessonSummaryItem {
  topicId: string;
  contentMarkdown: string;
  keyEquationsJson: string;
  iupacGlossaryJson: string;
  conservationTipsJson: string;
  createdAt?: string;
}

export interface TopicWithLessons {
  id: string;
  code: string;
  elementSymbol: string;
  atomicNumber: number;
  atomicMass: string;
  title: string;
  grade: number;
  textbookSeries: "KNTT" | "CTST" | "CD";
  colorAccent: string;
  description: string;
  iupacTermsJson: string;
  orderIndex: number;
  lessons: LessonSummaryItem[];
  _count: {
    lessons?: number;
    questions: number;
  };
}

export const ACCENT_SWATCHES = [
  { hex: "#2563EB", label: "Cobalt" },
  { hex: "#00F5D4", label: "Copper Teal" },
  { hex: "#FF2A85", label: "Phenol Rose" },
  { hex: "#8B5CF6", label: "KMnO4 Violet" },
  { hex: "#F59E0B", label: "Sodium Amber" },
  { hex: "#10B981", label: "Emerald" },
  { hex: "#38BDF8", label: "Sky" },
  { hex: "#F97316", label: "Orange" },
] as const;

export function parseTopicIupacTerms(raw?: string | null): TopicIupacTerm[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === "object"))
      .map((item) => ({
        symbol: String(item.symbol ?? "").trim(),
        oldName: String(item.oldName ?? item.old ?? "").trim(),
        iupacName: String(item.iupacName ?? item.iupac ?? "").trim(),
      }));
  } catch {
    return [];
  }
}

export function parseKeyEquations(raw?: string | null): string[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map((item) => (typeof item === "string" ? item : ""))
      .filter((item) => item.trim().length > 0);
  } catch {
    return [];
  }
}

export function parseIupacGlossary(raw?: string | null): LessonGlossaryItem[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === "object"))
      .map((item) => ({
        old: String(item.old ?? item.oldName ?? "").trim(),
        iupac: String(item.iupac ?? item.iupacName ?? "").trim(),
        pronunciation: String(item.pronunciation ?? "").trim(),
      }));
  } catch {
    return [];
  }
}

export function parseConservationTips(raw?: string | null): string[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map((item) => {
        if (typeof item === "string") return item;
        if (item && typeof item === "object") {
          const obj = item as Record<string, unknown>;
          return String(obj.tip ?? obj.text ?? obj.title ?? "");
        }
        return "";
      })
      .filter((item) => item.trim().length > 0);
  } catch {
    return [];
  }
}

export function previewSlugify(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[đĐ]/g, "d")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 140);
}

export function buildInitialTopicForm(initialTopic: TopicWithLessons | null) {
  if (!initialTopic) {
    return {
      code: "",
      title: "",
      grade: 12,
      textbookSeries: "KNTT" as "KNTT" | "CTST" | "CD",
      elementSymbol: "Ch",
      atomicNumber: 1,
      atomicMass: "12.01 u",
      colorAccent: "#00F5D4",
      orderIndex: 1,
      description: "",
    };
  }
  return {
    code: initialTopic.code,
    title: initialTopic.title,
    grade: initialTopic.grade,
    textbookSeries: initialTopic.textbookSeries,
    elementSymbol: initialTopic.elementSymbol,
    atomicNumber: initialTopic.atomicNumber,
    atomicMass: initialTopic.atomicMass,
    colorAccent: initialTopic.colorAccent,
    orderIndex: initialTopic.orderIndex,
    description: initialTopic.description,
  };
}
