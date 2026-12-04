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
  const latestSubmissionsMap = new Map<string, (typeof submissions)[0]>();
  for (const sub of submissions) {
    const compositeKey = `${sub.userId}::${sub.examId}`;
    if (!latestSubmissionsMap.has(compositeKey)) {
      latestSubmissionsMap.set(compositeKey, sub);
    }
  }

  const statsMap = new Map<string, ClassroomMisconceptionStat>();
  for (const sub of latestSubmissionsMap.values()) {
    const asg = classroom.assignments.find((a) => a.examId === sub.examId);
    if (!asg) continue;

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
