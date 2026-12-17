import { TextbookSeries } from "@prisma/client";

export type CognitiveLevel = "NHAN_BIET" | "THONG_HIEU" | "VAN_DUNG";

export type MisconceptionCategory =
  | "IUPAC_NOMENCLATURE"      // Sai danh pháp IUPAC mới (nhầm tên gốc, tiền tố, đọc tên)
  | "LAB_PRACTICAL"           // Sai bản chất thí nghiệm (thứ tự hóa chất, hiện tượng, tách lớp)
  | "CONSERVATION_FORMULA"    // Sai công thức bảo toàn (Bảo toàn e, khối lượng, nguyên tố, điện tích)
  | "EFFICIENCY_ROUNDING";    // Quên hiệu suất phản ứng H% hoặc sai số làm tròn

export interface Part1Question {
  partNumber: 1;
  orderIndex: number;
  type: "MULTIPLE_CHOICE";
  cognitiveLevel: CognitiveLevel;
  stem: string;
  options: {
    A: string;
    B: string;
    C: string;
    D: string;
  };
  correctOption: "A" | "B" | "C" | "D";
  explanation: string;
  conservationMethod?: string;
  commonMisconception?: string;
  misconceptionCategory?: MisconceptionCategory;
  topicTitle?: string;
}

export interface Part2Statement {
  key: "a" | "b" | "c" | "d";
  text: string;
  isTrue: boolean;
  trapExplanation: string;
  misconceptionCategory?: MisconceptionCategory;
}

export interface Part2Question {
  partNumber: 2;
  orderIndex: number;
  type: "TRUE_FALSE_GROUP";
  cognitiveLevel: CognitiveLevel;
  stem: string;
  statements: Part2Statement[];
  explanation: string;
  conservationMethod?: string;
  commonMisconception?: string;
  misconceptionCategory?: MisconceptionCategory;
  topicTitle?: string;
}

export interface Part3Question {
  partNumber: 3;
  orderIndex: number;
  type: "SHORT_ANSWER";
  cognitiveLevel: CognitiveLevel;
  stem: string;
  shortAnswerValue: number;
  shortAnswerTolerance: number;
  shortAnswerUnit: string;
  explanation: string;
  conservationMethod: string;
  commonMisconception?: string;
  misconceptionCategory?: MisconceptionCategory;
  topicTitle?: string;
}

export type GeneratedQuestion = Part1Question | Part2Question | Part3Question;

export interface ExamGenerationOptions {
  grade: number; // 10, 11, 12
  topic: string; // Tên chuyên đề hoặc mã chuyên đề
  textbookSeries?: TextbookSeries;
  part1Count?: number; // Mặc định 18 câu
  part2Count?: number; // Mặc định 4 câu
  part3Count?: number; // Mặc định 6 câu
  cognitiveDistribution?: {
    nhanBiet?: number; // Tỷ lệ % hoặc số lượng
    thongHieu?: number;
    vanDung?: number;
  };
  title?: string;
  description?: string;
  saveToDatabase?: boolean;
  isPublished?: boolean;
  teacherUserId?: string;
}

export interface ExamGenerationResponse {
  ok: boolean;
  title: string;
  description: string;
  grade: number;
  topic: string;
  textbookSeries: TextbookSeries;
  durationMinutes: number;
  totalScore: number;
  isAiGenerated: boolean;
  aiModel?: string;
  fallbackUsed: boolean;
  warning?: string;
  stats: {
    totalQuestions: number;
    part1Count: number;
    part2Count: number;
    part3Count: number;
    cognitiveCounts: {
      NHAN_BIET: number;
      THONG_HIEU: number;
      VAN_DUNG: number;
    };
  };
  questions: GeneratedQuestion[];
  savedExam?: {
    id: string;
    code: string;
    createdById?: string;
  };
}
