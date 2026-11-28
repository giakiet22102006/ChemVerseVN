import crypto from "crypto";
import { prisma } from "./prisma";

const CLASS_CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

/**
 * Sinh mã lớp học 6 ký tự viết hoa duy nhất (VD: "CHEM12", "K25H8A")
 */
export async function generateUniqueClassCode(preferredCode?: string): Promise<string> {
  if (preferredCode) {
    const cleaned = preferredCode
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, "")
      .slice(0, 6);
    if (cleaned.length === 6) {
      const existing = await prisma.classroom.findUnique({
        where: { classCode: cleaned },
        select: { id: true },
      });
      if (!existing) {
        return cleaned;
      }
    }
  }

  for (let attempt = 0; attempt < 20; attempt++) {
    let code = "";
    for (let i = 0; i < 6; i++) {
      const idx = crypto.randomInt(0, CLASS_CODE_CHARS.length);
      code += CLASS_CODE_CHARS[idx];
    }
    const existing = await prisma.classroom.findUnique({
      where: { classCode: code },
      select: { id: true },
    });
    if (!existing) {
      return code;
    }
  }

  return "CV" + Date.now().toString(36).toUpperCase().slice(-4).padStart(4, "0");
}

export interface StudentAssignmentGradeItem {
  assignmentId: string;
  examId: string;
  examCode: string;
  assignmentTitle: string;
  dueDate: string;
  submitted: boolean;
  submissionId: string | null;
  part1Score: number | null;
  part2Score: number | null;
  part3Score: number | null;
  totalScore: number | null;
  timeSpentSeconds: number | null;
  submittedAt: string | null;
  isLate: boolean;
  attemptsCount: number;
  maxAttempts: number;
  gradingMethod: string;
}

export interface ClassroomStudentRow {
  rank: number;
  memberId: string;
  studentId: string;
  fullName: string;
  email: string;
  grade: number;
  textbookSeries: string;
  membershipStatus: "PENDING" | "APPROVED";
  joinedAt: string;
  completedAssignments: number;
  totalAssignments: number;
  completionRate: number;
  totalScoreSum: number;
  averageScore: number;
  highestScore: number;
  totalTimeSpentSeconds: number;
  assignmentGrades: StudentAssignmentGradeItem[];
}

export interface ClassroomGradebookSummary {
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
  assignments: Array<{
    id: string;
    examId: string;
    examCode: string;
    examTitle: string;
    title: string;
    dueDate: string;
    startTime: string;
    allowLateSubmission: boolean;
    showAnswerAfterSubmit: boolean;
    maxAttempts: number;
    gradingMethod: string;
  }>;
  students: ClassroomStudentRow[];
}

export interface GradeableSubmissionLike {
  totalScore: number;
  timeSpentSeconds?: number | null;
  submittedAt: Date | string;
}

/**
 * Chọn bài nộp tính điểm cho một bài tập theo `gradingMethod`:
 * - "LATEST": ưu tiên lần nộp mới nhất theo `submittedAt`
 * - "HIGHEST" (mặc định): ưu tiên điểm cao nhất, đồng điểm thì thời gian làm nhanh hơn, rồi mới nhất
 */
export function selectSubmissionByGradingMethod<T extends GradeableSubmissionLike>(
  submissions: T[],
  gradingMethod?: string | null
): T | undefined {
  if (!submissions || submissions.length === 0) return undefined;

  const method = (gradingMethod || "HIGHEST").toUpperCase();
  const sorted = [...submissions].sort((a, b) => {
    const timeA =
      a.submittedAt instanceof Date ? a.submittedAt.getTime() : new Date(a.submittedAt).getTime();
    const timeB =
      b.submittedAt instanceof Date ? b.submittedAt.getTime() : new Date(b.submittedAt).getTime();

    if (method === "LATEST") {
      if (timeB !== timeA) return timeB - timeA;
      if (b.totalScore !== a.totalScore) return b.totalScore - a.totalScore;
      return (
        (a.timeSpentSeconds ?? Number.MAX_SAFE_INTEGER) -
        (b.timeSpentSeconds ?? Number.MAX_SAFE_INTEGER)
      );
    }

    if (b.totalScore !== a.totalScore) return b.totalScore - a.totalScore;
    const spentA = a.timeSpentSeconds ?? Number.MAX_SAFE_INTEGER;
    const spentB = b.timeSpentSeconds ?? Number.MAX_SAFE_INTEGER;
    if (spentA !== spentB) return spentA - spentB;
    return timeB - timeA;
  });

  return sorted[0];
}

/**
 * Xác thực URL đính kèm bảng tin lớp học chống XSS (chỉ cho phép http:, https: hoặc route nội bộ bắt đầu bằng /).
 */
export function validateAnnouncementAttachmentUrl(
  rawUrl: unknown
): { ok: true; url: string | null } | { ok: false; error: string } {
  if (rawUrl === null || rawUrl === undefined) return { ok: true, url: null };
  const trimmed = String(rawUrl).trim();
  if (!trimmed) return { ok: true, url: null };

  if (/[\s\x00-\x1f]/.test(trimmed)) {
    return {
      ok: false,
      error: "Liên kết đính kèm không hợp lệ (chứa khoảng trắng hoặc ký tự điều khiển).",
    };
  }

  if (trimmed.startsWith("/") && !trimmed.startsWith("//") && !trimmed.startsWith("/\\")) {
    return { ok: true, url: trimmed };
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return {
        ok: false,
        error: "Liên kết đính kèm chỉ hỗ trợ http:// hoặc https:// (từ chối javascript:, data:, v.v.).",
      };
    }
    return { ok: true, url: parsed.toString() };
  } catch {
    return {
      ok: false,
      error: "Định dạng URL đính kèm không hợp lệ. Chỉ hỗ trợ http://, https:// hoặc đường dẫn nội bộ.",
    };
  }
}

/**
 * Tìm lớp học theo ID hoặc theo mã lớp 6 ký tự (classCode)
 */
export async function resolveClassroomByIdOrCode(idOrCode: string) {
  const cleaned = idOrCode.trim();
  return prisma.classroom.findFirst({
    where: {
      OR: [{ id: cleaned }, { classCode: cleaned.toUpperCase() }],
    },
  });
}

export interface GradebookClassroomInput {
  id: string;
  name: string;
  classCode: string;
  grade: number;
  textbookSeries: string;
  members: Array<{
    id: string;
    studentId: string;
    status: "PENDING" | "APPROVED";
    joinedAt: Date;
    student: {
      id: string;
      fullName: string;
      email: string;
      grade: number;
      textbookSeries: string;
    };
  }>;
  assignments: Array<{
    id: string;
    examId: string;
    title: string;
    dueDate: Date;
    startTime: Date;
    allowLateSubmission: boolean;
    showAnswerAfterSubmit: boolean;
    maxAttempts: number | null;
    gradingMethod: string | null;
    exam: {
      id: string;
      code: string;
      title: string;
      durationMinutes: number;
      totalScore: number;
    };
  }>;
}

export interface GradebookSubmissionInput {
  id: string;
  userId: string;
  examId: string;
  part1Score: number;
  part2Score: number;
  part3Score: number;
  totalScore: number;
  timeSpentSeconds: number | null;
  submittedAt: Date;
}

/**
 * Hàm thuần tính toán Gradebook & Bảng xếp hạng trong bộ nhớ từ dữ liệu lớp và Map bài nộp đã gom batch.
 */
export function buildClassroomGradebookSummary(
  classroom: GradebookClassroomInput,
  submissionsByKey: Map<string, GradebookSubmissionInput[]>
): ClassroomGradebookSummary {
  const totalAssignments = classroom.assignments.length;

  const rawRows: Omit<ClassroomStudentRow, "rank">[] = classroom.members.map((member) => {
    let completedAssignments = 0;
    let totalScoreSum = 0;
    let highestScore = 0;
    let totalTimeSpentSeconds = 0;

    const assignmentGrades: StudentAssignmentGradeItem[] = classroom.assignments.map(
      (assignment) => {
        const subList = submissionsByKey.get(`${member.studentId}::${assignment.examId}`) || [];
        const sub = selectSubmissionByGradingMethod(subList, assignment.gradingMethod);
        const attemptsCount = subList.length;
        if (sub) {
          completedAssignments += 1;
          totalScoreSum += sub.totalScore;
          if (sub.totalScore > highestScore) {
            highestScore = sub.totalScore;
          }
          totalTimeSpentSeconds += sub.timeSpentSeconds || 0;
          const isLate = sub.submittedAt.getTime() > assignment.dueDate.getTime();
          return {
            assignmentId: assignment.id,
            examId: assignment.examId,
            examCode: assignment.exam.code,
            assignmentTitle: assignment.title,
            dueDate: assignment.dueDate.toISOString(),
            submitted: true,
            submissionId: sub.id,
            part1Score: Number(sub.part1Score.toFixed(2)),
            part2Score: Number(sub.part2Score.toFixed(2)),
            part3Score: Number(sub.part3Score.toFixed(2)),
            totalScore: Number(sub.totalScore.toFixed(2)),
            timeSpentSeconds: sub.timeSpentSeconds,
            submittedAt: sub.submittedAt.toISOString(),
            isLate,
            attemptsCount,
            maxAttempts: assignment.maxAttempts ?? 1,
            gradingMethod: assignment.gradingMethod ?? "HIGHEST",
          };
        }

        return {
          assignmentId: assignment.id,
          examId: assignment.examId,
          examCode: assignment.exam.code,
          assignmentTitle: assignment.title,
          dueDate: assignment.dueDate.toISOString(),
          submitted: false,
          submissionId: null,
          part1Score: null,
          part2Score: null,
          part3Score: null,
          totalScore: null,
          timeSpentSeconds: null,
          submittedAt: null,
          isLate: false,
          attemptsCount: 0,
          maxAttempts: assignment.maxAttempts ?? 1,
          gradingMethod: assignment.gradingMethod ?? "HIGHEST",
        };
      }
    );

    const averageScore =
      completedAssignments > 0
        ? Number((totalScoreSum / completedAssignments).toFixed(2))
        : 0;

    const completionRate =
      totalAssignments > 0
        ? Math.round((completedAssignments / totalAssignments) * 100)
        : 0;

    return {
      memberId: member.id,
      studentId: member.studentId,
      fullName: member.student.fullName,
      email: member.student.email,
      grade: member.student.grade,
      textbookSeries: member.student.textbookSeries,
      membershipStatus: member.status,
      joinedAt: member.joinedAt.toISOString(),
      completedAssignments,
      totalAssignments,
      completionRate,
      totalScoreSum: Number(totalScoreSum.toFixed(2)),
      averageScore,
      highestScore: Number(highestScore.toFixed(2)),
      totalTimeSpentSeconds,
      assignmentGrades,
    };
  });

  // Sort for ranking:
  // 1. Approved members before Pending members
  // 2. Higher averageScore, then higher totalScoreSum
  // 3. More completedAssignments
  // 4. Less timeSpentSeconds
  rawRows.sort((a, b) => {
    if (a.membershipStatus !== b.membershipStatus) {
      return a.membershipStatus === "APPROVED" ? -1 : 1;
    }
    if (b.averageScore !== a.averageScore) {
      return b.averageScore - a.averageScore;
    }
    if (b.totalScoreSum !== a.totalScoreSum) {
      return b.totalScoreSum - a.totalScoreSum;
    }
    if (b.completedAssignments !== a.completedAssignments) {
      return b.completedAssignments - a.completedAssignments;
    }
    return a.totalTimeSpentSeconds - b.totalTimeSpentSeconds;
  });

  const rankedStudents: ClassroomStudentRow[] = rawRows.map((row, idx) => ({
    ...row,
    rank: idx + 1,
  }));

  const approvedStudents = rankedStudents.filter((s) => s.membershipStatus === "APPROVED");
  const activeScoredStudents = approvedStudents.filter((s) => s.completedAssignments > 0);

  const classAverageScore =
    activeScoredStudents.length > 0
      ? Number(
          (
            activeScoredStudents.reduce((acc, s) => acc + s.averageScore, 0) /
            activeScoredStudents.length
          ).toFixed(2)
        )
      : 0;

  const highestStudentAverage =
    activeScoredStudents.length > 0
      ? Math.max(...activeScoredStudents.map((s) => s.averageScore))
      : 0;

  const overallCompletionRate =
    approvedStudents.length > 0 && totalAssignments > 0
      ? Math.round(
          (approvedStudents.reduce((acc, s) => acc + s.completedAssignments, 0) /
            (approvedStudents.length * totalAssignments)) *
            100
        )
      : 0;

  return {
    classroomId: classroom.id,
    classroomName: classroom.name,
    classCode: classroom.classCode,
    grade: classroom.grade,
    textbookSeries: classroom.textbookSeries,
    totalMembers: classroom.members.length,
    approvedMembersCount: approvedStudents.length,
    pendingMembersCount: classroom.members.length - approvedStudents.length,
    totalAssignments,
    classAverageScore,
    highestStudentAverage,
    overallCompletionRate,
    assignments: classroom.assignments.map((a) => ({
      id: a.id,
      examId: a.examId,
      examCode: a.exam.code,
      examTitle: a.exam.title,
      title: a.title,
      dueDate: a.dueDate.toISOString(),
      startTime: a.startTime.toISOString(),
      allowLateSubmission: a.allowLateSubmission,
      showAnswerAfterSubmit: a.showAnswerAfterSubmit,
      maxAttempts: a.maxAttempts ?? 1,
      gradingMethod: a.gradingMethod ?? "HIGHEST",
    })),
    students: rankedStudents,
  };
}

/**
 * Tính toán Bảng điểm (Gradebook) & Bảng xếp hạng (Leaderboard) theo batch cho nhiều lớp học.
 * Gom toàn bộ truy vấn về tối đa 2 query DB (O(1) thay vì O(N)) để loại bỏ lỗi N+1 Query.
 */
export async function computeClassroomGradebooksBatch(
  classroomIds: string[]
): Promise<Map<string, ClassroomGradebookSummary>> {
  const uniqueIds = Array.from(new Set(classroomIds.filter(Boolean)));
  const result = new Map<string, ClassroomGradebookSummary>();

  if (uniqueIds.length === 0) {
    return result;
  }

  // Query 1: Tải toàn bộ lớp học, thành viên và bài tập của tất cả classroomIds trong 1 batch
  const classrooms = await prisma.classroom.findMany({
    where: { id: { in: uniqueIds } },
    include: {
      members: {
        include: {
          student: {
            select: {
              id: true,
              fullName: true,
              email: true,
              grade: true,
              textbookSeries: true,
            },
          },
        },
        orderBy: { joinedAt: "asc" },
      },
      assignments: {
        include: {
          exam: {
            select: {
              id: true,
              code: true,
              title: true,
              durationMinutes: true,
              totalScore: true,
            },
          },
        },
        orderBy: { createdAt: "asc" },
      },
    },
  });

  if (classrooms.length === 0) {
    return result;
  }

  // Thu thập tập studentId & examId duy nhất từ các lớp có cả thành viên lẫn bài tập
  const studentIdSet = new Set<string>();
  const examIdSet = new Set<string>();
  for (const classroom of classrooms) {
    if (classroom.members.length === 0 || classroom.assignments.length === 0) {
      continue;
    }
    for (const member of classroom.members) {
      studentIdSet.add(member.studentId);
    }
    for (const assignment of classroom.assignments) {
      examIdSet.add(assignment.examId);
    }
  }

  const studentIds = Array.from(studentIdSet);
  const examIds = Array.from(examIdSet);

  // Query 2: Tải 1 lần duy nhất toàn bộ bài nộp liên quan, chỉ select các cột điểm/thời gian (tránh tải answersJson)
  const submissions: GradebookSubmissionInput[] =
    studentIds.length > 0 && examIds.length > 0
      ? await prisma.examSubmission.findMany({
          where: {
            userId: { in: studentIds },
            examId: { in: examIds },
          },
          select: {
            id: true,
            userId: true,
            examId: true,
            part1Score: true,
            part2Score: true,
            part3Score: true,
            totalScore: true,
            timeSpentSeconds: true,
            submittedAt: true,
          },
          orderBy: [
            { totalScore: "desc" },
            { timeSpentSeconds: "asc" },
            { submittedAt: "desc" },
          ],
        })
      : [];

  // Gom danh sách bài nộp theo cặp (userId, examId) để chọn đúng theo gradingMethod ("HIGHEST" hoặc "LATEST")
  const submissionsByKey = new Map<string, GradebookSubmissionInput[]>();
  for (const sub of submissions) {
    const key = `${sub.userId}::${sub.examId}`;
    const list = submissionsByKey.get(key);
    if (list) {
      list.push(sub);
    } else {
      submissionsByKey.set(key, [sub]);
    }
  }

  for (const classroom of classrooms) {
    result.set(classroom.id, buildClassroomGradebookSummary(classroom, submissionsByKey));
  }

  return result;
}

/**
 * Tính toán Bảng điểm chi tiết (Gradebook) & Bảng xếp hạng (Leaderboard) cho một lớp học
 */
export async function computeClassroomGradebookAndRankings(
  classroomId: string
): Promise<ClassroomGradebookSummary | null> {
  const gradebooks = await computeClassroomGradebooksBatch([classroomId]);
  return gradebooks.get(classroomId) ?? null;
}

/**
 * Tạo chuỗi CSV (có BOM UTF-8) để Giáo viên tải về bảng điểm Excel
 */
export function buildClassroomGradebookCsv(gradebook: ClassroomGradebookSummary): string {
  const escapeCsv = (val: string | number | null | undefined) => {
    const str = val === null || val === undefined ? "" : String(val);
    if (str.includes(",") || str.includes('"') || str.includes("\n")) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const assignmentHeaders = gradebook.assignments.map(
    (a, idx) => `Bai_${idx + 1}_${a.examCode} (Thang 10)`
  );

  const headers = [
    "Hang",
    "Ho va Ten Hoc sinh",
    "Email Gmail",
    "Khoi lop",
    "Trang thai",
    ...assignmentHeaders,
    "So bai da nop",
    "Ty le hoan thanh (%)",
    "Diem Trung Binh",
  ];

  const lines = [headers.map(escapeCsv).join(",")];

  for (const st of gradebook.students) {
    const scores = st.assignmentGrades.map((ag) =>
      ag.submitted && ag.totalScore !== null
        ? `${ag.totalScore}${ag.isLate ? " (Nop muon)" : ""}`
        : "Chua nop"
    );

    const row = [
      st.rank,
      st.fullName,
      st.email,
      st.grade,
      st.membershipStatus === "APPROVED" ? "Chinh thuc" : "Cho duyet",
      ...scores,
      `${st.completedAssignments}/${st.totalAssignments}`,
      `${st.completionRate}%`,
      st.averageScore,
    ];

    lines.push(row.map(escapeCsv).join(","));
  }

  return "\uFEFF" + lines.join("\r\n");
}

export interface ClassroomMisconceptionStat {
  examCode: string;
  examTitle: string;
  questionNumber: number;
  partNumber: number;
  stem: string;
  subKey?: string;
  statementText?: string;
  isTrue?: boolean;
  trapExplanation: string;
  wrongCount: number;
  totalAttempts: number;
  errorRate: number;
  misconceptionCategory: string;
}

/**
 * Thống kê các câu hỏi / mệnh đề Đúng-Sai mà học sinh trong lớp làm sai nhiều nhất
 */
export async function computeClassroomMisconceptions(
  classroomId: string
): Promise<ClassroomMisconceptionStat[]> {
  const classroom = await prisma.classroom.findUnique({
    where: { id: classroomId },
    include: {
      members: {
        where: { status: "APPROVED" },
        select: { studentId: true },
      },
      assignments: {
        include: {
          exam: {
            include: {
              questions: {
                orderBy: [{ partNumber: "asc" }, { orderIndex: "asc" }],
              },
            },
          },
        },
      },
    },
  });

  if (!classroom || classroom.assignments.length === 0 || classroom.members.length === 0) {
    return [];
  }

  const studentIds = classroom.members.map((m) => m.studentId);
  const examIds = classroom.assignments.map((a) => a.examId);

  const submissions = await prisma.examSubmission.findMany({
    where: {
      userId: { in: studentIds },
      examId: { in: examIds },
    },
    orderBy: { submittedAt: "desc" },
  });

  if (submissions.length === 0) {
    return [];
  }

  // Khử trùng lặp: mỗi học sinh chỉ lấy bài nộp mới nhất cho từng đề thi của lớp
  // Tránh việc 1 học sinh làm đi làm lại nhiều lần làm sai lệch mẫu số số lượng học sinh trong lớp
  const latestSubmissionsMap = new Map<string, (typeof submissions)[0]>();
  for (const sub of submissions) {
    const compositeKey = `${sub.userId}::${sub.examId}`;
    if (!latestSubmissionsMap.has(compositeKey)) {
      latestSubmissionsMap.set(compositeKey, sub);
    }
  }
  const deduplicatedSubmissions = Array.from(latestSubmissionsMap.values());

  const statsMap = new Map<string, ClassroomMisconceptionStat>();

  for (const sub of deduplicatedSubmissions) {
    const asg = classroom.assignments.find((a) => a.examId === sub.examId);
    if (!asg) continue;

    let parsedAnswers: any = {};
    try {
      parsedAnswers = JSON.parse(sub.answersJson || "{}");
    } catch {
      parsedAnswers = {};
    }

    const examQuestions = asg.exam.questions;

    // Check Part 2 (True/False group)
    const p2Answers = parsedAnswers.part2 || {};
    for (const q of examQuestions.filter((q) => q.partNumber === 2)) {
      let statements: any[] = [];
      try {
        statements = JSON.parse(q.statementsJson || "[]");
      } catch {
        statements = [];
      }

      const qAns = p2Answers[String(q.orderIndex)] || {};
      for (const st of statements) {
        const key = `${asg.exam.code}_Q${q.orderIndex}_${st.key}`;
        const studentChoice = qAns[st.key];
        const isWrong = studentChoice !== undefined && studentChoice !== st.isTrue;

        if (!statsMap.has(key)) {
          statsMap.set(key, {
            examCode: asg.exam.code,
            examTitle: asg.exam.title,
            questionNumber: q.orderIndex,
            partNumber: 2,
            stem: q.stem,
            subKey: st.key,
            statementText: st.text,
            isTrue: st.isTrue,
            trapExplanation: st.trapExplanation || q.explanation,
            wrongCount: 0,
            totalAttempts: 0,
            errorRate: 0,
            misconceptionCategory: q.commonMisconception || "Khái niệm Hóa học dễ nhầm lẫn",
          });
        }

        const item = statsMap.get(key)!;
        item.totalAttempts += 1;
        if (isWrong) {
          item.wrongCount += 1;
        }
      }
    }

    // Check Part 1 (Multiple Choice)
    const p1Answers = parsedAnswers.part1 || {};
    for (const q of examQuestions.filter((q) => q.partNumber === 1)) {
      const studentChoice = p1Answers[String(q.orderIndex)];
      const isWrong = studentChoice && studentChoice !== q.correctOption;
      const key = `${asg.exam.code}_Q${q.orderIndex}`;

      if (!statsMap.has(key)) {
        statsMap.set(key, {
          examCode: asg.exam.code,
          examTitle: asg.exam.title,
          questionNumber: q.orderIndex,
          partNumber: 1,
          stem: q.stem,
          trapExplanation: q.commonMisconception || q.explanation,
          wrongCount: 0,
          totalAttempts: 0,
          errorRate: 0,
          misconceptionCategory: q.commonMisconception || "Lý thuyết & Bài tập trắc nghiệm",
        });
      }

      const item = statsMap.get(key)!;
      item.totalAttempts += 1;
      if (isWrong) {
        item.wrongCount += 1;
      }
    }
  }

  const results = Array.from(statsMap.values()).map((st) => ({
    ...st,
    errorRate: st.totalAttempts > 0 ? Math.round((st.wrongCount / st.totalAttempts) * 100) : 0,
  }));

  // Sort by highest error rate first
  results.sort((a, b) => b.errorRate - a.errorRate || b.wrongCount - a.wrongCount);

  return results.slice(0, 15);
}

