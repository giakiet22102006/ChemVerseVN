import { prisma } from "@/lib/prisma";
import {
  AiActionChip,
  AiToolActor,
  VALID_ACTION_TYPES,
  safeParseJson,
  sanitizeInternalHref,
  toOptionalInt,
} from "./types";

export async function handleGetStudentLearningProfile(
  actor: AiToolActor
): Promise<Record<string, unknown>> {
  const [user, submissions] = await Promise.all([
    prisma.user.findUnique({
      where: { id: actor.id },
      select: {
        fullName: true,
        grade: true,
        textbookSeries: true,
      },
    }),
    prisma.examSubmission.findMany({
      where: { userId: actor.id },
      orderBy: { submittedAt: "desc" },
      take: 5,
      select: {
        id: true,
        examId: true,
        totalScore: true,
        part1Score: true,
        part2Score: true,
        part3Score: true,
        misconceptionAnalysis: true,
        submittedAt: true,
        exam: {
          select: { code: true, title: true, grade: true },
        },
      },
    }),
  ]);

  const avgScore =
    submissions.length > 0
      ? Number(
          (
            submissions.reduce((sum, s) => sum + s.totalScore, 0) /
            submissions.length
          ).toFixed(2)
        )
      : null;

  const recentExams = submissions.map((s) => {
    const parsed = safeParseJson(s.misconceptionAnalysis) as Record<
      string,
      unknown
    > | null;
    return {
      examId: s.examId,
      examCode: s.exam.code,
      examTitle: s.exam.title,
      grade: s.exam.grade,
      totalScore: s.totalScore,
      partScores: {
        part1: s.part1Score,
        part2: s.part2Score,
        part3: s.part3Score,
      },
      submittedAt: s.submittedAt.toISOString(),
      radarScores: parsed?.radarScores ?? null,
      trapsDetected: parsed?.trapsDetected ?? null,
      weakTopics: parsed?.weakTopics ?? null,
    };
  });

  return {
    profile: {
      fullName: user?.fullName ?? actor.fullName ?? "Học sinh",
      grade: user?.grade ?? actor.grade ?? 12,
      textbookSeries: user?.textbookSeries ?? actor.textbookSeries ?? "KNTT",
    },
    stats: {
      recentSubmissionCount: submissions.length,
      averageScore: avgScore,
    },
    recentExams,
  };
}

export async function handleSearchCurriculumLessons(
  args: Record<string, unknown>
): Promise<Record<string, unknown>> {
  const query = typeof args.query === "string" ? args.query.trim() : "";
  const grade = toOptionalInt(args.grade);

  const where: Record<string, unknown> = {};
  if (grade && [10, 11, 12].includes(grade)) {
    where.topic = { grade };
  }
  if (query) {
    where.OR = [
      { title: { contains: query, mode: "insensitive" } },
      { summary: { contains: query, mode: "insensitive" } },
      { topic: { title: { contains: query, mode: "insensitive" } } },
    ];
  }

  const lessons = await prisma.lesson.findMany({
    where,
    take: 5,
    orderBy: [{ topic: { grade: "asc" } }, { orderIndex: "asc" }],
    select: {
      title: true,
      slug: true,
      summary: true,
      durationMinutes: true,
      topic: {
        select: {
          title: true,
          grade: true,
          elementSymbol: true,
        },
      },
    },
  });

  return {
    count: lessons.length,
    lessons: lessons.map((l) => ({
      title: l.title,
      slug: l.slug,
      summary: l.summary,
      durationMinutes: l.durationMinutes,
      topicTitle: l.topic.title,
      grade: l.topic.grade,
      elementSymbol: l.topic.elementSymbol,
      url: `/student/learn/${l.slug}`,
    })),
  };
}

export async function handleGetLessonDetails(
  args: Record<string, unknown>
): Promise<Record<string, unknown>> {
  const slug = typeof args.slug === "string" ? args.slug.trim() : "";
  if (!slug) {
    return { error: "MISSING_SLUG" };
  }

  const lesson = await prisma.lesson.findUnique({
    where: { slug },
    select: {
      title: true,
      slug: true,
      summary: true,
      keyEquationsJson: true,
      conservationTipsJson: true,
      topic: {
        select: {
          title: true,
          grade: true,
        },
      },
    },
  });

  if (!lesson) {
    return { error: "LESSON_NOT_FOUND" };
  }

  return {
    title: lesson.title,
    slug: lesson.slug,
    url: `/student/learn/${lesson.slug}`,
    summary: lesson.summary,
    keyEquations: safeParseJson(lesson.keyEquationsJson) ?? lesson.keyEquationsJson,
    conservationTips:
      safeParseJson(lesson.conservationTipsJson) ?? lesson.conservationTipsJson,
    topic: {
      title: lesson.topic.title,
      grade: lesson.topic.grade,
    },
  };
}

export async function handleGetReviewedExamQuestion(
  args: Record<string, unknown>,
  actor: AiToolActor
): Promise<Record<string, unknown>> {
  const examIdOrCode =
    typeof args.examIdOrCode === "string" ? args.examIdOrCode.trim() : "";
  const questionNumber = toOptionalInt(args.questionNumber);

  if (!examIdOrCode || !questionNumber || questionNumber < 1) {
    return { error: "INVALID_EXAM_OR_QUESTION_NUMBER" };
  }

  const exam = await prisma.exam.findFirst({
    where: {
      OR: [{ id: examIdOrCode }, { code: examIdOrCode }],
    },
    select: { id: true, code: true, title: true, isPublished: true, createdById: true },
  });

  if (!exam) {
    return { error: "EXAM_NOT_FOUND" };
  }

  // BẢO MẬT CHỐNG IDOR ĐỀ NHÁP: Giáo viên chỉ được xem đáp án đề đã xuất bản hoặc do chính mình tạo
  if (actor.role === "TEACHER" && !exam.isPublished && exam.createdById !== actor.id) {
    return {
      blocked: true,
      reason: "Bạn không có quyền truy cập đề thi nháp của giáo viên khác.",
    };
  }

  // BẢO MẬT ANTI-CHEAT TUYỆT ĐỐI: Phải có ExamSubmission của chính actor.id
  if (actor.role === "STUDENT") {
    if (!exam.isPublished) {
      const assigned = await prisma.classroomAssignment.findFirst({
        where: {
          examId: exam.id,
          classroom: {
            members: {
              some: { studentId: actor.id, status: "APPROVED" },
            },
          },
        },
        select: { id: true },
      });
      if (!assigned) {
        return {
          blocked: true,
          reason: "Đề thi chưa được xuất bản hoặc chưa được giao cho lớp của bạn.",
        };
      }
    }

    const submission = await prisma.examSubmission.findFirst({
      where: {
        examId: exam.id,
        userId: actor.id,
      },
      select: { id: true },
    });

    if (!submission) {
      return {
        blocked: true,
        reason:
          "Bài thi chưa được nộp. Hệ thống khóa đáp án để đảm bảo công bằng.",
      };
    }

    // Kiểm tra cấu hình ClassroomAssignment ẩn đáp án sau khi nộp
    const hiddenAssignment = await prisma.classroomAssignment.findFirst({
      where: {
        examId: exam.id,
        showAnswerAfterSubmit: false,
        classroom: {
          members: {
            some: {
              studentId: actor.id,
              status: "APPROVED",
            },
          },
        },
      },
      select: { id: true },
    });

    if (hiddenAssignment) {
      return {
        blocked: true,
        reason:
          "Giáo viên đã cấu hình ẩn đáp án sau khi nộp cho bài tập này.",
      };
    }
  }

  const question = await prisma.question.findFirst({
    where: {
      examId: exam.id,
      orderIndex: questionNumber,
    },
    select: {
      orderIndex: true,
      partNumber: true,
      type: true,
      stem: true,
      optionsJson: true,
      correctOption: true,
      shortAnswerValue: true,
      shortAnswerUnit: true,
      statementsJson: true,
      explanation: true,
      conservationMethod: true,
    },
  });

  if (!question) {
    return { error: "QUESTION_NOT_FOUND" };
  }

  return {
    blocked: false,
    examCode: exam.code,
    examTitle: exam.title,
    questionNumber: question.orderIndex,
    partNumber: question.partNumber,
    type: question.type,
    stem: question.stem,
    options: safeParseJson(question.optionsJson),
    correctOption: question.correctOption,
    shortAnswerValue: question.shortAnswerValue,
    shortAnswerUnit: question.shortAnswerUnit,
    statements: safeParseJson(question.statementsJson),
    explanation: question.explanation,
    conservationMethod: question.conservationMethod,
  };
}

export function handleRecommendAppActions(
  args: Record<string, unknown>,
  actor: AiToolActor,
  collectedActions: AiActionChip[]
): Record<string, unknown> {
  const rawActions = Array.isArray(args.actions) ? args.actions : [];
  const added: AiActionChip[] = [];

  for (const item of rawActions) {
    if (collectedActions.length >= 4) break;
    if (!item || typeof item !== "object") continue;
    const record = item as Record<string, unknown>;
    const label =
      typeof record.label === "string" ? record.label.trim().slice(0, 80) : "";
    const rawHref = typeof record.href === "string" ? record.href : "";
    const safeHref = sanitizeInternalHref(rawHref, actor.role);

    if (!label || !safeHref) continue;
    if (collectedActions.some((existing) => existing.href === safeHref)) continue;

    const rawType = typeof record.type === "string" ? record.type : undefined;
    const type =
      rawType && VALID_ACTION_TYPES.has(rawType as NonNullable<AiActionChip["type"]>)
        ? (rawType as AiActionChip["type"])
        : undefined;

    const chip: AiActionChip = type
      ? { label, href: safeHref, type }
      : { label, href: safeHref };
    collectedActions.push(chip);
    added.push(chip);
  }

  return {
    acceptedCount: added.length,
    actions: added,
  };
}
