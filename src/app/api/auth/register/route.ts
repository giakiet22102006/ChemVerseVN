import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { Role, TextbookSeries, VerificationTokenType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { apiErrorResponse } from "@/lib/api-error";
import {
  generateSixDigitOtp,
  getAllowedEmailDomainsLabel,
  hashOtpCode,
  isValidGmailAddress,
  normalizeGmail,
  OTP_EXPIRY_MINUTES,
  verifyTeacherInviteCode,
} from "@/lib/auth";
import {
  buildRegisterOtpEmailHtml,
  dispatchChemVerseEmail,
  isSimulatedInboxAllowed,
  signSimRegInboxCookie,
  SIM_REG_COOKIE_NAME,
} from "@/lib/mailer";

function resolveSafeSeries(rawSeries: string): TextbookSeries {
  if (rawSeries === "CTST") return TextbookSeries.CTST;
  if (rawSeries === "CD") return TextbookSeries.CD;
  return TextbookSeries.KNTT;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const fullName = String(body.fullName || "").trim();
    const rawEmail = String(body.email || "");
    const password = String(body.password || "");
    const requestedRole = String(body.role || "STUDENT").toUpperCase();
    const teacherInviteCode =
      typeof body.teacherInviteCode === "string" ? body.teacherInviteCode : "";
    const requestedGrade = Number(body.grade || 12);
    const requestedSeries = String(body.textbookSeries || "KNTT").toUpperCase();

    if (fullName.length < 2) {
      return NextResponse.json(
        {
          ok: false,
          code: "INVALID_NAME",
          error: "Vui lòng nhập họ và tên đầy đủ (tối thiểu 2 ký tự).",
        },
        { status: 400 }
      );
    }

    if (!isValidGmailAddress(rawEmail)) {
      return NextResponse.json(
        {
          ok: false,
          code: "GMAIL_REQUIRED",
          error: `Hệ thống ChemVerse VN hiện chấp nhận địa chỉ email: ${getAllowedEmailDomainsLabel()}.`,
        },
        { status: 400 }
      );
    }

    if (password.length < 8) {
      return NextResponse.json(
        {
          ok: false,
          code: "WEAK_PASSWORD",
          error: "Mật khẩu phải có tối thiểu 8 ký tự để đảm bảo an toàn tài khoản.",
        },
        { status: 400 }
      );
    }

    // Chặn leo thang đặc quyền: không bao giờ cho tự đăng ký ADMIN;
    // TEACHER bắt buộc có mã mời hợp lệ đối chiếu bằng timingSafeEqual (fail-closed 403).
    if (requestedRole === "ADMIN") {
      return NextResponse.json(
        {
          ok: false,
          code: "FORBIDDEN_ROLE",
          error: "Không thể tự đăng ký vai trò Quản trị viên qua cổng công khai.",
        },
        { status: 403 }
      );
    }

    let safeRole: Role = Role.STUDENT;
    if (requestedRole === "TEACHER") {
      if (!verifyTeacherInviteCode(teacherInviteCode)) {
        return NextResponse.json(
          {
            ok: false,
            code: "INVALID_TEACHER_INVITE_CODE",
            error:
              "Mã mời Giáo viên không hợp lệ hoặc tính năng tự đăng ký Giáo viên đang đóng. Vui lòng liên hệ Quản trị viên.",
          },
          { status: 403 }
        );
      }
      safeRole = Role.TEACHER;
    }

    const safeGrade = [10, 11, 12].includes(requestedGrade) ? requestedGrade : 12;
    const safeSeries = resolveSafeSeries(requestedSeries);
    const email = normalizeGmail(rawEmail);

    const existingUser = await prisma.user.findUnique({
      where: { email },
      select: { id: true, email: true, isEmailVerified: true },
    });

    // Chống Pre-Account Takeover & Account Enumeration:
    // - Không bao giờ ghi đè passwordHash/role/fullName của tài khoản chưa xác thực đã tồn tại.
    // - Chạy dummy bcrypt.hash để cân bằng thời gian phản hồi, tránh timing oracle.
    if (existingUser) {
      await bcrypt.hash(password, 10);
      return NextResponse.json(
        {
          ok: true,
          message: `Nếu địa chỉ email ${email} chưa được kích hoạt, mã OTP 6 chữ số đã được gửi tới hộp thư của bạn. Mã có hiệu lực trong ${OTP_EXPIRY_MINUTES} phút.`,
          email,
          expiresInSeconds: OTP_EXPIRY_MINUTES * 60,
          redirectTo: `/auth/verify-email?email=${encodeURIComponent(email)}`,
        },
        { status: 201 }
      );
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const otpCode = generateSixDigitOtp();
    const otpCodeHash = hashOtpCode(otpCode);
    const expiresAt = new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000);

    const user = await prisma.$transaction(async (tx) => {
      const createdUser = await tx.user.create({
        data: {
          email,
          passwordHash,
          fullName,
          role: safeRole,
          grade: safeGrade,
          textbookSeries: safeSeries,
          isEmailVerified: false,
          isLocked: false,
          lockedByAdmin: false,
        },
      });

      await tx.verificationToken.create({
        data: {
          userId: createdUser.id,
          email,
          otpCodeHash,
          type: VerificationTokenType.REGISTER_VERIFY,
          expiresAt,
          attempts: 0,
        },
      });

      return createdUser;
    });

    const roleLabel = safeRole === Role.TEACHER ? "Giáo viên Hóa THPT" : `Học sinh Khối ${safeGrade}`;
    const htmlContent = buildRegisterOtpEmailHtml({
      fullName: user.fullName,
      email: user.email,
      otpCode,
      expiresInMinutes: OTP_EXPIRY_MINUTES,
      roleLabel,
    });

    await dispatchChemVerseEmail({
      userId: user.id,
      toEmail: user.email,
      subject: `[ChemVerse VN] Mã OTP Xác Thực Đăng Ký Gmail (${otpCode})`,
      category: "REGISTER_OTP",
      otpCodeDisplay: otpCode,
      htmlContent,
    });

    const response = NextResponse.json(
      {
        ok: true,
        message: `Nếu địa chỉ Gmail ${user.email} chưa được kích hoạt, mã OTP 6 chữ số đã được gửi tới hộp thư của bạn. Mã có hiệu lực trong ${OTP_EXPIRY_MINUTES} phút.`,
        email: user.email,
        expiresInSeconds: OTP_EXPIRY_MINUTES * 60,
        redirectTo: `/auth/verify-email?email=${encodeURIComponent(user.email)}`,
      },
      { status: 201 }
    );

    if (isSimulatedInboxAllowed()) {
      response.cookies.set(SIM_REG_COOKIE_NAME, signSimRegInboxCookie(user.email), {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: 600,
      });
    }

    return response;
  } catch (err) {
    return apiErrorResponse(
      err,
      { route: "POST /api/auth/register" },
      "Lỗi máy chủ khi khởi tạo tài khoản."
    );
  }
}
