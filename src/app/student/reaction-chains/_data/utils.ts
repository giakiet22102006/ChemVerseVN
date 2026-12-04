import type { PracticeQuestion } from "./types";

const UNICODE_SUB_DIGITS: Record<string, string> = {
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

function toUnicodeSubFormula(core: string): string {
  return core.replace(/([A-Za-z)\]])(\d+)/g, (_, prefix: string, digits: string) => {
    const sub = digits
      .split("")
      .map((d) => UNICODE_SUB_DIGITS[d] || d)
      .join("");
    return `${prefix}${sub}`;
  });
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function maskChainText(
  text: string,
  maskedNode: { formula: string; name: string } | null
): string {
  if (!text || !maskedNode) return text;
  const coreFormula = maskedNode.formula.replace(/^\\ce\{|\}$/g, "").trim();
  const unicodeFormula = toUnicodeSubFormula(coreFormula);
  const nameMain = maskedNode.name.replace(/\s*\([^)]*\)\s*/g, "").trim();

  let out = text;
  const formulaCandidates = Array.from(new Set([coreFormula, unicodeFormula].filter(Boolean)));
  for (const fc of formulaCandidates) {
    const rx = new RegExp(`(?<![A-Za-z])${escapeRegExp(fc)}(?![a-z0-9])`, "g");
    out = out.replace(rx, "[X]");
  }
  const nameCandidates = Array.from(
    new Set([maskedNode.name, nameMain].filter((n) => n.length >= 3))
  );
  for (const nc of nameCandidates) {
    const rx = new RegExp(escapeRegExp(nc), "gi");
    out = out.replace(rx, "[X]");
  }
  return out;
}

function deterministicHash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function shuffleQuizQuestion(pq: PracticeQuestion, seedKey: string): PracticeQuestion {
  let state = deterministicHash(seedKey) || 1337;
  const rand = () => {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const tagged = pq.options.map((text, idx) => ({
    text,
    isCorrect: idx === pq.correctIndex,
  }));
  for (let i = tagged.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [tagged[i], tagged[j]] = [tagged[j], tagged[i]];
  }
  const newCorrectIndex = tagged.findIndex((t) => t.isCorrect);
  return {
    ...pq,
    options: tagged.map((t) => t.text),
    correctIndex: newCorrectIndex >= 0 ? newCorrectIndex : 0,
  };
}
