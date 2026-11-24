"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Atom, GraduationCap, TableProperties, BookOpen } from "lucide-react";

export function Footer() {
  const pathname = usePathname();
  const [inActiveExam, setInActiveExam] = useState(false);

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
    <footer className="border-t border-slate-800/80 bg-[#070B14]/95 text-slate-300 mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 lg:py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-8 lg:gap-12">
          {/* Cột 1 & 2: Brand Info */}
          <div className="lg:col-span-2 space-y-4">
            <Link href="/" className="flex items-center gap-2.5 group">
              <div className="w-10 h-10 rounded-2xl bg-[#00F5D4]/15 border border-[#00F5D4]/40 flex items-center justify-center text-[#00F5D4] group-hover:scale-105 transition shadow-lg shadow-[#00F5D4]/10">
                <Atom className="w-5 h-5 animate-spin-slow" />
              </div>
              <div>
                <div className="text-lg font-black tracking-tight text-white flex items-center gap-1.5">
                  ChemVerse <span className="text-[#00F5D4]">VN</span>
                </div>
                <div className="text-[11px] font-semibold text-slate-400">
                  Học Tập &amp; Luyện Thi Hóa Học THPT 2025
                </div>
              </div>
            </Link>

            <p className="text-xs sm:text-sm text-slate-400 leading-relaxed max-w-sm">
              Hệ sinh thái học tập, ôn luyện và làm chủ môn Hóa học THPT (Lớp 10, 11, 12) theo Chương trình GDPT 2018. Chuẩn hóa danh pháp quốc tế IUPAC, gia sư AI Socratic và ngân hàng đề thi ma trận mới.
            </p>

            <div className="flex items-center gap-3 pt-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-900 border border-slate-800 text-xs text-slate-300">
                <span className="w-2 h-2 rounded-full bg-[#00F5D4]" />
                GDPT 2018
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-900 border border-slate-800 text-xs text-slate-300">
                <span className="w-2 h-2 rounded-full bg-purple-400" />
                Cấu Trúc Đề 2025
              </span>
            </div>
          </div>

          {/* Cột 3: Khóa học & Lộ trình */}
          <div className="space-y-3">
            <div className="text-xs font-bold uppercase tracking-wider text-white flex items-center gap-1.5">
              <GraduationCap className="w-4 h-4 text-[#00F5D4]" />
              <span>Khóa Học &amp; Lộ Trình</span>
            </div>
            <ul className="space-y-1 sm:space-y-2 text-xs sm:text-sm">
              <li>
                <Link href="/student/learn?grade=10" className="inline-flex items-center min-h-[44px] sm:min-h-0 py-1 text-slate-400 hover:text-[#00F5D4] transition">
                  Lộ trình Hóa học Lớp 10
                </Link>
              </li>
              <li>
                <Link href="/student/learn?grade=11" className="inline-flex items-center min-h-[44px] sm:min-h-0 py-1 text-slate-400 hover:text-[#00F5D4] transition">
                  Lộ trình Hóa học Lớp 11
                </Link>
              </li>
              <li>
                <Link href="/student/learn?grade=12" className="inline-flex items-center min-h-[44px] sm:min-h-0 py-1 text-slate-400 hover:text-[#00F5D4] transition">
                  Lộ trình Ôn thi Tốt nghiệp Lớp 12
                </Link>
              </li>
              <li>
                <Link href="/student/exams" className="inline-flex items-center min-h-[44px] sm:min-h-0 py-1 text-slate-400 hover:text-[#00F5D4] transition">
                  Phòng thi thử THPT 2025
                </Link>
              </li>
              <li>
                <Link href="/student/ai-tutor" className="inline-flex items-center min-h-[44px] sm:min-h-0 py-1 text-slate-400 hover:text-[#00F5D4] transition">
                  Gia sư AI Socratic
                </Link>
              </li>
            </ul>
          </div>

          {/* Cột 4: Trải nghiệm & Thực hành */}
          <div className="space-y-3">
            <div className="text-xs font-bold uppercase tracking-wider text-white flex items-center gap-1.5">
              <BookOpen className="w-4 h-4 text-purple-400" />
              <span>Trải Nghiệm Trực Quan</span>
            </div>
            <ul className="space-y-1 sm:space-y-2 text-xs sm:text-sm">
              <li>
                <Link href="/student/virtual-lab" className="inline-flex items-center min-h-[44px] sm:min-h-0 py-1 text-slate-400 hover:text-purple-300 transition">
                  Phòng thí nghiệm ảo 3D
                </Link>
              </li>
              <li>
                <Link href="/student/reaction-chains" className="inline-flex items-center min-h-[44px] sm:min-h-0 py-1 text-slate-400 hover:text-purple-300 transition">
                  Sơ đồ chuỗi phản ứng THPT
                </Link>
              </li>
              <li>
                <Link href="/teacher/classrooms" className="inline-flex items-center min-h-[44px] sm:min-h-0 py-1 text-slate-400 hover:text-purple-300 transition">
                  Dành cho Giáo viên &amp; Giảng dạy
                </Link>
              </li>
              <li>
                <Link href="/teacher/dashboard" className="inline-flex items-center min-h-[44px] sm:min-h-0 py-1 text-slate-400 hover:text-purple-300 transition">
                  Soạn đề thi Live Preview KaTeX
                </Link>
              </li>
            </ul>
          </div>

          {/* Cột 5: Công cụ tra cứu */}
          <div className="space-y-3">
            <div className="text-xs font-bold uppercase tracking-wider text-white flex items-center gap-1.5">
              <TableProperties className="w-4 h-4 text-sky-400" />
              <span>Công Cụ Tra Cứu</span>
            </div>
            <ul className="space-y-1 sm:space-y-2 text-xs sm:text-sm">
              <li>
                <Link href="/tools/periodic-table" className="inline-flex items-center min-h-[44px] sm:min-h-0 py-1 text-slate-400 hover:text-sky-300 transition">
                  Bảng tuần hoàn 118 nguyên tố
                </Link>
              </li>
              <li>
                <Link href="/tools/chem-reference?tab=solubility" className="inline-flex items-center min-h-[44px] sm:min-h-0 py-1 text-slate-400 hover:text-sky-300 transition">
                  Bảng tính tan &amp; Màu kết tủa
                </Link>
              </li>
              <li>
                <Link href="/tools/chem-reference?tab=electrochem" className="inline-flex items-center min-h-[44px] sm:min-h-0 py-1 text-slate-400 hover:text-sky-300 transition">
                  Dãy điện hóa &amp; Pin Galvani
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="mt-12 pt-6 border-t border-slate-800/80 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <p>© 2026 ChemVerse VN. Bản quyền thuộc về Nền tảng Hóa học THPT Chuẩn 2025.</p>
          <div className="flex flex-wrap items-center gap-2 sm:gap-6">
            <Link href="/" className="inline-flex items-center min-h-[44px] sm:min-h-0 px-1 hover:text-slate-300 transition">
              Trang chủ
            </Link>
            <Link href="/about" className="inline-flex items-center min-h-[44px] sm:min-h-0 px-1 hover:text-slate-300 transition">
              Giới thiệu
            </Link>
            <Link href="/contact" className="inline-flex items-center min-h-[44px] sm:min-h-0 px-1 hover:text-slate-300 transition">
              Liên hệ
            </Link>
            <Link href="/privacy" className="inline-flex items-center min-h-[44px] sm:min-h-0 px-1 hover:text-slate-300 transition">
              Bảo mật
            </Link>
            <Link href="/docs" className="inline-flex items-center min-h-[44px] sm:min-h-0 px-1 hover:text-[#00F5D4] transition">
              Tài liệu &amp; MCP
            </Link>
            <a href="/sitemap.xml" className="inline-flex items-center min-h-[44px] sm:min-h-0 px-1 hover:text-slate-300 transition" target="_blank" rel="noopener noreferrer">
              Sitemap
            </a>
            <a href="/llms.txt" className="inline-flex items-center min-h-[44px] sm:min-h-0 px-1 hover:text-slate-300 transition" target="_blank" rel="noopener noreferrer">
              llms.txt
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
