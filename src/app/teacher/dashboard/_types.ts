import { MisconceptionCategory } from "@/lib/ai-exam-generator";

export type TeacherTab =
  | "HEATMAP"
  | "AI_GENERATOR"
  | "OVERVIEW"
  | "UPLOAD_EXAM"
  | "CLASSROOMS";

export type TextbookSeries = "KNTT" | "CTST" | "CD";

export const VALID_TEACHER_TABS: readonly TeacherTab[] = [
  "HEATMAP",
  "AI_GENERATOR",
  "OVERVIEW",
  "UPLOAD_EXAM",
  "CLASSROOMS",
] as const;

export function isTeacherTab(value: unknown): value is TeacherTab {
  return (
    typeof value === "string" &&
    (VALID_TEACHER_TABS as readonly string[]).includes(value)
  );
}

export function isTextbookSeries(value: string): value is TextbookSeries {
  return value === "KNTT" || value === "CTST" || value === "CD";
}

export function getErrorMessage(err: unknown, fallback = "Lỗi không xác định"): string {
  if (err instanceof Error && err.message) {
    return err.message;
  }
  return fallback;
}

export const COGNITIVE_LEVEL_LABELS: Record<string, string> = {
  NHAN_BIET: "Nhận biết",
  THONG_HIEU: "Thông hiểu",
  VAN_DUNG: "Vận dụng",
  VAN_DUNG_CAO: "Vận dụng cao",
};

export interface TeacherOverviewResponse {
  ok: boolean;
  user: {
    fullName: string;
    email: string;
    role: string;
    activeSessionId: string;
    activeDeviceFingerprint: string | null;
  };
  stats: {
    studentCount: number;
    examCount: number;
    questionCount: number;
  };
  recentSubmissions: Array<{
    id: string;
    totalScore: number;
    part1Score: number;
    part2Score: number;
    part3Score: number;
    submittedAt: string;
    user: { fullName: string; email: string; grade: number };
    exam: { code: string; title: string };
  }>;
}

export interface AnalyticsData {
  ok: boolean;
  overview: {
    totalSubmissions: number;
    uniqueStudents: number;
    averageScore: number;
    highestScore: number;
    lowestScore: number;
    medianScore: number;
    partAverageScores: {
      part1: number;
      part2: number;
      part3: number;
    };
    scoreTiers: {
      excellent: number;
      good: number;
      average: number;
      atRisk: number;
    };
  };
  topicHeatmap: Array<{
    topicId: string;
    topicCode: string;
    topicTitle: string;
    elementSymbol: string;
    grade: number;
    colorAccent: string;
    totalAttempts: number;
    correctAttempts: number;
    wrongAttempts: number;
    errorRate: number;
    correctRate: number;
    riskLevel: "CRITICAL" | "WARNING" | "SAFE";
    dominantMisconception: MisconceptionCategory;
    dominantMisconceptionLabel: string;
    pedagogicalSuggestion: string;
  }>;
  statementHeatmap: Array<{
    examId: string;
    examCode: string;
    examTitle: string;
    questionId: string;
    questionNumber: number;
    topicTitle: string;
    statementKey: "a" | "b" | "c" | "d";
    statementText: string;
    isTrue: boolean;
    trapExplanation: string;
    totalAttempts: number;
    wrongCount: number;
    correctCount: number;
    errorRate: number;
    misconceptionCategory: MisconceptionCategory;
    misconceptionCategoryLabel: string;
    severity: "HIGH" | "MEDIUM" | "LOW";
    pedagogicalAction: string;
  }>;
  topTraps: Array<{
    questionNumber: number;
    statementKey: string;
    statementText: string;
    isTrue: boolean;
    errorRate: number;
    trapExplanation: string;
    misconceptionCategoryLabel: string;
    pedagogicalAction: string;
  }>;
  misconceptionDistribution: Array<{
    category: MisconceptionCategory;
    label: string;
    count: number;
    percentage: number;
    description: string;
    classroomAction: string;
  }>;
  atRiskStudents: Array<{
    userId: string;
    fullName: string;
    email: string;
    grade: number;
    latestScore: number;
    weakestTopics: string[];
    primaryMisconception: string;
    recommendedReview: string;
  }>;
}

export interface ExamStatementItem {
  key: string;
  text: string;
  isTrue: boolean;
  trapExplanation?: string;
}

export interface ExamQuestionItem {
  orderIndex?: number;
  partNumber: number;
  cognitiveLevel: string;
  misconceptionCategory?: string;
  stem: string;
  options?: Record<string, string>;
  correctOption?: string;
  statements?: ExamStatementItem[];
  shortAnswerValue?: string | number;
  shortAnswerUnit?: string;
  explanation?: string;
  conservationMethod?: string;
  missingAnswerKey?: boolean;
}

export interface GeneratedExamState {
  title: string;
  description: string;
  grade: number;
  topic: string;
  isAiGenerated: boolean;
  aiModel?: string;
  fallbackUsed: boolean;
  warning?: string;
  stats: {
    totalQuestions: number;
    part1Count: number;
    part2Count: number;
    part3Count: number;
  };
  questions: ExamQuestionItem[];
  savedExam?: { id: string; code: string };
}

export interface TeacherExamSummary {
  id: string;
  code: string;
  title: string;
  description?: string | null;
  grade: number;
  durationMinutes: number;
  questionCount: number;
  submissionCount: number;
  isMine?: boolean;
}

export interface PublishedExamSummary {
  id: string;
  code: string;
  title: string;
  questionCount: number;
}

export interface EditingExamState {
  id: string;
  title: string;
  description: string;
}

export interface TeacherAiActionChip {
  label: string;
  href: string;
  type?: "lesson" | "exam" | "lab" | "classroom" | "tool";
}

export interface TeacherAiMessage {
  id: string;
  sender: "user" | "ai" | string;
  content: string;
  actions?: TeacherAiActionChip[];
  toolsUsed?: string[];
}

export interface TeacherAiConversationSummary {
  id: string;
  contextType?: string;
}

export const HEATMAP_AI_QUICK_PROMPTS: readonly string[] = [
  "Tóm tắt lỗ hổng kiến thức nổi bật nhất của học sinh hiện tại",
  "Liệt kê học sinh cần phụ đạo và nháp nhận xét gửi phụ huynh",
  "Đề xuất kế hoạch ôn tập & tạo đề bù lỗ hổng cho khối lớp đang lọc",
];

export const SAMPLE_EXAM_TEXT = `ĐỀ THI KHẢO SÁT CHẤT LƯỢNG HÓA HỌC THPT 2025
Thời gian làm bài: 50 phút

PHẦN I: Câu trắc nghiệm nhiều phương án lựa chọn (Thí sinh trả lời từ câu 1 đến câu 18)

Câu 1: Chất nào sau đây là ester no, đơn chức, mạch hở?
A. C2H5COOCH3
B. CH2=CHCOOCH3
C. CH3COOH
D. C6H5COOCH3
Đáp án: A
Lời giải: Methyl propionate (C2H5COOCH3) có công thức phân tử C4H8O2, thuộc dãy đồng đẳng ester no, đơn chức, mạch hở.

Câu 2: Thủy phân hoàn toàn ethyl acetate trong dung dịch NaOH đun nóng thu được muối có công thức là
A. HCOONa.
B. CH3COONa.
C. C2H5COONa.
D. CH3ONa.
Đáp án: B
Lời giải: Phương trình: \\ce{CH3COOC2H5 + NaOH ->[t^\\circ] CH3COONa + C2H5OH}. Muối thu được là CH3COONa.

Câu 3: Kim loại nào sau đây có tính khử mạnh nhất trong dãy điện hóa?
A. Fe
B. Cu
C. Na
D. Ag
Đáp án: C
Lời giải: Sodium (Na) thuộc nhóm IA, có thế điện cực chuẩn âm nhất và tính khử mạnh nhất trong các kim loại trên.

PHẦN II: Câu trắc nghiệm Đúng/Sai (Thí sinh trả lời từ câu 1 đến câu 4)

Câu 19: Tiến hành thí nghiệm xà phòng hóa chất béo trong phòng thí nghiệm: Cho 2 ml dầu thực vật và 5 ml dung dịch NaOH 40% vào bát sứ, đun sôi nhẹ và khuấy đều trong 10 phút. Sau đó thêm 5 ml dung dịch NaCl bão hòa nóng, để nguội.
a) Phản ứng xảy ra trong bát sứ là phản ứng thủy phân ester trong môi trường kiềm (Đúng)
b) Thêm dung dịch NaCl bão hòa để tách muối của acid béo (xà phòng) nổi lên trên (Đúng)
c) Phần chất lỏng phía dưới bát sứ chứa glycerol và NaCl (Đúng)
d) Nếu thay dầu thực vật bằng dầu nhờn bôi trơn máy móc thì hiện tượng tương tự (Sai)
Lời giải: Dầu nhờn bôi trơn là hỗn hợp hydrocarbon không phản ứng với dung dịch kiềm nên phát biểu d sai.

PHẦN III: Câu trắc nghiệm trả lời ngắn (Thí sinh trả lời từ câu 23 đến câu 28)

Câu 23: Thủy phân hoàn toàn 8.8 gam ethyl acetate bằng 100 ml dung dịch NaOH 1.2M. Sau phản ứng cô cạn dung dịch thu được m gam chất rắn khan. Giá trị của m là bao nhiêu?
Đáp số: 9.0
Đơn vị: gam
Lời giải: n(ester) = 0.1 mol; n(NaOH) = 0.12 mol. Chất rắn gồm 0.1 mol CH3COONa (8.2g) và 0.02 mol NaOH dư (0.8g). Tổng m = 9.0 gam.`;

export const AI_TOPICS_BY_GRADE: Record<number, Array<{ value: string; label: string }>> = {
  12: [
    {
      value: "Ester — Lipid. Xà phòng và Chất giặt rửa",
      label: "Ester — Lipid. Xà phòng và Chất giặt rửa (Lớp 12)",
    },
    {
      value: "Carbohydrate (Glucose, Fructose, Sucrose, Tinh bột, Cellulose)",
      label: "Carbohydrate (Glucose, Fructose, Sucrose...) (Lớp 12)",
    },
    {
      value: "Pin điện hóa & Điện phân (Galvanic & Electrolytic Cells)",
      label: "Pin điện hóa & Điện phân (Lớp 12)",
    },
    {
      value: "Amine — Amino Acid — Peptide — Protein",
      label: "Amine — Amino Acid — Peptide — Protein (Lớp 12)",
    },
    {
      value: "Đại cương Kim loại, Thế điện cực chuẩn & Hợp chất Iron - Copper",
      label: "Đại cương Kim loại & Hợp chất Fe, Cu (Lớp 12)",
    },
    {
      value: "Polymer và Vật liệu Polymer",
      label: "Polymer và Vật liệu Polymer (Lớp 12)",
    },
  ],
  11: [
    {
      value: "Cân bằng hóa học & Thuyết Acid - Base Bronsted - Lowry",
      label: "Cân bằng hóa học & Acid - Base (Lớp 11)",
    },
    {
      value: "Hợp chất Carbonyl (Aldehyde - Ketone) & Carboxylic Acid",
      label: "Hợp chất Carbonyl & Carboxylic Acid (Lớp 11)",
    },
    {
      value: "Nitrogen, Sulfur và Hiện tượng Mưa acid",
      label: "Nitrogen, Sulfur và Mưa acid (Lớp 11)",
    },
  ],
  10: [
    {
      value: "Năng lượng Hóa học & Biến thiên Enthalpy",
      label: "Năng lượng Hóa học & Biến thiên Enthalpy (Lớp 10)",
    },
    {
      value: "Tốc độ phản ứng hóa học & Phản ứng Oxi hóa - Khử",
      label: "Tốc độ phản ứng & Oxi hóa - Khử (Lớp 10)",
    },
    {
      value: "Cấu tạo nguyên tử & Bảng tuần hoàn các nguyên tố hóa học",
      label: "Cấu tạo nguyên tử & Bảng tuần hoàn (Lớp 10)",
    },
  ],
};
