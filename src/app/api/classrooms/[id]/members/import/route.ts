import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { ClassroomMemberStatus, Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAuthenticatedApi } from "@/lib/session-guard";
import { captureServerException } from "@/lib/observability";
import { resolveClassroomByIdOrCode } from "@/lib/classroom-helpers";
import {
  CsvImportRowIssue,
  ImportedCredentialRow,
  parseStudentRosterCsv,
} from "@/lib/csv-student-import";

export const dynamic = "force-dynamic";

const MAX_CSV_PAYLOAD_BYTES = 2 * 1024 * 1024; // 2MB

/**
 * POST /api/classrooms/[id]/members/import
 * Giáo viên phụ trách lớp (hoặc ADMIN) nhập danh sách học sinh hàng loạt qua CSV (tối đa 200 HS/lần).
 */
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuthenticatedApi(req, ["TEACHER", "ADMIN"]);
  if (!auth.ok) {
    return auth.response;
  }

  const { id } = await params;

  try {
    const classroom = await resolveClassroomByIdOrCode(id);
    if (!classroom) {
      return NextResponse.json(
        { ok: false, error: "Không tìm thấy lớp học." },
        { status: 404 }
      );
    }

    // Chống IDOR: Giáo viên chỉ được phép nhập danh sách vào lớp do chính mình phụ trách
    if (auth.user.role === "TEACHER" && classroom.teacherId !== auth.user.id) {
      return NextResponse.json(
        {
          ok: false,
          error: "Bạn chỉ có quyền nhập danh sách học sinh vào lớp học do chính mình phụ trách.",
        },
        { status: 403 }
      );
    }

    const contentType = (req.headers.get("content-type") || "").toLowerCase();
    let csvText = "";

    if (contentType.includes("multipart/form-data")) {
      const formData = await req.formData();
      const uploaded = formData.get("file");
      const fallbackText = formData.get("csvText");

      if (uploaded && typeof uploaded === "object" && "text" in uploaded) {
        const fileObj = uploaded as File;
        if (fileObj.size > MAX_CSV_PAYLOAD_BYTES) {
          return NextResponse.json(
            { ok: false, error: "Dung lượng file CSV vượt quá giới hạn 2MB." },
            { status: 400 }
          );
        }
        csvText = await fileObj.text();
      } else if (typeof fallbackText === "string") {
        csvText = fallbackText;
      }
    } else {
      const body = (await req.json().catch(() => null)) as { csvText?: unknown } | null;
      if (body && typeof body.csvText === "string") {
        csvText = body.csvText;
      }
    }

    if (Buffer.byteLength(csvText, "utf8") > MAX_CSV_PAYLOAD_BYTES) {
      return NextResponse.json(
        { ok: false, error: "Nội dung CSV vượt quá giới hạn dung lượng 2MB." },
        { status: 400 }
      );
    }

    const parsed = parseStudentRosterCsv(csvText);
    if (!parsed.ok) {
      return NextResponse.json(
        { ok: false, error: parsed.fatalError || "Dữ liệu CSV không hợp lệ." },
        { status: 400 }
      );
    }

    const candidateEmails = parsed.rows.map((r) => r.email);
    const existingUsers =
      candidateEmails.length > 0
        ? await prisma.user.findMany({
            where: { email: { in: candidateEmails } },
            select: {
              id: true,
              email: true,
              fullName: true,
              role: true,
            },
          })
        : [];

    const existingByEmail = new Map(
      existingUsers.map((u) => [u.email.toLowerCase().trim(), u])
    );

    let createdCount = 0;
    let linkedCount = 0;
    const credentials: ImportedCredentialRow[] = [];
    const skipped: CsvImportRowIssue[] = [...parsed.duplicates];
    const errors: CsvImportRowIssue[] = [...parsed.errors];

    for (const row of parsed.rows) {
      const existing = existingByEmail.get(row.email);

      if (existing) {
        if (existing.role === Role.TEACHER || existing.role === Role.ADMIN) {
          skipped.push({
            rowNumber: row.rowNumber,
            email: row.email,
            fullName: row.fullName,
            reason: "Tài khoản thuộc Giáo viên/Quản trị viên",
          });
          continue;
        }

        // Học sinh đã có tài khoản: giữ nguyên mật khẩu hiện tại, duyệt thẳng vào lớp
        await prisma.classroomMember.upsert({
          where: {
            classroomId_studentId: {
              classroomId: classroom.id,
              studentId: existing.id,
            },
          },
          update: {
            status: ClassroomMemberStatus.APPROVED,
          },
          create: {
            classroomId: classroom.id,
            studentId: existing.id,
            status: ClassroomMemberStatus.APPROVED,
          },
        });
        linkedCount++;
        continue;
      }

      // Học sinh chưa có tài khoản: băm mật khẩu bcrypt cost 10, kích hoạt sẵn email & thêm vào lớp
      try {
        const passwordHash = await bcrypt.hash(row.password, 10);

        await prisma.$transaction(async (tx) => {
          const newUser = await tx.user.create({
            data: {
              email: row.email,
              passwordHash,
              fullName: row.fullName,
              role: Role.STUDENT,
              grade: classroom.grade,
              textbookSeries: classroom.textbookSeries,
              isEmailVerified: true,
              isLocked: false,
              school: row.school,
              phoneNumber: row.phoneNumber,
            },
          });

          await tx.classroomMember.create({
            data: {
              classroomId: classroom.id,
              studentId: newUser.id,
              status: ClassroomMemberStatus.APPROVED,
            },
          });
        });

        createdCount++;
        credentials.push({
          fullName: row.fullName,
          email: row.email,
          tempPassword: row.password,
          school: row.school,
        });
      } catch (rowErr: unknown) {
        const errMessage =
          rowErr instanceof Error ? rowErr.message : "Không thể khởi tạo tài khoản học sinh.";
        errors.push({
          rowNumber: row.rowNumber,
          email: row.email,
          fullName: row.fullName,
          reason: `Lỗi lưu dữ liệu: ${errMessage}`,
        });
      }
    }

    const summary = {
      totalRows: parsed.totalDataRows,
      createdCount,
      linkedCount,
      skippedCount: skipped.length,
      errorCount: errors.length,
    };

    return NextResponse.json({
      ok: true,
      classroomId: classroom.id,
      classCode: classroom.classCode,
      summary,
      credentials,
      skipped,
      errors,
      message: `Đã xử lý ${summary.totalRows} dòng: Tạo mới ${createdCount} tài khoản, ghép lớp ${linkedCount} học sinh có sẵn.`,
    });
  } catch (error: unknown) {
    void captureServerException(error, { route: "POST /api/classrooms/[id]/members/import" });
    return NextResponse.json(
      { ok: false, error: "Lỗi máy chủ khi nhập danh sách học sinh từ CSV." },
      { status: 500 }
    );
  }
}
