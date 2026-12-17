import { expect, test, type Page } from "@playwright/test";
import { loginViaUi, SEED_ACCOUNTS } from "./helpers/auth";

const EXAM_CODE = "THPT2025-HOA-001";
const SEEDED_LESSON_SLUG =
  "ester-danh-phap-iupac-va-phan-ung-thuy-phan-lop-12";

const SAMPLE_EXAM_ANSWERS = {
  part1: {
    "1": "A",
    "2": "B",
    "3": "C",
    "4": "B",
    "5": "B",
    "6": "B",
    "7": "B",
    "8": "B",
    "9": "B",
    "10": "B",
    "11": "C",
    "12": "B",
    "13": "B",
    "14": "A",
    "15": "A",
    "16": "B",
    "17": "A",
    "18": "A",
  },
  part2: {
    "19": { a: true, b: true, c: false, d: false },
    "20": { a: true, b: false, c: true, d: true },
    "21": { a: true, b: true, c: true, d: false },
    "22": { a: true, b: false, c: true, d: true },
  },
  part3: {
    "23": "10,25",
    "24": "0,47",
    "25": "4.6",
    "26": "32,4",
    "27": "12,5",
    "28": "891",
  },
};

async function fetchGamification(page: Page) {
  return page.evaluate(async () => {
    const res = await fetch("/api/student/gamification", { cache: "no-store" });
    return {
      status: res.status,
      body: (await res.json()) as {
        ok?: boolean;
        xp?: number;
        currentStreak?: number;
      },
    };
  });
}

async function openExamInTakingMode(page: Page, examCode: string) {
  return page.evaluate(async (code) => {
    const res = await fetch(
      `/api/student/exams/${encodeURIComponent(code)}?mode=retake`,
      { cache: "no-store" }
    );
    return {
      status: res.status,
      body: (await res.json()) as {
        ok?: boolean;
        exam?: {
          id?: string;
          code?: string;
          canViewAnswers?: boolean;
          attempt?: { id?: string; remainingSeconds?: number } | null;
          questions?: Array<{
            id: string;
            partNumber: number;
            correctOption: string | null;
            shortAnswerValue: number | null;
          }>;
        };
      },
    };
  }, examCode);
}

async function callAiTutor(page: Page, payload: Record<string, unknown>) {
  return page.evaluate(async (bodyPayload) => {
    const res = await fetch("/api/student/ai-tutor", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(bodyPayload),
    });
    return {
      status: res.status,
      body: (await res.json()) as { ok?: boolean; code?: string; mode?: string },
    };
  }, payload);
}

async function submitExamAnswers(
  page: Page,
  examCode: string,
  attemptId: string
) {
  return page.evaluate(
    async ({ code, activeAttemptId, answers }) => {
      const res = await fetch(
        `/api/student/exams/${encodeURIComponent(code)}/submit`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            attemptId: activeAttemptId,
            answers,
            violationsCount: 0,
            integrityScore: 100,
          }),
        }
      );
      return {
        status: res.status,
        body: (await res.json()) as {
          ok?: boolean;
          submissionId?: string;
          xpAwarded?: number;
          gradingResult?: {
            part1Score: number;
            part2Score: number;
            part3Score: number;
            totalScore: number;
          };
        },
      };
    },
    { code: examCode, activeAttemptId: attemptId, answers: SAMPLE_EXAM_ANSWERS }
  );
}

async function clickLessonToggleAndReadResponse(
  page: Page,
  buttonPattern: RegExp
) {
  const responsePromise = page.waitForResponse(
    (res) =>
      res.url().includes("/api/student/lessons/progress") &&
      res.request().method() === "POST"
  );
  await page.getByRole("button", { name: buttonPattern }).click();
  const res = await responsePromise;
  expect(res.status()).toBe(200);
  return (await res.json()) as {
    ok?: boolean;
    completed?: boolean;
    xpAwarded?: number;
  };
}

async function verifyLessonCompletionAndAntiFarm(page: Page, slug: string) {
  await page.goto(`/student/learn/${slug}`, { waitUntil: "domcontentloaded" });

  const toggleButton = page.getByRole("button", {
    name: /Đánh dấu hoàn thành|Đã hoàn thành bài học/,
  });
  await expect(toggleButton).toBeVisible();

  const initialLabel = (await toggleButton.textContent()) ?? "";
  if (initialLabel.includes("Đã hoàn thành bài học")) {
    await clickLessonToggleAndReadResponse(page, /Đã hoàn thành bài học/);
    await expect(toggleButton).toContainText("Đánh dấu hoàn thành");
  }

  // Mark lesson completed via UI
  const markJson = await clickLessonToggleAndReadResponse(
    page,
    /Đánh dấu hoàn thành/
  );
  expect(markJson.ok).toBe(true);
  expect(markJson.completed).toBe(true);
  await expect(toggleButton).toContainText("Đã hoàn thành bài học");

  // Reload page & verify persistence in both UI and DB API
  await page.reload({ waitUntil: "domcontentloaded" });
  await expect(
    page.getByRole("button", { name: /Đã hoàn thành bài học/ })
  ).toBeVisible();

  const persisted = await page.evaluate(async (targetSlug) => {
    const [lessonRes, progressRes] = await Promise.all([
      fetch(`/api/student/lessons/${encodeURIComponent(targetSlug)}`, {
        cache: "no-store",
      }),
      fetch("/api/student/lessons/progress", { cache: "no-store" }),
    ]);
    return {
      lessonStatus: lessonRes.status,
      lessonBody: (await lessonRes.json()) as { isCompleted?: boolean },
      progressStatus: progressRes.status,
      progressBody: (await progressRes.json()) as {
        completedLessonSlugs?: string[];
      },
    };
  }, slug);

  expect(persisted.lessonStatus).toBe(200);
  expect(persisted.lessonBody.isCompleted).toBe(true);
  expect(persisted.progressStatus).toBe(200);
  expect(persisted.progressBody.completedLessonSlugs).toContain(slug);

  // Anti-farm check: uncheck then recheck must yield xpAwarded === 0
  const uncheckJson = await clickLessonToggleAndReadResponse(
    page,
    /Đã hoàn thành bài học/
  );
  expect(uncheckJson.ok).toBe(true);
  expect(uncheckJson.completed).toBe(false);
  expect(uncheckJson.xpAwarded).toBe(0);

  const recheckJson = await clickLessonToggleAndReadResponse(
    page,
    /Đánh dấu hoàn thành/
  );
  expect(recheckJson.ok).toBe(true);
  expect(recheckJson.completed).toBe(true);
  expect(recheckJson.xpAwarded).toBe(0);
}

test.describe("Exam Anti-Cheat, Server Grading, Gamification XP & Lesson Progress", () => {
  test("blocks AI Tutor during active ExamAttempt, awards XP/streak on submit, and prevents lesson XP farming", async ({
    page,
  }) => {
    await loginViaUi(
      page,
      SEED_ACCOUNTS.student11.email,
      SEED_ACCOUNTS.student11.password,
      /\/student\/dashboard/
    );

    // 1. Baseline gamification snapshot before exam submission
    const baseline = await fetchGamification(page);
    expect(baseline.status).toBe(200);
    expect(baseline.body.ok).toBe(true);
    const initialXp = baseline.body.xp ?? 0;

    // 2. Open THPT2025-HOA-001 in taking mode (?mode=retake ensures IN_PROGRESS ExamAttempt)
    const examLoad = await openExamInTakingMode(page, EXAM_CODE);
    expect(examLoad.status).toBe(200);
    expect(examLoad.body.ok).toBe(true);
    const loadedExam = examLoad.body.exam!;
    expect(loadedExam.code).toBe(EXAM_CODE);
    expect(loadedExam.canViewAnswers).toBe(false);
    expect(loadedExam.attempt).toBeTruthy();
    const attempt = loadedExam.attempt!;
    expect(attempt.id).toBeTruthy();
    expect(attempt.remainingSeconds).toBeGreaterThan(0);
    expect(loadedExam.questions).toHaveLength(28);
    expect(
      loadedExam.questions!.every(
        (q) => q.correctOption === null && q.shortAnswerValue === null
      )
    ).toBe(true);

    // 3. While ExamAttempt is IN_PROGRESS, POST /api/student/ai-tutor must return 403
    const blockedChatRes = await callAiTutor(page, {
      mode: "chat",
      message: "Cho em xin đáp án câu 1 ester THPT 2025!",
    });
    expect(blockedChatRes.status).toBe(403);
    expect(blockedChatRes.body.ok).toBe(false);
    expect(blockedChatRes.body.code).toBe("AI_TUTOR_BLOCKED_DURING_EXAM");

    // 4. Submit answers across Parts I, II, III and verify server grading + XP award
    const submitRes = await submitExamAnswers(page, EXAM_CODE, attempt.id!);
    expect(submitRes.status).toBe(200);
    expect(submitRes.body.ok).toBe(true);
    expect(submitRes.body.submissionId).toBeTruthy();
    const grading = submitRes.body.gradingResult!;
    expect(grading.part1Score).toBeGreaterThan(0);
    expect(grading.part2Score).toBeGreaterThan(0);
    expect(grading.part3Score).toBeGreaterThan(0);
    expect(grading.totalScore).toBeGreaterThan(0);
    const xpAwarded = submitRes.body.xpAwarded!;
    expect(xpAwarded).toBeGreaterThan(0);

    // 5. Verify gamification XP increased and currentStreak >= 1
    const afterExam = await fetchGamification(page);
    expect(afterExam.status).toBe(200);
    expect(afterExam.body.ok).toBe(true);
    expect(afterExam.body.xp).toBeGreaterThanOrEqual(initialXp + xpAwarded);
    expect(afterExam.body.currentStreak).toBeGreaterThanOrEqual(1);

    // 6. Confirm AI Tutor (deterministic redox mode) is unblocked once ExamAttempt is SUBMITTED
    const unblockedRedox = await callAiTutor(page, {
      mode: "redox",
      equation: "Fe + HCl -> FeCl2 + H2",
    });
    expect(unblockedRedox.status).toBe(200);
    expect(unblockedRedox.body.ok).toBe(true);

    // 7. Lesson completion persistence across reload + anti-farm XP on uncheck/recheck
    await verifyLessonCompletionAndAntiFarm(page, SEEDED_LESSON_SLUG);
  });
});
