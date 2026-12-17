export type ClassroomTab = "ASSIGNMENTS" | "ANNOUNCEMENTS" | "LEADERBOARD";

export interface ClassroomTeacher {
  fullName?: string | null;
  email?: string | null;
}

export interface ClassroomProgressSummary {
  rank: number;
  totalStudents: number;
  completedAssignments: number;
  totalAssignments: number;
  averageScore: number;
}

export interface ClassroomSummary {
  id: string;
  name: string;
  classCode: string;
  grade: number;
  textbookSeries: string;
  description?: string | null;
  teacher?: ClassroomTeacher | null;
  myProgress?: ClassroomProgressSummary | null;
  stats?: {
    assignmentCount?: number;
  } | null;
}

export interface AssignmentSubmissionSummary {
  submitted?: boolean;
  totalScore?: number | null;
  part1Score?: number | null;
  part2Score?: number | null;
  part3Score?: number | null;
}

export interface ClassroomAssignment {
  id: string;
  examId: string;
  title: string;
  instructions?: string | null;
  dueDate: string;
  maxAttempts?: number | null;
  myAttemptsCount?: number | null;
  canRetake?: boolean | null;
  remainingAttempts?: number | null;
  submittedStudentsCount?: number | null;
  totalStudentsCount?: number | null;
  exam?: {
    code?: string | null;
    questionCount?: number | null;
    durationMinutes?: number | null;
  } | null;
  mySubmission?: AssignmentSubmissionSummary | null;
}

export interface ClassroomAnnouncement {
  id: string;
  content: string;
  createdAt: string;
  attachmentUrl?: string | null;
  author?: {
    fullName?: string | null;
  } | null;
}

export interface ClassroomLeaderboardRow {
  studentId: string;
  fullName: string;
  rank: number;
  completedAssignments: number;
  totalAssignments: number;
  completionRate: number;
  highestScore: number;
  averageScore: number;
}

export interface ClassroomXpLeaderboardRow {
  rank: number;
  studentId: string;
  fullName: string;
  grade?: number;
  xp: number;
  currentStreak: number;
  longestStreak: number;
  completedLessons: number;
  elementSymbol: string;
  elementName: string;
  rankName: string;
  isCurrentUser?: boolean;
}

export interface ClassroomDetailResponse {
  ok: boolean;
  classroom?: ClassroomSummary | null;
  myRanking?: (ClassroomProgressSummary & { studentId: string }) | null;
  assignments?: ClassroomAssignment[];
  announcements?: ClassroomAnnouncement[];
  leaderboard?: ClassroomLeaderboardRow[];
  xpLeaderboard?: ClassroomXpLeaderboardRow[];
}
