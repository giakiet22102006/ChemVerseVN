import {
  CsvImportRowIssue,
  ImportedCredentialRow,
} from "@/lib/csv-student-import";

export type TextbookSeries = "KNTT" | "CTST" | "CD";

export type ClassroomSubTab = "STREAM" | "ASSIGNMENTS" | "MEMBERS" | "GRADEBOOK";

export interface CsvImportResponseState {
  summary: {
    totalRows: number;
    createdCount: number;
    linkedCount: number;
    skippedCount: number;
    errorCount: number;
  };
  credentials: ImportedCredentialRow[];
  skipped: CsvImportRowIssue[];
  errors: CsvImportRowIssue[];
}

export interface ClassroomSummary {
  id: string;
  name: string;
  classCode: string;
  grade: number;
  textbookSeries: TextbookSeries;
  description: string;
  isActive: boolean;
  createdAt: string;
  stats: {
    totalMembers: number;
    approvedMembers: number;
    pendingMembers: number;
    assignmentCount: number;
    announcementCount: number;
  };
}

export interface AvailableExam {
  id: string;
  code: string;
  title: string;
  grade: number;
  textbookSeries: string;
  durationMinutes: number;
  totalScore: number;
  questionCount: number;
}

export interface ClassroomAnnouncement {
  id: string;
  content: string;
  attachmentUrl: string | null;
  createdAt: string;
  author?: {
    id?: string;
    fullName?: string;
    email?: string;
    role?: string;
  } | null;
}

export interface ClassroomAssignment {
  id: string;
  classroomId: string;
  examId: string;
  title: string;
  instructions: string;
  startTime: string;
  dueDate: string;
  allowLateSubmission: boolean;
  showAnswerAfterSubmit: boolean;
  maxAttempts: number;
  gradingMethod: string;
  createdAt: string;
  submittedStudentsCount: number;
  totalStudentsCount: number;
  exam?: {
    id: string;
    code: string;
    title: string;
    description?: string | null;
    grade: number;
    textbookSeries: string;
    durationMinutes: number;
    totalScore: number;
    questionCount: number;
  } | null;
}

export interface ClassroomMember {
  id: string;
  status: "APPROVED" | "PENDING" | string;
  student: {
    id: string;
    fullName: string;
    email: string;
    grade: number;
    textbookSeries: string;
  };
  stats?: {
    completedAssignments: number;
    totalAssignments: number;
    completionRate: number;
    averageScore: number;
  } | null;
}

export interface GradebookAssignmentSummary {
  id: string;
  examCode: string;
  title: string;
}

export interface GradebookAssignmentGrade {
  assignmentId: string;
  submitted: boolean;
  totalScore?: number | null;
  part1Score?: number | null;
  part2Score?: number | null;
  part3Score?: number | null;
  isLate?: boolean;
}

export interface GradebookStudentRow {
  studentId: string;
  rank: number;
  fullName: string;
  email: string;
  completedAssignments: number;
  totalAssignments: number;
  completionRate: number;
  averageScore: number;
  assignmentGrades: GradebookAssignmentGrade[];
}

export interface ClassroomGradebook {
  classroomId: string;
  classroomName: string;
  classCode: string;
  grade: number;
  textbookSeries: string;
  totalMembers: number;
  approvedMembersCount: number;
  pendingMembersCount: number;
  totalAssignments: number;
  classAverageScore: number;
  highestStudentAverage: number;
  overallCompletionRate: number;
  assignments: GradebookAssignmentSummary[];
  students?: GradebookStudentRow[];
}

export interface ClassroomDetailInfo {
  id: string;
  name: string;
  classCode: string;
  grade: number;
  textbookSeries: string;
  description: string;
}

export interface ClassroomDetailResponse {
  ok: boolean;
  error?: string;
  classroom?: ClassroomDetailInfo;
  announcements?: ClassroomAnnouncement[];
  assignments?: ClassroomAssignment[];
  members?: ClassroomMember[];
  gradebook?: ClassroomGradebook | null;
}

export function textbookLabel(series: string): string {
  if (series === "KNTT") return "Kết nối tri thức";
  if (series === "CTST") return "Chân trời sáng tạo";
  return "Cánh diều";
}

export function getLocalDateTimeString(date: Date): string {
  const pad = (n: number) => n.toString().padStart(2, "0");
  const year = date.getFullYear();
  const month = pad(date.getMonth() + 1);
  const day = pad(date.getDate());
  const hours = pad(date.getHours());
  const minutes = pad(date.getMinutes());
  return `${year}-${month}-${day}T${hours}:${minutes}`;
}

export function getDefaultDueDateString(): string {
  const d = new Date(Date.now() + 7 * 86400 * 1000);
  d.setHours(23, 59, 0, 0);
  return getLocalDateTimeString(d);
}

export function triggerClientCsvDownload(filename: string, csvContent: string): void {
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function extractErrorMessage(err: unknown, fallback: string): string {
  if (err instanceof Error && err.message) {
    return err.message;
  }
  return fallback;
}
