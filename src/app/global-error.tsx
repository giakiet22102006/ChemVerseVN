"use client";

import { useEffect } from "react";
import Link from "next/link";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(
      JSON.stringify({
        timestamp: new Date().toISOString(),
        level: "error",
        service: "chemverse-vn",
        event: "client_global_error_boundary",
        digest: error?.digest ?? null,
        message: error?.message ?? "Unknown client error",
      })
    );
  }, [error]);

  return (
    <html lang="vi" className="dark">
      <body
        style={{ backgroundColor: "#0A0F1D" }}
        className="min-h-screen bg-[#0A0F1D] text-slate-100 antialiased flex items-center justify-center p-6 font-sans"
      >
        <main className="w-full max-w-lg rounded-2xl border border-[#00F5D4]/25 bg-slate-900/85 p-8 shadow-2xl backdrop-blur-md">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#00F5D4]/30 bg-[#00F5D4]/10 px-3.5 py-1 text-xs font-semibold text-[#00F5D4]">
            <span>ChemVerse VN • Hệ thống Tự phục hồi</span>
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-white mb-3">
            Đã xảy ra sự cố hiển thị tạm thời
          </h1>

          <p className="text-sm leading-relaxed text-slate-300 mb-6">
            Phiên học tập và dữ liệu bài làm của bạn vẫn được bảo vệ an toàn. Vui
            lòng tải lại giao diện hoặc quay về trang chủ để tiếp tục.
          </p>

          {error?.digest && (
            <div className="mb-6 rounded-lg border border-slate-800 bg-[#0A0F1D]/80 px-3.5 py-2.5 font-mono text-xs text-slate-400">
              Mã tham chiếu sự cố:{" "}
              <span className="text-[#00F5D4]">{error.digest}</span>
            </div>
          )}

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <button
              type="button"
              onClick={() => reset()}
              className="inline-flex flex-1 items-center justify-center rounded-xl bg-[#00F5D4] px-5 py-3 text-sm font-bold text-[#0A0F1D] transition hover:brightness-110 focus:outline-none focus:ring-2 focus:ring-[#00F5D4]/60 cursor-pointer"
            >
              Thử tải lại
            </button>

            <Link
              href="/"
              className="inline-flex flex-1 items-center justify-center rounded-xl border border-slate-700 bg-slate-800/70 px-5 py-3 text-sm font-semibold text-slate-100 transition hover:border-[#00F5D4]/50 hover:text-[#00F5D4]"
            >
              Về trang chủ
            </Link>
          </div>
        </main>
      </body>
    </html>
  );
}
