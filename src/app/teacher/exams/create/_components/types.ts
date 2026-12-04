export type TextbookSeries = "KNTT" | "CTST" | "CD";

export type CreateMode = "MANUAL" | "AI" | "UPLOAD";

export interface TeacherExamSummary {
  id: string;
  code: string;
  title: string;
  grade: number;
  questionCount: number;
  durationMinutes: number;
  isPublished: boolean;
  canEdit?: boolean;
  isMine?: boolean;
}

export interface AiGeneratedExamResult {
  title?: string;
  questions?: unknown[];
  savedExam?: {
    id: string;
    code: string;
  };
}

export interface ParsedQuestionPreview {
  orderIndex: number;
  partNumber: number;
  stem: string;
  missingAnswerKey?: boolean;
  [key: string]: unknown;
}

export interface PublishedExamSummary {
  id: string;
  code: string;
}

export const PRESET_TOPICS_BY_GRADE: Record<number, string[]> = {
  12: [
    "Ester — Lipid. Xà phòng và Chất giặt rửa",
    "Carbohydrate (Glucose, Fructose, Sucrose, Tinh bột, Cellulose)",
    "Amine — Amino Acid — Peptide — Protein",
    "Polymer và Vật liệu Polymer",
    "Pin điện hóa & Điện phân (Galvanic & Electrolytic Cells)",
    "Đại cương Kim loại, Thế điện cực chuẩn & Hợp chất Iron - Copper",
  ],
  11: [
    "Cân bằng hóa học & Thuyết Acid - Base Bronsted - Lowry",
    "Nitrogen, Sulfur và Hiện tượng Mưa acid",
    "Hợp chất Carbonyl (Aldehyde - Ketone) & Carboxylic Acid",
  ],
  10: [
    "Cấu tạo nguyên tử & Bảng tuần hoàn các nguyên tố hóa học",
    "Năng lượng Hóa học & Biến thiên Enthalpy",
    "Tốc độ phản ứng hóa học & Phản ứng Oxi hóa - Khử",
  ],
};

export function getErrorMessage(err: unknown): string {
  if (err instanceof Error) return err.message;
  return "Lỗi không xác định";
}
