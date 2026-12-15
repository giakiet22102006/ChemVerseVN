"use client";

import { useEffect } from "react";
import Link from "next/link";

/*
 * global-error render <html> riêng, nằm NGOÀI root layout nên không có globals.css,
 * font next/font hay token Tailwind. Vì vậy mọi màu Vibrant Lab Studio được inline bằng hex:
 *   canvas #F8FAFC · surface #FFFFFF · line #E2E8F0 · line-strong #CBD5E1
 *   ink #0F172A · ink-secondary #475569 · ink-muted #64748B
 *   accent #2563EB · accent-hover #1D4ED8 · accent-lip #1E40AF · subtle #F1F5F9
 * Hover/focus/active không thể viết bằng style inline nên dùng một khối <style> nhỏ có scope.
 */
const FONT_STACK =
  '"Be Vietnam Pro", system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';

const SCOPED_CSS = `
.cv-ge-btn{display:inline-flex;flex:1;align-items:center;justify-content:center;min-height:44px;padding:10px 20px;border-radius:12px;font-size:15px;font-weight:600;line-height:20px;text-decoration:none;cursor:pointer;transition:transform 150ms cubic-bezier(0.22,1,0.36,1),background-color 150ms cubic-bezier(0.22,1,0.36,1),box-shadow 150ms cubic-bezier(0.22,1,0.36,1);}
.cv-ge-primary{background-color:#2563EB;color:#FFFFFF;border:0;box-shadow:0 3px 0 0 #1E40AF;}
.cv-ge-primary:hover{background-color:#1D4ED8;}
.cv-ge-primary:active{transform:translateY(2px);box-shadow:0 1px 0 0 #1E40AF;}
.cv-ge-secondary{background-color:#FFFFFF;color:#0F172A;border:1px solid #CBD5E1;box-shadow:0 3px 0 0 #CBD5E1;}
.cv-ge-secondary:hover{background-color:#F1F5F9;}
.cv-ge-secondary:active{transform:translateY(2px);box-shadow:0 1px 0 0 #CBD5E1;}
.cv-ge-btn:focus-visible{outline:2px solid #2563EB;outline-offset:2px;}
@media (prefers-reduced-motion: reduce){.cv-ge-btn{transition:none;}}
`;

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
    <html lang="vi" style={{ colorScheme: "light" }}>
      <head>
        <style dangerouslySetInnerHTML={{ __html: SCOPED_CSS }} />
      </head>
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: 24,
          backgroundColor: "#F8FAFC",
          color: "#0F172A",
          fontFamily: FONT_STACK,
          WebkitFontSmoothing: "antialiased",
        }}
      >
        <main
          style={{
            width: "100%",
            maxWidth: 512,
            boxSizing: "border-box",
            borderRadius: 16,
            border: "1px solid #E2E8F0",
            backgroundColor: "#FFFFFF",
            padding: 32,
          }}
        >
          <h1
            style={{
              margin: "0 0 12px",
              fontSize: 24,
              lineHeight: "32px",
              fontWeight: 600,
              color: "#0F172A",
            }}
          >
            Đã xảy ra sự cố hiển thị tạm thời
          </h1>

          <p
            style={{
              margin: "0 0 24px",
              fontSize: 16,
              lineHeight: "26px",
              color: "#475569",
            }}
          >
            Phiên học tập và dữ liệu bài làm của bạn vẫn được giữ an toàn. Hãy tải
            lại giao diện hoặc quay về trang chủ để tiếp tục.
          </p>

          {error?.digest && (
            <div
              style={{
                margin: "0 0 24px",
                borderRadius: 12,
                border: "1px solid #E2E8F0",
                backgroundColor: "#F1F5F9",
                padding: "10px 14px",
                fontSize: 14,
                color: "#64748B",
              }}
            >
              Mã tham chiếu sự cố:{" "}
              <span
                style={{
                  fontFamily: 'ui-monospace, "JetBrains Mono", SFMono-Regular, Menlo, Consolas, monospace',
                  color: "#0F172A",
                }}
              >
                {error.digest}
              </span>
            </div>
          )}

          <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
            <button
              type="button"
              onClick={() => reset()}
              className="cv-ge-btn cv-ge-primary"
              style={{ fontFamily: FONT_STACK }}
            >
              Thử tải lại
            </button>

            <Link href="/" className="cv-ge-btn cv-ge-secondary" style={{ fontFamily: FONT_STACK }}>
              Về trang chủ
            </Link>
          </div>
        </main>
      </body>
    </html>
  );
}
