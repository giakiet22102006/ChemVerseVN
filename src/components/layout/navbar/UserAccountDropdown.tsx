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
  type LucideIcon,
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

interface MenuItem {
  href: string;
  label: string;
  icon: LucideIcon;
  /** Tab dashboard giáo viên cần đồng bộ qua custom event (giữ hành vi cũ) */
  teacherTab?: string;
}

const itemClass =
  "flex items-center gap-3 px-3 py-2 rounded-xl text-sm text-ink hover:bg-subtle transition-colors";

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

  const profileHref =
    user.role === "ADMIN" ? "/admin-portal/users" : user.role === "TEACHER" ? "/teacher/profile" : "/student/profile";

  const roleItems: MenuItem[] =
    user.role === "STUDENT"
      ? [
          { href: "/student/dashboard", label: "Tổng quan học tập", icon: LayoutDashboard },
          { href: "/student/learn", label: "Lộ trình học", icon: BookOpen },
          { href: "/student/classrooms", label: "Lớp học", icon: GraduationCap },
          { href: "/student/exams", label: "Phòng thi 2025", icon: FileCheck2 },
        ]
      : user.role === "TEACHER"
      ? [
          { href: "/teacher/dashboard?tab=OVERVIEW", label: "Bảng điều khiển", icon: LayoutDashboard, teacherTab: "OVERVIEW" },
          { href: "/teacher/dashboard?tab=CLASSROOMS", label: "Quản lý lớp học", icon: GraduationCap, teacherTab: "CLASSROOMS" },
          { href: "/teacher/dashboard?tab=AI_GENERATOR", label: "Soạn đề và tạo đề AI", icon: Sparkles, teacherTab: "AI_GENERATOR" },
          { href: "/teacher/dashboard?tab=UPLOAD_EXAM", label: "Tải lên đề Word/PDF", icon: UploadCloud, teacherTab: "UPLOAD_EXAM" },
          { href: "/teacher/dashboard?tab=HEATMAP", label: "Bản đồ nhiệt kiến thức", icon: Flame, teacherTab: "HEATMAP" },
        ]
      : [{ href: "/admin-portal/dashboard", label: "Trang quản trị", icon: LayoutDashboard }];

  const teacherLabItems: MenuItem[] = [
    { href: "/student/virtual-lab", label: "Phòng thí nghiệm ảo", icon: FlaskConical },
    { href: "/student/molecular-3d", label: "Mô hình phân tử 3D", icon: Box },
    { href: "/student/chembattle", label: "ChemBattle 1v1", icon: Swords },
    { href: "/student/exams", label: "Phòng thi 2025", icon: FileCheck2 },
    { href: "/student/learn", label: "Lộ trình học", icon: BookOpen },
  ];

  const renderItem = (item: MenuItem) => {
    const Icon = item.icon;
    return (
      <li key={item.href}>
        <Link
          href={item.href}
          onClick={() => (item.teacherTab ? dispatchTeacherTab(item.teacherTab) : setIsOpen(false))}
          className={itemClass}
        >
          <Icon aria-hidden="true" className="w-4 h-4 text-ink-muted shrink-0" />
          <span>{item.label}</span>
        </Link>
      </li>
    );
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-controls="account-menu"
        aria-label={`Tài khoản của ${user.fullName}`}
        className="flex items-center gap-2 h-10 pl-1 pr-2 rounded-xl hover:bg-subtle transition-colors cursor-pointer shrink-0"
      >
        <span className="w-8 h-8 rounded-lg bg-accent-soft text-accent-ink flex items-center justify-center shrink-0 font-display font-semibold text-sm">
          {user.fullName ? user.fullName[0].toUpperCase() : <User aria-hidden="true" className="w-4 h-4" />}
        </span>
        <span className="text-left hidden sm:block">
          <span className="block text-sm font-medium text-ink max-w-[140px] truncate leading-tight">
            {user.fullName}
          </span>
          <span className="block text-xs text-ink-muted leading-tight">{roleBadge.label}</span>
        </span>
        <ChevronDown
          aria-hidden="true"
          className={`w-4 h-4 text-ink-muted shrink-0 transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`}
        />
      </button>

      {isOpen && (
        <div
          id="account-menu"
          className="absolute right-0 top-full mt-2 w-72 rounded-2xl bg-surface border border-line shadow-lg shadow-slate-900/5 p-2 z-50"
        >
          <div className="px-3 py-2.5 mb-1">
            <div className="text-sm font-semibold text-ink truncate">{user.fullName}</div>
            <div className="text-[13px] text-ink-muted truncate">{user.email}</div>
            <div className="mt-2 flex items-center gap-2">
              <span className={`inline-block px-2 py-0.5 rounded-md text-xs font-medium ${roleBadge.color}`}>
                {roleBadge.label}
              </span>
              {user.role === "STUDENT" && (
                <span className="text-xs text-ink-muted tabular-nums">Lớp {user.grade || 12}</span>
              )}
            </div>
          </div>

          <ul className="py-1 border-t border-line">
            <li>
              <Link href={profileHref} onClick={() => setIsOpen(false)} className={`${itemClass} font-medium`}>
                <IdCard aria-hidden="true" className="w-4 h-4 text-accent shrink-0" />
                <span>Thông tin tài khoản</span>
              </Link>
            </li>
            {roleItems.map(renderItem)}
          </ul>

          {user.role === "TEACHER" && (
            <div className="py-1 border-t border-line">
              <div className="px-3 pt-1.5 pb-1 text-[13px] font-medium text-ink-muted">Trải nghiệm như học sinh</div>
              <ul>{teacherLabItems.map(renderItem)}</ul>
            </div>
          )}

          <div className="pt-1 border-t border-line">
            <Link href="/auth/forgot-password" onClick={() => setIsOpen(false)} className={itemClass}>
              <KeyRound aria-hidden="true" className="w-4 h-4 text-ink-muted shrink-0" />
              <span>Đổi mật khẩu</span>
            </Link>
            <button
              type="button"
              onClick={() => {
                setIsOpen(false);
                onLogout();
              }}
              className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium text-phenol-ink hover:bg-phenol-soft transition-colors cursor-pointer text-left"
            >
              <LogOut aria-hidden="true" className="w-4 h-4 shrink-0" />
              <span>Đăng xuất</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
