import { type FullGradingResult } from "@/lib/exam-grading";

export const COGNITIVE_LEVEL_LABELS: Record<string, string> = {
  NHAN_BIET: "Nhận biết",
  THONG_HIEU: "Thông hiểu",
  VAN_DUNG: "Vận dụng",
  VAN_DUNG_CAO: "Vận dụng cao",
};

export interface ProctoringLogEntry {
  type: string;
  timestamp: string;
  detail?: string;
  details?: string;
}

export interface QuestionData {
  id: string;
  partNumber: number;
  orderIndex: number;
  type: string;
  cognitiveLevel: string;
  stem: string;
  options?: Record<string, string> | null;
  correctOption?: string | null;
  statements?: Array<{
    key: "a" | "b" | "c" | "d";
    text: string;
    isTrue?: boolean;
    trapExplanation?: string;
  }> | null;
  shortAnswerValue?: number | null;
  shortAnswerUnit?: string | null;
  explanation: string;
  conservationMethod?: string | null;
  commonMisconception?: string | null;
}

export interface LatestSubmissionPayload {
  id: string;
  submittedAt: string;
  timeSpentSeconds: number;
  violationsCount: number;
  integrityScore: number;
  answers: {
    part1?: Record<string, string>;
    part2?: Record<string, Record<string, boolean>>;
    part3?: Record<string, string | number>;
  };
  gradingResult: FullGradingResult;
}

export interface ExamData {
  id: string;
  code: string;
  title: string;
  description: string;
  durationMinutes: number;
  totalScore: number;
  questions: QuestionData[];
  assignedClassroomId?: string | null;
  assignmentInfo?: Record<string, unknown> | null;
  attemptsCount?: number;
  maxAttempts?: number;
  canRetake?: boolean;
  remainingAttempts?: number | null;
  canViewAnswers?: boolean;
  showAnswerAfterSubmit?: boolean;
  isOverdueLocked?: boolean;
  latestSubmission?: LatestSubmissionPayload | null;
  submissions?: Array<Record<string, unknown>>;
}

export function formatExamTime(secs: number): string {
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
}

export function clearExamDraftStorage(draftKey: string): boolean {
  if (typeof window === "undefined") return false;
  try {
    localStorage.removeItem(draftKey);
    return true;
  } catch {
    return false;
  }
}
