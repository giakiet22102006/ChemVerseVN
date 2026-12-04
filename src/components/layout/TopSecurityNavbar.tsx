"use client";

import React, { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Atom,
  ChevronDown,
  FileCheck2,
  FlaskConical,
  GitFork,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  Sparkles,
  TableProperties,
  User,
  UserPlus,
  X,
  Droplets,
  KeyRound,
  Bot,
  Home,
  BookOpen,
  UploadCloud,
  Flame,
  IdCard,
  Swords,
  Box,
} from "lucide-react";
import { useSessionGuard } from "@/components/security/SessionGuardProvider";

export function TopSecurityNavbar() {
  const pathname = usePathname();
  const { user, logout, isLoading } = useSessionGuard();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const [labDropdownOpen, setLabDropdownOpen] = useState(false);
  const [studyDropdownOpen, setStudyDropdownOpen] = useState(false);

  const userDropdownRef = useRef<HTMLDivElement>(null);
  const labDropdownRef = useRef<HTMLDivElement>(null);
  const studyDropdownRef = useRef<HTMLDivElement>(null);

  // Đảm bảo loại bỏ hoàn toàn class light-theme nếu đã từng được lưu
  useEffect(() => {
    try {
      localStorage.removeItem("chemverse-theme");
      document.documentElement.classList.remove("light-theme");
    } catch {}
  }, []);

  // Đóng dropdown khi click ra ngoài
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (userDropdownRef.current && !userDropdownRef.current.contains(event.target as Node)) {
        setUserDropdownOpen(false);
      }
      if (labDropdownRef.current && !labDropdownRef.current.contains(event.target as Node)) {
        setLabDropdownOpen(false);
      }
      if (studyDropdownRef.current && !studyDropdownRef.current.contains(event.target as Node)) {
        setStudyDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Ẩn thanh điều hướng công khai khi đang ở trong Cổng Quản Trị Hệ Thống /admin-portal/*
  if (pathname?.startsWith("/admin-portal")) {
    return null;
  }

  const roleBadge =
    user?.role === "ADMIN"
      ? { label: "Quản trị viên", color: "bg-[#FF2A85]/20 text-[#FF2A85] border-[#FF2A85]/40" }
      : user?.role === "TEACHER"
      ? { label: "Giáo viên", color: "bg-purple-500/20 text-purple-300 border-purple-500/40" }
      : { label: "Học sinh", color: "bg-[#00F5D4]/20 text-[#00F5D4] border-[#00F5D4]/40" };

  // Kiểm tra active cho dropdown Phòng Lab & 3D
  const isLabActive =
    pathname?.startsWith("/student/virtual-lab") ||
    pathname?.startsWith("/student/molecular-3d") ||
    pathname?.startsWith("/student/chembattle") ||
    pathname?.startsWith("/student/reaction-chains");

  // Kiểm tra active cho dropdown Luyện Thi & Tra Cứu
  const isStudyActive =
    pathname?.startsWith("/student/exams") ||
    pathname?.startsWith("/student/ai-tutor") ||
    pathname?.startsWith("/tools");

  const handleActiveExamNavigationCapture = (e: React.MouseEvent<HTMLElement>) => {
    if (typeof document === "undefined" || document.body.dataset.inActiveExam !== "true") {
      return;
    }
    const target = e.target as HTMLElement | null;
    const anchor = target?.closest("a[href]") as HTMLAnchorElement | null;
    if (!anchor) return;

    const confirmed = window.confirm(
      "Bạn đang trong thời gian làm bài thi. Rời phòng thi lúc này có thể làm gián đoạn bài làm hoặc tính vi phạm. Bạn chắc chắn muốn rời đi?"
    );
    if (!confirmed) {
      e.preventDefault();
      e.stopPropagation();
    }
  };

  return (
    <header
      onClickCapture={handleActiveExamNavigationCapture}
      className="sticky top-0 z-40 w-full max-w-full border-b border-slate-800/80 bg-[#0A0F1D]/90 backdrop-blur-xl"
    >
      <div className="w-full max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2 sm:gap-4">
        {/* Brand Logo */}
        <Link href="/" className="flex items-center gap-2.5 group shrink-0">
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-[#00F5D4]/10 border border-[#00F5D4]/30 flex items-center justify-center text-[#00F5D4] group-hover:border-[#00F5D4]/60 transition shadow-sm">
            <Atom className="w-5 h-5 animate-spin-slow" />
          </div>
          <div className="whitespace-nowrap">
            <div className="text-base sm:text-lg font-black tracking-tight text-white flex items-center gap-1.5">
              ChemVerse <span className="text-[#00F5D4]">VN</span>
            </div>
            <div className="text-[11px] font-medium tracking-wide text-slate-400 hidden sm:block">
              HÓA HỌC THPT 2025
            </div>
          </div>
        </Link>

        {/* Desktop Tối Giản: 4 Nhóm Menu Trọng Tâm (đồng bộ h-9 & border tránh lệch chiều cao) */}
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

          {/* 3. Phòng Lab & 3D ▾ (Gộp: Thí nghiệm ảo, 3D Phân tử, ChemBattle, Chuỗi phản ứng) */}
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
              <ChevronDown className={`w-3.5 h-3.5 shrink-0 opacity-70 transition-transform duration-200 ${labDropdownOpen ? "rotate-180" : ""}`} />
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

          {/* 4. Luyện Thi & Tra Cứu ▾ (Gộp: Đề thi 2025, Gia sư AI, Bảng tuần hoàn, Bảng tính tan) */}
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
              <ChevronDown className={`w-3.5 h-3.5 shrink-0 opacity-70 transition-transform duration-200 ${studyDropdownOpen ? "rotate-180" : ""}`} />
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

        {/* Right Section: Tài Khoản / Đăng Nhập */}
        <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
          {!isLoading && user ? (
            /* Khi đã đăng nhập: Dropdown Hồ Sơ Tài Khoản Chuyên Nghiệp */
            <div className="relative" ref={userDropdownRef}>
              <button
                type="button"
                onClick={() => setUserDropdownOpen((prev) => !prev)}
                className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-700/80 transition cursor-pointer shadow-sm shrink-0"
              >
                <div className="w-7 h-7 rounded-lg bg-[#00F5D4]/20 border border-[#00F5D4]/40 flex items-center justify-center text-[#00F5D4] shrink-0 font-bold text-xs">
                  {user.fullName ? user.fullName[0].toUpperCase() : <User className="w-4 h-4" />}
                </div>
                <div className="text-left hidden sm:block">
                  <div className="text-xs font-bold text-white max-w-[120px] truncate leading-tight">
                    {user.fullName}
                  </div>
                  <div className="text-[10px] text-slate-400 leading-tight">
                    {roleBadge.label}
                  </div>
                </div>
                <ChevronDown className={`w-3.5 h-3.5 text-slate-400 shrink-0 transition-transform duration-200 ${userDropdownOpen ? "rotate-180" : ""}`} />
              </button>

              {userDropdownOpen && (
                <div className="absolute right-0 mt-2 w-64 rounded-2xl bg-slate-900/98 border border-slate-800 shadow-xl p-2 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
                  {/* Header Dropdown: Thông tin người dùng */}
                  <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800/80 mb-1">
                    <div className="text-xs font-bold text-white truncate">{user.fullName}</div>
                    <div className="text-[11px] text-slate-300 truncate mt-0.5">{user.email}</div>
                    <div className="mt-2 flex items-center justify-between">
                      <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold border ${roleBadge.color}`}>
                        {roleBadge.label}
                      </span>
                      {user.role === "STUDENT" && (
                        <span className="text-[10px] text-slate-300">Lớp {user.grade || 12}</span>
                      )}
                    </div>
                  </div>

                  {/* Menu theo vai trò */}
                  <div className="py-1 text-xs space-y-0.5">
                    {/* Mục 1: Thông tin tài khoản luôn ưu tiên ở đầu */}
                    <Link
                      href={
                        user.role === "ADMIN"
                          ? "/admin-portal/users"
                          : user.role === "TEACHER"
                          ? "/teacher/profile"
                          : "/student/profile"
                      }
                      onClick={() => setUserDropdownOpen(false)}
                      className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-[#00F5D4] hover:text-white hover:bg-slate-800/80 transition font-bold"
                    >
                      <IdCard className="w-4 h-4 text-[#00F5D4] shrink-0" />
                      <span>Thông Tin Tài Khoản</span>
                    </Link>

                    {user.role === "STUDENT" && (
                      <>
                        <Link
                          href="/student/dashboard"
                          onClick={() => setUserDropdownOpen(false)}
                          className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-slate-300 hover:text-white hover:bg-slate-800/80 transition"
                        >
                          <LayoutDashboard className="w-4 h-4 text-cyan-400 shrink-0" />
                          <span>Tổng Quan &amp; Báo Cáo</span>
                        </Link>
                        <Link
                          href="/student/learn"
                          onClick={() => setUserDropdownOpen(false)}
                          className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-slate-300 hover:text-white hover:bg-slate-800/80 transition"
                        >
                          <BookOpen className="w-4 h-4 text-purple-400 shrink-0" />
                          <span>Học Theo Lộ Trình</span>
                        </Link>
                        <Link
                          href="/student/classrooms"
                          onClick={() => setUserDropdownOpen(false)}
                          className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-slate-300 hover:text-white hover:bg-slate-800/80 transition"
                        >
                          <GraduationCap className="w-4 h-4 text-pink-400 shrink-0" />
                          <span>Lớp Học Trực Tuyến</span>
                        </Link>
                        <Link
                          href="/student/exams"
                          onClick={() => setUserDropdownOpen(false)}
                          className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-slate-300 hover:text-white hover:bg-slate-800/80 transition"
                        >
                          <FileCheck2 className="w-4 h-4 text-amber-400 shrink-0" />
                          <span>Phòng Thi Chuẩn 2025</span>
                        </Link>
                      </>
                    )}

                    {user.role === "TEACHER" && (
                      <>
                        <Link
                          href="/teacher/dashboard?tab=OVERVIEW"
                          onClick={() => {
                            setUserDropdownOpen(false);
                            if (typeof window !== "undefined") {
                              window.dispatchEvent(new CustomEvent("teacher-switch-tab", { detail: "OVERVIEW" }));
                            }
                          }}
                          className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-slate-300 hover:text-white hover:bg-slate-800/80 transition"
                        >
                          <LayoutDashboard className="w-4 h-4 text-purple-400 shrink-0" />
                          <span>Bảng Điều Khiển GV</span>
                        </Link>
                        <Link
                          href="/teacher/dashboard?tab=CLASSROOMS"
                          onClick={() => {
                            setUserDropdownOpen(false);
                            if (typeof window !== "undefined") {
                              window.dispatchEvent(new CustomEvent("teacher-switch-tab", { detail: "CLASSROOMS" }));
                            }
                          }}
                          className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-slate-300 hover:text-white hover:bg-slate-800/80 transition"
                        >
                          <GraduationCap className="w-4 h-4 text-[#00F5D4] shrink-0" />
                          <span>Quản Lý Lớp Học</span>
                        </Link>
                        <Link
                          href="/teacher/dashboard?tab=AI_GENERATOR"
                          onClick={() => {
                            setUserDropdownOpen(false);
                            if (typeof window !== "undefined") {
                              window.dispatchEvent(new CustomEvent("teacher-switch-tab", { detail: "AI_GENERATOR" }));
                            }
                          }}
                          className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-slate-300 hover:text-white hover:bg-slate-800/80 transition"
                        >
                          <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
                          <span>Soạn Đề &amp; Tạo Đề AI</span>
                        </Link>
                        <Link
                          href="/teacher/dashboard?tab=UPLOAD_EXAM"
                          onClick={() => {
                            setUserDropdownOpen(false);
                            if (typeof window !== "undefined") {
                              window.dispatchEvent(new CustomEvent("teacher-switch-tab", { detail: "UPLOAD_EXAM" }));
                            }
                          }}
                          className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-slate-300 hover:text-white hover:bg-slate-800/80 transition"
                        >
                          <UploadCloud className="w-4 h-4 text-[#00F5D4] shrink-0" />
                          <span>Tải Lên File Đề Thi (Word/PDF)</span>
                        </Link>
                        <Link
                          href="/teacher/dashboard?tab=HEATMAP"
                          onClick={() => {
                            setUserDropdownOpen(false);
                            if (typeof window !== "undefined") {
                              window.dispatchEvent(new CustomEvent("teacher-switch-tab", { detail: "HEATMAP" }));
                            }
                          }}
                          className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-slate-300 hover:text-white hover:bg-slate-800/80 transition"
                        >
                          <Flame className="w-4 h-4 text-[#FF2A85] shrink-0" />
                          <span>Bản Đồ Nhiệt Kiến Thức</span>
                        </Link>

                        {/* Không gian trải nghiệm tính năng học sinh dành cho Giáo viên */}
                        <div className="pt-2 mt-1 border-t border-slate-800/60">
                          <div className="px-3 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                            Trải nghiệm học tập &amp; phòng lab
                          </div>
                          <Link
                            href="/student/virtual-lab"
                            onClick={() => setUserDropdownOpen(false)}
                            className="flex items-center gap-2.5 px-3 py-1.5 rounded-xl text-slate-300 hover:text-white hover:bg-slate-800/80 transition"
                          >
                            <FlaskConical className="w-4 h-4 text-emerald-400 shrink-0" />
                            <span>Phòng Thí Nghiệm Ảo</span>
                          </Link>
                          <Link
                            href="/student/molecular-3d"
                            onClick={() => setUserDropdownOpen(false)}
                            className="flex items-center gap-2.5 px-3 py-1.5 rounded-xl text-slate-300 hover:text-white hover:bg-slate-800/80 transition"
                          >
                            <Box className="w-4 h-4 text-cyan-400 shrink-0" />
                            <span>Mô Hình 3D &amp; Lắp Ghép</span>
                          </Link>
                          <Link
                            href="/student/chembattle"
                            onClick={() => setUserDropdownOpen(false)}
                            className="flex items-center gap-2.5 px-3 py-1.5 rounded-xl text-rose-300 hover:text-white hover:bg-slate-800/80 transition"
                          >
                            <Swords className="w-4 h-4 text-rose-400 shrink-0" />
                            <span>Đấu Trường ChemBattle 1v1</span>
                          </Link>
                          <Link
                            href="/student/exams"
                            onClick={() => setUserDropdownOpen(false)}
                            className="flex items-center gap-2.5 px-3 py-1.5 rounded-xl text-amber-300 hover:text-white hover:bg-slate-800/80 transition"
                          >
                            <FileCheck2 className="w-4 h-4 text-amber-400 shrink-0" />
                            <span>Phòng Thi Chuẩn 2025</span>
                          </Link>
                          <Link
                            href="/student/learn"
                            onClick={() => setUserDropdownOpen(false)}
                            className="flex items-center gap-2.5 px-3 py-1.5 rounded-xl text-purple-300 hover:text-white hover:bg-slate-800/80 transition"
                          >
                            <BookOpen className="w-4 h-4 text-purple-400 shrink-0" />
                            <span>Lộ Trình Học &amp; Bài Giảng</span>
                          </Link>
                        </div>
                      </>
                    )}

                    {user.role === "ADMIN" && (
                      <Link
                        href="/admin-portal/dashboard"
                        onClick={() => setUserDropdownOpen(false)}
                        className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-slate-300 hover:text-white hover:bg-slate-800/80 transition"
                      >
                        <LayoutDashboard className="w-4 h-4 text-[#FF2A85] shrink-0" />
                        <span>Trang Quản Trị Hệ Thống</span>
                      </Link>
                    )}
                  </div>

                  <div className="pt-1 mt-1 border-t border-slate-800/80">
                    <Link
                      href="/auth/forgot-password"
                      onClick={() => setUserDropdownOpen(false)}
                      className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800/50 transition text-xs"
                    >
                      <KeyRound className="w-4 h-4 shrink-0" />
                      <span>Đổi Mật Khẩu</span>
                    </Link>

                    <button
                      type="button"
                      onClick={() => {
                        setUserDropdownOpen(false);
                        logout();
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 transition text-xs font-semibold cursor-pointer text-left"
                    >
                      <LogOut className="w-4 h-4 shrink-0" />
                      <span>Đăng Xuất</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            !isLoading && (
              /* Khi chưa đăng nhập: đồng bộ đúng h-9 cho cả Đăng Nhập, Đăng Ký & nút Mobile Menu */
              <div className="flex items-center gap-1.5 sm:gap-2">
                <Link
                  href="/auth/login"
                  className="h-9 px-3 sm:px-3.5 rounded-xl text-xs sm:text-sm font-semibold text-slate-200 hover:text-white hover:bg-slate-800/70 border border-slate-700/80 transition inline-flex items-center justify-center whitespace-nowrap"
                >
                  Đăng Nhập
                </Link>

                <Link
                  href="/auth/register"
                  className="hidden sm:inline-flex h-9 px-3.5 rounded-xl text-xs sm:text-sm font-bold text-slate-950 bg-[#00F5D4] hover:bg-[#00e0c2] border border-[#00F5D4] shadow-sm transition items-center justify-center gap-1.5 whitespace-nowrap"
                >
                  <UserPlus className="w-3.5 h-3.5 shrink-0" />
                  <span>Đăng Ký</span>
                </Link>
              </div>
            )
          )}

          {/* Nút bật/tắt Mobile Menu */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="lg:hidden w-9 h-9 inline-flex items-center justify-center rounded-xl bg-slate-900/90 border border-slate-700 text-slate-300 hover:text-white cursor-pointer shrink-0"
            aria-label="Toggle mobile menu"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer Menu Tinh Gọn */}
      {mobileMenuOpen && (
        <div className="lg:hidden w-full max-w-full border-t border-slate-800/90 bg-[#0A0F1D]/98 backdrop-blur-2xl px-4 py-4 space-y-3 animate-in slide-in-from-top duration-200 max-h-[85vh] overflow-y-auto overflow-x-hidden">
          {/* Thông tin tài khoản người dùng trên mobile */}
          {user ? (
            <Link
              href={
                user.role === "ADMIN"
                  ? "/admin-portal/users"
                  : user.role === "TEACHER"
                  ? "/teacher/profile"
                  : "/student/profile"
              }
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-bold text-[#00F5D4] bg-[#00F5D4]/10 border border-[#00F5D4]/30 min-w-0"
            >
              <IdCard className="w-4 h-4 text-[#00F5D4] shrink-0" />
              <span className="truncate">Hồ Sơ Tài Khoản ({user.fullName})</span>
            </Link>
          ) : (
            <div className="pb-2 border-b border-slate-800/80">
              <Link
                href="/auth/register"
                onClick={() => setMobileMenuOpen(false)}
                className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-xs font-bold text-slate-950 bg-[#00F5D4] hover:bg-[#00e0c2] shadow-sm transition text-center"
              >
                <UserPlus className="w-3.5 h-3.5 shrink-0" />
                <span>Đăng Ký Tài Khoản Mới</span>
              </Link>
            </div>
          )}

          {/* 1. Nhóm Lộ Trình & Lớp Học */}
          <div className="space-y-1">
            <div className="px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Học Tập &amp; Lớp Học
            </div>
            {user?.role === "ADMIN" ? (
              <>
                <Link
                  href="/admin-portal/dashboard"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium text-slate-200 hover:bg-slate-800/70"
                >
                  <LayoutDashboard className="w-4 h-4 text-[#FF2A85] shrink-0" />
                  <span>Cổng Quản Trị Hệ Thống</span>
                </Link>
                <Link
                  href="/admin-portal/classrooms"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium text-slate-200 hover:bg-slate-800/70"
                >
                  <GraduationCap className="w-4 h-4 text-pink-400 shrink-0" />
                  <span>Quản Lý Lớp Học</span>
                </Link>
              </>
            ) : user?.role === "TEACHER" ? (
              <>
                <Link
                  href="/teacher/dashboard"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium text-slate-200 hover:bg-slate-800/70"
                >
                  <Sparkles className="w-4 h-4 text-purple-400 shrink-0" />
                  <span>Bảng Điều Khiển Giáo Viên</span>
                </Link>
                <Link
                  href="/teacher/classrooms"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium text-slate-200 hover:bg-slate-800/70"
                >
                  <GraduationCap className="w-4 h-4 text-[#00F5D4] shrink-0" />
                  <span>Quản Lý Lớp Học</span>
                </Link>
              </>
            ) : (
              <>
                <Link
                  href="/student/learn"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium text-slate-200 hover:bg-slate-800/70"
                >
                  <BookOpen className="w-4 h-4 text-[#00F5D4] shrink-0" />
                  <span>Lộ Trình Học Lớp 10 - 11 - 12</span>
                </Link>
                <Link
                  href="/student/classrooms"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium text-slate-200 hover:bg-slate-800/70"
                >
                  <GraduationCap className="w-4 h-4 text-pink-400 shrink-0" />
                  <span>Lớp Học Trực Tuyến</span>
                </Link>
              </>
            )}
          </div>

          {/* 2. Nhóm Phòng Lab & 3D */}
          <div className="space-y-1 pt-2 border-t border-slate-800/80">
            <div className="px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Phòng Lab &amp; Trải Nghiệm 3D
            </div>
            <Link
              href="/student/virtual-lab"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium text-slate-200 hover:bg-slate-800/70"
            >
              <FlaskConical className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>Phòng Thí Nghiệm Ảo</span>
            </Link>
            <Link
              href="/student/molecular-3d"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium text-slate-200 hover:bg-slate-800/70"
            >
              <Box className="w-4 h-4 text-cyan-400 shrink-0" />
              <span>Mô Hình 3D &amp; Tự Lắp Ghép</span>
            </Link>
            <Link
              href="/student/chembattle"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium text-rose-300 hover:bg-slate-800/70"
            >
              <Swords className="w-4 h-4 text-rose-400 shrink-0" />
              <span>Đấu Trường ChemBattle 1v1</span>
            </Link>
            <Link
              href="/student/reaction-chains"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium text-slate-200 hover:bg-slate-800/70"
            >
              <GitFork className="w-4 h-4 text-sky-400 shrink-0" />
              <span>Chuỗi Phản Ứng Hóa Học</span>
            </Link>
          </div>

          {/* 3. Nhóm Luyện Thi & Tra Cứu */}
          <div className="space-y-1 pt-2 border-t border-slate-800/80">
            <div className="px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Luyện Thi &amp; Tra Cứu
            </div>
            <Link
              href="/student/exams"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium text-slate-200 hover:bg-slate-800/70"
            >
              <FileCheck2 className="w-4 h-4 text-amber-400 shrink-0" />
              <span>Luyện Đề Chuẩn THPT 2025</span>
            </Link>
            <Link
              href="/student/ai-tutor"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium text-slate-200 hover:bg-slate-800/70"
            >
              <Bot className="w-4 h-4 text-purple-400 shrink-0" />
              <span>Gia Sư AI Socratic</span>
            </Link>
            <Link
              href="/tools/periodic-table"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium text-slate-200 hover:bg-slate-800/70"
            >
              <TableProperties className="w-4 h-4 text-[#00F5D4] shrink-0" />
              <span>Bảng Tuần Hoàn 118 Nguyên Tố</span>
            </Link>
            <Link
              href="/tools/chem-reference"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium text-slate-200 hover:bg-slate-800/70"
            >
              <Droplets className="w-4 h-4 text-indigo-400 shrink-0" />
              <span>Bảng Tính Tan &amp; Dãy Điện Hóa</span>
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
