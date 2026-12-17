import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { NextRequest } from "next/server";
import { prisma } from "../src/lib/prisma";
import { SESSION_COOKIE_NAME, signChemSessionToken } from "../src/lib/auth";
import { getVietnamDateKey } from "../src/lib/gamification";
import { GET as getGamification } from "../src/app/api/student/gamification/route";
import { POST as postQuest } from "../src/app/api/student/gamification/quest/route";
import { POST as postBattleXp } from "../src/app/api/student/gamification/battle-xp/route";
import {
  GET as getLessonProgress,
  POST as postLessonProgress,
} from "../src/app/api/student/lessons/progress/route";
import { GET as getLessonDetail } from "../src/app/api/student/lessons/[slug]/route";
import { POST as submitExam } from "../src/app/api/student/exams/[id]/submit/route";
import { GET as getClassroomDetail } from "../src/app/api/classrooms/[id]/route";

interface MockUserRecord {
  id: string;
  email: string;
  fullName: string;
  role: "STUDENT" | "TEACHER" | "ADMIN";
  grade: number;
  textbookSeries: string;
  isEmailVerified: boolean;
  isLocked: boolean;
  activeSessionId: string;
  activeDeviceFingerprint: string | null;
}

interface MockGamificationState {
  profiles: Map<
    string,
    {
      userId: string;
      xp: number;
      currentStreak: number;
      longestStreak: number;
      lastStudyDate: string | null;
    }
  >;
  ledgers: Map<
    string,
    {
      id: string;
      userId: string;
      sourceType: string;
      sourceKey: string;
      dateKey: string;
      amount: number;
      metadataJson: string | null;
    }
  >;
  quests: Map<
    string,
    {
      id: string;
      userId: string;
      questId: string;
      dateKey: string;
      xpAwarded: number;
    }
  >;
  lessonProgress: Map<
    string,
    {
      id: string;
      userId: string;
      lessonId: string;
      slug: string;
      completedAt: Date;
    }
  >;
  lessons: Map<string, { id: string; slug: string; title: string }>;
}

function createInMemoryState(): MockGamificationState {
  const lessons = new Map<string, { id: string; slug: string; title: string }>();
  lessons.set("lesson-ester", {
    id: "lesson-ester",
    slug: "ester-va-phan-ung-xa-phong-hoa",
    title: "Ester và phản ứng xà phòng hóa",
  });
  lessons.set("lesson-carb", {
    id: "lesson-carb",
    slug: "carbohydrate-glucose-fructose-tinh-bot-cellulose-lop-12",
    title: "Carbohydrate lớp 12",
  });

  return {
    profiles: new Map(),
    ledgers: new Map(),
    quests: new Map(),
    lessonProgress: new Map(),
    lessons,
  };
}

function createPrismaDelegateStubs(
  state: MockGamificationState,
  users: Map<string, MockUserRecord>,
  options?: { failXpLedgerCreate?: boolean }
) {
  let seq = 1;
  const txClient = {
    $executeRaw: async () => 1,
    xpLedger: {
      findUnique: async (args: {
        where: { userId_sourceKey: { userId: string; sourceKey: string } };
      }) => {
        const key = `${args.where.userId_sourceKey.userId}::${args.where.userId_sourceKey.sourceKey}`;
        return state.ledgers.get(key) ?? null;
      },
      aggregate: async (args: {
        where: { userId: string; dateKey: string; sourceType: string };
      }) => {
        let sum = 0;
        for (const row of state.ledgers.values()) {
          if (
            row.userId === args.where.userId &&
            row.dateKey === args.where.dateKey &&
            row.sourceType === args.where.sourceType
          ) {
            sum += row.amount;
          }
        }
        return { _sum: { amount: sum } };
      },
      create: async (args: {
        data: {
          userId: string;
          sourceType: string;
          sourceKey: string;
          dateKey: string;
          amount: number;
          metadataJson?: string | null;
        };
      }) => {
        if (options?.failXpLedgerCreate) {
          throw new Error("Simulated XP ledger write failure");
        }
        const key = `${args.data.userId}::${args.data.sourceKey}`;
        const row = {
          id: `led-${seq++}`,
          userId: args.data.userId,
          sourceType: args.data.sourceType,
          sourceKey: args.data.sourceKey,
          dateKey: args.data.dateKey,
          amount: args.data.amount,
          metadataJson: args.data.metadataJson ?? null,
        };
        state.ledgers.set(key, row);
        return row;
      },
    },
    studentGamification: {
      findUnique: async (args: { where: { userId: string } }) =>
        state.profiles.get(args.where.userId) ?? null,
      findMany: async (args: { where: { userId: { in: string[] } } }) => {
        const idSet = new Set(args.where.userId.in);
        return Array.from(state.profiles.values()).filter((p) => idSet.has(p.userId));
      },
      upsert: async (args: {
        where: { userId: string };
        create: {
          userId: string;
          xp: number;
          currentStreak: number;
          longestStreak: number;
          lastStudyDate: string | null;
        };
        update: {
          xp: number;
          currentStreak: number;
          longestStreak: number;
          lastStudyDate: string | null;
        };
      }) => {
        const existing = state.profiles.get(args.where.userId);
        const next = existing
          ? { ...existing, ...args.update }
          : { ...args.create };
        state.profiles.set(args.where.userId, next);
        return next;
      },
    },
    dailyQuestCompletion: {
      findUnique: async (args: {
        where: { userId_questId_dateKey: { userId: string; questId: string; dateKey: string } };
      }) => {
        const w = args.where.userId_questId_dateKey;
        return state.quests.get(`${w.userId}::${w.questId}::${w.dateKey}`) ?? null;
      },
      findMany: async (args: { where: { userId: string; dateKey: string } }) => {
        return Array.from(state.quests.values()).filter(
          (q) => q.userId === args.where.userId && q.dateKey === args.where.dateKey
        );
      },
      create: async (args: {
        data: { userId: string; questId: string; dateKey: string; xpAwarded: number };
      }) => {
        const key = `${args.data.userId}::${args.data.questId}::${args.data.dateKey}`;
        const row = { id: `q-${seq++}`, ...args.data };
        state.quests.set(key, row);
        return row;
      },
    },
    lessonProgress: {
      findUnique: async (args: {
        where: { userId_lessonId: { userId: string; lessonId: string } };
      }) => {
        const w = args.where.userId_lessonId;
        return state.lessonProgress.get(`${w.userId}::${w.lessonId}`) ?? null;
      },
      findMany: async (args: { where: { userId: string } }) => {
        return Array.from(state.lessonProgress.values())
          .filter((r) => r.userId === args.where.userId)
          .sort((a, b) => a.completedAt.getTime() - b.completedAt.getTime())
          .map((r) => ({
            lessonId: r.lessonId,
            lesson: { slug: r.slug },
          }));
      },
      upsert: async (args: {
        where: { userId_lessonId: { userId: string; lessonId: string } };
        create: { userId: string; lessonId: string };
      }) => {
        const w = args.where.userId_lessonId;
        const key = `${w.userId}::${w.lessonId}`;
        const existing = state.lessonProgress.get(key);
        if (existing) return existing;
        const lesson = state.lessons.get(w.lessonId);
        const row = {
          id: `lp-${seq++}`,
          userId: w.userId,
          lessonId: w.lessonId,
          slug: lesson?.slug ?? w.lessonId,
          completedAt: new Date(),
        };
        state.lessonProgress.set(key, row);
        return row;
      },
      deleteMany: async (args: { where: { userId: string; lessonId: string } }) => {
        const key = `${args.where.userId}::${args.where.lessonId}`;
        const existed = state.lessonProgress.delete(key);
        return { count: existed ? 1 : 0 };
      },
      groupBy: async (args: { where: { userId: { in: string[] } } }) => {
        const counts = new Map<string, number>();
        const allowed = new Set(args.where.userId.in);
        for (const row of state.lessonProgress.values()) {
          if (allowed.has(row.userId)) {
            counts.set(row.userId, (counts.get(row.userId) ?? 0) + 1);
          }
        }
        return Array.from(counts.entries()).map(([userId, count]) => ({
          userId,
          _count: { _all: count },
        }));
      },
    },
    lesson: {
      findFirst: async (args: { where: { id?: string; slug?: string } }) => {
        for (const lesson of state.lessons.values()) {
          if (args.where.id && lesson.id === args.where.id) return lesson;
          if (args.where.slug && lesson.slug === args.where.slug) return lesson;
        }
        return null;
      },
    },
    user: {
      findUnique: async (args: { where: { id: string } }) =>
        users.get(args.where.id) ?? null,
    },
  };

  return txClient;
}

async function buildAuthedRequest(
  url: string,
  user: MockUserRecord,
  init?: { method?: string; body?: unknown }
): Promise<NextRequest> {
  const token = await signChemSessionToken({
    userId: user.id,
    email: user.email,
    fullName: user.fullName,
    role: user.role,
    grade: user.grade,
    sessionId: user.activeSessionId,
    deviceFingerprint: user.activeDeviceFingerprint ?? "test-device",
  });
  const headers = new Headers({
    cookie: `${SESSION_COOKIE_NAME}=${token}`,
  });
  if (init?.body !== undefined) {
    headers.set("content-type", "application/json");
  }
  return new NextRequest(url, {
    method: init?.method ?? "GET",
    headers,
    body: init?.body !== undefined ? JSON.stringify(init.body) : undefined,
  });
}

function patchPrisma(overrides: Record<string, unknown>): () => void {
  const prismaRecord = prisma as unknown as Record<string, unknown>;
  const originals = new Map<string, unknown>();
  for (const [key, value] of Object.entries(overrides)) {
    originals.set(key, prismaRecord[key]);
    prismaRecord[key] = value;
  }
  return () => {
    for (const [key, value] of originals.entries()) {
      prismaRecord[key] = value;
    }
  };
}

function collectFilesRecursive(dir: string): string[] {
  const out: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...collectFilesRecursive(full));
    } else if (entry.isFile()) {
      out.push(full);
    }
  }
  return out;
}

test("Milestone 2 Gamification APIs — auth guards enforce 401 when unauthenticated", async () => {
  const r1 = await getGamification(new NextRequest("http://localhost/api/student/gamification"));
  assert.equal(r1.status, 401);

  const r2 = await postQuest(
    new NextRequest("http://localhost/api/student/gamification/quest", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ questId: "quest-3d" }),
    })
  );
  assert.equal(r2.status, 401);

  const r3 = await postBattleXp(
    new NextRequest("http://localhost/api/student/gamification/battle-xp", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ matchId: "m1", correctCount: 5, maxCombo: 3 }),
    })
  );
  assert.equal(r3.status, 401);

  const r4 = await getLessonProgress(
    new NextRequest("http://localhost/api/student/lessons/progress")
  );
  assert.equal(r4.status, 401);

  const r5 = await postLessonProgress(
    new NextRequest("http://localhost/api/student/lessons/progress", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ slug: "ester-va-phan-ung-xa-phong-hoa", completed: true }),
    })
  );
  assert.equal(r5.status, 401);
});

test("Milestone 2 Gamification APIs — quest idempotency, battle-xp anti-tamper/cap & lesson anti-farm", async (t) => {
  const student: MockUserRecord = {
    id: "stu-m2-1",
    email: "student.m2@gmail.com",
    fullName: "Nguyen Van A",
    role: "STUDENT",
    grade: 12,
    textbookSeries: "KNTT",
    isEmailVerified: true,
    isLocked: false,
    activeSessionId: "sess-m2-1",
    activeDeviceFingerprint: null,
  };
  const users = new Map([[student.id, student]]);
  const state = createInMemoryState();
  const stub = createPrismaDelegateStubs(state, users);

  const restore = patchPrisma({
    user: stub.user,
    studentGamification: stub.studentGamification,
    dailyQuestCompletion: stub.dailyQuestCompletion,
    lessonProgress: stub.lessonProgress,
    lesson: stub.lesson,
    xpLedger: stub.xpLedger,
    $transaction: async (cb: (tx: unknown) => Promise<unknown>) => cb(stub),
  });
  t.after(restore);

  // 1. Initial GET /api/student/gamification starts at 0 XP (H)
  const snapRes = await getGamification(
    await buildAuthedRequest("http://localhost/api/student/gamification", student)
  );
  assert.equal(snapRes.status, 200);
  const snapJson = await snapRes.json();
  assert.equal(snapJson.ok, true);
  assert.equal(snapJson.xp, 0);
  assert.equal(snapJson.currentStreak, 0);
  assert.equal(snapJson.elementProgress.currentElement.symbol, "H");

  // 2. Quest validation & idempotency
  const badQuestRes = await postQuest(
    await buildAuthedRequest("http://localhost/api/student/gamification/quest", student, {
      method: "POST",
      body: { questId: "quest-nonexistent" },
    })
  );
  assert.equal(badQuestRes.status, 400);

  const quest1Res = await postQuest(
    await buildAuthedRequest("http://localhost/api/student/gamification/quest", student, {
      method: "POST",
      body: { questId: "quest-3d" },
    })
  );
  assert.equal(quest1Res.status, 200);
  const quest1Json = await quest1Res.json();
  assert.equal(quest1Json.ok, true);
  assert.equal(quest1Json.awarded, 80);
  assert.equal(quest1Json.alreadyDone, false);
  assert.equal(quest1Json.snapshot.xp, 80);
  assert.equal(quest1Json.snapshot.currentStreak, 1);

  const questDupRes = await postQuest(
    await buildAuthedRequest("http://localhost/api/student/gamification/quest", student, {
      method: "POST",
      body: { questId: "quest-3d" },
    })
  );
  const questDupJson = await questDupRes.json();
  assert.equal(questDupJson.awarded, 0);
  assert.equal(questDupJson.alreadyDone, true);
  assert.equal(questDupJson.snapshot.xp, 80);

  // 3. Battle XP anti-tamper (ignores client xp field, computes server-side, enforces 120/match & 300/day cap)
  const badBattleRes = await postBattleXp(
    await buildAuthedRequest("http://localhost/api/student/gamification/battle-xp", student, {
      method: "POST",
      body: { matchId: "", correctCount: -1, maxCombo: 0 },
    })
  );
  assert.equal(badBattleRes.status, 400);

  const tamperBattleRes = await postBattleXp(
    await buildAuthedRequest("http://localhost/api/student/gamification/battle-xp", student, {
      method: "POST",
      body: {
        matchId: "solo-match-1",
        correctCount: 6,
        maxCombo: 4,
        xp: 999999,
        amount: 999999,
      },
    })
  );
  assert.equal(tamperBattleRes.status, 200);
  const tamperBattleJson = await tamperBattleRes.json();
  assert.equal(tamperBattleJson.ok, true);
  assert.equal(tamperBattleJson.awarded, 80); // 6*10 + 4*5 = 80 (client xp ignored)
  assert.equal(tamperBattleJson.alreadyAwarded, false);
  assert.equal(tamperBattleJson.cappedOut, false);
  assert.equal(tamperBattleJson.snapshot.xp, 160);

  // Duplicate matchId -> idempotent 0 XP
  const dupBattleRes = await postBattleXp(
    await buildAuthedRequest("http://localhost/api/student/gamification/battle-xp", student, {
      method: "POST",
      body: { matchId: "solo-match-1", correctCount: 6, maxCombo: 4 },
    })
  );
  const dupBattleJson = await dupBattleRes.json();
  assert.equal(dupBattleJson.awarded, 0);
  assert.equal(dupBattleJson.alreadyAwarded, true);

  // Match 2: extreme stats clamped to 120 XP (daily total 80 + 120 = 200)
  const match2Json = await (
    await postBattleXp(
      await buildAuthedRequest("http://localhost/api/student/gamification/battle-xp", student, {
        method: "POST",
        body: { matchId: "solo-match-2", correctCount: 99, maxCombo: 99 },
      })
    )
  ).json();
  assert.equal(match2Json.awarded, 120);

  // Match 3: clamped to remaining daily cap 100 XP (daily total 300)
  const match3Json = await (
    await postBattleXp(
      await buildAuthedRequest("http://localhost/api/student/gamification/battle-xp", student, {
        method: "POST",
        body: { matchId: "solo-match-3", correctCount: 20, maxCombo: 10 },
      })
    )
  ).json();
  assert.equal(match3Json.awarded, 100);
  assert.equal(match3Json.cappedOut, false);

  // Match 4: capped out -> 0 XP
  const match4Json = await (
    await postBattleXp(
      await buildAuthedRequest("http://localhost/api/student/gamification/battle-xp", student, {
        method: "POST",
        body: { matchId: "solo-match-4", correctCount: 10, maxCombo: 5 },
      })
    )
  ).json();
  assert.equal(match4Json.awarded, 0);
  assert.equal(match4Json.cappedOut, true);
  assert.equal(match4Json.snapshot.xp, 380); // 80 quest + 300 battle cap

  // 4. Lesson progress toggle, 404 handling & anti-farm
  const missingLessonRes = await postLessonProgress(
    await buildAuthedRequest("http://localhost/api/student/lessons/progress", student, {
      method: "POST",
      body: { slug: "does-not-exist", completed: true },
    })
  );
  assert.equal(missingLessonRes.status, 404);

  const completeLessonRes = await postLessonProgress(
    await buildAuthedRequest("http://localhost/api/student/lessons/progress", student, {
      method: "POST",
      body: { slug: "ester-va-phan-ung-xa-phong-hoa", completed: true },
    })
  );
  assert.equal(completeLessonRes.status, 200);
  const completeLessonJson = await completeLessonRes.json();
  assert.equal(completeLessonJson.completed, true);
  assert.equal(completeLessonJson.xpAwarded, 60);
  assert.equal(completeLessonJson.snapshot.xp, 440);

  // Uncheck removes LessonProgress without revoking ledger
  const uncheckJson = await (
    await postLessonProgress(
      await buildAuthedRequest("http://localhost/api/student/lessons/progress", student, {
        method: "POST",
        body: { lessonId: "lesson-ester", completed: false },
      })
    )
  ).json();
  assert.equal(uncheckJson.completed, false);
  assert.equal(uncheckJson.xpAwarded, 0);

  // Re-check does NOT re-award +60 XP (anti-farm!)
  const recheckJson = await (
    await postLessonProgress(
      await buildAuthedRequest("http://localhost/api/student/lessons/progress", student, {
        method: "POST",
        body: { lessonId: "lesson-ester", completed: true },
      })
    )
  ).json();
  assert.equal(recheckJson.completed, true);
  assert.equal(recheckJson.xpAwarded, 0);
  assert.equal(recheckJson.snapshot.xp, 440);

  // GET /api/student/lessons/progress returns completed slugs & IDs
  const progressListJson = await (
    await getLessonProgress(
      await buildAuthedRequest("http://localhost/api/student/lessons/progress", student)
    )
  ).json();
  assert.equal(progressListJson.ok, true);
  assert.deepEqual(progressListJson.completedLessonSlugs, ["ester-va-phan-ung-xa-phong-hoa"]);
  assert.deepEqual(progressListJson.completedLessonIds, ["lesson-ester"]);
});

test("GET /api/student/lessons/[slug] filters MULTIPLE_CHOICE questions and returns isCompleted", async (t) => {
  const student: MockUserRecord = {
    id: "stu-lesson-1",
    email: "lesson.stu@gmail.com",
    fullName: "Tran Thi B",
    role: "STUDENT",
    grade: 12,
    textbookSeries: "KNTT",
    isEmailVerified: true,
    isLocked: false,
    activeSessionId: "sess-lesson-1",
    activeDeviceFingerprint: null,
  };
  const users = new Map([[student.id, student]]);
  const state = createInMemoryState();
  const stub = createPrismaDelegateStubs(state, users);

  let capturedLessonQuery: unknown = null;
  const restore = patchPrisma({
    user: stub.user,
    lessonProgress: stub.lessonProgress,
    lesson: {
      findUnique: async (args: unknown) => {
        capturedLessonQuery = args;
        return {
          id: "lesson-ester",
          slug: "ester-va-phan-ung-xa-phong-hoa",
          title: "Ester",
          topic: {
            id: "topic-1",
            lessons: [],
            questions: [
              {
                id: "q1",
                type: "MULTIPLE_CHOICE",
                stem: "Câu hỏi MCQ",
                optionsJson: JSON.stringify({ A: "1", B: "2", C: "3", D: "4" }),
                correctOption: "A",
                explanation: "Giải thích",
              },
            ],
          },
        };
      },
    },
  });
  t.after(restore);

  const resNotDone = await getLessonDetail(
    await buildAuthedRequest(
      "http://localhost/api/student/lessons/ester-va-phan-ung-xa-phong-hoa",
      student
    ),
    { params: Promise.resolve({ slug: "ester-va-phan-ung-xa-phong-hoa" }) }
  );
  assert.equal(resNotDone.status, 200);
  const jsonNotDone = await resNotDone.json();
  assert.equal(jsonNotDone.isCompleted, false);

  const queryInclude = (
    capturedLessonQuery as {
      include?: { topic?: { include?: { questions?: { where?: { type?: string } } } } };
    }
  )?.include?.topic?.include?.questions?.where;
  assert.equal(queryInclude?.type, "MULTIPLE_CHOICE");

  state.lessonProgress.set(`${student.id}::lesson-ester`, {
    id: "lp-1",
    userId: student.id,
    lessonId: "lesson-ester",
    slug: "ester-va-phan-ung-xa-phong-hoa",
    completedAt: new Date(),
  });

  const resDone = await getLessonDetail(
    await buildAuthedRequest(
      "http://localhost/api/student/lessons/ester-va-phan-ung-xa-phong-hoa",
      student
    ),
    { params: Promise.resolve({ slug: "ester-va-phan-ung-xa-phong-hoa" }) }
  );
  const jsonDone = await resDone.json();
  assert.equal(jsonDone.isCompleted, true);
});

test("POST /api/student/exams/[id]/submit awards XP on valid submit, skips DISQUALIFIED, and is non-fatal on XP errors", async (t) => {
  const student: MockUserRecord = {
    id: "stu-exam-1",
    email: "exam.stu@gmail.com",
    fullName: "Le Van C",
    role: "STUDENT",
    grade: 12,
    textbookSeries: "KNTT",
    isEmailVerified: true,
    isLocked: false,
    activeSessionId: "sess-exam-1",
    activeDeviceFingerprint: null,
  };
  const users = new Map([[student.id, student]]);

  const mockExam = {
    id: "exam-1",
    code: "THPT2025-HOA-001",
    title: "Đề thử",
    isPublished: true,
    createdById: "teacher-1",
    durationMinutes: 50,
    questions: [
      {
        id: "q-mc-1",
        type: "MULTIPLE_CHOICE",
        partNumber: 1,
        orderIndex: 1,
        stem: "Ester đơn chức?",
        optionsJson: JSON.stringify({ A: "HCOOCH3", B: "CH3COOH", C: "C2H5OH", D: "CH4" }),
        correctOption: "A",
        statementsJson: null,
        shortAnswerValue: null,
        shortAnswerTolerance: null,
        explanation: "HCOOCH3 là ester.",
        conservationMethod: null,
        commonMisconception: null,
      },
    ],
  };

  async function runSubmitScenario(opts: {
    proctorStatus?: string;
    failXpLedger?: boolean;
  }) {
    const state = createInMemoryState();
    const stub = createPrismaDelegateStubs(state, users, {
      failXpLedgerCreate: opts.failXpLedger,
    });
    let subSeq = 1;
    const now = new Date();
    const examTx = {
      ...stub,
      examSubmission: {
        count: async () => 0,
        create: async (args: { data: Record<string, unknown> }) => ({
          id: `sub-${subSeq++}`,
          ...args.data,
          submittedAt: now,
        }),
      },
      examAttempt: {
        findFirst: async () => null,
        update: async () => null,
      },
    };

    const restore = patchPrisma({
      user: stub.user,
      exam: {
        findFirst: async () => mockExam,
      },
      classroomAssignment: {
        findFirst: async () => null,
        findMany: async () => [],
      },
      classroomMember: {
        findFirst: async () => null,
        findMany: async () => [],
      },
      liveProctorSession: {
        findMany: async () =>
          opts.proctorStatus
            ? [
                {
                  id: "ps-1",
                  violationsCount: opts.proctorStatus === "DISQUALIFIED" ? 5 : 0,
                  integrityScore: opts.proctorStatus === "DISQUALIFIED" ? 10 : 100,
                  status: opts.proctorStatus,
                  teacherAction: opts.proctorStatus === "DISQUALIFIED" ? "FORCE_SUBMIT" : null,
                  latestSnapshot: null,
                  createdAt: now,
                  updatedAt: now,
                },
              ]
            : [],
        updateMany: async () => ({ count: 0 }),
      },
      studentGamification: stub.studentGamification,
      xpLedger: stub.xpLedger,
      $transaction: async (cb: (tx: unknown) => Promise<unknown>) => cb(examTx),
    });

    try {
      const req = await buildAuthedRequest(
        "http://localhost/api/student/exams/exam-1/submit",
        student,
        {
          method: "POST",
          body: { answers: { part1: { "q-mc-1": "A" } } },
        }
      );
      const res = await submitExam(req, { params: Promise.resolve({ id: "exam-1" }) });
      return { status: res.status, json: await res.json(), state };
    } finally {
      restore();
    }
  }

  // 1. Valid submission -> 1 correct MCQ = 0.25đ -> 50 + round(2.5) = 53 XP
  const valid = await runSubmitScenario({});
  assert.equal(valid.status, 200);
  assert.equal(valid.json.ok, true);
  assert.equal(valid.json.xpAwarded, 53);
  assert.equal(valid.state.profiles.get(student.id)?.xp, 53);

  // 2. DISQUALIFIED proctor session -> 0 XP awarded
  const disqualified = await runSubmitScenario({ proctorStatus: "DISQUALIFIED" });
  assert.equal(disqualified.status, 200);
  assert.equal(disqualified.json.ok, true);
  assert.equal(disqualified.json.xpAwarded, 0);
  assert.equal(disqualified.state.profiles.get(student.id), undefined);

  // 3. XP ledger DB error is non-fatal -> exam submission still succeeds with xpAwarded: 0
  const nonFatal = await runSubmitScenario({ failXpLedger: true });
  assert.equal(nonFatal.status, 200);
  assert.equal(nonFatal.json.ok, true);
  assert.equal(nonFatal.json.xpAwarded, 0);
});

test("GET /api/classrooms/[id] returns sorted xpLeaderboard and strips student emails for STUDENT viewer", async (t) => {
  const stuA: MockUserRecord = {
    id: "stu-cls-a",
    email: "secret.a@gmail.com",
    fullName: "Pham Minh A",
    role: "STUDENT",
    grade: 12,
    textbookSeries: "KNTT",
    isEmailVerified: true,
    isLocked: false,
    activeSessionId: "sess-cls-a",
    activeDeviceFingerprint: null,
  };
  const stuB: MockUserRecord = {
    id: "stu-cls-b",
    email: "secret.b@gmail.com",
    fullName: "Nguyen Thi B",
    role: "STUDENT",
    grade: 12,
    textbookSeries: "KNTT",
    isEmailVerified: true,
    isLocked: false,
    activeSessionId: "sess-cls-b",
    activeDeviceFingerprint: null,
  };
  const teacher: MockUserRecord = {
    id: "teacher-cls-1",
    email: "gv.hoa@gmail.com",
    fullName: "Thay Hoang",
    role: "TEACHER",
    grade: 12,
    textbookSeries: "KNTT",
    isEmailVerified: true,
    isLocked: false,
    activeSessionId: "sess-teacher-1",
    activeDeviceFingerprint: null,
  };
  const users = new Map([
    [stuA.id, stuA],
    [stuB.id, stuB],
    [teacher.id, teacher],
  ]);

  const state = createInMemoryState();
  const todayKey = getVietnamDateKey(new Date());
  state.profiles.set(stuA.id, {
    userId: stuA.id,
    xp: 320,
    currentStreak: 3,
    longestStreak: 5,
    lastStudyDate: todayKey,
  });
  state.profiles.set(stuB.id, {
    userId: stuB.id,
    xp: 650,
    currentStreak: 4,
    longestStreak: 7,
    lastStudyDate: todayKey,
  });
  state.lessonProgress.set(`${stuB.id}::lesson-ester`, {
    id: "lp-b1",
    userId: stuB.id,
    lessonId: "lesson-ester",
    slug: "ester-va-phan-ung-xa-phong-hoa",
    completedAt: new Date(),
  });
  state.lessonProgress.set(`${stuB.id}::lesson-carb`, {
    id: "lp-b2",
    userId: stuB.id,
    lessonId: "lesson-carb",
    slug: "carbohydrate-glucose-fructose-tinh-bot-cellulose-lop-12",
    completedAt: new Date(),
  });

  const stub = createPrismaDelegateStubs(state, users);
  const joinedAt = new Date("2026-01-01T00:00:00Z");

  const mockClassroom = {
    id: "cls-xp-1",
    name: "Hóa 12A1",
    classCode: "CHEM12",
    grade: 12,
    textbookSeries: "KNTT",
    description: "Lớp ôn thi THPT",
    teacherId: teacher.id,
    isActive: true,
    createdAt: joinedAt,
    teacher: { id: teacher.id, fullName: teacher.fullName, email: teacher.email },
    members: [
      {
        id: "m-a",
        classroomId: "cls-xp-1",
        studentId: stuA.id,
        status: "APPROVED",
        joinedAt,
        student: {
          id: stuA.id,
          fullName: stuA.fullName,
          email: stuA.email,
          grade: stuA.grade,
          textbookSeries: stuA.textbookSeries,
        },
      },
      {
        id: "m-b",
        classroomId: "cls-xp-1",
        studentId: stuB.id,
        status: "APPROVED",
        joinedAt,
        student: {
          id: stuB.id,
          fullName: stuB.fullName,
          email: stuB.email,
          grade: stuB.grade,
          textbookSeries: stuB.textbookSeries,
        },
      },
      {
        id: "m-pending",
        classroomId: "cls-xp-1",
        studentId: "stu-pending",
        status: "PENDING",
        joinedAt,
        student: {
          id: "stu-pending",
          fullName: "Pending Student",
          email: "pending@gmail.com",
          grade: 12,
          textbookSeries: "KNTT",
        },
      },
    ],
    assignments: [],
    announcements: [],
  };

  const restore = patchPrisma({
    user: stub.user,
    classroom: {
      findFirst: async () => ({ id: mockClassroom.id, teacherId: mockClassroom.teacherId }),
      findUnique: async () => mockClassroom,
      findMany: async () => [mockClassroom],
    },
    examSubmission: {
      findMany: async () => [],
    },
    studentGamification: stub.studentGamification,
    lessonProgress: stub.lessonProgress,
  });
  t.after(restore);

  const res = await getClassroomDetail(
    await buildAuthedRequest("http://localhost/api/classrooms/cls-xp-1", stuA),
    { params: Promise.resolve({ id: "cls-xp-1" }) }
  );
  assert.equal(res.status, 200);
  const json = await res.json();
  assert.equal(json.ok, true);
  assert.equal(Array.isArray(json.xpLeaderboard), true);
  // Only APPROVED members appear in xpLeaderboard
  assert.equal(json.xpLeaderboard.length, 2);

  // Sorted by XP DESC: stuB (650 XP, O) -> stuA (320 XP, C)
  assert.equal(json.xpLeaderboard[0].studentId, stuB.id);
  assert.equal(json.xpLeaderboard[0].rank, 1);
  assert.equal(json.xpLeaderboard[0].xp, 650);
  assert.equal(json.xpLeaderboard[0].completedLessons, 2);
  assert.equal(json.xpLeaderboard[0].elementSymbol, "O");
  assert.equal(json.xpLeaderboard[0].isCurrentUser, false);
  assert.equal("email" in json.xpLeaderboard[0], false);

  assert.equal(json.xpLeaderboard[1].studentId, stuA.id);
  assert.equal(json.xpLeaderboard[1].rank, 2);
  assert.equal(json.xpLeaderboard[1].xp, 320);
  assert.equal(json.xpLeaderboard[1].elementSymbol, "C");
  assert.equal(json.xpLeaderboard[1].isCurrentUser, true);
  assert.equal("email" in json.xpLeaderboard[1], false);
});

test("Source hygiene — zero legacy localStorage gamification keys remain in src/", () => {
  const srcRoot = path.join(process.cwd(), "src");
  const files = collectFilesRecursive(srcRoot);
  for (const file of files) {
    const content = fs.readFileSync(file, "utf8");
    const rel = path.relative(process.cwd(), file);
    assert.equal(
      content.includes("chemverse_completed_lessons"),
      false,
      `Legacy key chemverse_completed_lessons still found in ${rel}`
    );
    assert.equal(
      content.includes("chemverse_student_xp_v1"),
      false,
      `Legacy key chemverse_student_xp_v1 still found in ${rel}`
    );
  }
});
