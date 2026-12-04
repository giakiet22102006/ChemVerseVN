import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { Role, TextbookSeries, VerificationTokenType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { captureServerException } from "@/lib/observability";
import {
  generateSixDigitOtp,
  hashOtpCode,
  isValidGmailAddress,
  normalizeGmail,
  OTP_EXPIRY_MINUTES,
} from "@/lib/auth";
import {
  buildRegisterOtpEmailHtml,
  dispatchChemVerseEmail,
  signSimRegInboxCookie,
  SIM_REG_COOKIE_NAME,
} from "@/lib/mailer";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const fullName = String(body.fullName || "").trim();
    const rawEmail = String(body.email || "");
    const password = String(body.password || "");
    const requestedRole = String(body.role || "STUDENT").toUpperCase();
    const requestedGrade = Number(body.grade || 12);
    const requestedSeries = String(body.textbookSeries || "KNTT").toUpperCase();

    if (fullName.length < 2) {
      return NextResponse.json(
        { ok: false, code: "INVALID_NAME", error: "Vui lòng nhập họ và tên đầy đủ (tối thiểu 2 ký tự)." },
        { status: 400 }
      );
    }

    if (!isValidGmailAddress(rawEmail)) {
      return NextResponse.json(
        {
          ok: false,
          code: "GMAIL_REQUIRED",
          error: "Hệ thống ChemVerse VN chỉ chấp nhận địa chỉ email đuôi @gmail.com hợp lệ.",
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

    // Chặn leo thang đặc quyền: Không cho phép tự đăng ký quyền ADMIN qua luồng public
    const safeRole: Role = requestedRole === "TEACHER" ? Role.TEACHER : Role.STUDENT;
    const safeGrade = [10, 11, 12].includes(requestedGrade) ? requestedGrade : 12;
    const safeSeries: TextbookSeries =
      requestedSeries === "CTST"
        ? TextbookSeries.CTST
        : requestedSeries === "CD"
        ? TextbookSeries.CD
        : TextbookSeries.KNTT;

    const email = normalizeGmail(rawEmail);
    const existingUser = await prisma.user.findUnique({ where: { email } });

    if (existingUser && existingUser.isEmailVerified) {
      return NextResponse.json(
        {
          ok: false,
          code: "EMAIL_ALREADY_EXISTS",
          error: "Địa chỉ @gmail.com này đã được đăng ký và kích hoạt. Vui lòng chuyển sang Đăng nhập.",
        },
        { status: 409 }
      );
    }

    if (existingUser && !existingUser.isEmailVerified) {
      const freshVerifyToken = await prisma.verificationToken.findFirst({
        where: {
          userId: existingUser.id,
          type: VerificationTokenType.REGISTER_VERIFY,
        },
        orderBy: { createdAt: "desc" },
      });

      if (freshVerifyToken && Date.now() - freshVerifyToken.createdAt.getTime() < 60_000) {
        const waitSec = Math.ceil(
          (60_000 - (Date.now() - freshVerifyToken.createdAt.getTime())) / 1000
        );
        return NextResponse.json(
          {
            ok: false,
            code: "REGISTER_OTP_PENDING",
            error: `Tài khoản Gmail này vừa gửi mã OTP kích hoạt. Vui lòng kiểm tra hộp thư và nhập mã xác thực (hoặc thử lại sau ${waitSec} giây).`,
            email: existingUser.email,
            retryAfterSeconds: waitSec,
            redirectTo: `/auth/verify-email?email=${encodeURIComponent(existingUser.email)}`,
          },
          { status: 429 }
        );
      }
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const otpCode = generateSixDigitOtp();
    const otpCodeHash = hashOtpCode(otpCode);
    const expiresAt = new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000); // Đúng 5 phút

    const user = await prisma.$transaction(async (tx) => {
      let targetUser;
      if (existingUser && !existingUser.isEmailVerified) {
        // Cập nhật lại tài khoản chưa kích hoạt để người dùng tiếp tục xác thực OTP
        targetUser = await tx.user.update({
          where: { id: existingUser.id },
          data: {
            fullName,
            passwordHash,
            role: safeRole,
            grade: safeGrade,
            textbookSeries: safeSeries,
            isEmailVerified: false,
          },
        });
        await tx.verificationToken.deleteMany({
          where: { userId: targetUser.id, type: VerificationTokenType.REGISTER_VERIFY },
        });
      } else {
        targetUser = await tx.user.create({
          data: {
            email,
            passwordHash,
            fullName,
            role: safeRole,
            grade: safeGrade,
            textbookSeries: safeSeries,
            isEmailVerified: false,
            isLocked: false,
          },
        });
      }

      await tx.verificationToken.create({
        data: {
          userId: targetUser.id,
          email,
          otpCodeHash,
          type: VerificationTokenType.REGISTER_VERIFY,
          expiresAt,
          attempts: 0,
        },
      });

      return targetUser;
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
        message: `Mã OTP kích hoạt 6 chữ số đã được gửi tới hộp thư Gmail ${user.email}. Mã có hiệu lực trong ${OTP_EXPIRY_MINUTES} phút.`,
        email: user.email,
        expiresInSeconds: OTP_EXPIRY_MINUTES * 60,
        redirectTo: `/auth/verify-email?email=${encodeURIComponent(user.email)}`,
      },
      { status: 201 }
    );

    response.cookies.set(SIM_REG_COOKIE_NAME, signSimRegInboxCookie(user.email), {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 600,
    });

    return response;
  } catch (err) {
    void captureServerException(err, { route: "POST /api/auth/register" });
    return NextResponse.json(
      { ok: false, code: "INTERNAL_ERROR", error: "Lỗi máy chủ khi khởi tạo tài khoản." },
      { status: 500 }
    );
  }
}
