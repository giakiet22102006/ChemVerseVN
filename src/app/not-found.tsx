import React from "react";
import Link from "next/link";
import { Atom, Compass, ArrowRight, Home, BookOpen, Terminal } from "lucide-react";

export default function NotFound() {
  return (
    <main className="min-h-[70vh] flex items-center justify-center px-4 sm:px-6 py-16">
      <div className="max-w-2xl w-full text-center space-y-8 lab-glass-card p-8 sm:p-12 rounded-3xl border border-white/10 shadow-2xl">
        <div className="w-16 h-16 rounded-2xl bg-[#00F5D4]/15 border border-[#00F5D4]/30 flex items-center justify-center text-[#00F5D4] mx-auto shadow-lg shadow-[#00F5D4]/10">
          <Atom className="w-8 h-8 animate-spin-slow shrink-0" />
        </div>

        <div className="space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-red-500/10 text-red-400 border border-red-500/20">
            <span>HTTP 404 — Trang Không Tồn Tại</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-black text-white tracking-tight">
            Không Tìm Thấy Trang Yêu Cầu
          </h1>
          <p className="text-slate-300 text-sm sm:text-base leading-relaxed max-w-lg mx-auto font-normal">
            Liên kết bạn truy cập có thể đã bị di chuyển, đổi tên hoặc chưa từng tồn tại trên ChemVerse VN. Vui lòng kiểm tra lại địa chỉ URL hoặc điều hướng theo các liên kết bên dưới.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-left">
          <Link
            href="/"
            className="flex items-center gap-3 p-4 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-white transition group"
          >
            <Home className="w-5 h-5 text-[#00F5D4] shrink-0 group-hover:scale-110 transition" />
            <div className="min-w-0">
              <h2 className="text-sm font-bold">Trang Chủ ChemVerse VN</h2>
              <p className="text-xs text-slate-400">Về trung tâm hệ thống</p>
            </div>
          </Link>

          <Link
            href="/student/learn"
            className="flex items-center gap-3 p-4 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-white transition group"
          >
            <BookOpen className="w-5 h-5 text-purple-400 shrink-0 group-hover:scale-110 transition" />
            <div className="min-w-0">
              <h2 className="text-sm font-bold">Lộ Trình Học Hóa 10-12</h2>
              <p className="text-xs text-slate-400">Chuyên đề chuẩn GDPT 2018</p>
            </div>
          </Link>

          <Link
            href="/tools/periodic-table"
            className="flex items-center gap-3 p-4 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-white transition group"
          >
            <Compass className="w-5 h-5 text-sky-400 shrink-0 group-hover:scale-110 transition" />
            <div className="min-w-0">
              <h2 className="text-sm font-bold">Bảng Tuần Hoàn Tương Tác</h2>
              <p className="text-xs text-slate-400">Tra cứu 118 nguyên tố hóa học</p>
            </div>
          </Link>

          <Link
            href="/docs"
            className="flex items-center gap-3 p-4 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-white transition group"
          >
            <Terminal className="w-5 h-5 text-amber-400 shrink-0 group-hover:scale-110 transition" />
            <div className="min-w-0">
              <h2 className="text-sm font-bold">Tài Liệu Kỹ Thuật &amp; MCP</h2>
              <p className="text-xs text-slate-400">Dành cho Nhà phát triển &amp; AI</p>
            </div>
          </Link>
        </div>

        <div className="pt-4 border-t border-white/10 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1.5 text-xs text-slate-400">
          <span>Tài nguyên cho AI Agents:</span>
          <a href="/llms.txt" className="text-[#00F5D4] hover:underline">/llms.txt</a>
          <span>•</span>
          <a href="/sitemap.xml" className="text-[#00F5D4] hover:underline">/sitemap.xml</a>
          <span>•</span>
          <a href="/.well-known/mcp" className="text-purple-300 hover:underline">/.well-known/mcp</a>
        </div>
      </div>
    </main>
  );
}
