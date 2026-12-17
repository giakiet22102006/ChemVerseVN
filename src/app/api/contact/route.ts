import { NextRequest, NextResponse } from "next/server";
import { ContactInquiryStatus } from "@prisma/client";
import { reportServerException } from "@/lib/api-error";
import { prisma } from "@/lib/prisma";
import { sendSmtpEmailIfConfigured } from "@/lib/mailer";
import { buildContactInquiryEmailHtml } from "@/lib/mailer-templates";

export const dynamic = "force-dynamic";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

interface ContactPayload {
  fullName?: unknown;
  email?: unknown;
  subject?: unknown;
  message?: unknown;
}

/**
 * Validate dữ liệu biểu mẫu liên hệ trước khi tiếp nhận.
 */
function validateContactPayload(payload: ContactPayload):
  | {
      ok: true;
      data: { fullName: string; email: string; subject: string; message: string };
    }
  | { ok: false; error: string } {
  const fullName = typeof payload.fullName === "string" ? payload.fullName.trim() : "";
  const email = typeof payload.email === "string" ? payload.email.trim().toLowerCase() : "";
  const subject = typeof payload.subject === "string" ? payload.subject.trim() : "";
  const message = typeof payload.message === "string" ? payload.message.trim() : "";

  if (fullName.length < 2 || fullName.length > 120) {
    return {
      ok: false,
      error: "Họ và tên phải có độ dài từ 2 đến 120 ký tự.",
    };
  }

  if (!email || email.length > 254 || !EMAIL_REGEX.test(email)) {
    return {
      ok: false,
      error: "Địa chỉ email không đúng định dạng. Vui lòng kiểm tra lại.",
    };
  }

  if (!subject || subject.length > 200) {
    return {
      ok: false,
      error: "Vui lòng chọn hoặc nhập chủ đề liên hệ (tối đa 200 ký tự).",
    };
  }

  if (message.length < 10 || message.length > 3000) {
    return {
      ok: false,
      error: "Nội dung tin nhắn phải có độ dài từ 10 đến 3000 ký tự.",
    };
  }

  return {
    ok: true,
    data: { fullName, email, subject, message },
  };
}

export async function POST(req: NextRequest) {
  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Dữ liệu gửi lên không phải định dạng JSON hợp lệ." },
      { status: 400 }
    );
  }

  if (!rawBody || typeof rawBody !== "object" || Array.isArray(rawBody)) {
    return NextResponse.json(
      { ok: false, error: "Dữ liệu liên hệ không hợp lệ." },
      { status: 400 }
    );
  }

  const validation = validateContactPayload(rawBody as ContactPayload);
  if (!validation.ok) {
    return NextResponse.json(
      { ok: false, error: validation.error },
      { status: 400 }
    );
  }

  const { fullName, email, subject, message } = validation.data;
  const supportEmail = (process.env.SMTP_USER || "support@chemverse.vn").toLowerCase().trim();
  const receivedAt = new Date().toISOString();
  const safeHtml = buildContactInquiryEmailHtml({
    fullName,
    email,
    subject,
    message,
    receivedAt,
  });

  let savedId: string;
  try {
    const saved = await prisma.contactInquiry.create({
      data: {
        fullName,
        email,
        subject,
        message,
        status: ContactInquiryStatus.NEW,
      },
    });
    savedId = saved.id;
  } catch (err) {
    reportServerException(err, { route: "POST /api/contact" });
    return NextResponse.json(
      { ok: false, error: "Không thể lưu yêu cầu liên hệ vào lúc này. Vui lòng thử lại sau." },
      { status: 500 }
    );
  }

  // Non-fatal SMTP notification: never fail the HTTP 200 response after DB insert succeeds
  try {
    await sendSmtpEmailIfConfigured({
      to: supportEmail,
      replyTo: email,
      subject: `[Liên hệ ChemVerse VN] ${subject}`,
      html: safeHtml,
    });
  } catch (smtpErr) {
    reportServerException(smtpErr, { route: "POST /api/contact:smtp" });
  }

  return NextResponse.json(
    {
      ok: true,
      id: savedId,
      message:
        "Cảm ơn bạn đã liên hệ! Ban quản trị ChemVerse VN đã tiếp nhận tin nhắn và sẽ phản hồi qua email trong thời gian sớm nhất.",
    },
    { status: 200 }
  );
}
