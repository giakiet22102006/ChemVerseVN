import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isSimulatedSmtp } from "@/lib/mailer";

export const dynamic = "force-dynamic";

/**
 * API HỘP THƯ GMAIL GIẢ LẬP IN-APP (SimulatedGmailWidget)
 * Cho phép Tester/Người dùng xem tức thời mã OTP 6 chữ số (Đăng ký & Quên mật khẩu)
 * và Email Cảnh báo Thiết bị Lạ ngay ở góc màn hình mà không phụ thuộc cấu hình SMTP bên ngoài.
 */
export async function GET(req: NextRequest) {
  try {
    // Khi hệ thống đã cấu hình SMTP thật (Production), tuyệt đối không để lộ mã OTP qua API công khai
    if (!isSimulatedSmtp()) {
      return NextResponse.json({
        ok: true,
        isSimulated: false,
        unreadCount: 0,
        emails: [],
      });
    }

    const emailFilter = req.nextUrl.searchParams.get("email")?.trim().toLowerCase();
    const limit = Math.min(30, Number(req.nextUrl.searchParams.get("limit") || 20));

    const whereClause = emailFilter ? { toEmail: emailFilter } : {};

    const [emails, unreadCount] = await Promise.all([
      prisma.simulatedEmail.findMany({
        where: whereClause,
        orderBy: { createdAt: "desc" },
        take: limit,
      }),
      prisma.simulatedEmail.count({
        where: {
          ...whereClause,
          isRead: false,
        },
      }),
    ]);

    return NextResponse.json({
      ok: true,
      isSimulated: isSimulatedSmtp(),
      unreadCount,
      emails,
    });
  } catch (err) {
    console.error("[GET /api/simulated-emails] Error:", err);
    return NextResponse.json(
      { ok: false, error: "Không thể tải Hộp thư Gmail Giả lập." },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const { emailId, markAllRead } = body;

    if (markAllRead) {
      await prisma.simulatedEmail.updateMany({
        where: { isRead: false },
        data: { isRead: true },
      });
      return NextResponse.json({ ok: true });
    }

    if (emailId) {
      await prisma.simulatedEmail.update({
        where: { id: String(emailId) },
        data: { isRead: true },
      });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[PATCH /api/simulated-emails] Error:", err);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
