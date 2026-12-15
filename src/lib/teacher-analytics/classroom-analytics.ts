import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { MisconceptionCategory } from "@/lib/ai-exam-generator";
import { evaluateShortAnswer } from "@/lib/exam-grading";
import {
  classifyMisconception,
  getMisconceptionCategoryMeta,
} from "./misconception-classifier";
import {
  AtRiskStudentItem,
  ClassroomAnalyticsResponse,
  ClassroomOverviewStats,
  MisconceptionCategorySummary,
  StatementHeatmapItem,
  TopicHeatmapItem,
  buildEmptyAnalyticsResponse,
} from "./types";

interface ParsedSubmissionAnswers {
  part1?: Record<string, string>;
  part2?: Record<string, Record<string, boolean | null | undefined>>;
  part3?: Record<string, string | number>;
}

interface StatementStatAcc {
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
  attempts: number;
  wrongs: number;
  misconceptionCategory: MisconceptionCategory;
  misconceptionLabel: string;
  pedagogicalAction: string;
}

interface TopicStatAcc {
  topicId: string;
  topicCode: string;
  topicTitle: string;
  elementSymbol: string;
  grade: number;
  colorAccent: string;
  attempts: number;
  wrongs: number;
  rights: number;
  misconceptionCounts: Record<MisconceptionCategory, number>;
}

interface StudentErrorStatAcc {
  misconceptionCounts: Record<MisconceptionCategory, number>;
  topicStats: Map<string, { title: string; attempts: number; wrongs: number }>;
}

interface AnalyticsAccumulators {
  statementMap: Map<string, StatementStatAcc>;
  topicStatsMap: Map<string, TopicStatAcc>;
  categoryCountMap: Record<MisconceptionCategory, number>;
  studentErrorStatsMap: Map<string, StudentErrorStatAcc>;
}

function emptyMisconceptionCounts(): Record<MisconceptionCategory, number> {
  return {
    IUPAC_NOMENCLATURE: 0,
    LAB_PRACTICAL: 0,
    CONSERVATION_FORMULA: 0,
    EFFICIENCY_ROUNDING: 0,
  };
}

function parseAnswersJson(raw: unknown): ParsedSubmissionAnswers {
  try {
    const parsed = typeof raw === "string" ? JSON.parse(raw) : raw;
    if (parsed && typeof parsed === "object") {
      return parsed as ParsedSubmissionAnswers;
    }
    return {};
  } catch {
    return {};
  }
}

interface ResolvedAnalyticsScope {
  whereClause: Prisma.ExamSubmissionWhereInput;
  teacherExamIds: Set<string> | null;
  studentEarliestJoinedAt: Map<string, number> | null;
}

async function resolveSubmissionsScope(filterParams?: {
  teacherId?: string;
  examId?: string;
  grade?: number;
}): Promise<ResolvedAnalyticsScope | null> {
  const whereClause: Prisma.ExamSubmissionWhereInput = {};
  if (filterParams?.examId) {
    whereClause.examId = filterParams.examId;
  }
  if (filterParams?.grade) {
    whereClause.exam = { grade: filterParams.grade };
  }

  if (!filterParams?.teacherId) {
    return { whereClause, teacherExamIds: null, studentEarliestJoinedAt: null };
  }

  const [teacherExams, teacherClassrooms] = await Promise.all([
    prisma.exam.findMany({
      where: { createdById: filterParams.teacherId },
      select: { id: true },
    }),
    prisma.classroom.findMany({
      where: { teacherId: filterParams.teacherId },
      select: {
        id: true,
        members: {
          where: { status: "APPROVED" },
          select: { studentId: true, joinedAt: true },
        },
        assignments: {
          select: { examId: true },
        },
      },
    }),
  ]);

  const studentEarliestJoinedAt = new Map<string, number>();
  for (const c of teacherClassrooms) {
    for (const m of c.members) {
      const joinedMs = m.joinedAt.getTime();
      const prev = studentEarliestJoinedAt.get(m.studentId);
      if (prev === undefined || joinedMs < prev) {
        studentEarliestJoinedAt.set(m.studentId, joinedMs);
      }
    }
  }

  const teacherExamIdSet = new Set(teacherExams.map((e) => e.id));
  const approvedStudentIds = Array.from(studentEarliestJoinedAt.keys());
  const allowedExamIds = Array.from(
    new Set([
      ...teacherExams.map((e) => e.id),
      ...teacherClassrooms.flatMap((c) => c.assignments.map((a) => a.examId)),
    ])
  );

  if (approvedStudentIds.length === 0 || allowedExamIds.length === 0) {
    return null;
  }

  whereClause.userId = { in: approvedStudentIds };
  if (filterParams.examId) {
    if (!allowedExamIds.includes(filterParams.examId)) {
      return null;
    }
  } else {
    whereClause.examId = { in: allowedExamIds };
  }

  return {
    whereClause,
    teacherExamIds: teacherExamIdSet,
    studentEarliestJoinedAt,
  };
}

function computeOverviewStats(
  submissions: Array<{
    userId: string;
    totalScore: number;
    part1Score: number;
    part2Score: number;
    part3Score: number;
  }>
): ClassroomOverviewStats {
  const totalSubmissions = submissions.length;
  const uniqueStudents = new Set(submissions.map((s) => s.userId)).size;
  const totalScores = submissions.map((s) => s.totalScore);
  const averageScore =
    Math.round((totalScores.reduce((a, b) => a + b, 0) / totalSubmissions) * 100) / 100;
  const highestScore = Math.max(...totalScores);
  const lowestScore = Math.min(...totalScores);

  const sortedScores = [...totalScores].sort((a, b) => a - b);
  const mid = sortedScores.length / 2;
  const medianScore =
    sortedScores.length % 2 === 0
      ? Math.round(((sortedScores[mid - 1] + sortedScores[mid]) / 2) * 100) / 100
      : sortedScores[Math.floor(mid)];

  const p1Avg =
    Math.round((submissions.reduce((a, b) => a + b.part1Score, 0) / totalSubmissions) * 100) / 100;
  const p2Avg =
    Math.round((submissions.reduce((a, b) => a + b.part2Score, 0) / totalSubmissions) * 100) / 100;
  const p3Avg =
    Math.round((submissions.reduce((a, b) => a + b.part3Score, 0) / totalSubmissions) * 100) / 100;

  return {
    totalSubmissions,
    uniqueStudents,
    averageScore,
    highestScore,
    lowestScore,
    medianScore,
    partAverageScores: { part1: p1Avg, part2: p2Avg, part3: p3Avg },
    scoreTiers: {
      excellent: submissions.filter((s) => s.totalScore >= 8.0).length,
      good: submissions.filter((s) => s.totalScore >= 6.5 && s.totalScore < 8.0).length,
      average: submissions.filter((s) => s.totalScore >= 5.0 && s.totalScore < 6.5).length,
      atRisk: submissions.filter((s) => s.totalScore < 5.0).length,
    },
  };
}

function recordWrongClassification(
  category: MisconceptionCategory,
  tStat: TopicStatAcc,
  stTopicStat: { title: string; attempts: number; wrongs: number },
  studentErrorStat: StudentErrorStatAcc,
  categoryCountMap: Record<MisconceptionCategory, number>
): void {
  tStat.wrongs += 1;
  stTopicStat.wrongs += 1;
  tStat.misconceptionCounts[category] += 1;
  categoryCountMap[category] += 1;
  studentErrorStat.misconceptionCounts[category] += 1;
}

function getOrCreateTopicStat(
  topicStatsMap: Map<string, TopicStatAcc>,
  topic: {
    id: string;
    code: string;
    title: string;
    elementSymbol: string | null;
    grade: number;
    colorAccent: string | null;
  }
): TopicStatAcc {
  let existing = topicStatsMap.get(topic.id);
  if (!existing) {
    existing = {
      topicId: topic.id,
      topicCode: topic.code,
      topicTitle: topic.title,
      elementSymbol: topic.elementSymbol || "Ch",
      grade: topic.grade,
      colorAccent: topic.colorAccent || "#00F5D4",
      attempts: 0,
      wrongs: 0,
      rights: 0,
      misconceptionCounts: emptyMisconceptionCounts(),
    };
    topicStatsMap.set(topic.id, existing);
  }
  return existing;
}

function accumulatePart2Statements(
  exam: { id: string; code: string; title: string },
  q: {
    id: string;
    orderIndex: number;
    stem: string;
    explanation: string;
    conservationMethod: string | null;
    statementsJson: string | null;
  },
  topicTitle: string,
  answersObj: ParsedSubmissionAnswers,
  tStat: TopicStatAcc,
  stTopicStat: { title: string; attempts: number; wrongs: number },
  studentErrorStat: StudentErrorStatAcc,
  acc: AnalyticsAccumulators
): void {
  if (!q.statementsJson) return;

  let statements: Array<{
    key: "a" | "b" | "c" | "d";
    text: string;
    isTrue: boolean;
    trapExplanation?: string;
  }> = [];
  try {
    statements = JSON.parse(q.statementsJson);
  } catch {
    statements = [];
  }

  const userAnsForQ =
    answersObj.part2?.[String(q.orderIndex)] || answersObj.part2?.[q.id] || {};

  for (const st of statements) {
    const stmtId = `${q.id}-${st.key}`;
    const isUserProvided = typeof userAnsForQ[st.key] === "boolean";
    const isCorrect = isUserProvided && Boolean(userAnsForQ[st.key]) === Boolean(st.isTrue);

    const classification = classifyMisconception(
      st.text,
      st.trapExplanation,
      q.stem,
      q.conservationMethod || ""
    );

    let stmtStat = acc.statementMap.get(stmtId);
    if (!stmtStat) {
      stmtStat = {
        examId: exam.id,
        examCode: exam.code,
        examTitle: exam.title,
        questionId: q.id,
        questionNumber: q.orderIndex,
        topicTitle,
        statementKey: st.key,
        statementText: st.text,
        isTrue: st.isTrue,
        trapExplanation: st.trapExplanation || q.explanation,
        attempts: 0,
        wrongs: 0,
        misconceptionCategory: classification.category,
        misconceptionLabel: classification.label,
        pedagogicalAction: classification.action,
      };
      acc.statementMap.set(stmtId, stmtStat);
    }

    stmtStat.attempts += 1;
    tStat.attempts += 1;
    stTopicStat.attempts += 1;

    if (!isCorrect) {
      stmtStat.wrongs += 1;
      recordWrongClassification(
        classification.category,
        tStat,
        stTopicStat,
        studentErrorStat,
        acc.categoryCountMap
      );
    } else {
      tStat.rights += 1;
    }
  }
}

function buildStatementHeatmap(statementMap: Map<string, StatementStatAcc>): StatementHeatmapItem[] {
  const items: StatementHeatmapItem[] = Array.from(statementMap.values()).map((s) => {
    const errorRate = s.attempts > 0 ? Math.round((s.wrongs / s.attempts) * 1000) / 10 : 0;
    const severity: "HIGH" | "MEDIUM" | "LOW" =
      errorRate >= 60 ? "HIGH" : errorRate >= 35 ? "MEDIUM" : "LOW";

    return {
      examId: s.examId,
      examCode: s.examCode,
      examTitle: s.examTitle,
      questionId: s.questionId,
      questionNumber: s.questionNumber,
      topicTitle: s.topicTitle,
      statementKey: s.statementKey,
      statementText: s.statementText,
      isTrue: s.isTrue,
      trapExplanation: s.trapExplanation,
      totalAttempts: s.attempts,
      wrongCount: s.wrongs,
      correctCount: s.attempts - s.wrongs,
      errorRate,
      misconceptionCategory: s.misconceptionCategory,
      misconceptionCategoryLabel: s.misconceptionLabel,
      severity,
      pedagogicalAction: s.pedagogicalAction,
    };
  });

  items.sort((a, b) => b.errorRate - a.errorRate);
  return items;
}

function buildTopicHeatmap(topicStatsMap: Map<string, TopicStatAcc>): TopicHeatmapItem[] {
  const items: TopicHeatmapItem[] = Array.from(topicStatsMap.values()).map((t) => {
    const errorRate = t.attempts > 0 ? Math.round((t.wrongs / t.attempts) * 1000) / 10 : 0;
    const correctRate = Math.round((100 - errorRate) * 10) / 10;
    const riskLevel: "CRITICAL" | "WARNING" | "SAFE" =
      errorRate >= 50 ? "CRITICAL" : errorRate >= 30 ? "WARNING" : "SAFE";

    let maxCategory: MisconceptionCategory = "LAB_PRACTICAL";
    let maxCount = -1;
    for (const [cat, cnt] of Object.entries(t.misconceptionCounts)) {
      if (cnt > maxCount) {
        maxCount = cnt;
        maxCategory = cat as MisconceptionCategory;
      }
    }

    const catInfo = getMisconceptionCategoryMeta(maxCategory);
    return {
      topicId: t.topicId,
      topicCode: t.topicCode,
      topicTitle: t.topicTitle,
      elementSymbol: t.elementSymbol,
      grade: t.grade,
      colorAccent: t.colorAccent,
      totalAttempts: t.attempts,
      correctAttempts: t.rights,
      wrongAttempts: t.wrongs,
      errorRate,
      correctRate,
      riskLevel,
      dominantMisconception: maxCategory,
      dominantMisconceptionLabel: catInfo.label,
      pedagogicalSuggestion: catInfo.classroomAction,
    };
  });

  items.sort((a, b) => b.errorRate - a.errorRate);
  return items;
}

function buildMisconceptionDistribution(
  categoryCountMap: Record<MisconceptionCategory, number>
): MisconceptionCategorySummary[] {
  const totalMisconceptions =
    Object.values(categoryCountMap).reduce((a, b) => a + b, 0) || 1;
  const categories: MisconceptionCategory[] = [
    "LAB_PRACTICAL",
    "CONSERVATION_FORMULA",
    "IUPAC_NOMENCLATURE",
    "EFFICIENCY_ROUNDING",
  ];

  return categories
    .map((category) => ({
      category,
      ...getMisconceptionCategoryMeta(category),
      count: categoryCountMap[category],
      percentage: Math.round((categoryCountMap[category] / totalMisconceptions) * 1000) / 10,
    }))
    .sort((a, b) => b.count - a.count);
}

interface AnalyticsSubmissionItem {
  userId: string;
  examId: string;
  totalScore: number;
  part1Score: number;
  part2Score: number;
  part3Score: number;
  answersJson: string;
  submittedAt: Date;
  user: { id: string; fullName: string; email: string; grade: number };
  exam: {
    id: string;
    code: string;
    title: string;
    grade: number;
    questions: Array<{
      id: string;
      orderIndex: number;
      partNumber: number;
      stem: string;
      correctOption: string | null;
      statementsJson: string | null;
      shortAnswerValue: number | null;
      shortAnswerTolerance: number | null;
      explanation: string;
      conservationMethod: string | null;
      commonMisconception: string | null;
      topicId: string | null;
      topic: {
        id: string;
        code: string;
        title: string;
        elementSymbol: string | null;
        grade: number;
        colorAccent: string | null;
      } | null;
    }>;
  };
}

function accumulatePart1Question(
  q: AnalyticsSubmissionItem["exam"]["questions"][number],
  answersObj: ParsedSubmissionAnswers,
  tStat: TopicStatAcc,
  stTopicStat: { title: string; attempts: number; wrongs: number },
  studentErrorStat: StudentErrorStatAcc,
  acc: AnalyticsAccumulators
): void {
  const userChoice = answersObj.part1?.[String(q.orderIndex)] || answersObj.part1?.[q.id];
  const isCorrect = Boolean(
    userChoice && q.correctOption && String(userChoice).toUpperCase() === q.correctOption.toUpperCase()
  );
  tStat.attempts += 1;
  stTopicStat.attempts += 1;
  if (isCorrect) {
    tStat.rights += 1;
  } else {
    const c = classifyMisconception(
      q.stem,
      q.explanation,
      q.commonMisconception || "",
      q.conservationMethod || ""
    );
    recordWrongClassification(c.category, tStat, stTopicStat, studentErrorStat, acc.categoryCountMap);
  }
}

function accumulatePart3Question(
  q: AnalyticsSubmissionItem["exam"]["questions"][number],
  answersObj: ParsedSubmissionAnswers,
  tStat: TopicStatAcc,
  stTopicStat: { title: string; attempts: number; wrongs: number },
  studentErrorStat: StudentErrorStatAcc,
  acc: AnalyticsAccumulators
): void {
  const userAns = answersObj.part3?.[String(q.orderIndex)] ?? answersObj.part3?.[q.id];
  const expectedValue = q.shortAnswerValue ?? null;
  const isCorrect =
    expectedValue !== null && Number.isFinite(expectedValue)
      ? evaluateShortAnswer(userAns, expectedValue, q.shortAnswerTolerance ?? 0.05).isCorrect
      : false;
  tStat.attempts += 1;
  stTopicStat.attempts += 1;
  if (isCorrect) {
    tStat.rights += 1;
  } else {
    const c = classifyMisconception(
      q.stem,
      q.explanation,
      q.commonMisconception || "",
      q.conservationMethod || "Bảo toàn khối lượng và mol electron"
    );
    recordWrongClassification(c.category, tStat, stTopicStat, studentErrorStat, acc.categoryCountMap);
  }
}

function accumulateSubmissionQuestions(
  sub: AnalyticsSubmissionItem,
  acc: AnalyticsAccumulators
): void {
  const answersObj = parseAnswersJson(sub.answersJson);
  let studentErrorStat = acc.studentErrorStatsMap.get(sub.userId);
  if (!studentErrorStat) {
    studentErrorStat = {
      misconceptionCounts: emptyMisconceptionCounts(),
      topicStats: new Map(),
    };
    acc.studentErrorStatsMap.set(sub.userId, studentErrorStat);
  }

  for (const q of sub.exam.questions) {
    const topic = q.topic || {
      id: `topic-${q.topicId || "general"}`,
      code: "CHEM-GEN",
      title: "Tổng hợp Kiến thức Hóa học",
      elementSymbol: "Cv",
      grade: sub.exam.grade,
      colorAccent: "#00F5D4",
    };

    const tStat = getOrCreateTopicStat(acc.topicStatsMap, topic);
    let stTopicStat = studentErrorStat.topicStats.get(topic.id);
    if (!stTopicStat) {
      stTopicStat = { title: topic.title, attempts: 0, wrongs: 0 };
      studentErrorStat.topicStats.set(topic.id, stTopicStat);
    }

    if (q.partNumber === 2 && q.statementsJson) {
      accumulatePart2Statements(
        sub.exam,
        q,
        topic.title,
        answersObj,
        tStat,
        stTopicStat,
        studentErrorStat,
        acc
      );
    } else if (q.partNumber === 1) {
      accumulatePart1Question(q, answersObj, tStat, stTopicStat, studentErrorStat, acc);
    } else if (q.partNumber === 3) {
      accumulatePart3Question(q, answersObj, tStat, stTopicStat, studentErrorStat, acc);
    }
  }
}

function buildAtRiskStudents(
  submissions: AnalyticsSubmissionItem[],
  acc: AnalyticsAccumulators,
  topicHeatmap: TopicHeatmapItem[],
  misconceptionDistribution: MisconceptionCategorySummary[]
): AtRiskStudentItem[] {
  const studentSubmissionsMap = new Map<string, AnalyticsSubmissionItem[]>();
  for (const s of submissions) {
    const list = studentSubmissionsMap.get(s.userId) ?? [];
    list.push(s);
    studentSubmissionsMap.set(s.userId, list);
  }

  const atRiskStudents: AtRiskStudentItem[] = [];
  for (const [userId, subs] of studentSubmissionsMap.entries()) {
    const latestSub = subs[0];
    const avgScore = subs.reduce((a, b) => a + b.totalScore, 0) / subs.length;
    if (avgScore >= 6.5) continue;

    const ownStats = acc.studentErrorStatsMap.get(userId);
    const topOwnEntry = ownStats
      ? (Object.entries(ownStats.misconceptionCounts) as Array<[MisconceptionCategory, number]>)
          .sort((a, b) => b[1] - a[1])
          .find(([, cnt]) => cnt > 0)
      : undefined;
    const topOwnMeta = topOwnEntry ? getMisconceptionCategoryMeta(topOwnEntry[0]) : null;

    const ownWeakTopics = ownStats
      ? Array.from(ownStats.topicStats.values())
          .filter((t) => t.wrongs > 0)
          .sort(
            (a, b) =>
              b.wrongs / Math.max(1, b.attempts) - a.wrongs / Math.max(1, a.attempts) ||
              b.wrongs - a.wrongs
          )
          .slice(0, 2)
          .map((t) => t.title)
      : [];

    atRiskStudents.push({
      userId,
      fullName: latestSub.user.fullName,
      email: latestSub.user.email,
      grade: latestSub.user.grade,
      latestScore: latestSub.totalScore,
      weakestTopics:
        ownWeakTopics.length > 0
          ? ownWeakTopics
          : topicHeatmap.slice(0, 2).map((t) => t.topicTitle),
      primaryMisconception:
        topOwnMeta?.label ||
        misconceptionDistribution[0]?.label ||
        "Sai bản chất thí nghiệm & Hiện tượng",
      recommendedReview: topOwnMeta
        ? `${topOwnMeta.classroomAction} Luyện thêm với Socratic AI (/student/ai-tutor).`
        : "Gợi ý làm lại bài luyện tập Socratic AI (/student/ai-tutor) và xem lại bẫy Đúng/Sai.",
    });
  }

  atRiskStudents.sort((a, b) => a.latestScore - b.latestScore);
  return atRiskStudents;
}

export async function generateClassroomAnalytics(filterParams?: {
  teacherId?: string;
  examId?: string;
  grade?: number;
}): Promise<ClassroomAnalyticsResponse> {
  const scope = await resolveSubmissionsScope(filterParams);
  if (!scope) {
    return buildEmptyAnalyticsResponse(filterParams);
  }

  const rawSubmissions = await prisma.examSubmission.findMany({
    where: scope.whereClause,
    select: {
      userId: true,
      examId: true,
      totalScore: true,
      part1Score: true,
      part2Score: true,
      part3Score: true,
      answersJson: true,
      submittedAt: true,
      user: { select: { id: true, fullName: true, email: true, grade: true } },
      exam: {
        select: {
          id: true,
          code: true,
          title: true,
          grade: true,
          questions: {
            select: {
              id: true,
              orderIndex: true,
              partNumber: true,
              stem: true,
              correctOption: true,
              statementsJson: true,
              shortAnswerValue: true,
              shortAnswerTolerance: true,
              explanation: true,
              conservationMethod: true,
              commonMisconception: true,
              topicId: true,
              topic: {
                select: {
                  id: true,
                  code: true,
                  title: true,
                  elementSymbol: true,
                  grade: true,
                  colorAccent: true,
                },
              },
            },
            orderBy: [{ partNumber: "asc" }, { orderIndex: "asc" }],
          },
        },
      },
    },
    orderBy: { submittedAt: "desc" },
    take: 1000,
  });

  // P0-3: Cô lập lịch sử nộp bài trước thời điểm học sinh gia nhập lớp (trừ đề do chính GV sở hữu)
  const submissions =
    scope.studentEarliestJoinedAt && scope.teacherExamIds
      ? rawSubmissions.filter((sub) => {
          if (scope.teacherExamIds?.has(sub.examId)) return true;
          const joinedAtMs = scope.studentEarliestJoinedAt?.get(sub.userId);
          return joinedAtMs !== undefined && sub.submittedAt.getTime() >= joinedAtMs;
        })
      : rawSubmissions;

  if (submissions.length === 0) {
    return buildEmptyAnalyticsResponse(filterParams);
  }

  const acc: AnalyticsAccumulators = {
    statementMap: new Map(),
    topicStatsMap: new Map(),
    categoryCountMap: emptyMisconceptionCounts(),
    studentErrorStatsMap: new Map(),
  };

  for (const sub of submissions) {
    accumulateSubmissionQuestions(sub, acc);
  }

  const statementHeatmap = buildStatementHeatmap(acc.statementMap);
  const topicHeatmap = buildTopicHeatmap(acc.topicStatsMap);
  const misconceptionDistribution = buildMisconceptionDistribution(acc.categoryCountMap);
  const atRiskStudents = buildAtRiskStudents(
    submissions,
    acc,
    topicHeatmap,
    misconceptionDistribution
  );

  return {
    ok: true,
    generatedAt: new Date().toISOString(),
    filters: filterParams || {},
    overview: computeOverviewStats(submissions),
    topicHeatmap,
    statementHeatmap,
    topTraps: statementHeatmap.slice(0, 8),
    misconceptionDistribution,
    atRiskStudents,
  };
}
