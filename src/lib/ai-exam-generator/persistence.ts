import { QuestionType, TextbookSeries } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { logStructuredEvent } from "@/lib/observability";
import { createExamWithUniqueCode } from "@/lib/exam-code";
import { GeneratedQuestion } from "./types";

export async function fetchDbTopicGroundingContext(
  grade: number,
  topic: string
): Promise<string> {
  try {
    const normalizedTopic = topic.trim();
    if (!normalizedTopic) return "";

    const dbTopic = await prisma.topic.findFirst({
      where: {
        grade,
        title: { contains: normalizedTopic, mode: "insensitive" },
      },
      include: {
        lessons: {
          select: { title: true, summary: true },
          orderBy: { orderIndex: "asc" },
          take: 8,
        },
      },
    });

    if (!dbTopic || dbTopic.lessons.length === 0) return "";

    const lessonLines = dbTopic.lessons
      .map((l, idx) => `  ${idx + 1}. ${l.title}: ${l.summary}`)
      .join("\n");

    return `\nNGỮ CẢNH KIẾN THỨC THỰC TẾ TRONG HỆ THỐNG (Chuyên đề: ${dbTopic.title} — Lớp ${dbTopic.grade}):\n${lessonLines}\nHãy bám sát các bài học và trọng tâm kiến thức trên khi biên soạn câu hỏi.\n`;
  } catch (dbErr) {
    logStructuredEvent("warn", "ai_exam_generator_db_grounding_failed", {
      grade,
      topic,
      error: dbErr instanceof Error ? dbErr.message : String(dbErr),
    });
    return "";
  }
}

export async function saveExamToPrismaDatabase(data: {
  title: string;
  description: string;
  grade: number;
  textbookSeries: TextbookSeries;
  durationMinutes: number;
  totalScore: number;
  isAiGenerated: boolean;
  isPublished?: boolean;
  teacherUserId?: string;
  questions: GeneratedQuestion[];
}): Promise<{ id: string; code: string; createdById?: string }> {
  const firstTopicTitle = (data.questions[0]?.topicTitle || "").trim();
  let matchedTopic = firstTopicTitle
    ? await prisma.topic.findFirst({
        where: {
          grade: data.grade,
          title: { contains: firstTopicTitle, mode: "insensitive" },
        },
      })
    : null;

  if (!matchedTopic && firstTopicTitle) {
    matchedTopic = await prisma.topic.findFirst({
      where: {
        title: { contains: firstTopicTitle, mode: "insensitive" },
      },
    });
  }

  if (!matchedTopic) {
    matchedTopic = await prisma.topic.findFirst({
      where: { grade: data.grade },
      orderBy: { orderIndex: "asc" },
    });
  }

  const createdExam = await createExamWithUniqueCode("AI-THPT2025", (code) =>
    prisma.exam.create({
      data: {
        code,
        title: data.title,
        description: data.description,
        grade: data.grade,
        textbookSeries: data.textbookSeries,
        durationMinutes: data.durationMinutes,
        totalScore: data.totalScore,
        isPublished: data.isPublished ?? false,
        isAiGenerated: data.isAiGenerated,
        createdById: data.teacherUserId || null,
        questions: {
          create: data.questions.map((q) => {
            if (q.partNumber === 1) {
              return {
                type: QuestionType.MULTIPLE_CHOICE,
                partNumber: 1,
                orderIndex: q.orderIndex,
                cognitiveLevel: q.cognitiveLevel,
                stem: q.stem,
                optionsJson: JSON.stringify(q.options),
                correctOption: q.correctOption,
                explanation: q.explanation,
                conservationMethod: q.conservationMethod || null,
                commonMisconception: q.commonMisconception || null,
                topicId: matchedTopic?.id || null,
              };
            }
            if (q.partNumber === 2) {
              return {
                type: QuestionType.TRUE_FALSE_GROUP,
                partNumber: 2,
                orderIndex: q.orderIndex,
                cognitiveLevel: q.cognitiveLevel,
                stem: q.stem,
                statementsJson: JSON.stringify(q.statements),
                explanation: q.explanation,
                conservationMethod: q.conservationMethod || null,
                commonMisconception: q.commonMisconception || null,
                topicId: matchedTopic?.id || null,
              };
            }
            return {
              type: QuestionType.SHORT_ANSWER,
              partNumber: 3,
              orderIndex: q.orderIndex,
              cognitiveLevel: q.cognitiveLevel,
              stem: q.stem,
              shortAnswerValue: q.shortAnswerValue,
              shortAnswerTolerance: q.shortAnswerTolerance || 0.05,
              shortAnswerUnit: q.shortAnswerUnit || "",
              explanation: q.explanation,
              conservationMethod: q.conservationMethod,
              commonMisconception: q.commonMisconception || null,
              topicId: matchedTopic?.id || null,
            };
          }),
        },
      },
    })
  );

  return {
    id: createdExam.id,
    code: createdExam.code,
    createdById: createdExam.createdById || undefined,
  };
}
