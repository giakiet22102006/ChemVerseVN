import { NextRequest, NextResponse } from "next/server";
import { ContactInquiryStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAuthenticatedApi } from "@/lib/session-guard";
import { apiErrorResponse, reportServerException } from "@/lib/api-error";
import { sendSmtpEmailIfConfigured } from "@/lib/mailer";
import { buildContactReplyEmailHtml } from "@/lib/mailer-templates";
import { formatVietnamDateTime } from "@/lib/auth";

export const dynamic = "force-dynamic";

/**
 * POST /api/admin/contacts/[id]/reply
 * Quản trị viên gửi phản hồi SMTP tới người liên hệ và đánh dấu ticket RESOLVED.
 */
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuthenticatedApi(req, ["ADMIN"]);
  if (!auth.ok) {
    return auth.response;
  }

  const { id } = await params;

  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Payload không phải định dạng JSON hợp lệ." },
      { status: 400 }
    );
  }

  if (!rawBody || typeof rawBody !== "object" || Array.isArray(rawBody)) {
    return NextResponse.json(
      { ok: false, error: "Payload gửi phản hồi không hợp lệ." },
      { status: 400 }
    );
  }

  const rawReply = (rawBody as { replyMessage?: unknown }).replyMessage;
  const replyMessage = typeof rawReply === "string" ? rawReply.trim() : "";

  if (replyMessage.length < 5 || replyMessage.length > 4000) {
    return NextResponse.json(
      { ok: false, error: "Nội dung phản hồi phải có độ dài từ 5 đến 4000 ký tự." },
      { status: 400 }
    );
  }

  try {
    const existing = await prisma.contactInquiry.findUnique({
      where: { id },
    });

    if (!existing) {
      return NextResponse.json(
        { ok: false, error: "Không tìm thấy yêu cầu liên hệ." },
        { status: 404 }
      );
    }

    const repliedAt = new Date();
    const html = buildContactReplyEmailHtml({
      fullName: existing.fullName,
      subject: existing.subject,
      originalMessage: existing.message,
      replyMessage,
      adminName: auth.user.fullName,
      repliedAt: formatVietnamDateTime(repliedAt),
    });

    let smtpDelivered = false;
    try {
      smtpDelivered = await sendSmtpEmailIfConfigured({
        to: existing.email,
        subject: `Re: [ChemVerse VN] ${existing.subject}`,
        html,
      });
    } catch (smtpErr) {
      reportServerException(smtpErr, { route: "POST /api/admin/contacts/[id]/reply:smtp" });
      smtpDelivered = false;
    }

    const inquiry = await prisma.contactInquiry.update({
      where: { id },
      data: {
        replyMessage,
        repliedAt,
        repliedById: auth.user.id,
        status: ContactInquiryStatus.RESOLVED,
      },
      include: {
        repliedBy: {
          select: {
            id: true,
            fullName: true,
            email: true,
          },
        },
      },
    });

    return NextResponse.json({
      ok: true,
      smtpDelivered,
      inquiry,
    });
  } catch (error) {
    return apiErrorResponse(
      error,
      { route: "POST /api/admin/contacts/[id]/reply" },
      "Lỗi máy chủ khi gửi phản hồi liên hệ."
    );
  }
}
