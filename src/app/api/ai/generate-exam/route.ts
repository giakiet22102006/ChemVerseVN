import { NextRequest, NextResponse } from "next/server";
import { requireAuthenticatedApi } from "@/lib/session-guard";
import { generateExamWithAI, ExamGenerationOptions } from "@/lib/ai-exam-generator";
import { prisma } from "@/lib/prisma";
import { captureServerException } from "@/lib/observability";
import { TextbookSeries } from "@prisma/client";

export const dynamic = "force-dynamic";

function buildExamGenerationOptions(
  body: Record<string, unknown>,
  teacherUserId: string
): { ok: true; options: ExamGenerationOptions } | { ok: false; error: string } {
  const numericGrade = Number(body.grade ?? 12);
  if (![10, 11, 12].includes(numericGrade)) {
    return {
      ok: false,
      error: "Khối lớp không hợp lệ. Chỉ chấp nhận khối 10, 11 hoặc 12.",
    };
  }

  const rawSeries = String(body.textbookSeries ?? "KNTT");
  const seriesEnum = (
    ["KNTT", "CTST", "CD"].includes(rawSeries) ? rawSeries : "KNTT"
  ) as TextbookSeries;
  const dist = (body.cognitiveDistribution ?? {}) as Record<string, unknown>;

  return {
    ok: true,
    options: {
      grade: numericGrade,
      topic: String(body.topic ?? "Ester — Lipid. Xà phòng và Chất giặt rửa").trim(),
      textbookSeries: seriesEnum,
      part1Count: Math.min(24, Math.max(1, Number(body.part1Count) || 18)),
      part2Count: Math.min(8, Math.max(1, Number(body.part2Count) || 4)),
      part3Count: Math.min(10, Math.max(1, Number(body.part3Count) || 6)),
      cognitiveDistribution: {
        nhanBiet: Number(dist.nhanBiet) || 40,
        thongHieu: Number(dist.thongHieu) || 40,
        vanDung: Number(dist.vanDung) || 20,
      },
      title: body.title ? String(body.title).trim() : undefined,
      description: body.description ? String(body.description).trim() : undefined,
      saveToDatabase: Boolean(body.saveToDatabase),
      teacherUserId,
    },
  };
}

/**
 * GET /api/ai/generate-exam
 * Cung cấp thông tin ma trận đặc tả đề thi chuẩn THPT 2025, danh sách chuyên đề có sẵn
 * và hướng dẫn cấu hình dành cho Giáo viên.
 */
export async function GET(req: NextRequest) {
  const auth = await requireAuthenticatedApi(req, ["TEACHER", "ADMIN"]);
  if (!auth.ok) {
    return auth.response;
  }

  try {
    const topics = await prisma.topic.findMany({
      select: {
        id: true,
        code: true,
        title: true,
        grade: true,
        elementSymbol: true,
        atomicNumber: true,
        atomicMass: true,
        textbookSeries: true,
        colorAccent: true,
      },
      orderBy: [{ grade: "desc" }, { orderIndex: "asc" }],
      take: 100,
    });

    return NextResponse.json({
      ok: true,
      examStandard: {
        name: "Cấu trúc Đề thi Tốt nghiệp THPT môn Hóa học từ năm 2025 (Bộ GD&ĐT)",
        totalQuestions: 28,
        durationMinutes: 50,
        totalScore: 10.0,
        parts: [
          {
            partNumber: 1,
            name: "Phần I — Trắc nghiệm nhiều phương án lựa chọn (A, B, C, D)",
            questionCount: 18,
            scorePerQuestion: 0.25,
            totalScore: 4.5,
            description: "Mỗi câu có 4 lựa chọn, chỉ có 1 phương án đúng duy nhất.",
          },
          {
            partNumber: 2,
            name: "Phần II — Trắc nghiệm Đúng/Sai chùm 4 mệnh đề (a, b, c, d)",
            questionCount: 4,
            totalScore: 4.0,
            scoringRule: "Lũy tiến: Đúng 1 ý = 0.1đ; Đúng 2 ý = 0.25đ; Đúng 3 ý = 0.5đ; Đúng 4 ý = 1.0đ",
            description: "Đề dẫn thí nghiệm/thực tiễn sâu sắc, cài cắm các bẫy lý thuyết về điều kiện phản ứng, hiện tượng, khối lượng riêng tách lớp.",
          },
          {
            partNumber: 3,
            name: "Phần III — Trắc nghiệm Trả lời ngắn điền số",
            questionCount: 6,
            scorePerQuestion: 0.25,
            totalScore: 1.5,
            description: "Học sinh tính toán và điền con số kết quả (khối lượng kết tủa, hiệu suất %, số đồng phân, số phát biểu đúng). Hỗ trợ dung sai dấu chấm/phẩy.",
          },
        ],
        cognitiveDistributionRecommended: {
          nhanBiet: 40,
          thongHieu: 40,
          vanDung: 20,
        },
      },
      availableTopics: topics,
      teacher: {
        id: auth.user.id,
        fullName: auth.user.fullName,
        email: auth.user.email,
        role: auth.user.role,
      },
    });
  } catch (error: unknown) {
    void captureServerException(error, { route: "GET /api/ai/generate-exam" });
    return NextResponse.json(
      { ok: false, error: "Không thể tải cấu hình sinh đề thi AI." },
      { status: 500 }
    );
  }
}

/**
 * POST /api/ai/generate-exam
 * Sinh đề thi Hóa học tự động bằng AI Gemini hoặc Smart Fallback Bank
 */
export async function POST(req: NextRequest) {
  const auth = await requireAuthenticatedApi(req, ["TEACHER", "ADMIN"]);
  if (!auth.ok) {
    return auth.response;
  }

  try {
    const body = (await req.json()) as Record<string, unknown>;
    const parsed = buildExamGenerationOptions(body, auth.user.id);
    if (!parsed.ok) {
      return NextResponse.json({ ok: false, error: parsed.error }, { status: 400 });
    }

    const result = await generateExamWithAI(parsed.options);
    return NextResponse.json(result);
  } catch (error: unknown) {
    void captureServerException(error, { route: "POST /api/ai/generate-exam" });
    return NextResponse.json(
      { ok: false, error: "Lỗi trong quá trình sinh đề thi tự động. Vui lòng thử lại sau." },
      { status: 500 }
    );
  }
}
