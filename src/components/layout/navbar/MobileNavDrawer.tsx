"use client";

import React from "react";
import Link from "next/link";
import {
  BookOpen,
  Bot,
  Box,
  Droplets,
  FileCheck2,
  FlaskConical,
  GitFork,
  GraduationCap,
  IdCard,
  LayoutDashboard,
  Sparkles,
  Swords,
  TableProperties,
  UserPlus,
} from "lucide-react";
import type { AuthenticatedChemUser } from "@/components/security/SessionGuardProvider";

interface MobileNavDrawerProps {
  user: AuthenticatedChemUser | null;
  onClose: () => void;
}

export function MobileNavDrawer({ user, onClose }: MobileNavDrawerProps) {
  return (
    <div className="lg:hidden w-full max-w-full border-t border-slate-800/90 bg-[#0A0F1D]/98 backdrop-blur-2xl px-4 py-4 space-y-3 animate-in slide-in-from-top duration-200 max-h-[85vh] overflow-y-auto overflow-x-hidden">
      {user ? (
        <Link
          href={
            user.role === "ADMIN"
              ? "/admin-portal/users"
              : user.role === "TEACHER"
              ? "/teacher/profile"
              : "/student/profile"
          }
          onClick={onClose}
          className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-bold text-[#00F5D4] bg-[#00F5D4]/10 border border-[#00F5D4]/30 min-w-0"
        >
          <IdCard className="w-4 h-4 text-[#00F5D4] shrink-0" />
          <span className="truncate">Hồ Sơ Tài Khoản ({user.fullName})</span>
        </Link>
      ) : (
        <div className="pb-2 border-b border-slate-800/80">
          <Link
            href="/auth/register"
            onClick={onClose}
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
              onClick={onClose}
              className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium text-slate-200 hover:bg-slate-800/70"
            >
              <LayoutDashboard className="w-4 h-4 text-[#FF2A85] shrink-0" />
              <span>Cổng Quản Trị Hệ Thống</span>
            </Link>
            <Link
              href="/admin-portal/classrooms"
              onClick={onClose}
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
              onClick={onClose}
              className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium text-slate-200 hover:bg-slate-800/70"
            >
              <Sparkles className="w-4 h-4 text-purple-400 shrink-0" />
              <span>Bảng Điều Khiển Giáo Viên</span>
            </Link>
            <Link
              href="/teacher/classrooms"
              onClick={onClose}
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
              onClick={onClose}
              className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium text-slate-200 hover:bg-slate-800/70"
            >
              <BookOpen className="w-4 h-4 text-[#00F5D4] shrink-0" />
              <span>Lộ Trình Học Lớp 10 - 11 - 12</span>
            </Link>
            <Link
              href="/student/classrooms"
              onClick={onClose}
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
          onClick={onClose}
          className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium text-slate-200 hover:bg-slate-800/70"
        >
          <FlaskConical className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>Phòng Thí Nghiệm Ảo</span>
        </Link>
        <Link
          href="/student/molecular-3d"
          onClick={onClose}
          className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium text-slate-200 hover:bg-slate-800/70"
        >
          <Box className="w-4 h-4 text-cyan-400 shrink-0" />
          <span>Mô Hình 3D &amp; Tự Lắp Ghép</span>
        </Link>
        <Link
          href="/student/chembattle"
          onClick={onClose}
          className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium text-rose-300 hover:bg-slate-800/70"
        >
          <Swords className="w-4 h-4 text-rose-400 shrink-0" />
          <span>Đấu Trường ChemBattle 1v1</span>
        </Link>
        <Link
          href="/student/reaction-chains"
          onClick={onClose}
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
          onClick={onClose}
          className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium text-slate-200 hover:bg-slate-800/70"
        >
          <FileCheck2 className="w-4 h-4 text-amber-400 shrink-0" />
          <span>Luyện Đề Chuẩn THPT 2025</span>
        </Link>
        <Link
          href="/student/ai-tutor"
          onClick={onClose}
          className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium text-slate-200 hover:bg-slate-800/70"
        >
          <Bot className="w-4 h-4 text-purple-400 shrink-0" />
          <span>Gia Sư AI Socratic</span>
        </Link>
        <Link
          href="/tools/periodic-table"
          onClick={onClose}
          className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium text-slate-200 hover:bg-slate-800/70"
        >
          <TableProperties className="w-4 h-4 text-[#00F5D4] shrink-0" />
          <span>Bảng Tuần Hoàn 118 Nguyên Tố</span>
        </Link>
        <Link
          href="/tools/chem-reference"
          onClick={onClose}
          className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium text-slate-200 hover:bg-slate-800/70"
        >
          <Droplets className="w-4 h-4 text-indigo-400 shrink-0" />
          <span>Bảng Tính Tan &amp; Dãy Điện Hóa</span>
        </Link>
      </div>
    </div>
  );
}
