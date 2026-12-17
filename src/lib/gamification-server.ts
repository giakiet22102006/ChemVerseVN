import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  buildDailyQuestsWithCompletions,
  computeNextStreak,
  DAILY_XP_CAPS,
  DEFAULT_DAILY_QUESTS,
  DEFAULT_STARTING_XP,
  type GamificationSnapshot,
  getElementProgress,
  getPreviousVietnamDateKey,
  getVietnamDateKey,
  XP_REWARDS,
  type XpSourceType,
} from "@/lib/gamification";

export class GamificationError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(message: string, status = 400, code = "GAMIFICATION_ERROR") {
    super(message);
    this.name = "GamificationError";
    this.status = status;
    this.code = code;
  }
}

export interface AwardStudentXpParams {
  userId: string;
  sourceType: XpSourceType;
  sourceKey: string;
  amount: number;
  metadata?: Record<string, unknown>;
  now?: Date;
}

export interface AwardStudentXpResult {
  awarded: number;
  alreadyAwarded: boolean;
  cappedOut: boolean;
  xp: number;
  currentStreak: number;
  longestStreak: number;
  lastStudyDate: string | null;
  dateKey: string;
}

export interface CompleteDailyQuestResult {
  ok: true;
  questId: string;
  awarded: number;
  alreadyDone: boolean;
  snapshot: GamificationSnapshot;
}

export interface SetLessonProgressInput {
  lessonId?: string;
  slug?: string;
  completed: boolean;
}

export interface SetLessonProgressResult {
  lessonId: string;
  slug: string;
  completed: boolean;
  xpAwarded: number;
  snapshot: GamificationSnapshot;
}

export interface ClassroomXpLeaderboardEntry {
  studentId: string;
  xp: number;
  currentStreak: number;
  longestStreak: number;
  completedLessons: number;
  elementSymbol: string;
  elementName: string;
  rankName: string;
}

function getDailyCapForSource(sourceType: XpSourceType): number | null {
  if (sourceType === "EXAM_SUBMIT") {
    return DAILY_XP_CAPS.EXAM_SUBMIT;
  }
  if (sourceType === "CHEMBATTLE") {
    return DAILY_XP_CAPS.CHEMBATTLE;
  }
  return null;
}

/**
 * Chuỗi ngày học chỉ còn hiệu lực hiển thị nếu ngày học gần nhất là hôm nay hoặc hôm qua (giờ VN).
 */
function resolveActiveStreak(
  profile: { currentStreak: number; lastStudyDate: string | null } | null,
  todayKey: string,
  yesterdayKey: string
): number {
  if (!profile || !profile.lastStudyDate) {
    return 0;
  }
  if (profile.lastStudyDate === todayKey || profile.lastStudyDate === yesterdayKey) {
    return Math.max(0, profile.currentStreak);
  }
  return 0;
}

/**
 * Khóa giao dịch theo userId bằng PostgreSQL transaction-scoped advisory lock
 * để tuần tự hóa mọi biến đổi XP / Streak / XpLedger, triệt tiêu race condition khi bấm nhanh 2 lần.
 */
async function acquireUserXpLock(
  tx: Prisma.TransactionClient,
  userId: string
): Promise<void> {
  const lockKey = `xp:${userId}`;
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${lockKey}))`;
}

function normalizeRequestedXp(amount: number): number {
  if (!Number.isFinite(amount)) {
    return 0;
  }
  return Math.max(0, Math.floor(amount));
}

async function resolveCappedXpAmount(
  tx: Prisma.TransactionClient,
  userId: string,
  sourceType: XpSourceType,
  dateKey: string,
  requestedAmount: number
): Promise<{ effectiveAmount: number; cappedOut: boolean }> {
  const dailyCap = getDailyCapForSource(sourceType);
  if (dailyCap === null) {
    return { effectiveAmount: requestedAmount, cappedOut: false };
  }

  const agg = await tx.xpLedger.aggregate({
    _sum: { amount: true },
    where: {
      userId,
      dateKey,
      sourceType,
    },
  });
  const earnedToday = agg._sum.amount ?? 0;
  const remaining = Math.max(0, dailyCap - earnedToday);

  if (remaining <= 0) {
    return { effectiveAmount: 0, cappedOut: true };
  }
  return {
    effectiveAmount: Math.min(requestedAmount, remaining),
    cappedOut: false,
  };
}

async function awardStudentXpInTx(
  tx: Prisma.TransactionClient,
  params: AwardStudentXpParams
): Promise<AwardStudentXpResult> {
  const now = params.now ?? new Date();
  const dateKey = getVietnamDateKey(now);
  const requestedAmount = normalizeRequestedXp(params.amount);

  await acquireUserXpLock(tx, params.userId);

  const [existingLedger, existingProfile] = await Promise.all([
    tx.xpLedger.findUnique({
      where: {
        userId_sourceKey: {
          userId: params.userId,
          sourceKey: params.sourceKey,
        },
      },
      select: { id: true },
    }),
    tx.studentGamification.findUnique({
      where: { userId: params.userId },
    }),
  ]);

  const baseProfile = {
    xp: existingProfile?.xp ?? DEFAULT_STARTING_XP,
    currentStreak: existingProfile?.currentStreak ?? 0,
    longestStreak: existingProfile?.longestStreak ?? 0,
    lastStudyDate: existingProfile?.lastStudyDate ?? null,
  };

  if (existingLedger) {
    return {
      awarded: 0,
      alreadyAwarded: true,
      cappedOut: false,
      ...baseProfile,
      dateKey,
    };
  }

  const { effectiveAmount, cappedOut } = await resolveCappedXpAmount(
    tx,
    params.userId,
    params.sourceType,
    dateKey,
    requestedAmount
  );

  const nextStreak = computeNextStreak(baseProfile, dateKey);
  const nextXp = baseProfile.xp + effectiveAmount;

  const updatedProfile = await tx.studentGamification.upsert({
    where: { userId: params.userId },
    create: {
      userId: params.userId,
      xp: nextXp,
      currentStreak: nextStreak.currentStreak,
      longestStreak: nextStreak.longestStreak,
      lastStudyDate: nextStreak.lastStudyDate,
    },
    update: {
      xp: nextXp,
      currentStreak: nextStreak.currentStreak,
      longestStreak: nextStreak.longestStreak,
      lastStudyDate: nextStreak.lastStudyDate,
    },
  });

  // Không ghi dòng 0 XP vào XpLedger khi đã chạm trần ngày; streak vẫn được cập nhật hợp lệ.
  if (effectiveAmount > 0) {
    await tx.xpLedger.create({
      data: {
        userId: params.userId,
        sourceType: params.sourceType,
        sourceKey: params.sourceKey,
        dateKey,
        amount: effectiveAmount,
        metadataJson: params.metadata ? JSON.stringify(params.metadata) : null,
      },
    });
  }

  return {
    awarded: effectiveAmount,
    alreadyAwarded: false,
    cappedOut,
    xp: updatedProfile.xp,
    currentStreak: updatedProfile.currentStreak,
    longestStreak: updatedProfile.longestStreak,
    lastStudyDate: updatedProfile.lastStudyDate,
    dateKey,
  };
}

export async function awardStudentXp(
  params: AwardStudentXpParams
): Promise<AwardStudentXpResult> {
  return prisma.$transaction((tx) => awardStudentXpInTx(tx, params));
}

export async function completeStudentDailyQuest(
  userId: string,
  questId: string,
  now: Date = new Date()
): Promise<CompleteDailyQuestResult> {
  const cleanQuestId = questId.trim();
  const questDef = DEFAULT_DAILY_QUESTS.find((q) => q.id === cleanQuestId);
  if (!questDef) {
    throw new GamificationError(
      `Nhiệm vụ hàng ngày không hợp lệ: ${questId}`,
      400,
      "INVALID_QUEST_ID"
    );
  }

  const dateKey = getVietnamDateKey(now);

  const txResult = await prisma.$transaction(async (tx) => {
    await acquireUserXpLock(tx, userId);

    const existingCompletion = await tx.dailyQuestCompletion.findUnique({
      where: {
        userId_questId_dateKey: {
          userId,
          questId: questDef.id,
          dateKey,
        },
      },
      select: { id: true },
    });

    if (existingCompletion) {
      return { awarded: 0, alreadyDone: true };
    }

    const awardResult = await awardStudentXpInTx(tx, {
      userId,
      sourceType: "DAILY_QUEST",
      sourceKey: `quest:${dateKey}:${questDef.id}`,
      amount: questDef.xpReward,
      metadata: { questId: questDef.id },
      now,
    });

    await tx.dailyQuestCompletion.create({
      data: {
        userId,
        questId: questDef.id,
        dateKey,
        xpAwarded: awardResult.awarded,
      },
    });

    return {
      awarded: awardResult.awarded,
      alreadyDone: awardResult.alreadyAwarded,
    };
  });

  const snapshot = await getStudentGamificationSnapshot(userId, now);

  return {
    ok: true,
    questId: questDef.id,
    awarded: txResult.awarded,
    alreadyDone: txResult.alreadyDone,
    snapshot,
  };
}

export async function setLessonProgress(
  userId: string,
  input: SetLessonProgressInput,
  now: Date = new Date()
): Promise<SetLessonProgressResult> {
  const lessonId = input.lessonId?.trim();
  const slug = input.slug?.trim();

  if (!lessonId && !slug) {
    throw new GamificationError(
      "Cần truyền lessonId hoặc slug bài giảng.",
      400,
      "MISSING_LESSON_IDENTIFIER"
    );
  }

  const lesson = await prisma.lesson.findFirst({
    where: lessonId ? { id: lessonId } : { slug },
    select: { id: true, slug: true },
  });

  if (!lesson) {
    throw new GamificationError(
      "Không tìm thấy bài giảng yêu cầu.",
      404,
      "LESSON_NOT_FOUND"
    );
  }

  const xpAwarded = await prisma.$transaction(async (tx) => {
    if (input.completed) {
      await tx.lessonProgress.upsert({
        where: {
          userId_lessonId: {
            userId,
            lessonId: lesson.id,
          },
        },
        create: {
          userId,
          lessonId: lesson.id,
        },
        update: {},
      });

      const award = await awardStudentXpInTx(tx, {
        userId,
        sourceType: "LESSON_COMPLETE",
        sourceKey: `lesson:${lesson.id}`,
        amount: XP_REWARDS.LESSON_COMPLETE,
        metadata: { lessonId: lesson.id, slug: lesson.slug },
        now,
      });

      return award.awarded;
    }

    // Bỏ tích bài học chỉ xóa LessonProgress, giữ nguyên XpLedger để chặn uncheck/recheck farm XP.
    await tx.lessonProgress.deleteMany({
      where: {
        userId,
        lessonId: lesson.id,
      },
    });
    return 0;
  });

  const snapshot = await getStudentGamificationSnapshot(userId, now);

  return {
    lessonId: lesson.id,
    slug: lesson.slug,
    completed: input.completed,
    xpAwarded,
    snapshot,
  };
}

export async function getStudentGamificationSnapshot(
  userId: string,
  now: Date = new Date()
): Promise<GamificationSnapshot> {
  const todayDateKey = getVietnamDateKey(now);
  const yesterdayDateKey = getPreviousVietnamDateKey(todayDateKey);

  const [profile, questRows, progressRows] = await Promise.all([
    prisma.studentGamification.findUnique({
      where: { userId },
      select: {
        xp: true,
        currentStreak: true,
        longestStreak: true,
        lastStudyDate: true,
      },
    }),
    prisma.dailyQuestCompletion.findMany({
      where: {
        userId,
        dateKey: todayDateKey,
      },
      select: { questId: true },
    }),
    prisma.lessonProgress.findMany({
      where: { userId },
      select: {
        lesson: {
          select: { slug: true },
        },
      },
      orderBy: { completedAt: "asc" },
    }),
  ]);

  const xp = profile?.xp ?? DEFAULT_STARTING_XP;
  const currentStreak = resolveActiveStreak(profile, todayDateKey, yesterdayDateKey);
  const longestStreak = profile?.longestStreak ?? 0;
  const completedLessonSlugs = progressRows.map((row) => row.lesson.slug);

  return {
    xp,
    currentStreak,
    longestStreak,
    lastStudyDate: profile?.lastStudyDate ?? null,
    todayDateKey,
    dailyQuests: buildDailyQuestsWithCompletions(questRows.map((row) => row.questId)),
    elementProgress: getElementProgress(xp),
    completedLessonSlugs,
    completedLessonCount: completedLessonSlugs.length,
  };
}

export async function getClassroomXpLeaderboard(
  studentIds: string[],
  now: Date = new Date()
): Promise<ClassroomXpLeaderboardEntry[]> {
  const uniqueIds = Array.from(new Set(studentIds.filter(Boolean)));
  if (uniqueIds.length === 0) {
    return [];
  }

  const todayDateKey = getVietnamDateKey(now);
  const yesterdayDateKey = getPreviousVietnamDateKey(todayDateKey);

  const [profiles, lessonGroups] = await Promise.all([
    prisma.studentGamification.findMany({
      where: { userId: { in: uniqueIds } },
      select: {
        userId: true,
        xp: true,
        currentStreak: true,
        longestStreak: true,
        lastStudyDate: true,
      },
    }),
    prisma.lessonProgress.groupBy({
      by: ["userId"],
      _count: { _all: true },
      where: { userId: { in: uniqueIds } },
    }),
  ]);

  const profileMap = new Map(profiles.map((p) => [p.userId, p]));
  const lessonCountMap = new Map(lessonGroups.map((g) => [g.userId, g._count._all]));

  const entries: ClassroomXpLeaderboardEntry[] = uniqueIds.map((studentId) => {
    const profile = profileMap.get(studentId) ?? null;
    const xp = profile?.xp ?? DEFAULT_STARTING_XP;
    const currentStreak = resolveActiveStreak(profile, todayDateKey, yesterdayDateKey);
    const longestStreak = profile?.longestStreak ?? 0;
    const completedLessons = lessonCountMap.get(studentId) ?? 0;
    const progress = getElementProgress(xp);

    return {
      studentId,
      xp,
      currentStreak,
      longestStreak,
      completedLessons,
      elementSymbol: progress.currentElement.symbol,
      elementName: progress.currentElement.name,
      rankName: progress.currentRank.name,
    };
  });

  entries.sort((a, b) => {
    if (b.xp !== a.xp) return b.xp - a.xp;
    if (b.currentStreak !== a.currentStreak) return b.currentStreak - a.currentStreak;
    if (b.completedLessons !== a.completedLessons) {
      return b.completedLessons - a.completedLessons;
    }
    if (b.longestStreak !== a.longestStreak) return b.longestStreak - a.longestStreak;
    return a.studentId.localeCompare(b.studentId);
  });

  return entries;
}
