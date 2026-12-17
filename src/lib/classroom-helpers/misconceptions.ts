import { prisma } from "@/lib/prisma";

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

interface ParsedAnswersPayload {
  part1?: Record<string, string>;
  part2?: Record<string, Record<string, boolean | null | undefined>>;
}

interface ParsedStatementItem {
  key: string;
  text: string;
  isTrue: boolean;
  trapExplanation?: string;
}

interface ExamQuestionLite {
  orderIndex: number;
  partNumber: number;
  stem: string;
  correctOption: string | null;
  statementsJson: string | null;
  explanation: string;
  commonMisconception: string | null;
}

function parseJsonSafe<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function accumulatePart2Misconceptions(
  exam: { code: string; title: string },
  questions: ExamQuestionLite[],
  p2Answers: Record<string, Record<string, boolean | null | undefined>>,
  statsMap: Map<string, ClassroomMisconceptionStat>
): void {
  for (const q of questions) {
    if (q.partNumber !== 2) continue;
    const statements = parseJsonSafe<ParsedStatementItem[]>(q.statementsJson, []);
    const qAns = p2Answers[String(q.orderIndex)] || {};

    for (const st of statements) {
      const key = `${exam.code}_Q${q.orderIndex}_${st.key}`;
      const studentChoice = qAns[st.key];
      const isWrong = studentChoice !== undefined && studentChoice !== st.isTrue;

      let item = statsMap.get(key);
      if (!item) {
        item = {
          examCode: exam.code,
          examTitle: exam.title,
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
        };
        statsMap.set(key, item);
      }

      item.totalAttempts += 1;
      if (isWrong) {
        item.wrongCount += 1;
      }
    }
  }
}

function accumulatePart1Misconceptions(
  exam: { code: string; title: string },
  questions: ExamQuestionLite[],
  p1Answers: Record<string, string>,
  statsMap: Map<string, ClassroomMisconceptionStat>
): void {
  for (const q of questions) {
    if (q.partNumber !== 1) continue;
    const studentChoice = p1Answers[String(q.orderIndex)];
    const isWrong = Boolean(studentChoice && studentChoice !== q.correctOption);
    const key = `${exam.code}_Q${q.orderIndex}`;

    let item = statsMap.get(key);
    if (!item) {
      item = {
        examCode: exam.code,
        examTitle: exam.title,
        questionNumber: q.orderIndex,
        partNumber: 1,
        stem: q.stem,
        trapExplanation: q.commonMisconception || q.explanation,
        wrongCount: 0,
        totalAttempts: 0,
        errorRate: 0,
        misconceptionCategory: q.commonMisconception || "Lý thuyết & Bài tập trắc nghiệm",
      };
      statsMap.set(key, item);
    }

    item.totalAttempts += 1;
    if (isWrong) {
      item.wrongCount += 1;
    }
  }
}

/**
 * Thống kê các câu hỏi / mệnh đề Đúng-Sai mà học sinh trong lớp làm sai nhiều nhất
 */
export async function computeClassroomMisconceptions(
  classroomId: string
): Promise<ClassroomMisconceptionStat[]> {
  const classroom = await prisma.classroom.findUnique({
    where: { id: classroomId },
    select: {
      id: true,
      teacherId: true,
      members: {
        where: { status: "APPROVED" },
        select: { studentId: true, joinedAt: true },
      },
      assignments: {
        select: {
          id: true,
          examId: true,
          exam: {
            select: {
              id: true,
              code: true,
              title: true,
              createdById: true,
              questions: {
                select: {
                  orderIndex: true,
                  partNumber: true,
                  stem: true,
                  correctOption: true,
                  statementsJson: true,
                  explanation: true,
                  commonMisconception: true,
                },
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

  const memberJoinedAtMap = new Map<string, number>();
  for (const m of classroom.members) {
    memberJoinedAtMap.set(m.studentId, m.joinedAt.getTime());
  }
  const assignmentById = new Map(classroom.assignments.map((a) => [a.id, a]));
  const assignmentsByExamId = new Map<string, typeof classroom.assignments>();
  for (const a of classroom.assignments) {
    const list = assignmentsByExamId.get(a.examId);
    if (list) list.push(a);
    else assignmentsByExamId.set(a.examId, [a]);
  }

  const studentIds = classroom.members.map((m) => m.studentId);
  const examIds = Array.from(new Set(classroom.assignments.map((a) => a.examId)));

  const submissions = await prisma.examSubmission.findMany({
    where: {
      userId: { in: studentIds },
      examId: { in: examIds },
    },
    select: {
      id: true,
      userId: true,
      examId: true,
      assignmentId: true,
      answersJson: true,
      submittedAt: true,
    },
    orderBy: { submittedAt: "desc" },
    take: 2000,
  });

  if (submissions.length === 0) {
    return [];
  }

  // P1-1: Ưu tiên bài nộp gắn đúng assignmentId của lớp, fallback legacy (assignmentId === null && submittedAt >= joinedAt)
  const latestSubmissionsMap = new Map<
    string,
    { sub: (typeof submissions)[0]; asg: (typeof classroom.assignments)[0] }
  >();

  // Pass 1: Explicit assignmentId matches within this classroom
  for (const sub of submissions) {
    if (!sub.assignmentId) continue;
    const asg = assignmentById.get(sub.assignmentId);
    if (!asg) continue;
    const compositeKey = `${sub.userId}::${asg.id}`;
    if (!latestSubmissionsMap.has(compositeKey)) {
      latestSubmissionsMap.set(compositeKey, { sub, asg });
    }
  }

  // Pass 2: Legacy fallback (assignmentId === null) when no explicit submission exists for that assignment
  for (const sub of submissions) {
    if (sub.assignmentId !== null) continue;
    const matchingAssignments = assignmentsByExamId.get(sub.examId) || [];
    for (const asg of matchingAssignments) {
      const compositeKey = `${sub.userId}::${asg.id}`;
      if (latestSubmissionsMap.has(compositeKey)) continue;

      const isTeacherOwnedExam = asg.exam.createdById === classroom.teacherId;
      const joinedAtMs = memberJoinedAtMap.get(sub.userId) ?? Number.MAX_SAFE_INTEGER;
      if (!isTeacherOwnedExam && sub.submittedAt.getTime() < joinedAtMs) {
        continue;
      }

      latestSubmissionsMap.set(compositeKey, { sub, asg });
    }
  }

  const statsMap = new Map<string, ClassroomMisconceptionStat>();
  for (const { sub, asg } of latestSubmissionsMap.values()) {
    const parsedAnswers = parseJsonSafe<ParsedAnswersPayload>(sub.answersJson, {});
    accumulatePart2Misconceptions(asg.exam, asg.exam.questions, parsedAnswers.part2 || {}, statsMap);
    accumulatePart1Misconceptions(asg.exam, asg.exam.questions, parsedAnswers.part1 || {}, statsMap);
  }

  const results = Array.from(statsMap.values()).map((st) => ({
    ...st,
    errorRate: st.totalAttempts > 0 ? Math.round((st.wrongCount / st.totalAttempts) * 100) : 0,
  }));

  results.sort((a, b) => b.errorRate - a.errorRate || b.wrongCount - a.wrongCount);
  return results.slice(0, 15);
}
