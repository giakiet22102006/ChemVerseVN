import { NextResponse } from "next/server";
import { captureServerException } from "@/lib/observability";

export interface ApiErrorContext {
  route: string;
  [key: string]: unknown;
}

/**
 * Chuẩn hóa phản hồi lỗi 5xx cho toàn bộ API routes:
 * - Ghi log có cấu trúc + gửi Sentry qua `captureServerException` (đã scrub dữ liệu nhạy cảm).
 * - Tuyệt đối không rò rỉ `error.message` hoặc stack trace ra client.
 */
export function apiErrorResponse(
  err: unknown,
  context: ApiErrorContext,
  fallbackMessage: string = "Lỗi máy chủ nội bộ. Vui lòng thử lại sau.",
  status: number = 500
): NextResponse {
  void captureServerException(err, context);
  return NextResponse.json(
    {
      ok: false,
      code: "INTERNAL_ERROR",
      error: fallbackMessage,
    },
    { status }
  );
}
