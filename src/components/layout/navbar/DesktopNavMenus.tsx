"use client";

import React from "react";
import Link from "next/link";
import {
  BookOpen,
  Bot,
  Box,
  ChevronDown,
  Droplets,
  FileCheck2,
  FlaskConical,
  GitFork,
  GraduationCap,
  LayoutDashboard,
  Sparkles,
  Swords,
  TableProperties,
} from "lucide-react";
import type { AuthenticatedChemUser } from "@/components/security/SessionGuardProvider";

interface DesktopNavMenusProps {
  user: AuthenticatedChemUser | null;
  pathname: string | null;
  labDropdownOpen: boolean;
  setLabDropdownOpen: React.Dispatch<React.SetStateAction<boolean>>;
  studyDropdownOpen: boolean;
  setStudyDropdownOpen: React.Dispatch<React.SetStateAction<boolean>>;
  labDropdownRef: React.RefObject<HTMLDivElement | null>;
  studyDropdownRef: React.RefObject<HTMLDivElement | null>;
}

export function DesktopNavMenus({
  user,
  pathname,
  labDropdownOpen,
  setLabDropdownOpen,
  studyDropdownOpen,
  setStudyDropdownOpen,
  labDropdownRef,
  studyDropdownRef,
}: DesktopNavMenusProps) {
  const isLabActive =
    pathname?.startsWith("/student/virtual-lab") ||
    pathname?.startsWith("/student/molecular-3d") ||
    pathname?.startsWith("/student/chembattle") ||
    pathname?.startsWith("/student/reaction-chains");

  const isStudyActive =
    pathname?.startsWith("/student/exams") ||
    pathname?.startsWith("/student/ai-tutor") ||
    pathname?.startsWith("/tools");

  return (
    <nav className="hidden lg:flex items-center gap-1.5 text-sm font-semibold">
      {/* 1. Lộ trình học / Bảng điều khiển */}
      {user?.role === "ADMIN" ? (
        <Link
          href="/admin-portal/dashboard"
          className={`h-9 px-3 rounded-xl transition inline-flex items-center gap-1.5 whitespace-nowrap border ${
            pathname?.startsWith("/admin-portal")
              ? "text-[#FF2A85] bg-[#FF2A85]/15 border-[#FF2A85]/40 font-bold"
              : "text-slate-300 border-transparent hover:text-white hover:bg-slate-800/60"
          }`}
        >
          <LayoutDashboard className="w-4 h-4 text-[#FF2A85] shrink-0" />
          <span>Cổng Quản Trị</span>
        </Link>
      ) : user?.role === "TEACHER" ? (
        <Link
          href="/teacher/dashboard"
          className={`h-9 px-3 rounded-xl transition inline-flex items-center gap-1.5 whitespace-nowrap border ${
            pathname?.startsWith("/teacher/dashboard")
              ? "text-purple-300 bg-purple-500/20 border-purple-500/40 font-bold"
              : "text-slate-300 border-transparent hover:text-white hover:bg-slate-800/60"
          }`}
        >
          <Sparkles className="w-4 h-4 text-purple-400 shrink-0" />
          <span>Bảng Điều Khiển GV</span>
        </Link>
      ) : (
        <Link
          href="/student/learn"
          className={`h-9 px-3 rounded-xl transition inline-flex items-center gap-1.5 whitespace-nowrap border ${
            pathname?.startsWith("/student/learn") || pathname === "/student/dashboard"
              ? "text-[#00F5D4] bg-[#00F5D4]/10 border-[#00F5D4]/30 font-bold"
              : "text-slate-300 border-transparent hover:text-white hover:bg-slate-800/60"
          }`}
        >
          <BookOpen className="w-4 h-4 text-[#00F5D4] shrink-0" />
          <span>Lộ Trình Học</span>
        </Link>
      )}

      {/* 2. Lớp học */}
      <Link
        href={
          user?.role === "ADMIN"
            ? "/admin-portal/classrooms"
            : user?.role === "TEACHER"
            ? "/teacher/classrooms"
            : "/student/classrooms"
        }
        className={`h-9 px-3 rounded-xl transition inline-flex items-center gap-1.5 whitespace-nowrap border ${
          pathname?.startsWith("/teacher/classrooms") ||
          pathname?.startsWith("/student/classrooms") ||
          pathname?.startsWith("/admin-portal/classrooms")
            ? "text-[#00F5D4] bg-[#00F5D4]/10 border-[#00F5D4]/30 font-bold"
            : "text-slate-300 border-transparent hover:text-white hover:bg-slate-800/60"
        }`}
      >
        <GraduationCap className="w-4 h-4 text-pink-400 shrink-0" />
        <span>Lớp Học</span>
      </Link>

      {/* 3. Phòng Lab & 3D */}
      <div className="relative" ref={labDropdownRef}>
        <button
          type="button"
          onClick={() => {
            setLabDropdownOpen((prev) => !prev);
            setStudyDropdownOpen(false);
          }}
          className={`h-9 inline-flex items-center gap-1.5 px-3 rounded-xl transition cursor-pointer whitespace-nowrap border ${
            isLabActive
              ? "text-[#00F5D4] bg-[#00F5D4]/10 border-[#00F5D4]/30 font-bold"
              : "text-slate-300 border-transparent hover:text-white hover:bg-slate-800/60"
          }`}
        >
          <FlaskConical className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>Phòng Lab &amp; 3D</span>
          <ChevronDown
            className={`w-3.5 h-3.5 shrink-0 opacity-70 transition-transform duration-200 ${
              labDropdownOpen ? "rotate-180" : ""
            }`}
          />
        </button>

        {labDropdownOpen && (
          <div className="absolute left-0 mt-2 w-72 rounded-2xl bg-slate-900/98 border border-slate-800 shadow-xl p-2 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
            <Link
              href="/student/virtual-lab"
              onClick={() => setLabDropdownOpen(false)}
              className="flex items-start gap-3 p-2.5 rounded-xl hover:bg-slate-800/80 transition group"
            >
              <div className="p-2 rounded-lg bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 group-hover:scale-105 transition shrink-0">
                <FlaskConical className="w-4 h-4" />
              </div>
              <div>
                <div className="font-bold text-white text-xs group-hover:text-[#00F5D4] transition">
                  Phòng Thí Nghiệm Ảo
                </div>
                <div className="text-[11px] text-slate-300 mt-0.5">
                  Điện phân, chuẩn độ &amp; ăn mòn kim loại
                </div>
              </div>
            </Link>

            <Link
              href="/student/molecular-3d"
              onClick={() => setLabDropdownOpen(false)}
              className="flex items-start gap-3 p-2.5 rounded-xl hover:bg-slate-800/80 transition group"
            >
              <div className="p-2 rounded-lg bg-cyan-500/15 text-cyan-400 border border-cyan-500/30 group-hover:scale-105 transition shrink-0">
                <Box className="w-4 h-4" />
              </div>
              <div>
                <div className="font-bold text-white text-xs group-hover:text-cyan-300 transition">
                  Mô Hình 3D &amp; Tự Lắp Ghép
                </div>
                <div className="text-[11px] text-slate-300 mt-0.5">
                  Khám phá liên kết &amp; xưởng tự lắp phân tử
                </div>
              </div>
            </Link>

            <Link
              href="/student/chembattle"
              onClick={() => setLabDropdownOpen(false)}
              className="flex items-start gap-3 p-2.5 rounded-xl hover:bg-slate-800/80 transition group"
            >
              <div className="p-2 rounded-lg bg-rose-500/15 text-rose-400 border border-rose-500/30 group-hover:scale-105 transition shrink-0">
                <Swords className="w-4 h-4" />
              </div>
              <div>
                <div className="font-bold text-white text-xs group-hover:text-rose-300 transition">
                  Đấu Trường ChemBattle 1v1
                </div>
                <div className="text-[11px] text-slate-300 mt-0.5">
                  Tạo phòng &amp; thi đấu đối kháng realtime
                </div>
              </div>
            </Link>

            <Link
              href="/student/reaction-chains"
              onClick={() => setLabDropdownOpen(false)}
              className="flex items-start gap-3 p-2.5 rounded-xl hover:bg-slate-800/80 transition group"
            >
              <div className="p-2 rounded-lg bg-sky-500/15 text-sky-400 border border-sky-500/30 group-hover:scale-105 transition shrink-0">
                <GitFork className="w-4 h-4" />
              </div>
              <div>
                <div className="font-bold text-white text-xs group-hover:text-sky-300 transition">
                  Chuỗi Phản Ứng Hóa Học
                </div>
                <div className="text-[11px] text-slate-300 mt-0.5">
                  Sơ đồ biến hóa hóa học trọng tâm
                </div>
              </div>
            </Link>
          </div>
        )}
      </div>

      {/* 4. Luyện Thi & Tra Cứu */}
      <div className="relative" ref={studyDropdownRef}>
        <button
          type="button"
          onClick={() => {
            setStudyDropdownOpen((prev) => !prev);
            setLabDropdownOpen(false);
          }}
          className={`h-9 inline-flex items-center gap-1.5 px-3 rounded-xl transition cursor-pointer whitespace-nowrap border ${
            isStudyActive
              ? "text-[#00F5D4] bg-[#00F5D4]/10 border-[#00F5D4]/30 font-bold"
              : "text-slate-300 border-transparent hover:text-white hover:bg-slate-800/60"
          }`}
        >
          <FileCheck2 className="w-4 h-4 text-amber-400 shrink-0" />
          <span>Luyện Thi &amp; Tra Cứu</span>
          <ChevronDown
            className={`w-3.5 h-3.5 shrink-0 opacity-70 transition-transform duration-200 ${
              studyDropdownOpen ? "rotate-180" : ""
            }`}
          />
        </button>

        {studyDropdownOpen && (
          <div className="absolute left-0 mt-2 w-72 rounded-2xl bg-slate-900/98 border border-slate-800 shadow-xl p-2 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
            <Link
              href="/student/exams"
              onClick={() => setStudyDropdownOpen(false)}
              className="flex items-start gap-3 p-2.5 rounded-xl hover:bg-slate-800/80 transition group"
            >
              <div className="p-2 rounded-lg bg-amber-500/15 text-amber-400 border border-amber-500/30 group-hover:scale-105 transition shrink-0">
                <FileCheck2 className="w-4 h-4" />
              </div>
              <div>
                <div className="font-bold text-white text-xs group-hover:text-amber-300 transition">
                  Phòng Thi Chuẩn 2025
                </div>
                <div className="text-[11px] text-slate-300 mt-0.5">
                  Cấu trúc 3 phần chuẩn Bộ GD&amp;ĐT
                </div>
              </div>
            </Link>

            <Link
              href="/student/ai-tutor"
              onClick={() => setStudyDropdownOpen(false)}
              className="flex items-start gap-3 p-2.5 rounded-xl hover:bg-slate-800/80 transition group"
            >
              <div className="p-2 rounded-lg bg-purple-500/15 text-purple-400 border border-purple-500/30 group-hover:scale-105 transition shrink-0">
                <Bot className="w-4 h-4" />
              </div>
              <div>
                <div className="font-bold text-white text-xs group-hover:text-purple-300 transition">
                  Gia Sư AI Socratic
                </div>
                <div className="text-[11px] text-slate-300 mt-0.5">
                  Định hướng giải theo 4 định luật bảo toàn
                </div>
              </div>
            </Link>

            <Link
              href="/tools/periodic-table"
              onClick={() => setStudyDropdownOpen(false)}
              className="flex items-start gap-3 p-2.5 rounded-xl hover:bg-slate-800/80 transition group"
            >
              <div className="p-2 rounded-lg bg-teal-500/15 text-[#00F5D4] border border-[#00F5D4]/30 group-hover:scale-105 transition shrink-0">
                <TableProperties className="w-4 h-4" />
              </div>
              <div>
                <div className="font-bold text-white text-xs group-hover:text-[#00F5D4] transition">
                  Bảng Tuần Hoàn 118 Nguyên Tố
                </div>
                <div className="text-[11px] text-slate-300 mt-0.5">
                  Chuẩn IUPAC &amp; phát âm song ngữ
                </div>
              </div>
            </Link>

            <Link
              href="/tools/chem-reference"
              onClick={() => setStudyDropdownOpen(false)}
              className="flex items-start gap-3 p-2.5 rounded-xl hover:bg-slate-800/80 transition group"
            >
              <div className="p-2 rounded-lg bg-indigo-500/15 text-indigo-400 border border-indigo-500/30 group-hover:scale-105 transition shrink-0">
                <Droplets className="w-4 h-4" />
              </div>
              <div>
                <div className="font-bold text-white text-xs group-hover:text-indigo-300 transition">
                  Bảng Tính Tan &amp; Dãy Điện Hóa
                </div>
                <div className="text-[11px] text-slate-300 mt-0.5">
                  Màu kết tủa, quy tắc Alpha &amp; Pin Galvani
                </div>
              </div>
            </Link>
          </div>
        )}
      </div>
    </nav>
  );
}
