import { NextRequest, NextResponse } from "next/server";
import { requireAuthenticatedApi } from "@/lib/session-guard";
import { prisma } from "@/lib/prisma";
import { captureServerException } from "@/lib/observability";
import { scheduleBackgroundTask } from "@/lib/background";
import {
  sanitizeNestedSnapshot,
  serializeBoundedJson,
  truncateString,
} from "@/lib/payload-bounds";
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
const MAX_PAGE_CONTEXT_JSON_BYTES = 8192;
const MAX_EQUATION_LENGTH = 300;
const MAX_COMPOUND_LENGTH = 100;
const ACTIVE_PROCTOR_WINDOW_MS = 5 * 60 * 1000;

async function hasActiveExamSessionForUser(userId: string, now: Date = new Date()): Promise<boolean> {
  const proctorCutoff = new Date(now.getTime() - ACTIVE_PROCTOR_WINDOW_MS);
  const [activeAttempt, activeProctor] = await Promise.all([
    prisma.examAttempt.findFirst({
      where: {
        userId,
        status: "IN_PROGRESS",
        expiresAt: { gt: now },
      },
      select: { id: true },
    }),
    prisma.liveProctorSession.findFirst({
      where: {
        studentId: userId,
        status: "ACTIVE",
        updatedAt: { gt: proctorCutoff },
      },
      select: { id: true },
    }),
  ]);

  return Boolean(activeAttempt || activeProctor);
}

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

function sanitizeClientSnapshot(rawSnapshot: unknown): Record<string, unknown> | undefined {
  if (!rawSnapshot || typeof rawSnapshot !== "object" || Array.isArray(rawSnapshot)) {
    return undefined;
  }
  const sanitized = sanitizeNestedSnapshot(rawSnapshot, {
    maxDepth: 3,
    maxKeys: 20,
    maxArrayLength: 12,
    maxStringLength: 200,
  });
  if (!sanitized || typeof sanitized !== "object" || Array.isArray(sanitized)) {
    return undefined;
  }
  return sanitized as Record<string, unknown>;
}

async function resolveExamReviewContext(
  entityId: string,
  actor: { id: string; role: string }
): Promise<{ title: string; summary: string } | null> {
  const exam = await prisma.exam.findFirst({
    where: { OR: [{ id: entityId }, { code: entityId }] },
    select: { id: true, code: true, title: true, grade: true, isPublished: true, createdById: true },
  });
  if (!exam) return null;

  if (actor.role === "TEACHER" && !exam.isPublished && exam.createdById !== actor.id) {
    return null;
  }

  if (actor.role === "STUDENT" && !exam.isPublished) {
    const [assigned, submitted] = await Promise.all([
      prisma.classroomAssignment.findFirst({
        where: {
          examId: exam.id,
          classroom: { members: { some: { studentId: actor.id, status: "APPROVED" } } },
        },
        select: { id: true },
      }),
      prisma.examSubmission.findFirst({
        where: { examId: exam.id, userId: actor.id },
        select: { id: true },
      }),
    ]);
    if (!assigned && !submitted) {
      return null;
    }
  }

  return {
    title: exam.title,
    summary: `Đề thi mã ${exam.code} (Lớp ${exam.grade}) - Chế độ xem lại bài thi đã nộp`,
  };
}

async function resolveVerifiedStudentPageContext(
  rawContext: unknown,
  actor: { id: string; role: string }
): Promise<AiPageContext | undefined> {
  if (!rawContext || typeof rawContext !== "object") {
    return undefined;
  }

  const ctx = rawContext as Record<string, unknown>;
  const route = typeof ctx.route === "string" ? ctx.route.slice(0, 200) : undefined;
  const entityType = typeof ctx.entityType === "string" ? ctx.entityType.slice(0, 60) : undefined;
  const entityId = typeof ctx.entityId === "string" ? ctx.entityId.slice(0, 120) : undefined;
  let title = typeof ctx.title === "string" ? ctx.title.slice(0, 200) : undefined;
  let summary = typeof ctx.summary === "string" ? ctx.summary.slice(0, 500) : undefined;

  if (entityType === "lesson" && entityId) {
    const lesson = await prisma.lesson.findFirst({
      where: { OR: [{ id: entityId }, { slug: entityId }] },
      select: {
        title: true,
        summary: true,
        topic: { select: { title: true, grade: true } },
      },
    });
    if (lesson) {
      title = `${lesson.title} (${lesson.topic.title} - Lớp ${lesson.topic.grade})`;
      summary = lesson.summary.slice(0, 500);
    }
  } else if (entityType === "exam-review" && entityId) {
    const verifiedExam = await resolveExamReviewContext(entityId, actor);
    if (verifiedExam) {
      title = verifiedExam.title;
      summary = verifiedExam.summary;
    } else {
      title = undefined;
      summary = undefined;
    }
  }

  const clientSnapshot = sanitizeClientSnapshot(ctx.clientSnapshot);

  return {
    route,
    entityType,
    entityId,
    title,
    summary,
    ...(clientSnapshot ? { clientSnapshot } : {}),
  };
}

async function handleRedoxMode(equation: unknown): Promise<NextResponse> {
  const rawEquation = truncateString(equation, MAX_EQUATION_LENGTH);
  if (!rawEquation) {
    return NextResponse.json(
      { ok: false, error: "Vui lòng nhập phương trình hoặc chất tham gia phản ứng cần cân bằng." },
      { status: 400 }
    );
  }

  let solution = balanceRedoxReaction(rawEquation);
  if (solution.needsProductInference) {
    const predictedSkeleton = await predictReactionSkeletonWithGemini(rawEquation);
    const balancedFromAi = predictedSkeleton ? balanceRedoxReaction(predictedSkeleton) : null;
    if (predictedSkeleton && balancedFromAi?.isBalanced) {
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

  return NextResponse.json({
    ok: true,
    mode: "redox",
    solution,
    presets: Object.keys(FAMOUS_REDOX_REACTIONS),
  });
}

async function handleReactionChainMode(params: {
  startCompound: unknown;
  targetCompound: unknown;
  validPersona: ScientistPersonaId;
  actor: { id: string; role: "STUDENT" | "TEACHER" | "ADMIN"; grade: number; textbookSeries: string; fullName: string };
}): Promise<NextResponse> {
  const { validPersona, actor } = params;
  const safeStartCompound = truncateString(params.startCompound, MAX_COMPOUND_LENGTH) || "CH4";
  const safeTargetCompound = truncateString(params.targetCompound, MAX_COMPOUND_LENGTH) || "Ester";
  const prompt = `Bạn là chuyên gia Hóa học THPT ChemVerse VN. Hãy thiết kế lộ trình chuỗi phản ứng chuyển hóa hóa học từ "${safeStartCompound}" đến "${safeTargetCompound}" theo chuẩn Chương trình GDPT 2018 (Lớp 10, 11, 12).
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
    startCompound: safeStartCompound,
    targetCompound: safeTargetCompound,
  });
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
          messages: { orderBy: { createdAt: "desc" }, take: 40 },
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
        messages: [...conversation.messages].reverse().map(formatMessageRecord),
      });
    }

    const latestConversation = await prisma.aiConversation.findFirst({
      where: {
        userId: auth.user.id,
        roleScope: "STUDENT",
        ...(contextType ? { contextType } : {}),
        ...(contextId ? { contextId } : {}),
      },
      orderBy: { updatedAt: "desc" },
      include: {
        messages: { orderBy: { createdAt: "desc" }, take: 40 },
      },
    });

    if (!latestConversation) {
      return NextResponse.json({ ok: true, conversation: null, messages: [] });
    }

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
      messages: [...latestConversation.messages].reverse().map(formatMessageRecord),
    });
  } catch (error) {
    scheduleBackgroundTask(() =>
      captureServerException(error, { route: "GET /api/student/ai-tutor" })
    );
    return NextResponse.json(
      { ok: false, error: "Lỗi tải lịch sử Gia sư AI." },
      { status: 500 }
    );
  }
}

async function loadOrCreateStudentConversation(params: {
  conversationId: unknown;
  userId: string;
  trimmedMessage: string;
  validPersona: ScientistPersonaId;
  pageContext: AiPageContext | undefined;
}): Promise<{ ok: true; conversationId: string } | { ok: false; response: NextResponse }> {
  const { conversationId, userId, trimmedMessage, validPersona, pageContext } = params;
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
      roleScope: "STUDENT",
      title: trimmedMessage.slice(0, 80),
      persona: validPersona,
      contextType: pageContext?.entityType || "global",
      contextId: pageContext?.entityId || null,
    },
    select: { id: true },
  });
  return { ok: true, conversationId: created.id };
}

export async function POST(req: NextRequest) {
  const auth = await requireAuthenticatedApi(req, ["STUDENT", "TEACHER", "ADMIN"]);
  if (!auth.ok) {
    return auth.response;
  }

  // P1-1 Anti-Cheat: Chặn Gia sư AI trên cả 3 chế độ (chat, redox, reaction-chain) khi học sinh đang làm bài thi
  try {
    const isBlockedDuringExam = await hasActiveExamSessionForUser(auth.user.id);
    if (isBlockedDuringExam) {
      return NextResponse.json(
        {
          ok: false,
          code: "AI_TUTOR_BLOCKED_DURING_EXAM",
          error: "Gia sư AI tạm khóa trong thời gian bạn đang làm bài kiểm tra.",
        },
        { status: 403 }
      );
    }
  } catch (error) {
    scheduleBackgroundTask(() =>
      captureServerException(error, { route: "POST /api/student/ai-tutor#exam-lock-check" })
    );
    return NextResponse.json(
      { ok: false, error: "Không thể kiểm tra trạng thái phòng thi lúc này." },
      { status: 500 }
    );
  }

  const rateLimit = await checkAiRateLimit(auth.user.id, 20, 60000);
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
      return handleRedoxMode(equation);
    }

    if (mode === "reaction-chain") {
      return handleReactionChainMode({ startCompound, targetCompound, validPersona, actor });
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
        { ok: false, error: `Câu hỏi vượt quá giới hạn ${MAX_MESSAGE_LENGTH} ký tự.` },
        { status: 400 }
      );
    }

    const pageContext = await resolveVerifiedStudentPageContext(rawPageContext, actor);

    const convRes = await loadOrCreateStudentConversation({
      conversationId,
      userId: auth.user.id,
      trimmedMessage,
      validPersona,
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

    let boundedPageContextJson: string | null = null;
    if (pageContext) {
      const boundedCtx = serializeBoundedJson(pageContext, MAX_PAGE_CONTEXT_JSON_BYTES);
      if (boundedCtx.ok) {
        boundedPageContextJson = boundedCtx.json;
      } else {
        const fallbackCtx = serializeBoundedJson(
          {
            route: pageContext.route,
            entityType: pageContext.entityType,
            entityId: pageContext.entityId,
            title: pageContext.title,
            summary: pageContext.summary,
          },
          MAX_PAGE_CONTEXT_JSON_BYTES
        );
        boundedPageContextJson = fallbackCtx.ok ? fallbackCtx.json : null;
      }
    }

    await prisma.aiMessage.create({
      data: {
        conversationId: activeConversationId,
        sender: "user",
        content: trimmedMessage,
        pageContextJson: boundedPageContextJson,
      },
    });

    const result = await askSocraticChemistryTutor(
      trimmedMessage,
      previousInteractionId,
      validPersona,
      { history, actor, pageContext, enableTools: mode === "chat" }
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
      data: { persona: validPersona, updatedAt: new Date() },
    });

    return NextResponse.json({
      ok: true,
      mode,
      conversationId: activeConversationId,
      replyText: result.replyText,
      actions: result.actions,
      toolsUsed: result.toolsUsed,
      interactionId: null,
    });
  } catch (error) {
    scheduleBackgroundTask(() =>
      captureServerException(error, { route: "POST /api/student/ai-tutor" })
    );
    return NextResponse.json(
      { ok: false, error: "Không thể xử lý yêu cầu Gia sư AI lúc này. Vui lòng thử lại sau." },
      { status: 500 }
    );
  }
}
