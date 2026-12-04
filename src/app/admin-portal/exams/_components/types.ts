export const COGNITIVE_LEVEL_LABELS: Record<string, string> = {
  NHAN_BIET: "Nhận biết",
  THONG_HIEU: "Thông hiểu",
  VAN_DUNG: "Vận dụng",
  VAN_DUNG_CAO: "Vận dụng cao",
};

export interface ExamItem {
  id: string;
  code: string;
  title: string;
  description: string;
  grade: number;
  textbookSeries: string;
  durationMinutes: number;
  totalScore: number;
  isPublished: boolean;
  isAiGenerated: boolean;
  createdAt: string;
  createdBy: {
    id: string;
    fullName: string;
    email: string;
    role: string;
  } | null;
  questionCount: number;
  submissionCount: number;
  avgScore: number;
}

export interface QuestionItem {
  id: string;
  type: "MULTIPLE_CHOICE" | "TRUE_FALSE_GROUP" | "SHORT_ANSWER";
  partNumber: number;
  orderIndex: number;
  cognitiveLevel: string;
  stem: string;
  optionsJson: string | null;
  correctOption: string | null;
  statementsJson: string | null;
  shortAnswerValue: number | null;
  shortAnswerTolerance: number | null;
  shortAnswerUnit: string | null;
  explanation: string;
  conservationMethod: string | null;
  commonMisconception: string | null;
  topic?: {
    id: string;
    title: string;
    elementSymbol: string;
  } | null;
}

export interface ExamDetailData {
  exam: ExamItem & {
    questions: QuestionItem[];
    submissions: Array<{
      id: string;
      totalScore: number;
      part1Score: number;
      part2Score: number;
      part3Score: number;
      submittedAt: string;
      user: {
        fullName: string;
        email: string;
        grade: number;
      };
    }>;
  };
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
  lessons: Array<{
    id: string;
    title: string;
    slug: string;
    summary: string;
    durationMinutes: number;
  }>;
  _count: {
    questions: number;
  };
}

export interface CreateExamFormState {
  code: string;
  title: string;
  description: string;
  grade: number;
  textbookSeries: string;
  durationMinutes: number;
  isPublished: boolean;
}
