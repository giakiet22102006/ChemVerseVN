export type ClassroomTab =
  | "STREAM"
  | "ASSIGNMENTS"
  | "MEMBERS"
  | "GRADEBOOK"
  | "PROCTOR";

export type GradingMethod = "HIGHEST" | "LATEST";

export interface ToastState {
  message: string;
  tone: "success" | "error";
}

export interface ClassroomTeacher {
  fullName?: string;
}

export interface ClassroomInfo {
  id: string;
  name: string;
  classCode: string;
  grade: number | string;
  textbookSeries: string;
  description?: string | null;
  teacher?: ClassroomTeacher | null;
}

export interface ClassroomAnnouncement {
  id: string;
  content: string;
  attachmentUrl?: string | null;
  createdAt: string;
  author?: {
    fullName?: string | null;
  } | null;
}

export interface ClassroomExamSummary {
  code?: string;
  questionCount?: number;
  durationMinutes?: number;
}

export interface ClassroomAssignment {
  id: string;
  examId: string;
  title: string;
  instructions?: string | null;
  dueDate: string;
  maxAttempts?: number;
  gradingMethod?: GradingMethod | string;
  submittedStudentsCount: number;
  totalStudentsCount: number;
  exam?: ClassroomExamSummary | null;
}

export interface AvailableExam {
  id: string;
  code: string;
  title: string;
  grade?: number | string;
  questionCount?: number;
  durationMinutes?: number;
  createdAt?: string | null;
  isAiGenerated?: boolean;
}

export interface ClassroomMemberStats {
  completedAssignments: number;
  totalAssignments: number;
  completionRate: number;
  averageScore: number;
}

export interface ClassroomMember {
  id: string;
  status: "APPROVED" | "PENDING" | string;
  student: {
    fullName: string;
    email: string;
    grade: number | string;
    textbookSeries: string;
  };
  stats?: ClassroomMemberStats | null;
}

export interface GradebookAssignmentCol {
  id: string;
  examCode: string;
  title: string;
}

export interface GradebookAssignmentGrade {
  assignmentId: string;
  submitted: boolean;
  totalScore?: number;
  part1Score?: number;
  part2Score?: number;
  part3Score?: number;
  isLate?: boolean;
}

export interface GradebookStudentRow {
  studentId: string;
  rank: number;
  fullName: string;
  email: string;
  assignmentGrades: GradebookAssignmentGrade[];
  completedAssignments: number;
  totalAssignments: number;
  completionRate: number;
  averageScore: number;
}

export interface GradebookData {
  approvedMembersCount: number;
  pendingMembersCount: number;
  classAverageScore: number;
  highestStudentAverage: number;
  overallCompletionRate: number;
  assignments: GradebookAssignmentCol[];
  students: GradebookStudentRow[];
}

export interface ClassroomMisconception {
  errorRate: number;
  wrongCount: number;
  totalAttempts: number;
  examCode: string;
  questionNumber: number | string;
  subKey?: string | null;
  misconceptionCategory?: string | null;
  statementText?: string | null;
  isTrue?: boolean;
  stem?: string | null;
  trapExplanation?: string | null;
}

export interface ClassroomDetailData {
  ok?: boolean;
  error?: string;
  classroom?: ClassroomInfo;
  announcements?: ClassroomAnnouncement[];
  assignments?: ClassroomAssignment[];
  members?: ClassroomMember[];
  gradebook?: GradebookData;
  misconceptions?: ClassroomMisconception[];
}

export interface ProctorEventLog {
  type?: string;
  timestamp?: string;
  detail?: string;
  details?: string;
  durationSeconds?: number;
}

export interface ProctorSession {
  id: string;
  studentId: string;
  studentName: string;
  studentEmail: string;
  status: "ACTIVE" | string;
  cameraActive?: boolean;
  latestSnapshot?: string | null;
  currentQuestion?: number;
  totalQuestions?: number;
  timeLeftSeconds?: number;
  violationsCount?: number;
  integrityScore?: number;
  updatedAt: string;
  eventsLog?: ProctorEventLog[];
}

export interface ClassroomAiActionChip {
  label: string;
  href: string;
  type?: "lesson" | "exam" | "lab" | "classroom" | "tool";
}

export interface ClassroomAiMessage {
  id: string;
  sender: "user" | "ai" | string;
  content: string;
  actions?: ClassroomAiActionChip[];
  toolsUsed?: string[];
}

export interface ClassroomAiConversationSummary {
  id: string;
  contextType?: string;
  contextId?: string;
}
