import { prisma } from "@/lib/prisma";
import { generateClassroomAnalytics } from "@/lib/teacher-analytics";
import { AiToolActor, toOptionalInt } from "./types";

export async function handleGetTeacherClassrooms(
  actor: AiToolActor
): Promise<Record<string, unknown>> {
  const classrooms = await prisma.classroom.findMany({
    where: actor.role === "ADMIN" ? {} : { teacherId: actor.id },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      classCode: true,
      grade: true,
      textbookSeries: true,
      isActive: true,
      members: {
        select: { status: true },
      },
      assignments: {
        orderBy: { createdAt: "desc" },
        take: 3,
        select: {
          id: true,
          title: true,
          examId: true,
          dueDate: true,
          showAnswerAfterSubmit: true,
        },
      },
    },
  });

  return {
    count: classrooms.length,
    classrooms: classrooms.map((c) => {
      const approvedCount = c.members.filter((m) => m.status === "APPROVED").length;
      const pendingCount = c.members.filter((m) => m.status === "PENDING").length;

      return {
        id: c.id,
        name: c.name,
        classCode: c.classCode,
        grade: c.grade,
        textbookSeries: c.textbookSeries,
        isActive: c.isActive,
        url: `/teacher/classrooms/${c.id}`,
        approvedMembers: approvedCount,
        pendingMembers: pendingCount,
        recentAssignments: c.assignments.map((a) => ({
          id: a.id,
          title: a.title,
          examId: a.examId,
          dueDate: a.dueDate.toISOString(),
          showAnswerAfterSubmit: a.showAnswerAfterSubmit,
        })),
      };
    }),
  };
}

export async function handleGetClassroomAnalyticsSummary(
  args: Record<string, unknown>,
  actor: AiToolActor
): Promise<Record<string, unknown>> {
  const examId =
    typeof args.examId === "string" && args.examId.trim() !== ""
      ? args.examId.trim()
      : undefined;
  const grade = toOptionalInt(args.grade);

  const analytics = await generateClassroomAnalytics({
    teacherId: actor.role === "TEACHER" ? actor.id : undefined,
    examId,
    grade,
  });

  return {
    overview: analytics.overview,
    topTopicHeatmap: analytics.topicHeatmap.slice(0, 5).map((t) => ({
      topicTitle: t.topicTitle,
      grade: t.grade,
      errorRate: t.errorRate,
      riskLevel: t.riskLevel,
      dominantMisconceptionLabel: t.dominantMisconceptionLabel,
    })),
    topTraps: analytics.topTraps.slice(0, 5).map((trap) => ({
      examCode: trap.examCode,
      questionNumber: trap.questionNumber,
      statementKey: trap.statementKey,
      errorRate: trap.errorRate,
      severity: trap.severity,
      misconceptionCategoryLabel: trap.misconceptionCategoryLabel,
      trapExplanation: trap.trapExplanation,
    })),
    atRiskStudents: analytics.atRiskStudents.slice(0, 5).map((st) => ({
      fullName: st.fullName,
      grade: st.grade,
      latestScore: st.latestScore,
      weakestTopics: st.weakestTopics,
      primaryMisconception: st.primaryMisconception,
    })),
  };
}

export async function handleGetClassroomStudentPerformance(
  args: Record<string, unknown>,
  actor: AiToolActor
): Promise<Record<string, unknown>> {
  const classroomId =
    typeof args.classroomId === "string" ? args.classroomId.trim() : "";
  const studentQuery =
    typeof args.studentQuery === "string"
      ? args.studentQuery.trim().toLowerCase()
      : "";

  if (!classroomId) {
    return { error: "MISSING_CLASSROOM_ID" };
  }

  const classroom = await prisma.classroom.findUnique({
    where: { id: classroomId },
    select: {
      id: true,
      name: true,
      teacherId: true,
      assignments: {
        select: { examId: true, title: true },
      },
      members: {
        where: { status: "APPROVED" },
        select: {
          student: {
            select: {
              id: true,
              fullName: true,
              email: true,
              grade: true,
            },
          },
        },
      },
    },
  });

  if (!classroom) {
    return { error: "CLASSROOM_NOT_FOUND" };
  }

  // ANTI-IDOR BẮT BUỘC
  if (actor.role !== "ADMIN" && classroom.teacherId !== actor.id) {
    return { error: "FORBIDDEN_CLASSROOM_ACCESS" };
  }

  const assignedExamIds = Array.from(
    new Set(classroom.assignments.map((a) => a.examId))
  );

  let members = classroom.members.map((m) => m.student);
  if (studentQuery) {
    members = members.filter(
      (st) =>
        st.fullName.toLowerCase().includes(studentQuery) ||
        st.email.toLowerCase().includes(studentQuery)
    );
  }

  const studentIds = members.map((m) => m.id);
  const submissions =
    assignedExamIds.length > 0 && studentIds.length > 0
      ? await prisma.examSubmission.findMany({
          where: {
            examId: { in: assignedExamIds },
            userId: { in: studentIds },
          },
          orderBy: { submittedAt: "desc" },
          select: {
            userId: true,
            examId: true,
            totalScore: true,
            submittedAt: true,
          },
        })
      : [];

  const examTitleById = new Map(
    classroom.assignments.map((a) => [a.examId, a.title])
  );

  return {
    classroomId: classroom.id,
    classroomName: classroom.name,
    assignedExamsCount: assignedExamIds.length,
    studentsCount: members.length,
    students: members.slice(0, 30).map((st) => {
      const stSubs = submissions.filter((s) => s.userId === st.id);
      const avg =
        stSubs.length > 0
          ? Number(
              (
                stSubs.reduce((sum, s) => sum + s.totalScore, 0) /
                stSubs.length
              ).toFixed(2)
            )
          : null;

      return {
        studentId: st.id,
        fullName: st.fullName,
        email: st.email,
        grade: st.grade,
        submissionsCount: stSubs.length,
        averageScore: avg,
        recentSubmissions: stSubs.slice(0, 5).map((s) => ({
          examId: s.examId,
          assignmentTitle: examTitleById.get(s.examId) ?? s.examId,
          totalScore: s.totalScore,
          submittedAt: s.submittedAt.toISOString(),
        })),
      };
    }),
  };
}

export async function handleGetCurriculumTopicsAndLessons(
  args: Record<string, unknown>
): Promise<Record<string, unknown>> {
  const grade = toOptionalInt(args.grade);
  const query = typeof args.query === "string" ? args.query.trim() : "";

  const where: Record<string, unknown> = {};
  if (grade && [10, 11, 12].includes(grade)) {
    where.grade = grade;
  }
  if (query) {
    where.OR = [
      { title: { contains: query, mode: "insensitive" } },
      { description: { contains: query, mode: "insensitive" } },
      {
        lessons: {
          some: {
            OR: [
              { title: { contains: query, mode: "insensitive" } },
              { summary: { contains: query, mode: "insensitive" } },
            ],
          },
        },
      },
    ];
  }

  const topics = await prisma.topic.findMany({
    where,
    take: 10,
    orderBy: [{ grade: "asc" }, { orderIndex: "asc" }],
    select: {
      code: true,
      title: true,
      grade: true,
      elementSymbol: true,
      lessons: {
        orderBy: { orderIndex: "asc" },
        take: 8,
        select: {
          title: true,
          slug: true,
          summary: true,
        },
      },
    },
  });

  return {
    count: topics.length,
    topics: topics.map((t) => ({
      code: t.code,
      title: t.title,
      grade: t.grade,
      elementSymbol: t.elementSymbol,
      lessons: t.lessons.map((l) => ({
        title: l.title,
        slug: l.slug,
        summary: l.summary,
        url: `/student/learn/${l.slug}`,
      })),
    })),
  };
}
