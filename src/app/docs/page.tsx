import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { Terminal, Code, Cpu, BookOpen, Layers, ArrowRight, ExternalLink, Sparkles } from "lucide-react";

export const metadata: Metadata = {
  title: "Tài Liệu Nhà Phát Triển & Model Context Protocol (MCP) | ChemVerse VN",
  description:
    "Cổng tài liệu kỹ thuật dành cho nhà phát triển và AI Agents. Tích hợp dữ liệu Hóa học THPT qua REST API, Model Context Protocol (MCP) và OpenAPI 3.1.",
  alternates: {
    canonical: "/docs",
  },
  openGraph: {
    title: "ChemVerse VN Developer Portal & MCP Documentation",
    description:
      "Tài liệu kết nối API và MCP Server cho Claude, ChatGPT và các Agent tự động truy xuất dữ liệu Hóa học GDPT 2018.",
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
          <Terminal className="w-4 h-4" />
          <span>ChemVerse VN Developer Hub &amp; AI Integration</span>
        </div>
        <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-white tracking-tight leading-tight">
          Tài Liệu Nhà Phát Triển &amp; Model Context Protocol (MCP)
        </h1>
        <p className="text-slate-300 text-sm sm:text-base leading-relaxed max-w-3xl font-normal">
          ChemVerse VN cung cấp các giao diện lập trình máy tính (REST API) và giao thức Model Context Protocol (MCP) mở, giúp các trợ lý AI (như Claude, ChatGPT, Cursor, Gemini) và các nhà phát triển phần mềm giáo dục kết nối trực tiếp với tri thức Hóa học THPT chuẩn hóa GDPT 2018.
        </p>
        <div className="flex flex-wrap items-center gap-3 pt-2">
          <a
            href="/openapi.json"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-bold text-[#00F5D4] transition"
          >
            <Code className="w-3.5 h-3.5" />
            <span>OpenAPI 3.1 Spec (JSON)</span>
            <ExternalLink className="w-3 h-3 text-slate-400" />
          </a>
          <a
            href="/.well-known/mcp"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-bold text-purple-300 transition"
          >
            <Cpu className="w-3.5 h-3.5" />
            <span>MCP Server Manifest (/.well-known/mcp)</span>
            <ExternalLink className="w-3 h-3 text-slate-400" />
          </a>
          <a
            href="/llms.txt"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-bold text-sky-300 transition"
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>LLMs.txt Guide</span>
            <ExternalLink className="w-3 h-3 text-slate-400" />
          </a>
        </div>
      </section>

      {/* 2. Model Context Protocol (MCP) Integration */}
      <section className="space-y-6">
        <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
          1. Giao Thức Model Context Protocol (MCP) Cho AI Agents
        </h2>
        <p className="text-sm text-slate-300 leading-relaxed">
          ChemVerse VN triển khai máy chủ MCP tuân thủ phiên bản đặc tả <code>2024-11-05</code> với cơ chế truyền tải <strong>Streamable HTTP</strong> qua định dạng JSON-RPC 2.0. AI Agent có thể truy vấn siêu dữ liệu tại <code>/.well-known/mcp</code> hoặc trực tiếp thực hiện lệnh <code>tools/call</code> tại <code>/api/mcp</code>.
        </p>

        <div className="bg-slate-900/80 border border-white/10 rounded-2xl p-6 font-mono text-xs space-y-4">
          <div className="text-slate-400 font-sans font-semibold text-sm">Cấu hình kết nối cho Cursor / Claude Desktop (mcp.json):</div>
          <pre className="text-emerald-400 overflow-x-auto p-4 bg-slate-950/70 rounded-xl border border-white/5">
{`{
  "mcpServers": {
    "chemverse-vn": {
      "endpoint": "https://chem-verse-vn.vercel.app/api/mcp"
    }
  }
}`}
          </pre>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-slate-900/60 border border-white/10 rounded-2xl p-5 space-y-2">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#00F5D4]" />
              <span>search_chemical_element</span>
            </h3>
            <p className="text-xs text-slate-300">
              Tra cứu thông số 118 nguyên tố hóa học: số hiệu Z, ký hiệu, phiên âm quốc tế IUPAC, khối lượng nguyên tử, cấu hình electron, độ âm điện và trạng thái oxy hóa.
            </p>
          </div>

          <div className="bg-slate-900/60 border border-white/10 rounded-2xl p-5 space-y-2">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-purple-400" />
              <span>check_solubility</span>
            </h3>
            <p className="text-xs text-slate-300">
              Kiểm tra tính tan và màu sắc kết tủa thực tế của cặp Cation và Anion trong dung dịch nước (AgCl trắng, Cu(OH)₂ xanh lam, BaSO₄ trắng, Fe(OH)₃ nâu đỏ).
            </p>
          </div>

          <div className="bg-slate-900/60 border border-white/10 rounded-2xl p-5 space-y-2">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-sky-400" />
              <span>get_exam_structure_2025</span>
            </h3>
            <p className="text-xs text-slate-300">
              Cung cấp ma trận cấu trúc đề thi Tốt nghiệp THPT 2025 chính thức từ Bộ Giáo dục &amp; Đào tạo gồm 3 phần (Trắc nghiệm 1 đáp án, Đúng/Sai đa lệnh, Trả lời ngắn).
            </p>
          </div>

          <div className="bg-slate-900/60 border border-white/10 rounded-2xl p-5 space-y-2">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-400" />
              <span>balance_redox_reaction</span>
            </h3>
            <p className="text-xs text-slate-300">
              Hướng dẫn cân bằng phản ứng oxi hóa - khử theo phương pháp thăng bằng electron từng bước, xác định chất khử, chất oxi hóa và quá trình cho/nhận e.
            </p>
          </div>
        </div>
      </section>

      {/* 3. Markdown Content Negotiation */}
      <section className="space-y-6">
        <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
          2. Cơ Chế Thương Thảo Định Dạng Markdown (acceptmarkdown.com)
        </h2>
        <p className="text-sm text-slate-300 leading-relaxed">
          Mọi đường dẫn trên ChemVerse VN đều hỗ trợ cơ chế thương thảo nội dung chuẩn RFC 7231. Khi AI Agent gửi tiêu đề <code>Accept: text/markdown</code>, máy chủ sẽ trả về tài liệu Markdown trực tiếp thay vì mã nguồn HTML, giúp tiết kiệm đến 85% số lượng token.
        </p>

        <div className="bg-slate-900/80 border border-white/10 rounded-2xl p-6 font-mono text-xs space-y-3">
          <div className="text-slate-400 font-sans font-semibold text-sm">Kiểm tra qua cURL:</div>
          <pre className="text-cyan-300 overflow-x-auto p-4 bg-slate-950/70 rounded-xl border border-white/5">
curl -sS -L -i -H &quot;Accept: text/markdown&quot; https://chem-verse-vn.vercel.app/
          </pre>
          <p className="text-[11px] text-slate-400 font-sans">
            Phản hồi sẽ bao gồm tiêu đề HTTP <code>Content-Type: text/markdown; charset=utf-8</code> và <code>Vary: Accept</code>.
          </p>
        </div>
      </section>
    </main>
  );
}
