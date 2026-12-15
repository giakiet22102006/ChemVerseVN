import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { ClassroomMemberStatus, Role, TextbookSeries } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAuthenticatedApi } from "@/lib/session-guard";
import { captureServerException } from "@/lib/observability";
import { resolveClassroomByIdOrCode } from "@/lib/classroom-helpers";
import {
  CsvImportRowIssue,
  ImportedCredentialRow,
  ParsedStudentCsvRow,
  parseStudentRosterCsv,
} from "@/lib/csv-student-import";

export const dynamic = "force-dynamic";

const MAX_CSV_PAYLOAD_BYTES = 2 * 1024 * 1024; // 2MB
const BCRYPT_CONCURRENCY = 8;
const DB_BATCH_SIZE = 25;

async function extractCsvTextFromRequest(
  req: NextRequest
): Promise<{ ok: true; csvText: string } | { ok: false; response: NextResponse }> {
  const contentType = (req.headers.get("content-type") || "").toLowerCase();
  let csvText = "";

  if (contentType.includes("multipart/form-data")) {
    const formData = await req.formData();
    const uploaded = formData.get("file");
    const fallbackText = formData.get("csvText");

    if (uploaded && typeof uploaded === "object" && "text" in uploaded) {
      const fileObj = uploaded as File;
      if (fileObj.size > MAX_CSV_PAYLOAD_BYTES) {
        return {
          ok: false,
          response: NextResponse.json(
            { ok: false, error: "Dung lượng file CSV vượt quá giới hạn 2MB." },
            { status: 400 }
          ),
        };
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
    return {
      ok: false,
      response: NextResponse.json(
        { ok: false, error: "Nội dung CSV vượt quá giới hạn dung lượng 2MB." },
        { status: 400 }
      ),
    };
  }

  return { ok: true, csvText };
}

async function hashPasswordsInChunks(
  rows: ParsedStudentCsvRow[]
): Promise<Array<{ row: ParsedStudentCsvRow; passwordHash: string }>> {
  const hashed: Array<{ row: ParsedStudentCsvRow; passwordHash: string }> = [];
  for (let i = 0; i < rows.length; i += BCRYPT_CONCURRENCY) {
    const chunk = rows.slice(i, i + BCRYPT_CONCURRENCY);
    const chunkResults = await Promise.all(
      chunk.map(async (row) => ({
        row,
        passwordHash: await bcrypt.hash(row.password, 10),
      }))
    );
    hashed.push(...chunkResults);
  }
  return hashed;
}

async function createAndEnrollNewStudents(params: {
  classroom: { id: string; grade: number; textbookSeries: TextbookSeries };
  hashedRows: Array<{ row: ParsedStudentCsvRow; passwordHash: string }>;
  credentials: ImportedCredentialRow[];
  errors: CsvImportRowIssue[];
}): Promise<number> {
  const { classroom, hashedRows, credentials, errors } = params;
  let createdCount = 0;

  for (let i = 0; i < hashedRows.length; i += DB_BATCH_SIZE) {
    const batch = hashedRows.slice(i, i + DB_BATCH_SIZE);
    try {
      await prisma.$transaction(async (tx) => {
        for (const { row, passwordHash } of batch) {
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
            select: { id: true },
          });

          await tx.classroomMember.create({
            data: {
              classroomId: classroom.id,
              studentId: newUser.id,
              status: ClassroomMemberStatus.APPROVED,
            },
          });
        }
      });

      for (const { row } of batch) {
        createdCount += 1;
        credentials.push({
          fullName: row.fullName,
          email: row.email,
          tempPassword: row.password,
          school: row.school,
        });
      }
    } catch {
      // Nếu batch bị xung đột trùng lặp email do race condition, xử lý từng dòng để báo lỗi chính xác
      for (const { row, passwordHash } of batch) {
        try {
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
              select: { id: true },
            });
            await tx.classroomMember.create({
              data: {
                classroomId: classroom.id,
                studentId: newUser.id,
                status: ClassroomMemberStatus.APPROVED,
              },
            });
          });
          createdCount += 1;
          credentials.push({
            fullName: row.fullName,
            email: row.email,
            tempPassword: row.password,
            school: row.school,
          });
        } catch {
          errors.push({
            rowNumber: row.rowNumber,
            email: row.email,
            fullName: row.fullName,
            reason: "Không thể khởi tạo tài khoản học sinh (email có thể đã tồn tại).",
          });
        }
      }
    }
  }

  return createdCount;
}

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

    if (auth.user.role === "TEACHER" && classroom.teacherId !== auth.user.id) {
      return NextResponse.json(
        {
          ok: false,
          error: "Bạn chỉ có quyền nhập danh sách học sinh vào lớp học do chính mình phụ trách.",
        },
        { status: 403 }
      );
    }

    const csvExtraction = await extractCsvTextFromRequest(req);
    if (!csvExtraction.ok) {
      return csvExtraction.response;
    }

    const parsed = parseStudentRosterCsv(csvExtraction.csvText);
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
            select: { id: true, email: true, fullName: true, role: true },
          })
        : [];

    const existingByEmail = new Map(
      existingUsers.map((u) => [u.email.toLowerCase().trim(), u])
    );

    const isAdmin = auth.user.role === "ADMIN";
    const existingStudentIdsToLink: string[] = [];
    const newStudentRows: ParsedStudentCsvRow[] = [];
    const credentials: ImportedCredentialRow[] = [];
    const skipped: CsvImportRowIssue[] = [...parsed.duplicates];
    const errors: CsvImportRowIssue[] = [...parsed.errors];

    for (const row of parsed.rows) {
      const existing = existingByEmail.get(row.email);
      if (!existing) {
        newStudentRows.push(row);
        continue;
      }

      if (existing.role === Role.TEACHER || existing.role === Role.ADMIN) {
        skipped.push({
          rowNumber: row.rowNumber,
          email: row.email,
          fullName: row.fullName,
          reason: "Tài khoản thuộc Giáo viên/Quản trị viên",
        });
        continue;
      }

      // P0-3: Chặn giáo viên (non-ADMIN) tự ý ép tài khoản học sinh đã tồn tại vào lớp APPROVED
      if (!isAdmin) {
        skipped.push({
          rowNumber: row.rowNumber,
          email: row.email,
          fullName: row.fullName,
          reason: `Tài khoản đã tồn tại. Vui lòng chia sẻ mã lớp "${classroom.classCode}" để học sinh tự tham gia qua /api/classrooms/join.`,
        });
        continue;
      }

      existingStudentIdsToLink.push(existing.id);
    }

    let linkedCount = 0;
    if (existingStudentIdsToLink.length > 0) {
      await prisma.$transaction(
        existingStudentIdsToLink.map((studentId) =>
          prisma.classroomMember.upsert({
            where: {
              classroomId_studentId: { classroomId: classroom.id, studentId },
            },
            update: { status: ClassroomMemberStatus.APPROVED },
            create: {
              classroomId: classroom.id,
              studentId,
              status: ClassroomMemberStatus.APPROVED,
            },
          })
        )
      );
      linkedCount = existingStudentIdsToLink.length;
    }

    const hashedRows = await hashPasswordsInChunks(newStudentRows);
    const createdCount = await createAndEnrollNewStudents({
      classroom,
      hashedRows,
      credentials,
      errors,
    });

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
