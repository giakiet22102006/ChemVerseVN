import { NextRequest, NextResponse } from "next/server";
import { requireAuthenticatedApi } from "@/lib/session-guard";
import { prisma } from "@/lib/prisma";
import { captureServerException } from "@/lib/observability";
import {
  askSocraticChemistryTutor,
  checkAiRateLimit,
  AiChatHistoryItem,
  SCIENTIST_PERSONAS,
  ScientistPersonaId,
  predictReactionSkeletonWithGemini,
} from "@/lib/gemini";
import { AiActionChip, AiPageContext } from "@/lib/ai-tools";
import { balanceRedoxReaction, FAMOUS_REDOX_REACTIONS } from "@/lib/chem-redox";

export const dynamic = "force-dynamic";

const MAX_MESSAGE_LENGTH = 2000;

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

function normalizePersona(raw: unknown): ScientistPersonaId {
  if (typeof raw === "string" && raw in SCIENTIST_PERSONAS) {
    return raw as ScientistPersonaId;
  }
  return "socratic";
}

async function resolveVerifiedStudentPageContext(
  rawContext: unknown
): Promise<AiPageContext | undefined> {
  if (!rawContext || typeof rawContext !== "object") {
    return undefined;
  }

  const ctx = rawContext as Record<string, unknown>;
  const route = typeof ctx.route === "string" ? ctx.route.slice(0, 200) : undefined;
  const entityType =
    typeof ctx.entityType === "string" ? ctx.entityType.slice(0, 60) : undefined;
  const entityId =
    typeof ctx.entityId === "string" ? ctx.entityId.slice(0, 120) : undefined;
  let title = typeof ctx.title === "string" ? ctx.title.slice(0, 200) : undefined;
  let summary = typeof ctx.summary === "string" ? ctx.summary.slice(0, 500) : undefined;

  if (entityType === "lesson" && entityId) {
    const lesson = await prisma.lesson.findFirst({
      where: {
        OR: [{ id: entityId }, { slug: entityId }],
      },
      select: {
        slug: true,
        title: true,
        summary: true,
        topic: {
          select: { title: true, grade: true },
        },
      },
    });

    if (lesson) {
      title = `${lesson.title} (${lesson.topic.title} - Lớp ${lesson.topic.grade})`;
      summary = lesson.summary.slice(0, 500);
    }
  } else if (entityType === "exam-review" && entityId) {
    const exam = await prisma.exam.findFirst({
      where: {
        OR: [{ id: entityId }, { code: entityId }],
      },
      select: {
        id: true,
        code: true,
        title: true,
        grade: true,
      },
    });

    if (exam) {
      title = exam.title;
      summary = `Đề thi mã ${exam.code} (Lớp ${exam.grade}) - Chế độ xem lại bài thi đã nộp`;
    }
  }

  let clientSnapshot: Record<string, unknown> | undefined;
  if (ctx.clientSnapshot && typeof ctx.clientSnapshot === "object" && !Array.isArray(ctx.clientSnapshot)) {
    try {
      const sanitized: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(ctx.clientSnapshot as Record<string, unknown>).slice(0, 20)) {
        if (typeof v === "string") sanitized[k] = v.slice(0, 200);
        else if (typeof v === "number" || typeof v === "boolean" || v === null) sanitized[k] = v;
        else if (Array.isArray(v)) sanitized[k] = v.slice(0, 12);
        else if (typeof v === "object") sanitized[k] = v;
      }
      clientSnapshot = sanitized;
    } catch {
      clientSnapshot = undefined;
    }
  }

  return {
    route,
    entityType,
    entityId,
    title,
    summary,
    ...(clientSnapshot ? { clientSnapshot } : {}),
  };
}

export async function GET(req: NextRequest) {
  const auth = await requireAuthenticatedApi(req, ["STUDENT", "TEACHER", "ADMIN"]);
  if (!auth.ok) {
    return auth.response;
  }

  try {
    const { searchParams } = req.nextUrl;
    const conversationId = searchParams.get("conversationId")?.trim() || "";
    const contextType = searchParams.get("contextType")?.trim() || "";
    const contextId = searchParams.get("contextId")?.trim() || "";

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

      if (!conversation) {
        return NextResponse.json(
          { ok: false, error: "Không tìm thấy cuộc hội thoại." },
          { status: 404 }
        );
      }

      if (conversation.userId !== auth.user.id) {
        return NextResponse.json(
          { ok: false, error: "Bạn không có quyền truy cập cuộc hội thoại này." },
          { status: 403 }
        );
      }

      const orderedMessages = [...conversation.messages]
        .reverse()
        .map(formatMessageRecord);

      return NextResponse.json({
        ok: true,
        conversation: {
          id: conversation.id,
          title: conversation.title,
          persona: conversation.persona,
          contextType: conversation.contextType,
          contextId: conversation.contextId,
          createdAt: conversation.createdAt,
          updatedAt: conversation.updatedAt,
        },
        messages: orderedMessages,
      });
    }

    const whereClause: {
      userId: string;
      roleScope: "STUDENT";
      contextType?: string;
      contextId?: string;
    } = {
      userId: auth.user.id,
      roleScope: "STUDENT",
    };

    if (contextType) {
      whereClause.contextType = contextType;
    }
    if (contextId) {
      whereClause.contextId = contextId;
    }

    const latestConversation = await prisma.aiConversation.findFirst({
      where: whereClause,
      orderBy: { updatedAt: "desc" },
      include: {
        messages: {
          orderBy: { createdAt: "desc" },
          take: 40,
        },
      },
    });

    if (!latestConversation) {
      return NextResponse.json({
        ok: true,
        conversation: null,
        messages: [],
      });
    }

    const orderedMessages = [...latestConversation.messages]
      .reverse()
      .map(formatMessageRecord);

    return NextResponse.json({
      ok: true,
      conversation: {
        id: latestConversation.id,
        title: latestConversation.title,
        persona: latestConversation.persona,
        contextType: latestConversation.contextType,
        contextId: latestConversation.contextId,
        createdAt: latestConversation.createdAt,
        updatedAt: latestConversation.updatedAt,
      },
      messages: orderedMessages,
    });
  } catch (error) {
    void captureServerException(error, { route: "GET /api/student/ai-tutor" });
    return NextResponse.json(
      { ok: false, error: "Lỗi tải lịch sử Gia sư AI." },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  const auth = await requireAuthenticatedApi(req, ["STUDENT", "TEACHER", "ADMIN"]);
  if (!auth.ok) {
    return auth.response;
  }

  const rateLimit = checkAiRateLimit(auth.user.id, 20, 60000);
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
    const {
      mode = "chat",
      message,
      equation,
      startCompound,
      targetCompound,
      previousInteractionId,
      persona = "socratic",
      conversationId,
      pageContext: rawPageContext,
    } = body ?? {};

    const validPersona = normalizePersona(persona);
    const actor = {
      id: auth.user.id,
      role: auth.user.role,
      grade: auth.user.grade,
      textbookSeries: auth.user.textbookSeries,
      fullName: auth.user.fullName,
    };

    if (mode === "redox") {
      const rawEquation = typeof equation === "string" ? equation.trim() : "";
      if (!rawEquation) {
        return NextResponse.json(
          { ok: false, error: "Vui lòng nhập phương trình hoặc chất tham gia phản ứng cần cân bằng." },
          { status: 400 }
        );
      }

      let solution = balanceRedoxReaction(rawEquation);

      if (solution.needsProductInference) {
        const predictedSkeleton = await predictReactionSkeletonWithGemini(rawEquation);
        if (predictedSkeleton) {
          const balancedFromAi = balanceRedoxReaction(predictedSkeleton);
          if (balancedFromAi.isBalanced) {
            solution = {
              ...balancedFromAi,
              originalEquation: `\\ce{${rawEquation}}`,
              conservationNotes: [
                `AI đã dự đoán sản phẩm: ${predictedSkeleton}, sau đó bộ giải đại số cân bằng và kiểm chứng bảo toàn nguyên tố.`,
                ...balancedFromAi.conservationNotes,
              ],
            };
          }
        }
      }

      return NextResponse.json({
        ok: true,
        mode: "redox",
        solution,
        presets: Object.keys(FAMOUS_REDOX_REACTIONS),
      });
    }

    if (mode === "reaction-chain") {
      const prompt = `Bạn là chuyên gia Hóa học THPT ChemVerse VN. Hãy thiết kế lộ trình chuỗi phản ứng chuyển hóa hóa học từ "${startCompound || "CH4"}" đến "${targetCompound || "Ester"}" theo chuẩn Chương trình GDPT 2018 (Lớp 10, 11, 12).
Quy tắc:
1. Trình bày từng giai đoạn chuyển hóa: Giai đoạn 1, Giai đoạn 2, Giai đoạn 3...
2. Mỗi giai đoạn nêu rõ:
   - Phương trình hóa học chuẩn cân bằng (bọc trong KaTeX $\\ce{...}$)
   - Điều kiện phản ứng (Nhiệt độ, chất xúc tác, dung môi)
   - Tên IUPAC của các chất tham gia và sản phẩm
   - Hiện tượng nhận biết nếu có trong phòng thí nghiệm
3. Tóm tắt 1 câu mẹo ghi nhớ để học sinh không bị bẫy trong đề thi tốt nghiệp THPT.`;
      const result = await askSocraticChemistryTutor(prompt, undefined, validPersona, {
        actor,
        enableTools: false,
      });
      return NextResponse.json({
        ok: true,
        mode: "reaction-chain",
        replyText: result.replyText,
        startCompound,
        targetCompound,
      });
    }

    const trimmedMessage = typeof message === "string" ? message.trim() : "";
    if (!trimmedMessage) {
      return NextResponse.json(
        { ok: false, error: "Vui lòng nhập nội dung câu hỏi Hóa học." },
        { status: 400 }
      );
    }

    if (trimmedMessage.length > MAX_MESSAGE_LENGTH) {
      return NextResponse.json(
        {
          ok: false,
          error: `Câu hỏi vượt quá giới hạn ${MAX_MESSAGE_LENGTH} ký tự.`,
        },
        { status: 400 }
      );
    }

    const pageContext = await resolveVerifiedStudentPageContext(rawPageContext);

    let conversation = conversationId
      ? await prisma.aiConversation.findUnique({
          where: { id: String(conversationId) },
        })
      : null;

    if (conversationId && !conversation) {
      return NextResponse.json(
        { ok: false, error: "Không tìm thấy cuộc hội thoại." },
        { status: 404 }
      );
    }

    if (conversation && conversation.userId !== auth.user.id) {
      return NextResponse.json(
        { ok: false, error: "Bạn không có quyền truy cập cuộc hội thoại này." },
        { status: 403 }
      );
    }

    if (!conversation) {
      conversation = await prisma.aiConversation.create({
        data: {
          userId: auth.user.id,
          roleScope: "STUDENT",
          title: trimmedMessage.slice(0, 80),
          persona: validPersona,
          contextType: pageContext?.entityType || "global",
          contextId: pageContext?.entityId || null,
        },
      });
    }

    const recentMessages = await prisma.aiMessage.findMany({
      where: { conversationId: conversation.id },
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
        conversationId: conversation.id,
        sender: "user",
        content: trimmedMessage,
        pageContextJson: pageContext ? JSON.stringify(pageContext) : null,
      },
    });

    const result = await askSocraticChemistryTutor(
      trimmedMessage,
      previousInteractionId,
      validPersona,
      {
        history,
        actor,
        pageContext,
        enableTools: mode === "chat",
      }
    );

    await prisma.aiMessage.create({
      data: {
        conversationId: conversation.id,
        sender: "ai",
        content: result.replyText,
        actionsJson: JSON.stringify(result.actions ?? []),
        toolsUsedJson: JSON.stringify(result.toolsUsed ?? []),
      },
    });

    await prisma.aiConversation.update({
      where: { id: conversation.id },
      data: {
        persona: validPersona,
        updatedAt: new Date(),
      },
    });

    return NextResponse.json({
      ok: true,
      mode,
      conversationId: conversation.id,
      replyText: result.replyText,
      actions: result.actions,
      toolsUsed: result.toolsUsed,
      interactionId: null,
    });
  } catch (error) {
    void captureServerException(error, { route: "POST /api/student/ai-tutor" });
    return NextResponse.json(
      { ok: false, error: "Lỗi Gia sư AI: " + (error as Error).message },
      { status: 500 }
    );
  }
}
