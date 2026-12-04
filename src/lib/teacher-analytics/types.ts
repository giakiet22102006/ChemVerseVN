import { MisconceptionCategory } from "@/lib/ai-exam-generator";

export interface TopicHeatmapItem {
  topicId: string;
  topicCode: string;
  topicTitle: string;
  elementSymbol: string;
  grade: number;
  colorAccent: string;
  totalAttempts: number;
  correctAttempts: number;
  wrongAttempts: number;
  errorRate: number; // Tỷ lệ sai %
  correctRate: number; // Tỷ lệ đúng %
  riskLevel: "CRITICAL" | "WARNING" | "SAFE";
  dominantMisconception: MisconceptionCategory;
  dominantMisconceptionLabel: string;
  pedagogicalSuggestion: string;
}

export interface StatementHeatmapItem {
  examId: string;
  examCode: string;
  examTitle: string;
  questionId: string;
  questionNumber: number; // 19, 20, 21, 22...
  topicTitle: string;
  statementKey: "a" | "b" | "c" | "d";
  statementText: string;
  isTrue: boolean;
  trapExplanation: string;
  totalAttempts: number;
  wrongCount: number;
  correctCount: number;
  errorRate: number; // Tỷ lệ % học sinh cả lớp chọn sai mệnh đề này
  misconceptionCategory: MisconceptionCategory;
  misconceptionCategoryLabel: string;
  severity: "HIGH" | "MEDIUM" | "LOW"; // HIGH >= 60%, MEDIUM >= 35%, LOW < 35%
  pedagogicalAction: string;
}

export interface MisconceptionCategorySummary {
  category: MisconceptionCategory;
  label: string;
  count: number;
  percentage: number;
  description: string;
  classroomAction: string;
}

export interface ClassroomOverviewStats {
  totalSubmissions: number;
  uniqueStudents: number;
  averageScore: number;
  highestScore: number;
  lowestScore: number;
  medianScore: number;
  partAverageScores: {
    part1: number; // / 4.5đ
    part2: number; // / 4.0đ
    part3: number; // / 1.5đ
  };
  scoreTiers: {
    excellent: number; // >= 8.0
    good: number; // 6.5 - 7.9
    average: number; // 5.0 - 6.4
    atRisk: number; // < 5.0
  };
}

export interface AtRiskStudentItem {
  userId: string;
  fullName: string;
  email: string;
  grade: number;
  latestScore: number;
  weakestTopics: string[];
  primaryMisconception: string;
  recommendedReview: string;
}

export interface ClassroomAnalyticsResponse {
  ok: boolean;
  generatedAt: string;
  filters: {
    examId?: string;
    grade?: number;
  };
  overview: ClassroomOverviewStats;
  topicHeatmap: TopicHeatmapItem[];
  statementHeatmap: StatementHeatmapItem[];
  topTraps: StatementHeatmapItem[];
  misconceptionDistribution: MisconceptionCategorySummary[];
  atRiskStudents: AtRiskStudentItem[];
}

export function buildEmptyAnalyticsResponse(filterParams?: {
  teacherId?: string;
  examId?: string;
  grade?: number;
}): ClassroomAnalyticsResponse {
  return {
    ok: true,
    generatedAt: new Date().toISOString(),
    filters: filterParams || {},
    overview: {
      totalSubmissions: 0,
      uniqueStudents: 0,
      averageScore: 0,
      highestScore: 0,
      lowestScore: 0,
      medianScore: 0,
      partAverageScores: { part1: 0, part2: 0, part3: 0 },
      scoreTiers: { excellent: 0, good: 0, average: 0, atRisk: 0 },
    },
    topicHeatmap: [],
    statementHeatmap: [],
    topTraps: [],
    misconceptionDistribution: [],
    atRiskStudents: [],
  };
}
