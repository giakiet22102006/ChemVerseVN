import { NextRequest, NextResponse } from "next/server";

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

  console.info("[POST /api/contact] Tiếp nhận liên hệ mới:", {
    fullName,
    email,
    subject,
    messageLength: message.length,
    message,
    receivedAt: new Date().toISOString(),
  });

  return NextResponse.json(
    {
      ok: true,
      message:
        "Cảm ơn bạn đã liên hệ! Ban quản trị ChemVerse VN đã tiếp nhận tin nhắn và sẽ phản hồi qua email trong thời gian sớm nhất.",
    },
    { status: 200 }
  );
}
