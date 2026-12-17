import { NextRequest, NextResponse } from "next/server";
import { ContactInquiryStatus, Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAuthenticatedApi } from "@/lib/session-guard";
import { apiErrorResponse } from "@/lib/api-error";

export const dynamic = "force-dynamic";

const VALID_STATUSES = new Set<ContactInquiryStatus>([
  ContactInquiryStatus.NEW,
  ContactInquiryStatus.IN_PROGRESS,
  ContactInquiryStatus.RESOLVED,
]);

/**
 * GET /api/admin/contacts?status=ALL|NEW|IN_PROGRESS|RESOLVED&q=...&page=1&limit=20
 * Danh sách yêu cầu liên hệ phân trang, bộ đếm theo trạng thái và legacy SimulatedEmail.
 */
export async function GET(req: NextRequest) {
  const auth = await requireAuthenticatedApi(req, ["ADMIN"]);
  if (!auth.ok) {
    return auth.response;
  }

  const sp = req.nextUrl.searchParams;
  const rawStatus = (sp.get("status") || "ALL").trim().toUpperCase();
  const q = (sp.get("q") || "").trim();

  const parsedPage = Number.parseInt(sp.get("page") || "1", 10);
  const page = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1;

  const parsedLimit = Number.parseInt(sp.get("limit") || "20", 10);
  const limit =
    Number.isFinite(parsedLimit) && parsedLimit > 0 ? Math.min(parsedLimit, 100) : 20;

  if (rawStatus !== "ALL" && !VALID_STATUSES.has(rawStatus as ContactInquiryStatus)) {
    return NextResponse.json(
      { ok: false, error: "Trạng thái lọc không hợp lệ (ALL, NEW, IN_PROGRESS, RESOLVED)." },
      { status: 400 }
    );
  }

  const where: Prisma.ContactInquiryWhereInput = {};
  if (rawStatus !== "ALL") {
    where.status = rawStatus as ContactInquiryStatus;
  }
  if (q) {
    where.OR = [
      { fullName: { contains: q, mode: "insensitive" } },
      { email: { contains: q, mode: "insensitive" } },
      { subject: { contains: q, mode: "insensitive" } },
      { message: { contains: q, mode: "insensitive" } },
    ];
  }

  try {
    const [
      inquiries,
      filteredTotal,
      newCount,
      inProgressCount,
      resolvedCount,
      legacySimulatedInquiries,
    ] = await Promise.all([
      prisma.contactInquiry.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
        include: {
          repliedBy: {
            select: {
              id: true,
              fullName: true,
              email: true,
            },
          },
        },
      }),
      prisma.contactInquiry.count({ where }),
      prisma.contactInquiry.count({ where: { status: ContactInquiryStatus.NEW } }),
      prisma.contactInquiry.count({ where: { status: ContactInquiryStatus.IN_PROGRESS } }),
      prisma.contactInquiry.count({ where: { status: ContactInquiryStatus.RESOLVED } }),
      prisma.simulatedEmail.findMany({
        where: { category: "CONTACT_INQUIRY" },
        orderBy: { createdAt: "desc" },
        take: 50,
      }),
    ]);

    const allCount = newCount + inProgressCount + resolvedCount;

    return NextResponse.json({
      ok: true,
      inquiries,
      pagination: {
        page,
        limit,
        total: filteredTotal,
        totalPages: Math.max(1, Math.ceil(filteredTotal / limit)),
      },
      counts: {
        all: allCount,
        new: newCount,
        inProgress: inProgressCount,
        resolved: resolvedCount,
      },
      legacySimulatedInquiries,
    });
  } catch (error) {
    return apiErrorResponse(
      error,
      { route: "GET /api/admin/contacts" },
      "Lỗi máy chủ khi tải hộp thư liên hệ."
    );
  }
}
