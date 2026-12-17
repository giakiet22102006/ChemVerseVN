import { NextRequest, NextResponse } from "next/server";
import { ContactInquiryStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAuthenticatedApi } from "@/lib/session-guard";
import { apiErrorResponse } from "@/lib/api-error";

export const dynamic = "force-dynamic";

const VALID_STATUSES = new Set<ContactInquiryStatus>([
  ContactInquiryStatus.NEW,
  ContactInquiryStatus.IN_PROGRESS,
  ContactInquiryStatus.RESOLVED,
]);

function getPrismaErrorCode(error: unknown): string | null {
  if (error && typeof error === "object" && "code" in error) {
    const code = (error as { code?: unknown }).code;
    return typeof code === "string" ? code : null;
  }
  return null;
}

/**
 * PATCH /api/admin/contacts/[id]
 * Cập nhật trạng thái xử lý (status) và ghi chú nội bộ (adminNote) của yêu cầu liên hệ.
 */
export async function PATCH(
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
      { ok: false, error: "Payload cập nhật không hợp lệ." },
      { status: 400 }
    );
  }

  const body = rawBody as { status?: unknown; adminNote?: unknown };
  const data: { status?: ContactInquiryStatus; adminNote?: string | null } = {};

  if (body.status !== undefined) {
    const statusStr = typeof body.status === "string" ? body.status.trim().toUpperCase() : "";
    if (!VALID_STATUSES.has(statusStr as ContactInquiryStatus)) {
      return NextResponse.json(
        { ok: false, error: "Trạng thái không hợp lệ. Chỉ chấp nhận NEW, IN_PROGRESS, RESOLVED." },
        { status: 400 }
      );
    }
    data.status = statusStr as ContactInquiryStatus;
  }

  if (body.adminNote !== undefined) {
    if (body.adminNote === null) {
      data.adminNote = null;
    } else if (typeof body.adminNote === "string") {
      const trimmed = body.adminNote.trim();
      if (trimmed.length > 4000) {
        return NextResponse.json(
          { ok: false, error: "Ghi chú nội bộ không được vượt quá 4000 ký tự." },
          { status: 400 }
        );
      }
      data.adminNote = trimmed.length > 0 ? trimmed : null;
    } else {
      return NextResponse.json(
        { ok: false, error: "Ghi chú nội bộ (adminNote) phải là chuỗi hoặc null." },
        { status: 400 }
      );
    }
  }

  if (Object.keys(data).length === 0) {
    return NextResponse.json(
      { ok: false, error: "Cần cung cấp ít nhất một trường status hoặc adminNote để cập nhật." },
      { status: 400 }
    );
  }

  try {
    const existing = await prisma.contactInquiry.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!existing) {
      return NextResponse.json(
        { ok: false, error: "Không tìm thấy yêu cầu liên hệ." },
        { status: 404 }
      );
    }

    const inquiry = await prisma.contactInquiry.update({
      where: { id },
      data,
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

    return NextResponse.json({ ok: true, inquiry });
  } catch (error) {
    if (getPrismaErrorCode(error) === "P2025") {
      return NextResponse.json(
        { ok: false, error: "Không tìm thấy yêu cầu liên hệ." },
        { status: 404 }
      );
    }

    return apiErrorResponse(
      error,
      { route: "PATCH /api/admin/contacts/[id]" },
      "Lỗi máy chủ khi cập nhật yêu cầu liên hệ."
    );
  }
}

/**
 * DELETE /api/admin/contacts/[id]
 * Xóa yêu cầu liên hệ (spam / rác).
 */
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuthenticatedApi(req, ["ADMIN"]);
  if (!auth.ok) {
    return auth.response;
  }

  const { id } = await params;

  try {
    const existing = await prisma.contactInquiry.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!existing) {
      return NextResponse.json(
        { ok: false, error: "Không tìm thấy yêu cầu liên hệ cần xóa." },
        { status: 404 }
      );
    }

    await prisma.contactInquiry.delete({ where: { id } });

    return NextResponse.json({
      ok: true,
      deletedId: id,
      message: "Đã xóa yêu cầu liên hệ khỏi hộp thư.",
    });
  } catch (error) {
    if (getPrismaErrorCode(error) === "P2025") {
      return NextResponse.json(
        { ok: false, error: "Không tìm thấy yêu cầu liên hệ cần xóa." },
        { status: 404 }
      );
    }

    return apiErrorResponse(
      error,
      { route: "DELETE /api/admin/contacts/[id]" },
      "Lỗi máy chủ khi xóa yêu cầu liên hệ."
    );
  }
}
