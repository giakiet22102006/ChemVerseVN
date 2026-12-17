import React from "react";
import type { Metadata } from "next";
import { Terminal, Code, Cpu, BookOpen, ExternalLink, ShieldCheck, Box } from "lucide-react";

export const metadata: Metadata = {
  title: "Tài liệu nhà phát triển, REST API v1, CLI Tool & MCP Server",
  description:
    "Cổng tài liệu kỹ thuật dành cho nhà phát triển và AI Agents. Tích hợp dữ liệu Hóa học THPT qua REST API v1, CLI Tool, Model Context Protocol (MCP) và OpenAPI 3.1.",
  alternates: {
    canonical: "/docs",
  },
  openGraph: {
    title: "ChemVerse VN Developer Hub, REST API v1 & MCP Documentation",
    description:
      "Tài liệu kết nối API v1, CLI Tool và MCP Server cho Claude, ChatGPT và các Agent tự động truy xuất dữ liệu Hóa học GDPT 2018.",
    url: "https://chem-verse-vn.vercel.app/docs",
    type: "website",
  },
};

const DOC_SECTIONS = [
  { id: "cli", label: "1. Công cụ dòng lệnh (CLI)" },
  { id: "mcp", label: "2. Giao thức MCP" },
  { id: "rest-api", label: "3. REST API v1" },
  { id: "errors", label: "4. Rate limit & RFC 9457" },
] as const;

export default function DocsPage() {
  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Sidebar mục lục tài liệu */}
        <aside className="lg:col-span-3 lg:sticky lg:top-24 space-y-4">
          <div className="surface-card p-4 space-y-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-ink px-2">
              <Terminal className="w-4 h-4 text-accent shrink-0" />
              <span>Mục lục tài liệu</span>
            </div>
            <nav aria-label="Mục lục tài liệu kỹ thuật" className="space-y-1">
              {DOC_SECTIONS.map((sec) => (
                <a
                  key={sec.id}
                  href={`#${sec.id}`}
                  className="block px-3 py-2 rounded-xl text-sm text-ink-secondary hover:text-accent-ink hover:bg-accent-soft transition-colors"
                >
                  {sec.label}
                </a>
              ))}
            </nav>
          </div>

          <div className="surface-card p-4 space-y-2.5">
            <div className="text-sm font-semibold text-ink px-1">Tài nguyên đặc tả</div>
            <div className="space-y-1.5">
              <a
                href="/openapi.json"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-subtle hover:bg-accent-soft text-xs font-medium text-ink hover:text-accent-ink transition-colors"
              >
                <span className="inline-flex items-center gap-2 min-w-0">
                  <Code className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">OpenAPI 3.1 Spec</span>
                </span>
                <ExternalLink className="w-3.5 h-3.5 text-ink-muted shrink-0" />
              </a>
              <a
                href="/.well-known/mcp"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-subtle hover:bg-accent-soft text-xs font-medium text-ink hover:text-accent-ink transition-colors"
              >
                <span className="inline-flex items-center gap-2 min-w-0">
                  <Cpu className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">MCP Manifest</span>
                </span>
                <ExternalLink className="w-3.5 h-3.5 text-ink-muted shrink-0" />
              </a>
              <a
                href="/llms.txt"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-subtle hover:bg-accent-soft text-xs font-medium text-ink hover:text-accent-ink transition-colors"
              >
                <span className="inline-flex items-center gap-2 min-w-0">
                  <BookOpen className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">LLMs.txt Guide</span>
                </span>
                <ExternalLink className="w-3.5 h-3.5 text-ink-muted shrink-0" />
              </a>
            </div>
          </div>
        </aside>

        {/* Nội dung chính */}
        <div className="lg:col-span-9 space-y-12 min-w-0">
          {/* 1. Header */}
          <section className="surface-card rounded-3xl p-8 sm:p-10 space-y-4">
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-ink tracking-tight leading-tight">
              Tài liệu nhà phát triển, CLI Tool và Model Context Protocol (MCP)
            </h1>
            <p className="text-ink-secondary text-base leading-relaxed max-w-3xl">
              ChemVerse VN cung cấp hệ sinh thái tích hợp dữ liệu Hóa học THPT chuẩn GDPT 2018 gồm:
              công cụ CLI chính thức, REST API phiên bản v1 có kiểm soát lưu lượng và mô hình lỗi
              RFC 9457, cùng máy chủ MCP hỗ trợ Tools và Resources cho AI Agents (Claude, ChatGPT,
              Cursor, Gemini).
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <a
                href="/openapi.json"
                target="_blank"
                rel="noopener noreferrer"
                className="btn-secondary text-sm"
              >
                <Code className="w-4 h-4 text-accent shrink-0" />
                <span>OpenAPI 3.1 Spec (JSON)</span>
                <ExternalLink className="w-3.5 h-3.5 text-ink-muted shrink-0" />
              </a>
              <a
                href="/.well-known/mcp"
                target="_blank"
                rel="noopener noreferrer"
                className="btn-secondary text-sm"
              >
                <Cpu className="w-4 h-4 text-copper-ink shrink-0" />
                <span>MCP Manifest (/.well-known/mcp)</span>
                <ExternalLink className="w-3.5 h-3.5 text-ink-muted shrink-0" />
              </a>
              <a
                href="/llms.txt"
                target="_blank"
                rel="noopener noreferrer"
                className="btn-secondary text-sm"
              >
                <BookOpen className="w-4 h-4 text-ink-secondary shrink-0" />
                <span>LLMs.txt Guide</span>
                <ExternalLink className="w-3.5 h-3.5 text-ink-muted shrink-0" />
              </a>
            </div>
          </section>

          {/* 2. Official CLI Tool */}
          <section id="cli" className="scroll-mt-24 space-y-5">
            <h2 className="font-display text-2xl font-bold text-ink tracking-tight flex items-center gap-2.5">
              <Box className="w-5 h-5 text-accent shrink-0" />
              <span>1. Công cụ dòng lệnh chính thức (Official CLI Tool)</span>
            </h2>
            <p className="text-base text-ink-secondary leading-relaxed">
              Công cụ CLI cho phép lập trình viên và AI Agent tra cứu dữ liệu hóa học trực tiếp
              trên Terminal mà không cần tự viết yêu cầu HTTP:
            </p>

            <div className="surface-card p-5 space-y-3">
              <div className="text-sm font-medium text-ink">Chạy trực tiếp qua NPX</div>
              <pre className="surface-optical font-code text-xs sm:text-sm leading-relaxed overflow-x-auto p-4 rounded-xl">
{`# 1. Tra cứu nguyên tố theo tên IUPAC, tiếng Việt hoặc ký hiệu:
npx chemverse-vn element Fe
npx chemverse-vn element Sodium

# 2. Kiểm tra tính tan và màu sắc kết tủa:
npx chemverse-vn solubility Ba2+ SO42-

# 3. Xem cấu trúc đề thi Tốt nghiệp THPT 2025:
npx chemverse-vn exam-2025`}
              </pre>
            </div>
          </section>

          {/* 3. Model Context Protocol (MCP) Integration */}
          <section id="mcp" className="scroll-mt-24 space-y-5">
            <h2 className="font-display text-2xl font-bold text-ink tracking-tight flex items-center gap-2.5">
              <Cpu className="w-5 h-5 text-copper-ink shrink-0" />
              <span>2. Giao thức Model Context Protocol (MCP) cho AI Agents</span>
            </h2>
            <p className="text-base text-ink-secondary leading-relaxed">
              ChemVerse VN triển khai máy chủ MCP tuân thủ phiên bản đặc tả{" "}
              <code className="px-1.5 py-0.5 rounded bg-subtle border border-line text-ink text-xs font-code">
                2024-11-05
              </code>{" "}
              với truyền tải <strong className="text-ink font-semibold">Streamable HTTP</strong>{" "}
              qua JSON-RPC 2.0, hỗ trợ đầy đủ cả{" "}
              <strong className="text-ink font-semibold">Tools</strong> và{" "}
              <strong className="text-ink font-semibold">Resources</strong>.
            </p>

            <div className="surface-card p-5 space-y-3">
              <div className="text-sm font-medium text-ink">
                Cấu hình kết nối cho Claude Desktop / Cursor (mcp.json)
              </div>
              <pre className="surface-optical font-code text-xs sm:text-sm leading-relaxed overflow-x-auto p-4 rounded-xl">
{`{
  "mcpServers": {
    "chemverse-vn": {
      "endpoint": "https://chem-verse-vn.vercel.app/api/v1/mcp"
    }
  }
}`}
              </pre>
            </div>

            <div className="space-y-3">
              <h3 className="font-display text-lg font-semibold text-ink">
                Tài nguyên MCP (MCP Resources) được cung cấp
              </h3>
              <ul className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <li className="surface-card p-4 space-y-1.5">
                  <code className="text-xs font-code font-semibold text-accent-ink block break-all">
                    chemverse://elements/periodic-table
                  </code>
                  <p className="text-sm text-ink-secondary">
                    Dữ liệu 118 nguyên tố hóa học: số hiệu Z, ký hiệu, tên IUPAC và nguyên tử khối.
                  </p>
                </li>
                <li className="surface-card p-4 space-y-1.5">
                  <code className="text-xs font-code font-semibold text-copper-ink block break-all">
                    chemverse://data/solubility-rules
                  </code>
                  <p className="text-sm text-ink-secondary">
                    Bảng quy tắc tính tan và màu sắc kết tủa ion chuẩn GDPT 2018.
                  </p>
                </li>
                <li className="surface-card p-4 space-y-1.5">
                  <code className="text-xs font-code font-semibold text-sodium-ink block break-all">
                    chemverse://curriculum/exam-matrix-2025
                  </code>
                  <p className="text-sm text-ink-secondary">
                    Đặc tả chi tiết ma trận đề thi 3 phần (18–4–6 câu) của Bộ GD&amp;ĐT từ 2025.
                  </p>
                </li>
                <li className="surface-card p-4 space-y-1.5">
                  <code className="text-xs font-code font-semibold text-ink block break-all">
                    chemverse://guides/when-to-use
                  </code>
                  <p className="text-sm text-ink-secondary">
                    Tài liệu hướng dẫn ngữ cảnh và cách AI Agent gọi ChemVerse VN hiệu quả.
                  </p>
                </li>
              </ul>
            </div>
          </section>

          {/* 4. Versioned REST API (v1) */}
          <section id="rest-api" className="scroll-mt-24 space-y-5">
            <h2 className="font-display text-2xl font-bold text-ink tracking-tight flex items-center gap-2.5">
              <Code className="w-5 h-5 text-accent shrink-0" />
              <span>3. REST API phiên bản v1 (Versioning &amp; Endpoints)</span>
            </h2>
            <p className="text-base text-ink-secondary leading-relaxed">
              Tất cả các endpoint công khai đều được quản lý phiên bản qua tiền tố URL{" "}
              <code className="px-1.5 py-0.5 rounded bg-subtle border border-line text-ink text-xs font-code">
                /api/v1/
              </code>{" "}
              kèm kiểm soát lưu lượng chuẩn RFC:
            </p>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="surface-card p-5 space-y-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-success-soft text-success-ink font-code text-xs font-semibold">
                    GET
                  </span>
                  <code className="text-xs font-code font-semibold text-ink break-all">
                    /api/v1/elements
                  </code>
                </div>
                <p className="text-sm text-ink-secondary leading-relaxed">
                  Tra cứu danh sách hoặc tìm kiếm nguyên tố hóa học theo tham số{" "}
                  <code className="font-code text-xs text-ink">query</code>.
                </p>
              </div>

              <div className="surface-card p-5 space-y-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-success-soft text-success-ink font-code text-xs font-semibold">
                    GET
                  </span>
                  <code className="text-xs font-code font-semibold text-ink break-all">
                    /api/v1/solubility
                  </code>
                </div>
                <p className="text-sm text-ink-secondary leading-relaxed">
                  Kiểm tra tính tan và màu kết tủa theo cặp{" "}
                  <code className="font-code text-xs text-ink">cation</code> và{" "}
                  <code className="font-code text-xs text-ink">anion</code>.
                </p>
              </div>

              <div className="surface-card p-5 space-y-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-success-soft text-success-ink font-code text-xs font-semibold">
                    GET
                  </span>
                  <code className="text-xs font-code font-semibold text-ink break-all">
                    /api/v1/exam-structure
                  </code>
                </div>
                <p className="text-sm text-ink-secondary leading-relaxed">
                  Trả về ma trận cấu trúc đề thi Tốt nghiệp THPT 2025 chuẩn JSON.
                </p>
              </div>
            </div>

            <div className="surface-card p-5 space-y-3">
              <div className="flex items-center gap-2 text-sm font-medium text-ink">
                <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-accent-soft text-accent-ink font-code text-xs font-semibold">
                  POST
                </span>
                <code className="font-code text-xs font-semibold text-ink">/api/mcp</code>
                <span className="text-ink-muted text-xs">— Ví dụ gọi JSON-RPC 2.0</span>
              </div>
              <pre className="surface-optical font-code text-xs sm:text-sm leading-relaxed overflow-x-auto p-4 rounded-xl">
{`curl -X POST https://chem-verse-vn.vercel.app/api/mcp \\
  -H "Content-Type: application/json" \\
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"search_chemical_element","arguments":{"query":"Fe"}}}'`}
              </pre>
            </div>
          </section>

          {/* 5. Rate Limiting & RFC 9457 */}
          <section id="errors" className="scroll-mt-24 surface-card p-6 sm:p-8 space-y-4">
            <h2 className="font-display text-xl font-bold text-ink tracking-tight flex items-center gap-2.5">
              <ShieldCheck className="w-5 h-5 text-copper-ink shrink-0" />
              <span>4. Giới hạn lưu lượng (Rate Limiting) và mô hình lỗi RFC 9457</span>
            </h2>
            <p className="text-sm text-ink-secondary leading-relaxed">
              Mỗi phản hồi API đi kèm các tiêu đề{" "}
              <code className="px-1.5 py-0.5 rounded bg-subtle border border-line text-ink text-xs font-code">
                RateLimit-Limit: 180
              </code>
              ,{" "}
              <code className="px-1.5 py-0.5 rounded bg-subtle border border-line text-ink text-xs font-code">
                RateLimit-Remaining
              </code>
              ,{" "}
              <code className="px-1.5 py-0.5 rounded bg-subtle border border-line text-ink text-xs font-code">
                RateLimit-Reset
              </code>{" "}
              và{" "}
              <code className="px-1.5 py-0.5 rounded bg-subtle border border-line text-ink text-xs font-code">
                X-API-Version: 1.0
              </code>
              . Khi vượt ngưỡng, hệ thống trả về{" "}
              <strong className="text-ink font-semibold">HTTP 429 Too Many Requests</strong> kèm
              tiêu đề{" "}
              <code className="px-1.5 py-0.5 rounded bg-subtle border border-line text-ink text-xs font-code">
                Retry-After: 60
              </code>{" "}
              và thân phản hồi{" "}
              <code className="px-1.5 py-0.5 rounded bg-subtle border border-line text-ink text-xs font-code">
                application/problem+json
              </code>{" "}
              theo chuẩn RFC 9457.
            </p>
            <pre className="surface-optical font-code text-xs sm:text-sm leading-relaxed overflow-x-auto p-4 rounded-xl">
{`{
  "type": "https://chem-verse-vn.vercel.app/docs#errors",
  "title": "Element Not Found",
  "status": 404,
  "code": "ELEMENT_NOT_FOUND",
  "detail": "Không tìm thấy nguyên tố khớp với truy vấn."
}`}
            </pre>
          </section>
        </div>
      </div>
    </main>
  );
}
