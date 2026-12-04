import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { escapeHtml, sendSmtpEmailIfConfigured } from "@/lib/mailer";
import { captureServerException } from "@/lib/observability";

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
  const email = typeof payload.email === "string" ? payload.email.trim() : "";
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

  const safeFullName = escapeHtml(fullName);
  const safeEmail = escapeHtml(email);
  const safeSubject = escapeHtml(subject);
  const safeMessage = escapeHtml(message).replace(/\r?\n/g, "<br/>");
  const receivedAt = new Date().toISOString();

  const safeHtml = `
  <div style="font-family:'Segoe UI',Inter,Roboto,sans-serif;background-color:#0A0F1D;color:#F1F5F9;padding:24px;border-radius:16px;border:1px solid rgba(0,245,212,0.35);max-width:620px;margin:0 auto;">
    <span style="display:inline-block;background:rgba(0,245,212,0.14);color:#00F5D4;border:1px solid rgba(0,245,212,0.4);padding:4px 10px;border-radius:999px;font-size:11px;font-weight:700;letter-spacing:1px;">
      CHEMVERSE VN • CONTACT INQUIRY
    </span>
    <h2 style="color:#FFFFFF;margin:12px 0;font-size:18px;">📩 ${safeSubject}</h2>
    <div style="background:#111827;border:1px solid rgba(148,163,184,0.2);border-radius:10px;padding:14px 16px;margin-bottom:14px;font-size:13px;line-height:1.7;">
      <div><strong style="color:#94A3B8;">Người gửi:</strong> <span style="color:#FFFFFF;">${safeFullName}</span></div>
      <div><strong style="color:#94A3B8;">Email phản hồi:</strong> <span style="color:#00F5D4;">${safeEmail}</span></div>
      <div><strong style="color:#94A3B8;">Thời gian tiếp nhận:</strong> <span style="color:#CBD5E1;">${escapeHtml(receivedAt)}</span></div>
    </div>
    <div style="background:rgba(15,23,42,0.9);border-left:4px solid #00F5D4;padding:14px 16px;border-radius:8px;font-size:13.5px;line-height:1.65;color:#E2E8F0;">
      ${safeMessage}
    </div>
  </div>
  `;

  try {
    const saved = await prisma.simulatedEmail.create({
      data: {
        toEmail: supportEmail,
        subject: `[Liên hệ] ${subject}`,
        category: "CONTACT_INQUIRY",
        htmlContent: safeHtml,
        isRead: false,
      },
    });

    await sendSmtpEmailIfConfigured({
      to: supportEmail,
      replyTo: email,
      subject: `[Liên hệ ChemVerse VN] ${subject}`,
      html: safeHtml,
    });

    return NextResponse.json(
      {
        ok: true,
        id: saved.id,
        message:
          "Cảm ơn bạn đã liên hệ! Ban quản trị ChemVerse VN đã tiếp nhận tin nhắn và sẽ phản hồi qua email trong thời gian sớm nhất.",
      },
      { status: 200 }
    );
  } catch (err) {
    void captureServerException(err, { route: "POST /api/contact" });
    return NextResponse.json(
      { ok: false, error: "Không thể lưu yêu cầu liên hệ vào lúc này. Vui lòng thử lại sau." },
      { status: 500 }
    );
  }
}
