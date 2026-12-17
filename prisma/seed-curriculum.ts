import path from "node:path";
import { fileURLToPath } from "node:url";
import { PrismaClient, QuestionType, Role } from "@prisma/client";
import { CURRICULUM_TOPICS, seedTopics } from "./seed-data-topics";
import {
  NEW_CURRICULUM_LESSONS,
  seedMissingLessons,
  seedStandaloneTopicMcqs,
} from "./seed-data-lessons";
import { EXAM2_META, EXAM2_TOPIC_CODE_BY_ORDER, seedExam2 } from "./seed-exam2";
import { EXAM3_META, seedExam3Grade1011 } from "./seed-exam3-grade10-11";
import { EXAM4_META, seedExam4Grade12 } from "./seed-exam4-grade12";

const LOCAL_DB_HOSTS = new Set(["localhost", "127.0.0.1", "postgres", "host.docker.internal"]);

export interface CurriculumCliGuardInput {
  argv: readonly string[];
  nodeEnv?: string;
  databaseUrl?: string;
}

export interface CurriculumCliGuardResult {
  allowed: boolean;
  dryRun: boolean;
  isRemoteOrProduction: boolean;
  dbHost: string;
  reason?: string;
}

export function evaluateCurriculumCliGuard(
  input: CurriculumCliGuardInput
): CurriculumCliGuardResult {
  const dryRun = input.argv.includes("--dry-run");
  const applyProduction = input.argv.includes("--apply-production");

  let dbHost = "";
  try {
    dbHost = input.databaseUrl ? new URL(input.databaseUrl).hostname.toLowerCase() : "";
  } catch {
    dbHost = "";
  }

  const isLocalHost = dbHost.length > 0 && LOCAL_DB_HOSTS.has(dbHost);
  const isRemoteOrProduction = input.nodeEnv === "production" || !isLocalHost;

  if (dryRun) {
    return {
      allowed: true,
      dryRun: true,
      isRemoteOrProduction,
      dbHost,
    };
  }

  if (isRemoteOrProduction && !applyProduction) {
    return {
      allowed: false,
      dryRun: false,
      isRemoteOrProduction: true,
      dbHost,
      reason:
        "ABORTED: Target database looks remote or NODE_ENV=production. Re-run with --apply-production to apply idempotent curriculum backfill, or pass --dry-run to inspect changes without writing.",
    };
  }

  return {
    allowed: true,
    dryRun: false,
    isRemoteOrProduction,
    dbHost,
  };
}

export interface SeedCurriculumOptions {
  teacherUserId?: string | null;
  /**
   * Default `true` so production backfill only fixes `orderIndex` on existing topics
   * without overwriting Admin-edited titles/descriptions.
   */
  syncOrderOnly?: boolean;
  dryRun?: boolean;
}

export interface SeedCurriculumSummary {
  dryRun: boolean;
  topicsCount: number;
  lessonsCreated: number;
  lessonsSkipped: number;
  exam2PatchedQuestions: number;
  exam2Q23Fixed: boolean;
  exam3Created: boolean;
  exam4Created: boolean;
  standaloneMcqsCreated: number;
}

async function resolveDefaultTeacherId(prisma: PrismaClient): Promise<string | null> {
  const teacher = await prisma.user.findFirst({
    where: { role: { in: [Role.TEACHER, Role.ADMIN] } },
    orderBy: [{ role: "desc" }, { createdAt: "asc" }],
    select: { id: true },
  });
  return teacher?.id ?? null;
}

/**
 * 100% idempotent curriculum backfill safe for Neon Production.
 * NEVER modifies or deletes User, Classroom, ExamSubmission, or ExamAttempt.
 */
export async function seedCurriculum(
  prisma: PrismaClient,
  options: SeedCurriculumOptions = {}
): Promise<SeedCurriculumSummary> {
  const { syncOrderOnly = true, dryRun = false } = options;

  if (dryRun) {
    const existingTopics = await prisma.topic.findMany({
      select: { id: true, code: true, orderIndex: true },
    });
    const topicByCode = new Map(existingTopics.map((t) => [t.code, t]));
    const missingTopics = CURRICULUM_TOPICS.filter((t) => !topicByCode.has(t.code)).length;
    const mismatchedOrderTopics = CURRICULUM_TOPICS.filter((t) => {
      const existing = topicByCode.get(t.code);
      return existing && existing.orderIndex !== t.orderIndex;
    }).length;

    const existingLessons = await prisma.lesson.findMany({
      where: { slug: { in: NEW_CURRICULUM_LESSONS.map((l) => l.slug) } },
      select: { slug: true },
    });
    const existingLessonSlugs = new Set(existingLessons.map((l) => l.slug));
    const missingLessons = NEW_CURRICULUM_LESSONS.filter((l) => !existingLessonSlugs.has(l.slug)).length;

    const exam2 = await prisma.exam.findUnique({
      where: { code: EXAM2_META.code },
      include: { questions: { select: { orderIndex: true, topicId: true, shortAnswerValue: true } } },
    });
    let exam2PatchedQuestions = 0;
    let exam2Q23Fixed = false;
    if (exam2) {
      for (const q of exam2.questions) {
        const expectedCode = EXAM2_TOPIC_CODE_BY_ORDER[q.orderIndex];
        const expectedTopicId = expectedCode ? topicByCode.get(expectedCode)?.id : undefined;
        const needsTopicPatch = expectedTopicId ? q.topicId !== expectedTopicId : q.topicId === null;
        const needsQ23Patch = q.orderIndex === 23 && q.shortAnswerValue !== 20.8;
        if (needsTopicPatch || needsQ23Patch) {
          exam2PatchedQuestions += 1;
        }
        if (needsQ23Patch) {
          exam2Q23Fixed = true;
        }
      }
    }

    const exam3 = await prisma.exam.findUnique({ where: { code: EXAM3_META.code }, select: { id: true } });
    const exam4 = await prisma.exam.findUnique({ where: { code: EXAM4_META.code }, select: { id: true } });

    let topicsNeedingMcqs = 0;
    for (const t of CURRICULUM_TOPICS) {
      const existingTopic = topicByCode.get(t.code);
      if (!existingTopic) {
        topicsNeedingMcqs += 1;
        continue;
      }
      const standaloneCount = await prisma.question.count({
        where: { topicId: existingTopic.id, examId: null, type: QuestionType.MULTIPLE_CHOICE },
      });
      if (standaloneCount < 3) {
        topicsNeedingMcqs += 1;
      }
    }

    console.log("🔎 [DRY-RUN] Báo cáo kế hoạch backfill học liệu ChemVerse VN (không ghi DB):");
    console.log(
      `   - Topics: ${existingTopics.length} hiện có, ${missingTopics} cần tạo mới, ${mismatchedOrderTopics} cần chỉnh orderIndex (syncOrderOnly=${syncOrderOnly}).`
    );
    console.log(`   - Lessons mới (9 chuyên đề trống): ${missingLessons} sẽ tạo mới, ${NEW_CURRICULUM_LESSONS.length - missingLessons} đã có.`);
    console.log(
      `   - Exam 02 (${EXAM2_META.code}): ${exam2 ? `${exam2PatchedQuestions} câu cần cập nhật (Q23 fix=${exam2Q23Fixed})` : "chưa tồn tại, sẽ tạo mới"}.`
    );
    console.log(`   - Exam 03 (${EXAM3_META.code}): ${exam3 ? "đã tồn tại (bỏ qua)" : "sẽ tạo mới"}.`);
    console.log(`   - Exam 04 (${EXAM4_META.code}): ${exam4 ? "đã tồn tại (bỏ qua)" : "sẽ tạo mới"}.`);
    console.log(`   - Chuyên đề cần bổ sung MCQ luyện tập (< 3 câu độc lập): ${topicsNeedingMcqs}/13.`);

    return {
      dryRun: true,
      topicsCount: CURRICULUM_TOPICS.length,
      lessonsCreated: missingLessons,
      lessonsSkipped: NEW_CURRICULUM_LESSONS.length - missingLessons,
      exam2PatchedQuestions,
      exam2Q23Fixed,
      exam3Created: !exam3,
      exam4Created: !exam4,
      standaloneMcqsCreated: topicsNeedingMcqs * 4,
    };
  }

  // 1. Upsert 13 topics (orderIndex 1..13)
  const topicsMap = await seedTopics(prisma, { syncOrderOnly });

  // 2. Create missing lessons by slug (9 previously empty topics)
  const lessonResult = await seedMissingLessons(prisma, topicsMap.byCode);

  // 3. Resolve teacherUserId read-only if not supplied
  const teacherUserId =
    options.teacherUserId !== undefined ? options.teacherUserId : await resolveDefaultTeacherId(prisma);

  // 4. Patch existing THPT2025-HOA-002 (or create if absent) without touching submissions
  const existingExam2Before = await prisma.exam.findUnique({
    where: { code: EXAM2_META.code },
    include: { questions: { select: { orderIndex: true, topicId: true, shortAnswerValue: true } } },
  });
  let exam2PatchedQuestions = 0;
  let exam2Q23Fixed = false;
  if (existingExam2Before) {
    for (const q of existingExam2Before.questions) {
      const targetCode = EXAM2_TOPIC_CODE_BY_ORDER[q.orderIndex];
      const targetTopicId = targetCode ? topicsMap.byCode[targetCode]?.id : undefined;
      const needsTopic = Boolean(targetTopicId && q.topicId !== targetTopicId);
      const needsQ23 = q.orderIndex === 23 && q.shortAnswerValue !== 20.8;
      if (needsTopic || needsQ23) {
        exam2PatchedQuestions += 1;
      }
      if (needsQ23) {
        exam2Q23Fixed = true;
      }
    }
  }
  await seedExam2(prisma, teacherUserId, {
    preserveExisting: true,
    topicByCode: topicsMap.byCode,
  });

  // 5. Create THPT2025-HOA-003 (Grade 11, CTST) if not found
  const exam3Result = await seedExam3Grade1011(prisma, teacherUserId, {
    preserveExisting: true,
    topicByCode: topicsMap.byCode,
  });

  // 6. Create THPT2025-HOA-004 (Grade 12, KNTT) if not found
  const exam4Result = await seedExam4Grade12(prisma, teacherUserId, {
    preserveExisting: true,
    topicByCode: topicsMap.byCode,
  });

  // 7. Add standalone MCQ practice questions for any topic with < 3 MCQs
  const mcqResult = await seedStandaloneTopicMcqs(prisma, topicsMap.byCode, {
    minMcqsPerTopic: 3,
  });

  const summary: SeedCurriculumSummary = {
    dryRun: false,
    topicsCount: CURRICULUM_TOPICS.length,
    lessonsCreated: lessonResult.created,
    lessonsSkipped: lessonResult.skipped,
    exam2PatchedQuestions,
    exam2Q23Fixed,
    exam3Created: exam3Result.created,
    exam4Created: exam4Result.created,
    standaloneMcqsCreated: mcqResult.created,
  };

  console.log("✅ [ChemVerse VN] Hoàn tất backfill học liệu idempotent:", JSON.stringify(summary));
  return summary;
}

function isExecutedDirectly(): boolean {
  const entry = process.argv[1];
  if (!entry) return false;
  try {
    const currentFile = fileURLToPath(import.meta.url);
    return path.resolve(entry) === path.resolve(currentFile);
  } catch {
    return path.basename(entry).startsWith("seed-curriculum.");
  }
}

async function runCli() {
  const guard = evaluateCurriculumCliGuard({
    argv: process.argv.slice(2),
    nodeEnv: process.env.NODE_ENV,
    databaseUrl: process.env.DATABASE_URL,
  });

  if (!guard.allowed) {
    console.error(`❌ ${guard.reason}`);
    process.exit(1);
  }

  const prisma = new PrismaClient();
  try {
    await seedCurriculum(prisma, {
      syncOrderOnly: true,
      dryRun: guard.dryRun,
    });
  } finally {
    await prisma.$disconnect();
  }
}

if (isExecutedDirectly()) {
  runCli().catch((error) => {
    console.error("❌ Lỗi khi chạy seed-curriculum:", error);
    process.exit(1);
  });
}
