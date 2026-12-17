import { PrismaClient } from "@prisma/client";
import { expect, test } from "@playwright/test";
import { createAuthedApiClient, SEED_ACCOUNTS } from "./helpers/auth";

// Valid 1x1 transparent PNG (67 bytes — well within 80KB inline fallback & 200KB cap)
const VALID_TINY_PNG_DATA_URL =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aRX0AAAAASUVORK5CYII=";

test.describe("Live Classroom Proctoring & Snapshot Privacy Wipe", () => {
  test("tracks ACTIVE session + snapshot proxy + WARNING action and wipes snapshot on SUBMITTED", async ({
    baseURL,
  }) => {
    const resolvedBaseURL = baseURL || "http://127.0.0.1:3000";
    const teacherClient = await createAuthedApiClient(
      resolvedBaseURL,
      SEED_ACCOUNTS.teacher.email,
      SEED_ACCOUNTS.teacher.password,
      "E2E Proctoring Teacher"
    );
    const studentClient = await createAuthedApiClient(
      resolvedBaseURL,
      SEED_ACCOUNTS.student12.email,
      SEED_ACCOUNTS.student12.password,
      "E2E Proctoring Student"
    );
    const prisma = new PrismaClient();

    let classroomId: string | null = null;
    let createdSubmissionId: string | null = null;
    let createdAttemptId: string | null = null;

    try {
      // 1. Resolve seeded CHEM12 classroom & its first assignment
      const classroomRes = await teacherClient.context.get(
        "/api/classrooms/CHEM12"
      );
      expect(classroomRes.status()).toBe(200);
      const classroomJson = (await classroomRes.json()) as {
        ok?: boolean;
        classroom?: { id: string; classCode: string };
        assignments?: Array<{ id: string; examId: string; title: string }>;
      };
      expect(classroomJson.ok).toBe(true);
      expect(classroomJson.classroom?.id).toBeTruthy();
      expect(classroomJson.assignments?.length ?? 0).toBeGreaterThan(0);

      classroomId = classroomJson.classroom!.id;
      const assignment = classroomJson.assignments![0];

      // Clear any leftover proctor sessions in CHEM12 before test
      const clearBeforeRes = await teacherClient.context.delete(
        `/api/classrooms/${classroomId}/proctoring`
      );
      expect(clearBeforeRes.status()).toBe(200);

      // Ensure no prior test submission blocks the assignment attempt on reruns
      await prisma.examAttempt.deleteMany({
        where: {
          userId: studentClient.user.id,
          assignmentId: assignment.id,
        },
      });
      await prisma.examSubmission.deleteMany({
        where: {
          userId: studentClient.user.id,
          assignmentId: assignment.id,
        },
      });

      // 2. Student opens the assigned exam to create a real assignment-scoped ExamAttempt
      const startExamRes = await studentClient.context.get(
        `/api/student/exams/${assignment.examId}?classroomId=${classroomId}&assignmentId=${assignment.id}`
      );
      expect(startExamRes.status()).toBe(200);
      const startExamJson = (await startExamRes.json()) as {
        ok?: boolean;
        exam?: { attempt?: { id: string } | null };
      };
      expect(startExamJson.ok).toBe(true);
      expect(startExamJson.exam?.attempt?.id).toBeTruthy();
      createdAttemptId = startExamJson.exam!.attempt!.id;

      // 3. Student starts proctored session with telemetry + violation + valid PNG snapshot
      const proctorPostRes = await studentClient.context.post(
        `/api/classrooms/${classroomId}/proctoring`,
        {
          data: {
            assignmentId: assignment.id,
            examId: assignment.examId,
            eventType: "SESSION_START",
            status: "ACTIVE",
            currentQuestion: 4,
            totalQuestions: 28,
            timeLeftSeconds: 2700,
            violationsCount: 1,
            integrityScore: 85,
            cameraActive: true,
            violationType: "TAB_SWITCH",
            violationDetail: "E2E test: Rời cửa sổ phòng thi",
            snapshotBase64: VALID_TINY_PNG_DATA_URL,
          },
        }
      );
      expect(proctorPostRes.status()).toBe(200);
      const proctorPostJson = (await proctorPostRes.json()) as {
        ok?: boolean;
        sessionId?: string;
        status?: string;
      };
      expect(proctorPostJson.ok).toBe(true);
      expect(proctorPostJson.sessionId).toBeTruthy();
      expect(proctorPostJson.status).toBe("ACTIVE");

      const sessionId = proctorPostJson.sessionId!;

      // 4. Teacher queries proctoring dashboard API -> sees ACTIVE session & proxy snapshot URL
      const teacherListRes = await teacherClient.context.get(
        `/api/classrooms/${classroomId}/proctoring`
      );
      expect(teacherListRes.status()).toBe(200);
      const teacherListJson = (await teacherListRes.json()) as {
        ok?: boolean;
        sessions?: Array<{
          id: string;
          studentEmail: string;
          status: string;
          violationsCount: number;
          integrityScore: number;
          latestSnapshot: string | null;
          teacherAction: string | null;
          teacherMessage: string | null;
          eventsLog: Array<{ type?: string }>;
        }>;
      };
      expect(teacherListJson.ok).toBe(true);

      const activeSession = teacherListJson.sessions?.find(
        (s) => s.id === sessionId
      );
      expect(activeSession).toBeTruthy();
      expect(activeSession!.status).toBe("ACTIVE");
      expect(activeSession!.studentEmail).toBe(SEED_ACCOUNTS.student12.email);
      expect(activeSession!.violationsCount).toBeGreaterThanOrEqual(1);
      expect(activeSession!.integrityScore).toBeLessThanOrEqual(85);
      expect(activeSession!.eventsLog[0]?.type).toBe("TAB_SWITCH");
      expect(activeSession!.latestSnapshot).toContain(
        `/api/classrooms/${classroomId}/proctoring/snapshot?sessionId=${encodeURIComponent(sessionId)}`
      );

      // 5. Teacher fetches snapshot via authenticated proxy route -> HTTP 200 image
      const snapshotRes = await teacherClient.context.get(
        activeSession!.latestSnapshot!
      );
      expect(snapshotRes.status()).toBe(200);
      expect(snapshotRes.headers()["content-type"]).toMatch(/^image\/png/);
      const snapshotBytes = await snapshotRes.body();
      expect(snapshotBytes.byteLength).toBeGreaterThan(0);

      // 6. Teacher issues WARNING action to the active proctor session
      const warningMessage = "Cảnh báo E2E: Vui lòng tập trung làm bài thi!";
      const warnRes = await teacherClient.context.patch(
        `/api/classrooms/${classroomId}/proctoring`,
        {
          data: {
            sessionId,
            action: "WARNING",
            message: warningMessage,
          },
        }
      );
      expect(warnRes.status()).toBe(200);
      const warnJson = (await warnRes.json()) as {
        ok?: boolean;
        session?: {
          teacherAction?: string | null;
          teacherMessage?: string | null;
        };
      };
      expect(warnJson.ok).toBe(true);
      expect(warnJson.session?.teacherAction).toBe("WARNING");
      expect(warnJson.session?.teacherMessage).toBe(warningMessage);

      // 7. Student submits the assignment exam -> session transitions to SUBMITTED and latestSnapshot is wiped to null
      const submitRes = await studentClient.context.post(
        `/api/student/exams/${assignment.examId}/submit`,
        {
          data: {
            classroomId,
            assignmentId: assignment.id,
            attemptId: createdAttemptId,
            answers: {
              part1: { "1": "A", "2": "B" },
              part2: {},
              part3: {},
            },
            violationsCount: 1,
            integrityScore: 85,
          },
        }
      );
      expect(submitRes.status()).toBe(200);
      const submitJson = (await submitRes.json()) as {
        ok?: boolean;
        submissionId?: string;
      };
      expect(submitJson.ok).toBe(true);
      createdSubmissionId = submitJson.submissionId ?? null;

      // 8. Teacher verifies SUBMITTED status & privacy wipe (latestSnapshot === null and snapshot route 404)
      const afterSubmitListRes = await teacherClient.context.get(
        `/api/classrooms/${classroomId}/proctoring`
      );
      expect(afterSubmitListRes.status()).toBe(200);
      const afterSubmitListJson = (await afterSubmitListRes.json()) as {
        ok?: boolean;
        sessions?: Array<{
          id: string;
          status: string;
          cameraActive: boolean;
          latestSnapshot: string | null;
        }>;
      };
      const submittedSession = afterSubmitListJson.sessions?.find(
        (s) => s.id === sessionId
      );
      expect(submittedSession).toBeTruthy();
      expect(submittedSession!.status).toBe("SUBMITTED");
      expect(submittedSession!.cameraActive).toBe(false);
      expect(submittedSession!.latestSnapshot).toBeNull();

      const wipedSnapshotRes = await teacherClient.context.get(
        `/api/classrooms/${classroomId}/proctoring/snapshot?sessionId=${encodeURIComponent(sessionId)}`
      );
      expect(wipedSnapshotRes.status()).toBe(404);
    } finally {
      if (classroomId) {
        await teacherClient.context
          .delete(`/api/classrooms/${classroomId}/proctoring`)
          .catch(() => {});
      }
      if (createdAttemptId) {
        await prisma.examAttempt
          .deleteMany({ where: { id: createdAttemptId } })
          .catch(() => {});
      }
      if (createdSubmissionId) {
        await prisma.examSubmission
          .deleteMany({ where: { id: createdSubmissionId } })
          .catch(() => {});
      }
      await prisma.$disconnect();
      await teacherClient.dispose();
      await studentClient.dispose();
    }
  });
});
