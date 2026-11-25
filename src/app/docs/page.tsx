import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { Terminal, Code, Cpu, BookOpen, Layers, ArrowRight, ExternalLink, Sparkles, ShieldCheck, Box } from "lucide-react";

export const metadata: Metadata = {
  title: "Tài Liệu Nhà Phát Triển, REST API v1, CLI Tool & MCP Server",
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

export default function DocsPage() {
  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-6 py-12 sm:py-16 space-y-12">
      {/* 1. Header Banner */}
      <section className="lab-glass-card rounded-3xl p-8 sm:p-12 space-y-4">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-[#00F5D4]/10 text-[#00F5D4] border border-[#00F5D4]/20">
          <Terminal className="w-4 h-4 shrink-0" />
          <span>ChemVerse VN Developer Hub &amp; Agent Infrastructure</span>
        </div>
        <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-white tracking-tight leading-tight">
          Tài Liệu Nhà Phát Triển, CLI Tool &amp; Model Context Protocol (MCP)
        </h1>
        <p className="text-slate-300 text-sm sm:text-base leading-relaxed max-w-3xl font-normal">
          ChemVerse VN cung cấp hệ sinh thái kết nối đa dạng gồm: Công cụ CLI chính thức, REST API phiên bản v1 có kiểm soát Rate Limit và mô hình lỗi chuẩn hóa RFC 9457, cùng máy chủ Model Context Protocol (MCP) hỗ trợ cả Tools và Resources cho AI Agents (Claude, ChatGPT, Cursor, Gemini).
        </p>
        <div className="flex flex-wrap items-center gap-3 pt-2">
          <a
            href="/openapi.json"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-bold text-[#00F5D4] transition"
          >
            <Code className="w-3.5 h-3.5 shrink-0" />
            <span>OpenAPI 3.1 Spec (JSON)</span>
            <ExternalLink className="w-3 h-3 text-slate-400 shrink-0" />
          </a>
          <a
            href="/.well-known/mcp"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-bold text-purple-300 transition"
          >
            <Cpu className="w-3.5 h-3.5 shrink-0" />
            <span>MCP Server Manifest (/.well-known/mcp)</span>
            <ExternalLink className="w-3 h-3 text-slate-400 shrink-0" />
          </a>
          <a
            href="/llms.txt"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-bold text-sky-300 transition"
          >
            <BookOpen className="w-3.5 h-3.5 shrink-0" />
            <span>LLMs.txt Guide</span>
            <ExternalLink className="w-3 h-3 text-slate-400 shrink-0" />
          </a>
        </div>
      </section>

      {/* 2. Official CLI Tool */}
      <section className="space-y-6">
        <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight flex items-start gap-2.5">
          <Box className="w-6 h-6 text-[#00F5D4] shrink-0 mt-1" />
          <span>1. Công Cụ Dòng Lệnh Chính Thức (Official CLI Tool)</span>
        </h2>
        <p className="text-sm text-slate-300 leading-relaxed">
          ChemVerse VN phát hành công cụ CLI cho phép các AI Agent và lập trình viên tra cứu dữ liệu hóa học tức thì trên Terminal mà không cần viết mã gọi HTTP API thủ công:
        </p>

        <div className="bg-slate-900/80 border border-white/10 rounded-2xl p-6 font-mono text-xs space-y-4">
          <div className="text-slate-400 font-sans font-semibold text-sm">Chạy trực tiếp qua NPX:</div>
          <pre className="text-emerald-400 overflow-x-auto p-4 bg-slate-950/70 rounded-xl border border-white/5 space-y-1">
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
      <section className="space-y-6">
        <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight flex items-start gap-2.5">
          <Cpu className="w-6 h-6 text-purple-400 shrink-0 mt-1" />
          <span>2. Giao Thức Model Context Protocol (MCP) Cho AI Agents</span>
        </h2>
        <p className="text-sm text-slate-300 leading-relaxed">
          ChemVerse VN triển khai máy chủ MCP tuân thủ phiên bản đặc tả <code className="px-1.5 py-0.5 rounded bg-slate-800/80 text-cyan-300 text-xs font-code">2024-11-05</code> với cơ chế truyền tải <strong>Streamable HTTP</strong> qua định dạng JSON-RPC 2.0. Hỗ trợ đầy đủ cả <strong>Tools</strong> và <strong>Resources</strong>.
        </p>

        <div className="bg-slate-900/80 border border-white/10 rounded-2xl p-6 font-mono text-xs space-y-4">
          <div className="text-slate-400 font-sans font-semibold text-sm">Cấu hình kết nối cho Claude Desktop / Cursor (mcp.json):</div>
          <pre className="text-purple-300 overflow-x-auto p-4 bg-slate-950/70 rounded-xl border border-white/5">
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
          <h3 className="text-lg font-bold text-white">Tài nguyên MCP (MCP Resources) Được Cung Cấp:</h3>
          <ul className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs text-slate-300 font-mono">
            <li className="p-3 bg-white/5 rounded-xl border border-white/10">
              <span className="text-[#00F5D4] font-bold block mb-1 break-all">chemverse://elements/periodic-table</span>
              Dữ liệu toàn diện 118 nguyên tố hóa học, Z, ký hiệu, IUPAC và khối lượng.
            </li>
            <li className="p-3 bg-white/5 rounded-xl border border-white/10">
              <span className="text-purple-400 font-bold block mb-1 break-all">chemverse://data/solubility-rules</span>
              Bảng quy tắc tính tan và màu sắc kết tủa ion chuẩn GDPT 2018.
            </li>
            <li className="p-3 bg-white/5 rounded-xl border border-white/10">
              <span className="text-sky-400 font-bold block mb-1 break-all">chemverse://curriculum/exam-matrix-2025</span>
              Đặc tả chi tiết ma trận đề thi 3 phần chuẩn Bộ GD&amp;ĐT 2025.
            </li>
            <li className="p-3 bg-white/5 rounded-xl border border-white/10">
              <span className="text-amber-400 font-bold block mb-1 break-all">chemverse://guides/when-to-use</span>
              Tài liệu hướng dẫn trường hợp nên tham khảo ChemVerse VN cho Agent.
            </li>
          </ul>
        </div>
      </section>

      {/* 4. Versioned REST API (v1) */}
      <section className="space-y-6">
        <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight flex items-start gap-2.5">
          <Code className="w-6 h-6 text-sky-400 shrink-0 mt-1" />
          <span>3. REST API Phiên Bản v1 (Versioning &amp; Rate Limits)</span>
        </h2>
        <p className="text-sm text-slate-300 leading-relaxed">
          Tất cả các endpoint công khai đều được quản lý phiên bản qua tiền tố URL <code className="px-1.5 py-0.5 rounded bg-slate-800/80 text-cyan-300 text-xs font-code">/api/v1/</code> kèm chính sách kiểm soát lưu lượng chuẩn RFC:
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs font-mono">
          <div className="bg-slate-900/60 border border-white/10 rounded-2xl p-4 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-block px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 font-bold">GET</span>
              <div className="text-white font-bold">/api/v1/elements</div>
            </div>
            <p className="text-slate-400 font-sans">Tra cứu danh sách hoặc tìm kiếm nguyên tố hóa học theo query.</p>
          </div>
          <div className="bg-slate-900/60 border border-white/10 rounded-2xl p-4 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-block px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 font-bold">GET</span>
              <div className="text-white font-bold">/api/v1/solubility</div>
            </div>
            <p className="text-slate-400 font-sans">Kiểm tra tính tan và màu kết tủa của cation và anion.</p>
          </div>
          <div className="bg-slate-900/60 border border-white/10 rounded-2xl p-4 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-block px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 font-bold">GET</span>
              <div className="text-white font-bold">/api/v1/exam-structure</div>
            </div>
            <p className="text-slate-400 font-sans">Lấy ma trận cấu trúc đề thi Tốt nghiệp THPT 2025.</p>
          </div>
        </div>

        <div className="bg-slate-900/60 border border-white/10 rounded-2xl p-6 space-y-3">
          <h3 className="text-base font-bold text-white flex items-start gap-2.5">
            <ShieldCheck className="w-5 h-5 text-[#00F5D4] shrink-0 mt-1" />
            <span>Tiêu Chuẩn Giới Hạn Lưu Lượng (Rate Limiting) &amp; Mô Hình Lỗi Định Danh (RFC 9457)</span>
          </h3>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            Mỗi phản hồi API đều mang tiêu đề <code className="px-1.5 py-0.5 rounded bg-slate-800/80 text-cyan-300 text-xs font-code">RateLimit-Limit: 120</code>, <code className="px-1.5 py-0.5 rounded bg-slate-800/80 text-cyan-300 text-xs font-code">RateLimit-Remaining</code>, <code className="px-1.5 py-0.5 rounded bg-slate-800/80 text-cyan-300 text-xs font-code">RateLimit-Reset</code> và <code className="px-1.5 py-0.5 rounded bg-slate-800/80 text-cyan-300 text-xs font-code">X-API-Version: 1.0</code>. Khi vượt ngưỡng, hệ thống trả về mã trạng thái <strong>HTTP 429 Too Many Requests</strong> kèm tiêu đề <code className="px-1.5 py-0.5 rounded bg-slate-800/80 text-cyan-300 text-xs font-code">Retry-After: 60</code> và thân lỗi <code className="px-1.5 py-0.5 rounded bg-slate-800/80 text-cyan-300 text-xs font-code">application/problem+json</code> theo chuẩn RFC 9457.
          </p>
        </div>
      </section>
    </main>
  );
}
