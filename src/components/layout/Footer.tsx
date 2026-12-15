"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BrandTile } from "./BrandTile";

interface FooterColumn {
  title: string;
  links: Array<{ href: string; label: string }>;
}

const FOOTER_COLUMNS: FooterColumn[] = [
  {
    title: "Học tập",
    links: [
      { href: "/student/learn?grade=10", label: "Hóa học lớp 10" },
      { href: "/student/learn?grade=11", label: "Hóa học lớp 11" },
      { href: "/student/learn?grade=12", label: "Ôn thi lớp 12" },
      { href: "/student/exams", label: "Phòng thi thử 2025" },
      { href: "/student/ai-tutor", label: "Gia sư AI" },
    ],
  },
  {
    title: "Thực hành",
    links: [
      { href: "/student/virtual-lab", label: "Phòng thí nghiệm ảo" },
      { href: "/student/molecular-3d", label: "Mô hình phân tử 3D" },
      { href: "/student/reaction-chains", label: "Chuỗi phản ứng" },
      { href: "/teacher/classrooms", label: "Dành cho giáo viên" },
    ],
  },
  {
    title: "Tra cứu",
    links: [
      { href: "/tools/periodic-table", label: "Bảng tuần hoàn" },
      { href: "/tools/chem-reference?tab=solubility", label: "Bảng tính tan" },
      { href: "/tools/chem-reference?tab=electrochem", label: "Dãy điện hóa" },
    ],
  },
];

const linkClass = "inline-flex py-1 text-ink-secondary hover:text-accent transition-colors";

export function Footer() {
  const pathname = usePathname();
  const [inActiveExam, setInActiveExam] = useState(false);

  // Đồng bộ trạng thái "đang làm bài thi" từ DOM + custom event (ẩn footer để học sinh tập trung)
  useEffect(() => {
    const syncFromDom = () => {
      setInActiveExam(document.body.dataset.inActiveExam === "true");
    };
    syncFromDom();

    const handleExamState = (event: Event) => {
      const custom = event as CustomEvent<{ inActiveExam?: boolean }>;
      if (typeof custom.detail?.inActiveExam === "boolean") {
        setInActiveExam(custom.detail.inActiveExam);
      } else {
        syncFromDom();
      }
    };

    window.addEventListener("chemverse:exam-state", handleExamState);
    return () => window.removeEventListener("chemverse:exam-state", handleExamState);
  }, []);

  useEffect(() => {
    if (!pathname?.startsWith("/student/exam")) {
      setInActiveExam(false);
    } else if (typeof document !== "undefined") {
      setInActiveExam(document.body.dataset.inActiveExam === "true");
    }
  }, [pathname]);

  if (pathname?.startsWith("/admin-portal") || inActiveExam) {
    return null;
  }

  return (
    <footer className="border-t border-line bg-surface text-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-24 sm:pb-12">
        <div className="grid grid-cols-2 md:grid-cols-5 gap-x-8 gap-y-10">
          <div className="col-span-2 space-y-4">
            <Link href="/" className="inline-flex items-center gap-2.5 rounded-lg">
              <BrandTile />
              <span className="font-display font-semibold text-lg text-ink">
                ChemVerse <span className="text-accent">VN</span>
              </span>
            </Link>
            <p className="text-ink-secondary leading-relaxed max-w-sm">
              Học, thực hành và luyện thi Hóa học lớp 10, 11, 12 theo chương trình GDPT 2018 và cấu trúc đề thi tốt
              nghiệp THPT từ năm 2025.
            </p>
          </div>

          {FOOTER_COLUMNS.map((column) => (
            <div key={column.title}>
              <h2 className="font-medium text-ink mb-3">{column.title}</h2>
              <ul className="space-y-1">
                {column.links.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className={linkClass}>
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-12 pt-6 border-t border-line flex flex-col md:flex-row md:items-center justify-between gap-4 text-ink-muted">
          <p>© 2026 ChemVerse VN</p>
          <ul className="flex flex-wrap items-center gap-x-5 gap-y-1">
            <li>
              <Link href="/about" className={linkClass}>
                Giới thiệu
              </Link>
            </li>
            <li>
              <Link href="/contact" className={linkClass}>
                Liên hệ
              </Link>
            </li>
            <li>
              <Link href="/privacy" className={linkClass}>
                Bảo mật
              </Link>
            </li>
            <li>
              <Link href="/docs" className={linkClass}>
                Tài liệu & MCP
              </Link>
            </li>
            <li>
              <a
                href="/sitemap.xml"
                title="Sơ đồ trang web (sitemap.xml)"
                className={linkClass}
                target="_blank"
                rel="noopener noreferrer"
              >
                Sơ đồ trang
              </a>
            </li>
            <li>
              <a
                href="/llms.txt"
                title="Tài liệu hướng dẫn dành cho AI Agents (llms.txt)"
                className={linkClass}
                target="_blank"
                rel="noopener noreferrer"
              >
                Hướng dẫn AI Agents
              </a>
            </li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
