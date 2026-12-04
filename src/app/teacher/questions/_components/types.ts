export type TextbookSeries = "KNTT" | "CTST" | "CD";

export type QuestionTypeUnion =
  | "MULTIPLE_CHOICE"
  | "TRUE_FALSE_GROUP"
  | "SHORT_ANSWER";

export type OptionKey = "A" | "B" | "C" | "D";

export type PartFilter = 0 | 1 | 2 | 3;

export interface StatementDraft {
  key: "a" | "b" | "c" | "d";
  text: string;
  isTrue: boolean;
  trapExplanation: string;
}

export interface QuestionOptions {
  A: string;
  B: string;
  C: string;
  D: string;
}

export interface QuestionItem {
  id: string;
  type: QuestionTypeUnion;
  partNumber: number;
  orderIndex: number;
  cognitiveLevel: string;
  stem: string;
  options: QuestionOptions | null;
  correctOption: string | null;
  statements: StatementDraft[] | null;
  shortAnswerValue: number | null;
  shortAnswerTolerance: number | null;
  shortAnswerUnit: string | null;
  explanation: string;
  conservationMethod: string | null;
  commonMisconception: string | null;
}

export interface ExamSummary {
  id: string;
  code: string;
  title: string;
  questionCount: number;
  canEdit?: boolean;
  isMine?: boolean;
}

export interface ExamDetail {
  id: string;
  code: string;
  title: string;
  description: string;
  grade: number;
  textbookSeries: TextbookSeries;
  durationMinutes: number;
  isPublished: boolean;
  questionCount: number;
  questions: QuestionItem[];
}

export interface StatusMessage {
  type: "success" | "error";
  text: string;
}

export interface QuestionSavePayload {
  type: QuestionTypeUnion;
  partNumber: number;
  orderIndex: number;
  cognitiveLevel: string;
  stem: string;
  explanation: string;
  conservationMethod: string | null;
  commonMisconception: string | null;
  options?: QuestionOptions;
  correctOption?: OptionKey;
  statements?: StatementDraft[];
  shortAnswerValue?: string;
  shortAnswerTolerance?: string;
  shortAnswerUnit?: string;
}

export const DEFAULT_STATEMENTS = (): StatementDraft[] => [
  { key: "a", text: "", isTrue: true, trapExplanation: "" },
  { key: "b", text: "", isTrue: false, trapExplanation: "" },
  { key: "c", text: "", isTrue: true, trapExplanation: "" },
  { key: "d", text: "", isTrue: false, trapExplanation: "" },
];

export const CHEM_SNIPPETS = [
  { label: "\\ce{...}", text: "$\\ce{}$" },
  { label: "Nhiệt độ t°", text: " ->[t^\\circ] " },
  { label: "Thuận nghịch ⇌", text: " <=> " },
  { label: "Kết tủa ↓", text: " v " },
  { label: "Bay hơi ↑", text: " ^ " },
] as const;

export function getErrorMessage(err: unknown): string {
  if (err instanceof Error) return err.message;
  return "Lỗi không xác định";
}
