"use client";

import React from "react";
import Link from "next/link";
import {
  BookOpen,
  Box,
  ChevronDown,
  FileCheck2,
  Flame,
  FlaskConical,
  GraduationCap,
  IdCard,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Sparkles,
  Swords,
  UploadCloud,
  User,
} from "lucide-react";
import type { AuthenticatedChemUser } from "@/components/security/SessionGuardProvider";

interface UserAccountDropdownProps {
  user: AuthenticatedChemUser;
  roleBadge: { label: string; color: string };
  isOpen: boolean;
  setIsOpen: React.Dispatch<React.SetStateAction<boolean>>;
  dropdownRef: React.RefObject<HTMLDivElement | null>;
  onLogout: () => void;
}

export function UserAccountDropdown({
  user,
  roleBadge,
  isOpen,
  setIsOpen,
  dropdownRef,
  onLogout,
}: UserAccountDropdownProps) {
  const dispatchTeacherTab = (tab: string) => {
    setIsOpen(false);
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("teacher-switch-tab", { detail: tab }));
    }
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-700/80 transition cursor-pointer shadow-sm shrink-0"
      >
        <div className="w-7 h-7 rounded-lg bg-[#00F5D4]/20 border border-[#00F5D4]/40 flex items-center justify-center text-[#00F5D4] shrink-0 font-bold text-xs">
          {user.fullName ? user.fullName[0].toUpperCase() : <User className="w-4 h-4" />}
        </div>
        <div className="text-left hidden sm:block">
          <div className="text-xs font-bold text-white max-w-[120px] truncate leading-tight">
            {user.fullName}
          </div>
          <div className="text-[10px] text-slate-400 leading-tight">{roleBadge.label}</div>
        </div>
        <ChevronDown
          className={`w-3.5 h-3.5 text-slate-400 shrink-0 transition-transform duration-200 ${
            isOpen ? "rotate-180" : ""
          }`}
        />
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-64 rounded-2xl bg-slate-900/98 border border-slate-800 shadow-xl p-2 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
          <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800/80 mb-1">
            <div className="text-xs font-bold text-white truncate">{user.fullName}</div>
            <div className="text-[11px] text-slate-300 truncate mt-0.5">{user.email}</div>
            <div className="mt-2 flex items-center justify-between">
              <span
                className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold border ${roleBadge.color}`}
              >
                {roleBadge.label}
              </span>
              {user.role === "STUDENT" && (
                <span className="text-[10px] text-slate-300">Lớp {user.grade || 12}</span>
              )}
            </div>
          </div>

          <div className="py-1 text-xs space-y-0.5">
            <Link
              href={
                user.role === "ADMIN"
                  ? "/admin-portal/users"
                  : user.role === "TEACHER"
                  ? "/teacher/profile"
                  : "/student/profile"
              }
              onClick={() => setIsOpen(false)}
              className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-[#00F5D4] hover:text-white hover:bg-slate-800/80 transition font-bold"
            >
              <IdCard className="w-4 h-4 text-[#00F5D4] shrink-0" />
              <span>Thông Tin Tài Khoản</span>
            </Link>

            {user.role === "STUDENT" && (
              <>
                <Link
                  href="/student/dashboard"
                  onClick={() => setIsOpen(false)}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-slate-300 hover:text-white hover:bg-slate-800/80 transition"
                >
                  <LayoutDashboard className="w-4 h-4 text-cyan-400 shrink-0" />
                  <span>Tổng Quan &amp; Báo Cáo</span>
                </Link>
                <Link
                  href="/student/learn"
                  onClick={() => setIsOpen(false)}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-slate-300 hover:text-white hover:bg-slate-800/80 transition"
                >
                  <BookOpen className="w-4 h-4 text-purple-400 shrink-0" />
                  <span>Học Theo Lộ Trình</span>
                </Link>
                <Link
                  href="/student/classrooms"
                  onClick={() => setIsOpen(false)}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-slate-300 hover:text-white hover:bg-slate-800/80 transition"
                >
                  <GraduationCap className="w-4 h-4 text-pink-400 shrink-0" />
                  <span>Lớp Học Trực Tuyến</span>
                </Link>
                <Link
                  href="/student/exams"
                  onClick={() => setIsOpen(false)}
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
                  onClick={() => dispatchTeacherTab("OVERVIEW")}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-slate-300 hover:text-white hover:bg-slate-800/80 transition"
                >
                  <LayoutDashboard className="w-4 h-4 text-purple-400 shrink-0" />
                  <span>Bảng Điều Khiển GV</span>
                </Link>
                <Link
                  href="/teacher/dashboard?tab=CLASSROOMS"
                  onClick={() => dispatchTeacherTab("CLASSROOMS")}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-slate-300 hover:text-white hover:bg-slate-800/80 transition"
                >
                  <GraduationCap className="w-4 h-4 text-[#00F5D4] shrink-0" />
                  <span>Quản Lý Lớp Học</span>
                </Link>
                <Link
                  href="/teacher/dashboard?tab=AI_GENERATOR"
                  onClick={() => dispatchTeacherTab("AI_GENERATOR")}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-slate-300 hover:text-white hover:bg-slate-800/80 transition"
                >
                  <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>Soạn Đề &amp; Tạo Đề AI</span>
                </Link>
                <Link
                  href="/teacher/dashboard?tab=UPLOAD_EXAM"
                  onClick={() => dispatchTeacherTab("UPLOAD_EXAM")}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-slate-300 hover:text-white hover:bg-slate-800/80 transition"
                >
                  <UploadCloud className="w-4 h-4 text-[#00F5D4] shrink-0" />
                  <span>Tải Lên File Đề Thi (Word/PDF)</span>
                </Link>
                <Link
                  href="/teacher/dashboard?tab=HEATMAP"
                  onClick={() => dispatchTeacherTab("HEATMAP")}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-slate-300 hover:text-white hover:bg-slate-800/80 transition"
                >
                  <Flame className="w-4 h-4 text-[#FF2A85] shrink-0" />
                  <span>Bản Đồ Nhiệt Kiến Thức</span>
                </Link>

                <div className="pt-2 mt-1 border-t border-slate-800/60">
                  <div className="px-3 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    Trải nghiệm học tập &amp; phòng lab
                  </div>
                  <Link
                    href="/student/virtual-lab"
                    onClick={() => setIsOpen(false)}
                    className="flex items-center gap-2.5 px-3 py-1.5 rounded-xl text-slate-300 hover:text-white hover:bg-slate-800/80 transition"
                  >
                    <FlaskConical className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>Phòng Thí Nghiệm Ảo</span>
                  </Link>
                  <Link
                    href="/student/molecular-3d"
                    onClick={() => setIsOpen(false)}
                    className="flex items-center gap-2.5 px-3 py-1.5 rounded-xl text-slate-300 hover:text-white hover:bg-slate-800/80 transition"
                  >
                    <Box className="w-4 h-4 text-cyan-400 shrink-0" />
                    <span>Mô Hình 3D &amp; Lắp Ghép</span>
                  </Link>
                  <Link
                    href="/student/chembattle"
                    onClick={() => setIsOpen(false)}
                    className="flex items-center gap-2.5 px-3 py-1.5 rounded-xl text-rose-300 hover:text-white hover:bg-slate-800/80 transition"
                  >
                    <Swords className="w-4 h-4 text-rose-400 shrink-0" />
                    <span>Đấu Trường ChemBattle 1v1</span>
                  </Link>
                  <Link
                    href="/student/exams"
                    onClick={() => setIsOpen(false)}
                    className="flex items-center gap-2.5 px-3 py-1.5 rounded-xl text-amber-300 hover:text-white hover:bg-slate-800/80 transition"
                  >
                    <FileCheck2 className="w-4 h-4 text-amber-400 shrink-0" />
                    <span>Phòng Thi Chuẩn 2025</span>
                  </Link>
                  <Link
                    href="/student/learn"
                    onClick={() => setIsOpen(false)}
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
                onClick={() => setIsOpen(false)}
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
              onClick={() => setIsOpen(false)}
              className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800/50 transition text-xs"
            >
              <KeyRound className="w-4 h-4 shrink-0" />
              <span>Đổi Mật Khẩu</span>
            </Link>

            <button
              type="button"
              onClick={() => {
                setIsOpen(false);
                onLogout();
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
  );
}
