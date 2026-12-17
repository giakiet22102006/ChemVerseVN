import crypto from "crypto";
import { Prisma } from "@prisma/client";

const EXAM_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

/**
 * Generates a collision-resistant exam code using CSPRNG (`crypto.randomInt`).
 */
export function generateRandomExamCode(prefix: string, suffixLength = 6): string {
  let suffix = "";
  for (let i = 0; i < suffixLength; i += 1) {
    suffix += EXAM_CODE_ALPHABET[crypto.randomInt(0, EXAM_CODE_ALPHABET.length)];
  }
  const cleanPrefix = prefix.replace(/-+$/, "");
  return `${cleanPrefix}-${suffix}`;
}

/**
 * Detects Prisma unique constraint violations (P2002) targeting the Exam `code` column.
 */
export function isPrismaExamCodeConflict(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const prismaErr = err as { code?: unknown; meta?: { target?: unknown } };
  const isKnownP2002 =
    err instanceof Prisma.PrismaClientKnownRequestError
      ? err.code === "P2002"
      : prismaErr.code === "P2002";
  if (!isKnownP2002) return false;

  const target = prismaErr.meta?.target;
  if (Array.isArray(target)) {
    return target.includes("code");
  }
  if (typeof target === "string") {
    return target.toLowerCase().includes("code");
  }
  return true;
}

/**
 * Creates an exam with a CSPRNG-generated code, retrying up to `maxRetries` times
 * on Prisma `P2002` collisions for the `code` unique index.
 */
export async function createExamWithUniqueCode<T>(
  prefix: string,
  createFn: (code: string) => Promise<T>,
  maxRetries = 5
): Promise<T> {
  const attempts = Math.max(1, Math.floor(maxRetries));
  let lastError: unknown;

  for (let attempt = 0; attempt < attempts; attempt += 1) {
    const code = generateRandomExamCode(prefix);
    try {
      return await createFn(code);
    } catch (err) {
      if (isPrismaExamCodeConflict(err)) {
        lastError = err;
        continue;
      }
      throw err;
    }
  }

  throw lastError ?? new Error("Không thể khởi tạo mã đề thi duy nhất sau nhiều lần thử.");
}
