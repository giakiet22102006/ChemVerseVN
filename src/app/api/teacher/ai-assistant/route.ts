import { NextRequest, NextResponse } from "next/server";
import { requireAuthenticatedApi } from "@/lib/session-guard";
import { prisma } from "@/lib/prisma";
import { captureServerException } from "@/lib/observability";
import {
  askSocraticChemistryTutor,
  checkAiRateLimit,
  AiChatHistoryItem,
} from "@/lib/gemini";
import { AiActionChip, AiPageContext } from "@/lib/ai-tools";

export const dynamic = "force-dynamic";

const MAX_MESSAGE_LENGTH = 2000;

const TEACHER_ASSISTANT_SYSTEM_INSTRUCTION = `Bạn là "Trợ lý Giảng dạy & Quản trị Lớp học ChemVerse VN" — Chuyên gia cố vấn sư phạm Hóa học THPT theo Chương trình GDPT 2018 (Lớp 10, 11, 12) và định dạng Đề thi Tốt nghiệp THPT 2025.

Nhiệm vụ cốt lõi hỗ trợ Giáo viên:
1. Phân tích số liệu thực tế của lớp học và học sinh bằng các Teacher Tools (\`get_teacher_classrooms\`, \`get_classroom_analytics_summary\`, \`get_classroom_student_performance\`, \`get_curriculum_topics_and_lessons\`). TUYỆT ĐỐI KHÔNG tự bịa số liệu điểm số, tỷ lệ sai hay tên học sinh nếu chưa gọi tool kiểm chứng.
2. Nhận diện lỗ hổng kiến thức và nhóm bẫy học sinh hay mắc (IUPAC_NOMENCLATURE, LAB_PRACTICAL, CONSERVATION_FORMULA, EFFICIENCY_ROUNDING).
3. Đề xuất kế hoạch bồi dưỡng, bài tập bù lỗ hổng, và nháp thông báo/nhận xét gửi lớp ngắn gọn, sư phạm, khích lệ.
4. Khi gợi ý điều hướng trong ChemVerse VN, sử dụng \`recommend_app_actions\` hoặc link Markdown nội bộ hợp lệ (\`/teacher/...\`, \`/student/learn/...\`, \`/tools/...\`).

Quy tắc trình bày:
- Mọi công thức hóa học và phương trình phản ứng PHẢI bọc trong KaTeX: $\\ce{...}$ hoặc $$\\ce{...}$$.
- Sử dụng danh pháp IUPAC chuẩn GDPT 2018.
- Trình bày súc tích, có cấu trúc rõ ràng (Tiêu đề, gạch đầu dòng, bảng/tóm tắt số liệu).`;

function parseJsonArray<T>(raw: string | null | undefined): T[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

function formatMessageRecord(m: {
  id: string;
  conversationId: string;
  sender: string;
  content: string;
  actionsJson: string | null;
  toolsUsedJson: string | null;
  createdAt: Date;
}) {
  return {
    id: m.id,
    conversationId: m.conversationId,
    sender: m.sender,
    content: m.content,
    actions: parseJsonArray<AiActionChip>(m.actionsJson),
    toolsUsed: parseJsonArray<string>(m.toolsUsedJson),
    createdAt: m.createdAt,
  };
}

export async function GET(req: NextRequest) {
  const auth = await requireAuthenticatedApi(req, ["TEACHER", "ADMIN"]);
  if (!auth.ok) {
    return auth.response;
  }

  try {
    const conversationId =
      req.nextUrl.searchParams.get("conversationId")?.trim() || "";

    if (conversationId) {
      const conversation = await prisma.aiConversation.findUnique({
        where: { id: conversationId },
        include: {
          messages: {
            orderBy: { createdAt: "desc" },
            take: 40,
          },
        },
      });

      if (!conversation || conversation.roleScope !== "TEACHER") {
        return NextResponse.json(
          { ok: false, error: "Không tìm thấy cuộc hội thoại trợ lý giáo viên." },
          { status: 404 }
        );
      }

      if (conversation.userId !== auth.user.id) {
        return NextResponse.json(
          { ok: false, error: "Bạn không có quyền truy cập cuộc hội thoại này." },
          { status: 403 }
        );
      }

      return NextResponse.json({
        ok: true,
        conversation: {
          id: conversation.id,
          title: conversation.title,
          contextType: conversation.contextType,
          contextId: conversation.contextId,
          createdAt: conversation.createdAt,
          updatedAt: conversation.updatedAt,
        },
        messages: [...conversation.messages].reverse().map(formatMessageRecord),
      });
    }

    const conversations = await prisma.aiConversation.findMany({
      where: {
        userId: auth.user.id,
        roleScope: "TEACHER",
      },
      orderBy: { updatedAt: "desc" },
      take: 20,
      select: {
        id: true,
        title: true,
        contextType: true,
        contextId: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    const activeConversation = conversations[0] || null;
    let messages: ReturnType<typeof formatMessageRecord>[] = [];

    if (activeConversation) {
      const latestMessages = await prisma.aiMessage.findMany({
        where: { conversationId: activeConversation.id },
        orderBy: { createdAt: "desc" },
        take: 40,
      });
      messages = [...latestMessages].reverse().map(formatMessageRecord);
    }

    return NextResponse.json({
      ok: true,
      conversations,
      conversation: activeConversation,
      messages,
    });
  } catch (error) {
    void captureServerException(error, { route: "GET /api/teacher/ai-assistant" });
    return NextResponse.json(
      { ok: false, error: "Lỗi tải lịch sử Trợ lý Giáo viên." },
      { status: 500 }
    );
  }
}

async function resolveTeacherPageContext(
  rawPageContext: unknown,
  user: { id: string; role: string }
): Promise<{ ok: true; pageContext: AiPageContext | undefined } | { ok: false; response: NextResponse }> {
  if (!rawPageContext || typeof rawPageContext !== "object") {
    return { ok: true, pageContext: undefined };
  }

  const ctx = rawPageContext as Record<string, unknown>;
  const route = typeof ctx.route === "string" ? ctx.route.slice(0, 200) : undefined;
  const entityType = typeof ctx.entityType === "string" ? ctx.entityType.slice(0, 60) : undefined;
  const entityId = typeof ctx.entityId === "string" ? ctx.entityId.slice(0, 120) : undefined;
  let title = typeof ctx.title === "string" ? ctx.title.slice(0, 200) : undefined;
  let summary = typeof ctx.summary === "string" ? ctx.summary.slice(0, 500) : undefined;

  if (entityType === "classroom" && entityId) {
    const classroom = await prisma.classroom.findUnique({
      where: { id: entityId },
      select: {
        id: true,
        name: true,
        classCode: true,
        grade: true,
        textbookSeries: true,
        teacherId: true,
      },
    });

    if (!classroom) {
      return {
        ok: false,
        response: NextResponse.json(
          { ok: false, error: "Không tìm thấy lớp học được tham chiếu." },
          { status: 404 }
        ),
      };
    }

    if (user.role !== "ADMIN" && classroom.teacherId !== user.id) {
      return {
        ok: false,
        response: NextResponse.json(
          { ok: false, error: "FORBIDDEN_CLASSROOM_ACCESS: Bạn không quản lý lớp học này." },
          { status: 403 }
        ),
      };
    }

    title = classroom.name;
    summary = `Lớp ${classroom.name} (Mã: ${classroom.classCode}, Khối ${classroom.grade}, Bộ sách ${classroom.textbookSeries})`;
  }

  return {
    ok: true,
    pageContext: { route, entityType, entityId, title, summary },
  };
}

async function loadOrCreateTeacherConversation(params: {
  conversationId: unknown;
  userId: string;
  trimmedMessage: string;
  pageContext: AiPageContext | undefined;
}): Promise<{ ok: true; conversationId: string } | { ok: false; response: NextResponse }> {
  const { conversationId, userId, trimmedMessage, pageContext } = params;
  const existing = conversationId
    ? await prisma.aiConversation.findUnique({ where: { id: String(conversationId) } })
    : null;

  if (conversationId && !existing) {
    return {
      ok: false,
      response: NextResponse.json({ ok: false, error: "Không tìm thấy cuộc hội thoại." }, { status: 404 }),
    };
  }
  if (existing && existing.userId !== userId) {
    return {
      ok: false,
      response: NextResponse.json(
        { ok: false, error: "Bạn không có quyền truy cập cuộc hội thoại này." },
        { status: 403 }
      ),
    };
  }
  if (existing) {
    return { ok: true, conversationId: existing.id };
  }

  const created = await prisma.aiConversation.create({
    data: {
      userId,
      roleScope: "TEACHER",
      title: trimmedMessage.slice(0, 80),
      persona: "socratic",
      contextType: pageContext?.entityType || "teacher-dashboard",
      contextId: pageContext?.entityId || null,
    },
    select: { id: true },
  });
  return { ok: true, conversationId: created.id };
}

export async function POST(req: NextRequest) {
  const auth = await requireAuthenticatedApi(req, ["TEACHER", "ADMIN"]);
  if (!auth.ok) {
    return auth.response;
  }

  const rateLimit = await checkAiRateLimit(auth.user.id, 25, 60000);
  if (!rateLimit.allowed) {
    return NextResponse.json(
      {
        ok: false,
        error: `Bạn đang gửi yêu cầu quá nhanh. Vui lòng thử lại sau ${rateLimit.retryAfterSeconds ?? 60} giây.`,
        retryAfterSeconds: rateLimit.retryAfterSeconds,
      },
      { status: 429 }
    );
  }

  try {
    const body = await req.json();
    const { conversationId, message, pageContext: rawPageContext } = body ?? {};

    const trimmedMessage = typeof message === "string" ? message.trim() : "";
    if (!trimmedMessage) {
      return NextResponse.json(
        { ok: false, error: "Vui lòng nhập yêu cầu hỗ trợ giảng dạy." },
        { status: 400 }
      );
    }

    if (trimmedMessage.length > MAX_MESSAGE_LENGTH) {
      return NextResponse.json(
        {
          ok: false,
          error: `Nội dung vượt quá giới hạn ${MAX_MESSAGE_LENGTH} ký tự.`,
        },
        { status: 400 }
      );
    }

    const contextRes = await resolveTeacherPageContext(rawPageContext, auth.user);
    if (!contextRes.ok) {
      return contextRes.response;
    }
    const pageContext = contextRes.pageContext;

    const convRes = await loadOrCreateTeacherConversation({
      conversationId,
      userId: auth.user.id,
      trimmedMessage,
      pageContext,
    });
    if (!convRes.ok) {
      return convRes.response;
    }
    const activeConversationId = convRes.conversationId;

    const recentMessages = await prisma.aiMessage.findMany({
      where: { conversationId: activeConversationId },
      orderBy: { createdAt: "desc" },
      take: 10,
      select: { sender: true, content: true },
    });

    const history: AiChatHistoryItem[] = [...recentMessages]
      .reverse()
      .map((m) => ({
        sender: m.sender === "ai" ? "ai" : "user",
        content: m.content,
      }));

    await prisma.aiMessage.create({
      data: {
        conversationId: activeConversationId,
        sender: "user",
        content: trimmedMessage,
        pageContextJson: pageContext ? JSON.stringify(pageContext) : null,
      },
    });

    const result = await askSocraticChemistryTutor(
      trimmedMessage,
      undefined,
      "socratic",
      {
        history,
        actor: {
          id: auth.user.id,
          role: auth.user.role,
          fullName: auth.user.fullName,
        },
        pageContext,
        customSystemInstruction: TEACHER_ASSISTANT_SYSTEM_INSTRUCTION,
        enableTools: true,
      }
    );

    await prisma.aiMessage.create({
      data: {
        conversationId: activeConversationId,
        sender: "ai",
        content: result.replyText,
        actionsJson: JSON.stringify(result.actions ?? []),
        toolsUsedJson: JSON.stringify(result.toolsUsed ?? []),
      },
    });

    await prisma.aiConversation.update({
      where: { id: activeConversationId },
      data: { updatedAt: new Date() },
    });

    return NextResponse.json({
      ok: true,
      conversationId: activeConversationId,
      replyText: result.replyText,
      actions: result.actions,
      toolsUsed: result.toolsUsed,
    });
  } catch (error) {
    void captureServerException(error, { route: "POST /api/teacher/ai-assistant" });
    return NextResponse.json(
      { ok: false, error: "Không thể xử lý yêu cầu Trợ lý Giáo viên lúc này." },
      { status: 500 }
    );
  }
}
