import crypto from "crypto";
import { prisma } from "./prisma";

export type {
  ClassroomGradebookSummary,
  ClassroomStudentRow,
  GradeableSubmissionLike,
  GradebookClassroomInput,
  GradebookSubmissionInput,
  StudentAssignmentGradeItem,
} from "./classroom-helpers/gradebook";

export {
  buildClassroomGradebookCsv,
  buildClassroomGradebookSummary,
  computeClassroomGradebookAndRankings,
  computeClassroomGradebooksBatch,
  selectSubmissionByGradingMethod,
} from "./classroom-helpers/gradebook";

export type { ClassroomMisconceptionStat } from "./classroom-helpers/misconceptions";
export { computeClassroomMisconceptions } from "./classroom-helpers/misconceptions";

const CLASS_CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

/**
 * Sinh mã lớp học 6 ký tự viết hoa duy nhất (VD: "CHEM12", "K25H8A")
 */
export async function generateUniqueClassCode(preferredCode?: string): Promise<string> {
  if (preferredCode) {
    const cleaned = preferredCode
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, "")
      .slice(0, 6);
    if (cleaned.length === 6) {
      const existing = await prisma.classroom.findUnique({
        where: { classCode: cleaned },
        select: { id: true },
      });
      if (!existing) {
        return cleaned;
      }
    }
  }

  for (let attempt = 0; attempt < 20; attempt++) {
    let code = "";
    for (let i = 0; i < 6; i++) {
      const idx = crypto.randomInt(0, CLASS_CODE_CHARS.length);
      code += CLASS_CODE_CHARS[idx];
    }
    const existing = await prisma.classroom.findUnique({
      where: { classCode: code },
      select: { id: true },
    });
    if (!existing) {
      return code;
    }
  }

  return "CV" + Date.now().toString(36).toUpperCase().slice(-4).padStart(4, "0");
}

/**
 * Xác thực URL đính kèm bảng tin lớp học chống XSS (chỉ cho phép http:, https: hoặc route nội bộ bắt đầu bằng /).
 */
export function validateAnnouncementAttachmentUrl(
  rawUrl: unknown
): { ok: true; url: string | null } | { ok: false; error: string } {
  if (rawUrl === null || rawUrl === undefined) return { ok: true, url: null };
  const trimmed = String(rawUrl).trim();
  if (!trimmed) return { ok: true, url: null };

  if (/[\s\x00-\x1f]/.test(trimmed)) {
    return {
      ok: false,
      error: "Liên kết đính kèm không hợp lệ (chứa khoảng trắng hoặc ký tự điều khiển).",
    };
  }

  if (trimmed.startsWith("/") && !trimmed.startsWith("//") && !trimmed.startsWith("/\\")) {
    return { ok: true, url: trimmed };
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return {
        ok: false,
        error: "Liên kết đính kèm chỉ hỗ trợ http:// hoặc https:// (từ chối javascript:, data:, v.v.).",
      };
    }
    return { ok: true, url: parsed.toString() };
  } catch {
    return {
      ok: false,
      error: "Định dạng URL đính kèm không hợp lệ. Chỉ hỗ trợ http://, https:// hoặc đường dẫn nội bộ.",
    };
  }
}

/**
 * Tìm lớp học theo ID hoặc theo mã lớp 6 ký tự (classCode)
 */
export async function resolveClassroomByIdOrCode(idOrCode: string) {
  const cleaned = idOrCode.trim();
  return prisma.classroom.findFirst({
    where: {
      OR: [{ id: cleaned }, { classCode: cleaned.toUpperCase() }],
    },
  });
}
