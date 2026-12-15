import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { Prisma, Role, TextbookSeries, VerificationTokenType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { apiErrorResponse } from "@/lib/api-error";
import {
  generateSixDigitOtp,
  hashOtpCode,
  isValidGmailAddress,
  normalizeGmail,
  OTP_EXPIRY_MINUTES,
} from "@/lib/auth";
import { buildRegisterOtpEmailHtml, dispatchChemVerseEmail } from "@/lib/mailer";
import { requireAuthenticatedApi } from "@/lib/session-guard";

export const dynamic = "force-dynamic";

/**
 * GET /api/admin/users
 * Lấy danh sách tài khoản Học sinh, Giáo viên & Quản trị viên
 */
export async function GET(req: NextRequest) {
  const auth = await requireAuthenticatedApi(req, ["ADMIN"]);
  if (!auth.ok) {
    return auth.response;
  }

  const { searchParams } = new URL(req.url);
  const search = searchParams.get("search")?.trim() || "";
  const role = searchParams.get("role") || "ALL";
  const grade = searchParams.get("grade") || "ALL";
  const status = searchParams.get("status") || "ALL";
  const limit = Math.min(Math.max(Number(searchParams.get("limit") || 200) || 200, 1), 500);

  try {
    const where: Prisma.UserWhereInput = {};

    if (search) {
      where.OR = [
        { fullName: { contains: search, mode: "insensitive" } },
        { email: { contains: search, mode: "insensitive" } },
      ];
    }

    if (role !== "ALL" && Object.values(Role).includes(role as Role)) {
      where.role = role as Role;
    }

    if (grade !== "ALL") {
      const parsedGrade = parseInt(grade, 10);
      if (!isNaN(parsedGrade)) {
        where.grade = parsedGrade;
      }
    }

    if (status === "VERIFIED") {
      where.isEmailVerified = true;
    } else if (status === "UNVERIFIED") {
      where.isEmailVerified = false;
    } else if (status === "LOCKED") {
      where.isLocked = true;
    } else if (status === "ACTIVE") {
      where.activeSessionId = { not: null };
    }

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        orderBy: { createdAt: "desc" },
        take: limit,
        select: {
          id: true,
          fullName: true,
          email: true,
          role: true,
          grade: true,
          textbookSeries: true,
          isEmailVerified: true,
          isLocked: true,
          lockedByAdmin: true,
          activeSessionId: true,
          activeDeviceFingerprint: true,
          createdAt: true,
          updatedAt: true,
          _count: {
            select: {
              sessionLogs: true,
              examSubmissions: true,
              createdExams: true,
            },
          },
        },
      }),
      prisma.user.count({ where }),
    ]);

    return NextResponse.json({
      ok: true,
      users,
      total,
    });
  } catch (error) {
    return apiErrorResponse(
      error,
      { route: "GET /api/admin/users" },
      "Lỗi máy chủ khi tải danh sách người dùng."
    );
  }
}

function parseCreateAdminUserBody(body: Record<string, unknown>) {
  const fullName = String(body.fullName || "").trim();
  const rawEmail = String(body.email || "").trim();
  const rawPassword = String(body.password || "").trim();
  const role = Object.values(Role).includes(body.role as Role)
    ? (body.role as Role)
    : Role.STUDENT;
  const grade = Number(body.grade || 12);
  const textbookSeries = Object.values(TextbookSeries).includes(
    body.textbookSeries as TextbookSeries
  )
    ? (body.textbookSeries as TextbookSeries)
    : TextbookSeries.KNTT;
  return {
    fullName,
    rawEmail,
    rawPassword,
    role,
    grade,
    textbookSeries,
    isEmailVerified: Boolean(body.isEmailVerified),
    sendOtp: Boolean(body.sendOtp),
  };
}

/**
 * POST /api/admin/users
 * Tạo mới tài khoản Học sinh / Giáo viên bởi Quản trị viên (bọc trong $transaction)
 */
export async function POST(req: NextRequest) {
  const auth = await requireAuthenticatedApi(req, ["ADMIN"]);
  if (!auth.ok) {
    return auth.response;
  }

  try {
    const body = (await req.json()) as Record<string, unknown>;
    const {
      fullName,
      rawEmail,
      rawPassword,
      role,
      grade,
      textbookSeries,
      isEmailVerified,
      sendOtp,
    } = parseCreateAdminUserBody(body);

    if (!fullName) {
      return NextResponse.json(
        { ok: false, error: "Họ và tên không được để trống." },
        { status: 400 }
      );
    }

    if (!isValidGmailAddress(rawEmail)) {
      return NextResponse.json(
        { ok: false, error: "Địa chỉ email phải có đuôi @gmail.com hợp lệ." },
        { status: 400 }
      );
    }

    if (!rawPassword || rawPassword.length < 8) {
      return NextResponse.json(
        { ok: false, error: "Mật khẩu ban đầu phải có ít nhất 8 ký tự." },
        { status: 400 }
      );
    }

    const email = normalizeGmail(rawEmail);
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json(
        { ok: false, error: `Địa chỉ Gmail ${email} đã tồn tại trong hệ thống.` },
        { status: 409 }
      );
    }

    const passwordHash = await bcrypt.hash(rawPassword, 10);
    const shouldCreateOtp = !isEmailVerified && sendOtp;
    const otpCode = shouldCreateOtp ? generateSixDigitOtp() : null;
    const otpCodeHash = otpCode ? hashOtpCode(otpCode) : null;
    const expiresAt = shouldCreateOtp
      ? new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000)
      : null;

    const newUser = await prisma.$transaction(async (tx) => {
      const created = await tx.user.create({
        data: {
          fullName,
          email,
          passwordHash,
          role,
          grade,
          textbookSeries,
          isEmailVerified,
          isLocked: false,
          lockedByAdmin: false,
        },
      });

      if (shouldCreateOtp && otpCodeHash && expiresAt) {
        await tx.verificationToken.create({
          data: {
            userId: created.id,
            email: created.email,
            otpCodeHash,
            type: VerificationTokenType.REGISTER_VERIFY,
            expiresAt,
            attempts: 0,
          },
        });
      }

      return created;
    });

    if (shouldCreateOtp && otpCode) {
      await dispatchChemVerseEmail({
        userId: newUser.id,
        toEmail: newUser.email,
        subject: `[ChemVerse VN] Mã OTP Kích Hoạt Tài Khoản Do Admin Khởi Tạo (${otpCode})`,
        category: "REGISTER_OTP",
        otpCodeDisplay: otpCode,
        htmlContent: buildRegisterOtpEmailHtml({
          fullName: newUser.fullName,
          email: newUser.email,
          otpCode,
          expiresInMinutes: OTP_EXPIRY_MINUTES,
          roleLabel:
            newUser.role === Role.TEACHER
              ? "Giáo viên Hóa học"
              : `Học sinh Khối ${newUser.grade}`,
        }),
      });
    }

    return NextResponse.json({
      ok: true,
      message: `Đã tạo tài khoản ${newUser.fullName} (${newUser.email}) thành công.`,
      user: {
        id: newUser.id,
        fullName: newUser.fullName,
        email: newUser.email,
        role: newUser.role,
        grade: newUser.grade,
        isEmailVerified: newUser.isEmailVerified,
      },
    });
  } catch (error) {
    return apiErrorResponse(
      error,
      { route: "POST /api/admin/users" },
      "Lỗi máy chủ khi tạo mới người dùng."
    );
  }
}
