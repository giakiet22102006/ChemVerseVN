import type { AiActionChip, AiPageContext } from "@/lib/ai-tools";

export interface CopilotMessage {
  id: string;
  sender: "user" | "ai";
  content: string;
  actions?: AiActionChip[];
  toolsUsed?: string[];
  createdAt?: string;
}

export const CONTEXT_LABELS: Record<string, string> = {
  lesson: "Bài học hiện tại",
  "virtual-lab": "Phòng thí nghiệm ảo",
  "reaction-chain": "Chuỗi phản ứng",
  "molecular-3d": "Mô hình phân tử 3D",
  "exam-review": "Xem lại bài thi",
  classroom: "Quản lý lớp học",
  "teacher-dashboard": "Bảng điều khiển Giáo viên",
  global: "Trợ lý ChemVerse toàn cục",
};

export function derivePageContext(pathname: string): AiPageContext {
  if (pathname.startsWith("/student/learn/")) {
    const slugSegment = pathname.slice("/student/learn/".length).split("/")[0];
    if (slugSegment) {
      return {
        route: pathname,
        entityType: "lesson",
        entityId: decodeURIComponent(slugSegment),
      };
    }
  }

  if (pathname.startsWith("/student/exam/")) {
    const examSegment = pathname.slice("/student/exam/".length).split("/")[0];
    if (examSegment) {
      return {
        route: pathname,
        entityType: "exam-review",
        entityId: decodeURIComponent(examSegment),
      };
    }
  }

  if (pathname.startsWith("/student/virtual-lab")) {
    return { route: pathname, entityType: "virtual-lab" };
  }

  if (pathname.startsWith("/student/reaction-chains")) {
    return { route: pathname, entityType: "reaction-chain" };
  }

  if (pathname.startsWith("/student/molecular-3d")) {
    return { route: pathname, entityType: "molecular-3d" };
  }

  if (pathname.startsWith("/teacher/classrooms/")) {
    const idSegment = pathname.slice("/teacher/classrooms/".length).split("/")[0];
    if (idSegment) {
      return {
        route: pathname,
        entityType: "classroom",
        entityId: decodeURIComponent(idSegment),
      };
    }
  }

  if (pathname.startsWith("/teacher/dashboard")) {
    return { route: pathname, entityType: "teacher-dashboard" };
  }

  return { route: pathname, entityType: "global" };
}

export function mapHistoryMessages(raw: unknown): CopilotMessage[] {
  if (!Array.isArray(raw)) return [];
  return raw.map((item) => {
    const m = (item && typeof item === "object" ? item : {}) as Record<string, unknown>;
    return {
      id: String(m.id ?? Math.random()),
      sender: m.sender === "user" ? "user" : "ai",
      content: String(m.content ?? ""),
      actions: Array.isArray(m.actions) ? (m.actions as AiActionChip[]) : [],
      toolsUsed: Array.isArray(m.toolsUsed) ? (m.toolsUsed as string[]) : [],
      createdAt: typeof m.createdAt === "string" ? m.createdAt : undefined,
    };
  });
}
