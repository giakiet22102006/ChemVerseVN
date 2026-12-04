export type TextbookSeriesFilter = "ALL" | "KNTT" | "CTST" | "CD";

export interface LessonItem {
  id: string;
  title: string;
  slug: string;
  summary: string;
  durationMinutes: number;
  orderIndex: number;
}

export interface TopicItem {
  id: string;
  code: string;
  elementSymbol: string;
  atomicNumber: number;
  atomicMass: string;
  title: string;
  grade: number;
  textbookSeries: string;
  colorAccent: string;
  description: string;
  iupacTermsJson: string;
  orderIndex: number;
  lessons: LessonItem[];
  _count?: { questions: number };
}

export interface IupacTerm {
  symbol: string;
  iupacName: string;
}

const SUB_MAP: Record<string, string> = {
  "0": "₀",
  "1": "₁",
  "2": "₂",
  "3": "₃",
  "4": "₄",
  "5": "₅",
  "6": "₆",
  "7": "₇",
  "8": "₈",
  "9": "₉",
};

const SUP_MAP: Record<string, string> = {
  "0": "⁰",
  "1": "¹",
  "2": "²",
  "3": "³",
  "4": "⁴",
  "5": "⁵",
  "6": "⁶",
  "7": "⁷",
  "8": "⁸",
  "9": "⁹",
  "+": "⁺",
  "-": "⁻",
};

const toSub = (s: string) => s.replace(/\d/g, (d) => SUB_MAP[d] || d);
const toSup = (s: string) => s.replace(/[0-9+-]/g, (c) => SUP_MAP[c] || c);

export function formatChemicalProse(text: string): string {
  if (!text) return "";
  return text
    .replace(/Delta_([rf])\s*H\^o_298/g, (_, k) => (k === "r" ? "ΔᵣH°₂₉₈" : "ΔfH°₂₉₈"))
    .replace(/10\^(-?\d+)/g, (_, p) => "10" + toSup(p))
    .replace(/\bNOx\b/g, "NOₓ")
    .replace(/([A-Za-z0-9\)])(\d+[+-])(?=$|[\s,.;:)\]])/g, (_, base, chg) => base + toSup(chg))
    .replace(
      /\b(H|Na|K|Ag|NH4|Cl|Br|I|OH|NO3|HCO3|CH3COO)([+-])(?=$|[\s,.;:)\]])/g,
      (_, base, sgn) => base + (sgn === "+" ? "⁺" : "⁻")
    )
    .replace(/\b((?:[A-Z][a-z]?\d*|\([A-Za-z0-9]+\)\d*)+)/g, (m) => {
      if (!/[A-Z]/.test(m) || !/\d/.test(m)) return m;
      if (/^L\d+$/.test(m)) return m;
      return m.replace(/(?<=[A-Za-z\)])(\d+)/g, (d) => toSub(d));
    })
    .replace(/\)(n)\b/g, ")ₙ");
}

export function parseIupacTerms(json: string): IupacTerm[] {
  try {
    const parsed = JSON.parse(json || "[]");
    return Array.isArray(parsed) ? (parsed as IupacTerm[]) : [];
  } catch {
    return [];
  }
}
