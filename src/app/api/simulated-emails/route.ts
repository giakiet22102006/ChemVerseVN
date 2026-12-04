import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { SESSION_COOKIE_NAME, verifyChemSessionToken } from "@/lib/auth";
import { captureServerException } from "@/lib/observability";
import {
  isSimulatedInboxAllowed,
  SIM_REG_COOKIE_NAME,
  verifySimRegInboxCookie,
} from "@/lib/mailer";

export const dynamic = "force-dynamic";

const SIM_REG_WINDOW_MS = 15 * 60 * 1000;
const VISIBLE_INBOX_CATEGORIES = [
  "REGISTER_OTP",
  "RESET_PASSWORD_OTP",
  "SECURITY_NEW_DEVICE_ALERT",
  "CONTACT_INQUIRY",
];

type InboxCallerScope =
  | { kind: "user"; email: string }
  | { kind: "admin_dev"; email: string }
  | { kind: "sim_reg"; email: string }
  | null;

/**
 * Xác định phạm vi email mà caller hiện tại được phép truy cập:
 * - Đã đăng nhập (session JWT + đối chiếu DB activeSessionId & !isLocked): chỉ email của chính user
 *   (riêng ADMIN ở môi trường dev có thể xem thêm CONTACT_INQUIRY, tuyệt đối không lộ OTP/cảnh báo của user khác).
 * - Chưa đăng nhập nhưng có cookie HMAC `chemverse_sim_reg` hợp lệ: chỉ REGISTER_OTP của đúng email đó trong 15 phút gần nhất.
 */
async function resolveInboxCallerScope(req: NextRequest): Promise<InboxCallerScope> {
  const sessionToken = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  if (sessionToken) {
    const decoded = await verifyChemSessionToken(sessionToken);
    if (decoded?.userId && decoded.sessionId) {
      const user = await prisma.user.findUnique({
        where: { id: decoded.userId },
        select: {
          email: true,
          role: true,
          activeSessionId: true,
          isLocked: true,
        },
      });
      if (user && !user.isLocked && user.activeSessionId === decoded.sessionId) {
        const userEmail = user.email.toLowerCase().trim();
        if (user.role === "ADMIN" && process.env.NODE_ENV !== "production") {
          return { kind: "admin_dev", email: userEmail };
        }
        return { kind: "user", email: userEmail };
      }
    }
  }

  const simRegToken = req.cookies.get(SIM_REG_COOKIE_NAME)?.value;
  if (simRegToken) {
    const verifiedReg = verifySimRegInboxCookie(simRegToken);
    if (verifiedReg?.email) {
      return { kind: "sim_reg", email: verifiedReg.email };
    }
  }

  return null;
}

function buildScopeWhere(scope: Exclude<InboxCallerScope, null>): Prisma.SimulatedEmailWhereInput {
  if (scope.kind === "admin_dev") {
    return {
      OR: [
        { toEmail: scope.email, category: { in: VISIBLE_INBOX_CATEGORIES } },
        { category: "CONTACT_INQUIRY" },
      ],
    };
  }
  if (scope.kind === "sim_reg") {
    return {
      toEmail: scope.email,
      category: "REGISTER_OTP",
      createdAt: { gte: new Date(Date.now() - SIM_REG_WINDOW_MS) },
    };
  }
  return {
    toEmail: scope.email,
    category: { in: VISIBLE_INBOX_CATEGORIES },
  };
}

/**
 * API HỘP THƯ GMAIL GIẢ LẬP IN-APP (SimulatedGmailWidget)
 * Chỉ trả về email thuộc phạm vi quyền của caller; tuyệt đối không rò rỉ OTP/cảnh báo sang người khác.
 */
export async function GET(req: NextRequest) {
  try {
    // Khi ở Production (không bật ALLOW_SIMULATED_EMAIL) hoặc đã cấu hình SMTP thật, tuyệt đối không lộ mã OTP qua API
    if (!isSimulatedInboxAllowed()) {
      return NextResponse.json({
        ok: true,
        isSimulated: false,
        unreadCount: 0,
        emails: [],
      });
    }

    const scope = await resolveInboxCallerScope(req);
    if (!scope) {
      return NextResponse.json({
        ok: true,
        isSimulated: true,
        unreadCount: 0,
        emails: [],
      });
    }

    const emailFilter = req.nextUrl.searchParams.get("email")?.trim().toLowerCase();
    const parsedLimit = Number(req.nextUrl.searchParams.get("limit") || 20);
    const limit = Math.max(1, Math.min(30, Number.isFinite(parsedLimit) && parsedLimit > 0 ? parsedLimit : 20));

    const baseWhere = buildScopeWhere(scope);
    const whereClause: Prisma.SimulatedEmailWhereInput = emailFilter
      ? { AND: [baseWhere, { toEmail: emailFilter }] }
      : baseWhere;

    const [emails, unreadCount] = await Promise.all([
      prisma.simulatedEmail.findMany({
        where: whereClause,
        orderBy: { createdAt: "desc" },
        take: limit,
      }),
      prisma.simulatedEmail.count({
        where: {
          AND: [whereClause, { isRead: false }],
        },
      }),
    ]);

    return NextResponse.json({
      ok: true,
      isSimulated: true,
      unreadCount,
      emails,
    });
  } catch (err) {
    void captureServerException(err, { route: "GET /api/simulated-emails" });
    return NextResponse.json(
      { ok: false, error: "Không thể tải Hộp thư Gmail Giả lập." },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    if (!isSimulatedInboxAllowed()) {
      return NextResponse.json(
        { ok: false, error: "Hộp thư Gmail Giả lập đã bị vô hiệu hóa trên môi trường Production hoặc khi dùng SMTP thật." },
        { status: 403 }
      );
    }

    const scope = await resolveInboxCallerScope(req);
    if (!scope) {
      return NextResponse.json(
        { ok: false, error: "Vui lòng đăng nhập hoặc dùng đúng phiên đăng ký để cập nhật hộp thư." },
        { status: 401 }
      );
    }

    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json({ ok: false, error: "Dữ liệu yêu cầu không hợp lệ." }, { status: 400 });
    }

    const { emailId, markAllRead } = body as { emailId?: unknown; markAllRead?: unknown };

    if (markAllRead) {
      const baseWhere = buildScopeWhere(scope);
      await prisma.simulatedEmail.updateMany({
        where: { AND: [baseWhere, { isRead: false }] },
        data: { isRead: true },
      });
      return NextResponse.json({ ok: true });
    }

    if (emailId) {
      const target = await prisma.simulatedEmail.findUnique({
        where: { id: String(emailId) },
        select: { id: true, toEmail: true, category: true, createdAt: true },
      });

      if (!target) {
        return NextResponse.json({ ok: false, error: "Không tìm thấy email." }, { status: 404 });
      }

      const targetEmail = target.toEmail.toLowerCase().trim();
      const isAuthorized =
        scope.kind === "user"
          ? targetEmail === scope.email && VISIBLE_INBOX_CATEGORIES.includes(target.category)
          : scope.kind === "admin_dev"
          ? (targetEmail === scope.email && VISIBLE_INBOX_CATEGORIES.includes(target.category)) ||
            target.category === "CONTACT_INQUIRY"
          : targetEmail === scope.email &&
            target.category === "REGISTER_OTP" &&
            target.createdAt.getTime() >= Date.now() - SIM_REG_WINDOW_MS;

      if (!isAuthorized) {
        return NextResponse.json(
          { ok: false, error: "Không có quyền đánh dấu đã đọc email của người dùng khác." },
          { status: 403 }
        );
      }

      await prisma.simulatedEmail.update({
        where: { id: target.id },
        data: { isRead: true },
      });
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ ok: false, error: "Thiếu emailId hoặc markAllRead." }, { status: 400 });
  } catch (err) {
    void captureServerException(err, { route: "PATCH /api/simulated-emails" });
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
