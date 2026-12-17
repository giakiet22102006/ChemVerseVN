import { NextResponse } from "next/server";
import { captureServerException } from "@/lib/observability";
import { scheduleBackgroundTask } from "@/lib/background";

export interface ApiErrorContext {
  route: string;
  [key: string]: unknown;
}

/**
 * Gửi báo cáo ngoại lệ máy chủ qua `scheduleBackgroundTask` (Next.js `after()`)
 * để đảm bảo Sentry HTTP Envelope không bị cắt ngang trên Vercel Serverless.
 */
export function reportServerException(err: unknown, context: ApiErrorContext): void {
  scheduleBackgroundTask(() => captureServerException(err, context));
}

/**
 * Chuẩn hóa phản hồi lỗi 5xx cho toàn bộ API routes:
 * - Ghi log có cấu trúc + gửi Sentry qua `reportServerException` (đã scrub dữ liệu nhạy cảm).
 * - Tuyệt đối không rò rỉ `error.message` hoặc stack trace ra client.
 */
export function apiErrorResponse(
  err: unknown,
  context: ApiErrorContext,
  fallbackMessage: string = "Lỗi máy chủ nội bộ. Vui lòng thử lại sau.",
  status: number = 500
): NextResponse {
  reportServerException(err, context);
  return NextResponse.json(
    {
      ok: false,
      code: "INTERNAL_ERROR",
      error: fallbackMessage,
    },
    { status }
  );
}
