import { GeneratedQuestion } from "./types";

const ESTER_TOPIC_KEYWORDS = ["este", "lipid", "chất béo", "xà phòng", "chất giặt rửa"];
const ESTER_OFF_TOPIC_KEYWORDS = [
  "điện phân",
  "pin điện",
  "daniell",
  "anode",
  "cathode",
  "galvanic",
  "electrolytic",
  "suất điện động",
  "thế điện cực",
  "bán phản ứng",
  "bình điện phân",
  "định luật faraday",
];

const TOPIC_MATCH_GROUPS: Array<{
  targetKeywords: string[];
  topicKeywords: string[];
  stemKeywords: string[];
}> = [
  {
    targetKeywords: ["carbohydrate", "glucose", "fructose", "sucrose", "tinh bột", "cellulose"],
    topicKeywords: ["carbohydrate", "glucose"],
    stemKeywords: ["glucose", "sucrose", "tinh bột", "cellulose"],
  },
  {
    targetKeywords: ["pin", "điện phân", "galvanic", "electrolytic"],
    topicKeywords: ["pin", "điện phân"],
    stemKeywords: ["điện phân", "daniell"],
  },
  {
    targetKeywords: ["cân bằng", "acid - base", "bronsted"],
    topicKeywords: ["cân bằng", "acid - base"],
    stemKeywords: ["le chatelier", "bronsted"],
  },
];

const ESTER_MATCH_TOPIC_KEYWORDS = ["este", "lipid", "xà phòng"];
const ESTER_MATCH_STEM_KEYWORDS = [
  "ester",
  "lipid",
  "chất béo",
  "triglyceride",
  "xà phòng",
  "ethanoate",
];

function includesAny(text: string, keywords: string[]): boolean {
  return keywords.some((kw) => text.includes(kw));
}

export function isTopicAboutEster(topic: string): boolean {
  return includesAny(topic.toLowerCase(), ESTER_TOPIC_KEYWORDS);
}

export function isQuestionOffTopicForEster(q: GeneratedQuestion): boolean {
  const text = (
    q.stem +
    " " +
    (q.explanation || "") +
    " " +
    (q.topicTitle || "") +
    " " +
    (q.type === "MULTIPLE_CHOICE" ? Object.values(q.options || {}).join(" ") : "") +
    " " +
    (q.type === "TRUE_FALSE_GROUP" ? q.statements?.map((s) => s.text).join(" ") : "")
  ).toLowerCase();

  return includesAny(text, ESTER_OFF_TOPIC_KEYWORDS);
}

export function isQuestionMatchingTopic(q: GeneratedQuestion, targetTopic: string): boolean {
  const target = targetTopic.toLowerCase();
  const qTopic = (q.topicTitle || "").toLowerCase();
  const qStem = (q.stem || "").toLowerCase();

  if (isTopicAboutEster(target)) {
    if (isQuestionOffTopicForEster(q)) return false;
    return (
      includesAny(qTopic, ESTER_MATCH_TOPIC_KEYWORDS) ||
      includesAny(qStem, ESTER_MATCH_STEM_KEYWORDS)
    );
  }

  for (const group of TOPIC_MATCH_GROUPS) {
    if (includesAny(target, group.targetKeywords)) {
      return includesAny(qTopic, group.topicKeywords) || includesAny(qStem, group.stemKeywords);
    }
  }

  if (qTopic && (qTopic.includes(target) || target.includes(qTopic))) return true;
  return false;
}

const VALID_JSON_ESCAPES = new Set(['"', "/", "b", "f", "n", "r", "t"]);

export function sanitizeJsonString(jsonStr: string): string {
  let result = "";
  let inString = false;
  let i = 0;

  while (i < jsonStr.length) {
    const char = jsonStr[i];

    if (!inString) {
      if (char === '"') inString = true;
      result += char;
      i++;
      continue;
    }

    if (char === '"') {
      inString = false;
      result += char;
      i++;
      continue;
    }

    if (char !== "\\") {
      result += char;
      i++;
      continue;
    }

    const next = jsonStr[i + 1];
    if (next === undefined) {
      result += "\\\\";
      i++;
    } else if (next === "\\") {
      result += "\\\\";
      i += 2;
    } else if (VALID_JSON_ESCAPES.has(next)) {
      result += "\\" + next;
      i += 2;
    } else if (next === "u" && /^[0-9a-fA-F]{4}$/.test(jsonStr.slice(i + 2, i + 6))) {
      result += jsonStr.slice(i, i + 6);
      i += 6;
    } else {
      // Invalid escape like \c in \ce -> escape the backslash: \\c
      result += "\\\\" + next;
      i += 2;
    }
  }

  return result;
}

function recoverTruncatedQuestionsJson(sanitized: string): unknown | null {
  let cutIndex = sanitized.lastIndexOf("}");
  while (cutIndex > 0) {
    const candidateJson = sanitized.slice(0, cutIndex + 1) + "\n  ]\n}";
    try {
      const recovered = JSON.parse(candidateJson) as { questions?: unknown[] } | null;
      if (Array.isArray(recovered?.questions) && recovered.questions.length > 0) {
        return recovered;
      }
    } catch {
      // Continue walking backward to earlier object boundary
    }
    cutIndex = sanitized.lastIndexOf("}", cutIndex - 1);
  }
  return null;
}

export function cleanAndParseJson(raw: string): unknown {
  let cleaned = raw.trim();
  if (cleaned.startsWith("```")) {
    cleaned = cleaned.replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/, "").trim();
  }

  try {
    return JSON.parse(cleaned);
  } catch {
    const sanitized = sanitizeJsonString(cleaned);
    try {
      return JSON.parse(sanitized);
    } catch {
      const recovered = recoverTruncatedQuestionsJson(sanitized);
      if (recovered !== null) {
        return recovered;
      }
      throw new Error("Không thể phân tích dữ liệu JSON trả về từ AI model.");
    }
  }
}
