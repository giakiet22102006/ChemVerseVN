export interface ProctorViolationLogItem {
  type: string;
  timestamp: string;
  detail: string;
  details: string;
}

export interface ExamProctorGuardProps {
  examId: string;
  examCode: string;
  classroomId?: string | null;
  assignmentId?: string | null;
  studentName?: string;
  studentEmail?: string;
  currentQuestionNumber: number;
  totalQuestions: number;
  timeLeftSeconds: number;
  onViolation?: (
    violationsCount: number,
    integrityScore: number,
    log: ProctorViolationLogItem[]
  ) => void;
  onForceSubmit: () => void;
  maxViolationsAllowed?: number;
}
