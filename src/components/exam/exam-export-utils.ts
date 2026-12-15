import { escapeHtml } from "@/lib/text-utils";

export interface QuestionForExport {
  id: string;
  partNumber: number;
  orderIndex: number;
  type: string;
  cognitiveLevel?: string;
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
  shortAnswerTolerance?: number | null;
  correctAnswer?: string | null;
  shortAnswerUnit?: string | null;
  explanation?: string;
  conservationMethod?: string | null;
  commonMisconception?: string | null;
}

export interface ExamForExport {
  id: string;
  code: string;
  title: string;
  description?: string;
  durationMinutes: number;
  totalScore: number;
  canViewAnswers?: boolean;
  questions: QuestionForExport[];
}

export function getPart1Key(q: QuestionForExport): string | null {
  return q.correctOption ?? q.correctAnswer ?? null;
}

export function getPart3Key(q: QuestionForExport): string | null {
  if (q.shortAnswerValue !== undefined && q.shortAnswerValue !== null) {
    return String(q.shortAnswerValue);
  }
  if (q.correctAnswer !== undefined && q.correctAnswer !== null && q.correctAnswer !== "") {
    return String(q.correctAnswer);
  }
  return null;
}

export function formatQuestionRange(questions: QuestionForExport[]): string {
  if (questions.length === 0) return "";
  return `từ câu ${questions[0].orderIndex} đến câu ${questions[questions.length - 1].orderIndex}`;
}

export function buildWordExportHtml(docTitle: string, innerHtml: string): string {
  const safeDocTitle = escapeHtml(docTitle);
  return `
      <html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
      <head>
        <meta charset='utf-8'>
        <title>${safeDocTitle}</title>
        <style>
          body { font-family: 'Times New Roman', serif; font-size: 11pt; line-height: 1.35; color: #000; margin: 20mm; }
          table { width: 100%; border-collapse: collapse; margin: 10pt 0; }
          th, td { border: 1px solid #000; padding: 4pt 6pt; text-align: left; }
          .header-table td { border: none; padding: 2pt; }
          .title { font-size: 12pt; font-weight: bold; text-align: center; }
          .part-title { font-weight: bold; font-size: 11pt; margin-top: 14pt; margin-bottom: 6pt; }
          .question { margin-bottom: 8pt; }
          .options { margin-left: 15pt; }
          .opt-col { display: inline-block; width: 48%; }
          .answer-box { border: 1px dashed #000; padding: 4pt 8pt; display: inline-block; font-weight: bold; }
        </style>
      </head>
      <body>
        ${innerHtml}
      </body>
      </html>
    `;
}
