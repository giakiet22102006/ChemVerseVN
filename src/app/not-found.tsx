import React from "react";
import Link from "next/link";
import { ArrowRight, BookOpen, Compass, Home, Terminal } from "lucide-react";

const DESTINATIONS = [
  {
    href: "/",
    icon: Home,
    title: "Trang chủ",
    description: "Về trang đầu của ChemVerse VN",
  },
  {
    href: "/student/learn",
    icon: BookOpen,
    title: "Lộ trình học Hóa 10–12",
    description: "Chuyên đề theo chuẩn GDPT 2018",
  },
  {
    href: "/tools/periodic-table",
    icon: Compass,
    title: "Bảng tuần hoàn",
    description: "Tra cứu 118 nguyên tố hóa học",
  },
  {
    href: "/docs",
    icon: Terminal,
    title: "Tài liệu kỹ thuật và MCP",
    description: "Dành cho nhà phát triển và AI agent",
  },
] as const;

export default function NotFound() {
  return (
    <main className="min-h-[70vh] flex items-center justify-center px-4 sm:px-6 py-16">
      <div className="max-w-2xl w-full surface-card rounded-3xl p-6 sm:p-10 space-y-8 text-ink">
        <div className="space-y-4 text-center">
          {/* Ô kiểu bảng tuần hoàn (signature): "Z" nhỏ góc trên, ký hiệu lớn, tên bên dưới */}
          <div
            aria-hidden="true"
            className="relative mx-auto w-20 h-20 rounded-2xl border border-line-strong bg-subtle flex flex-col items-center justify-center"
          >
            <span className="absolute left-2 top-1.5 text-xs text-ink-muted tabular-nums">404</span>
            <span className="font-display text-3xl font-semibold text-ink leading-none">?</span>
            <span className="mt-1 text-[11px] text-ink-muted">Không rõ</span>
          </div>

          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-ink text-balance">
            Không tìm thấy trang
          </h1>
          <p className="text-base text-ink-secondary leading-relaxed max-w-lg mx-auto">
            Liên kết có thể đã bị di chuyển, đổi tên hoặc không tồn tại trên ChemVerse VN. Kiểm tra lại địa chỉ URL hoặc chọn một trang bên dưới.
          </p>
        </div>

        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-left">
          {DESTINATIONS.map(({ href, icon: Icon, title, description }) => (
            <li key={href}>
              <Link
                href={href}
                className="group flex items-center gap-3 p-4 rounded-xl border border-line bg-surface hover:bg-subtle hover:border-line-strong transition-colors"
              >
                <Icon className="w-[18px] h-[18px] text-ink-muted group-hover:text-accent shrink-0 transition-colors" aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <h2 className="text-sm font-semibold text-ink">{title}</h2>
                  <p className="text-sm text-ink-muted">{description}</p>
                </div>
                <ArrowRight className="w-4 h-4 text-ink-muted group-hover:text-accent shrink-0 transition-colors" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>

        <div className="pt-4 border-t border-line flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1.5 text-sm text-ink-muted">
          <span>Tài nguyên cho AI agent:</span>
          <a href="/llms.txt" className="font-code text-accent hover:text-accent-hover hover:underline underline-offset-2">/llms.txt</a>
          <span aria-hidden="true">·</span>
          <a href="/sitemap.xml" className="font-code text-accent hover:text-accent-hover hover:underline underline-offset-2">/sitemap.xml</a>
          <span aria-hidden="true">·</span>
          <a href="/.well-known/mcp" className="font-code text-accent hover:text-accent-hover hover:underline underline-offset-2">/.well-known/mcp</a>
        </div>
      </div>
    </main>
  );
}
