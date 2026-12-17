import { SessionStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { evaluateDistributedRateLimit } from "@/lib/redis";
import { logStructuredEvent } from "@/lib/observability";

const RETENTION_THROTTLE_WINDOW_SECONDS = 6 * 60 * 60; // 6 hours
const ONE_HOUR_MS = 60 * 60 * 1000;
const ONE_DAY_MS = 24 * ONE_HOUR_MS;

export interface RetentionPruneSummary {
  skipped: boolean;
  deletedVerificationTokens: number;
  deletedOtpEmails: number;
  deletedSecurityAlertEmails: number;
  deletedSessionLogs: number;
  deletedProctorSessions: number;
}

/**
 * Prunes expired operational records to keep Postgres storage bounded during school pilot.
 * Throttled globally to at most once every 6 hours via Redis (or in-memory fallback).
 *
 * Safety invariants:
 * - NEVER deletes `SimulatedEmail` rows with `category === "CONTACT_INQUIRY"`.
 * - NEVER deletes `SessionLog` rows with `status === "ACTIVE"`.
 * - NEVER deletes `SessionLog` rows with `sessionId` starting with `"pwreset-"`.
 * - NEVER deletes `SessionLog` rows with `sessionId` starting with `"emlock-used-"` within 48h.
 * - NEVER deletes `LiveProctorSession` rows with `status === "ACTIVE"`.
 */
export async function pruneExpiredOperationalRecords(options?: {
  force?: boolean;
  now?: Date;
}): Promise<RetentionPruneSummary> {
  if (!options?.force) {
    const lock = await evaluateDistributedRateLimit({
      bucketKey: "retention:prune-operational-records",
      limit: 1,
      windowSeconds: RETENTION_THROTTLE_WINDOW_SECONDS,
    });
    if (!lock.allowed) {
      return {
        skipped: true,
        deletedVerificationTokens: 0,
        deletedOtpEmails: 0,
        deletedSecurityAlertEmails: 0,
        deletedSessionLogs: 0,
        deletedProctorSessions: 0,
      };
    }
  }

  const now = options?.now ?? new Date();
  const nowMs = now.getTime();
  const verificationCutoff = new Date(nowMs - ONE_DAY_MS);
  const otpEmailCutoff = new Date(nowMs - 7 * ONE_DAY_MS);
  const securityAlertCutoff = new Date(nowMs - 90 * ONE_DAY_MS);
  const sessionCutoff = new Date(nowMs - 30 * ONE_DAY_MS);
  const emergencyLockGuardCutoff = new Date(nowMs - 48 * ONE_HOUR_MS);

  const [tokensRes, otpEmailsRes, alertEmailsRes, sessionLogsRes, proctorRes] =
    await Promise.all([
      prisma.verificationToken.deleteMany({
        where: {
          expiresAt: { lt: verificationCutoff },
        },
      }),
      prisma.simulatedEmail.deleteMany({
        where: {
          category: { in: ["REGISTER_OTP", "RESET_PASSWORD_OTP"] },
          createdAt: { lt: otpEmailCutoff },
        },
      }),
      prisma.simulatedEmail.deleteMany({
        where: {
          category: "SECURITY_NEW_DEVICE_ALERT",
          createdAt: { lt: securityAlertCutoff },
        },
      }),
      prisma.sessionLog.deleteMany({
        where: {
          status: { not: SessionStatus.ACTIVE },
          loginAt: { lt: sessionCutoff },
          NOT: [
            { sessionId: { startsWith: "pwreset-" } },
            {
              AND: [
                { sessionId: { startsWith: "emlock-used-" } },
                { loginAt: { gte: emergencyLockGuardCutoff } },
              ],
            },
          ],
        },
      }),
      prisma.liveProctorSession.deleteMany({
        where: {
          status: { not: "ACTIVE" },
          updatedAt: { lt: sessionCutoff },
        },
      }),
    ]);

  const summary: RetentionPruneSummary = {
    skipped: false,
    deletedVerificationTokens: tokensRes.count,
    deletedOtpEmails: otpEmailsRes.count,
    deletedSecurityAlertEmails: alertEmailsRes.count,
    deletedSessionLogs: sessionLogsRes.count,
    deletedProctorSessions: proctorRes.count,
  };

  logStructuredEvent("info", "retention_operational_records_pruned", {
    ...summary,
  });

  return summary;
}
