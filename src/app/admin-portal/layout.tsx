"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  BookOpen,
  ChevronRight,
  Globe,
  LogOut,
  Radio,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Users,
  GraduationCap,
} from "lucide-react";
import { useSessionGuard } from "@/components/security/SessionGuardProvider";

interface AdminPortalLayoutProps {
  children: React.ReactNode;
}

export default function AdminPortalLayout({ children }: AdminPortalLayoutProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useSessionGuard();

  const navItems = [
    {
      href: "/admin-portal/dashboard",
      label: "Tổng Quan Hệ Thống",
      shortLabel: "Tổng quan",
      subLabel: "Báo cáo KPIs & Hoạt động",
      icon: Activity,
      color: "#00F5D4",
    },
    {
      href: "/admin-portal/users",
      label: "Quản Trị Người Dùng",
      shortLabel: "Người dùng",
      subLabel: "Học sinh & Giáo viên",
      icon: Users,
      color: "#38BDF8",
    },
    {
      href: "/admin-portal/security-logs",
      label: "Nhật Ký Bảo Mật & Truy Cập",
      shortLabel: "Bảo mật",
      subLabel: "Kiểm toán phiên đăng nhập",
      icon: ShieldAlert,
      color: "#FF2A85",
    },
    {
      href: "/admin-portal/classrooms",
      label: "Lớp Học Trực Tuyến",
      shortLabel: "Lớp học",
      subLabel: "Quản lý lớp học & Sĩ số",
      icon: GraduationCap,
      color: "#EC4899",
    },
    {
      href: "/admin-portal/exams",
      label: "Ngân Hàng Đề & Học Liệu",
      shortLabel: "Đề thi",
      subLabel: "Kiểm duyệt chuẩn GDPT 2018",
      icon: BookOpen,
      color: "#8B5CF6",
    },
  ];

  return (
    <div className="min-h-screen bg-[#070B14] text-slate-100 flex flex-col selection:bg-[#00F5D4] selection:text-slate-950 font-sans">
      {/* 1. TOP HEADER CỦA ADMIN */}
      <header className="sticky top-0 z-50 h-16 border-b border-slate-800 bg-[#0A0F1D]/95 backdrop-blur-2xl shadow-xl shadow-black/40">
        <div className="w-full px-3 sm:px-6 h-full flex items-center justify-between gap-2 sm:gap-4">
          {/* Logo & Brand Identity */}
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <Link
              href="/admin-portal/dashboard"
              className="flex items-center gap-2 sm:gap-2.5 group min-w-0"
            >
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-2xl bg-[#00F5D4]/15 border border-[#00F5D4]/40 flex items-center justify-center text-[#00F5D4] shadow-lg shadow-[#00F5D4]/10 group-hover:scale-105 transition-transform shrink-0">
                <Shield className="w-4 h-4 sm:w-5 sm:h-5 text-[#00F5D4]" />
              </div>
              <div className="min-w-0">
                <div className="text-xs sm:text-sm font-black tracking-wider text-white flex items-center gap-1.5 uppercase whitespace-nowrap">
                  <span className="truncate">ChemVerse VN</span>
                  <span className="px-1.5 sm:px-2 py-0.5 rounded-full text-[9px] sm:text-[10px] font-bold bg-[#8B5CF6]/20 text-[#8B5CF6] border border-[#8B5CF6]/40 shrink-0">
                    ADMIN
                  </span>
                </div>
                <div className="text-[10px] text-slate-400 hidden sm:block truncate">
                  HỆ THỐNG QUẢN TRỊ NỀN TẢNG HỌC TẬP HÓA HỌC THPT
                </div>
              </div>
            </Link>

            {/* System Status Indicators */}
            <div className="hidden xl:flex items-center gap-2 pl-4 border-l border-slate-800 text-[11px]">
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                HỆ THỐNG: HOẠT ĐỘNG BÌNH THƯỜNG
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#00F5D4]/10 text-[#00F5D4] border border-[#00F5D4]/30">
                <ShieldCheck className="w-3.5 h-3.5" />
                BẢO VỆ PHIÊN DUY NHẤT ACTIVE
              </span>
            </div>
          </div>

          {/* Quick Header Profile & Logout */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <Link
              href="/"
              target="_blank"
              className="hidden lg:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-slate-300 transition"
              title="Mở Trang chủ người dùng trong tab mới"
            >
              <Globe className="w-3.5 h-3.5 text-[#00F5D4]" />
              <span>Xem Trang Chủ</span>
            </Link>

            {/* Admin User Profile */}
            <div className="flex items-center gap-2 sm:gap-3 sm:pl-3 sm:border-l border-slate-800">
              <div className="hidden sm:block text-right">
                <div className="text-xs font-bold text-white max-w-[140px] truncate">
                  {user?.fullName || "Quản trị viên"}
                </div>
                <div className="text-[10px] text-slate-400 max-w-[140px] truncate">
                  {user?.email}
                </div>
              </div>

              <span className="hidden sm:inline-flex px-2 py-0.5 rounded text-[10px] font-bold bg-[#8B5CF6]/20 text-[#8B5CF6] border border-[#8B5CF6]/40">
                ADMINISTRATOR
              </span>

              <button
                type="button"
                onClick={logout}
                className="p-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-300 transition cursor-pointer shrink-0"
                title="Đăng xuất khỏi Cổng Quản trị"
                aria-label="Đăng xuất khỏi Cổng Quản trị"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* 2. BODY LAYOUT: SIDEBAR + MAIN CONTENT */}
      <div className="flex-1 flex overflow-hidden">
        {/* SIDEBAR CỔNG ADMIN */}
        <aside className="w-64 lg:w-72 shrink-0 border-r border-slate-800/80 bg-[#090E1A]/90 backdrop-blur-xl flex flex-col justify-between hidden md:flex">
          <div className="p-4 space-y-6 overflow-y-auto">
            {/* Status Card in Sidebar */}
            <div className="p-3.5 rounded-2xl bg-gradient-to-br from-slate-950 to-slate-900 border border-slate-800 text-xs space-y-2">
              <div className="flex items-center justify-between text-slate-400 text-[10px]">
                <span className="flex items-center gap-1.5 text-[#00F5D4] font-semibold">
                  <Radio className="w-3 h-3 text-[#00F5D4] animate-pulse" />
                  MÁY CHỦ SẴN SÀNG
                </span>
                <span className="text-emerald-400 font-bold">99.98% UPTIME</span>
              </div>
              <div className="font-semibold text-slate-200">
                Chính Sách Phiên Học Tập
              </div>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                Bảo vệ tài khoản học sinh &amp; giáo viên, chống truy cập trái phép đa thiết bị.
              </p>
            </div>

            {/* Navigation Links */}
            <nav className="space-y-1.5">
              <div className="px-3 pb-2 text-[10px] font-bold text-slate-400 tracking-wider uppercase">
                Phân Hệ Quản Trị
              </div>
              {navItems.map((item) => {
                const isActive =
                  pathname === item.href || pathname?.startsWith(`${item.href}/`);
                const Icon = item.icon;

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center justify-between px-3.5 py-2.5 rounded-2xl transition-all group ${
                      isActive
                        ? "bg-slate-800/90 border border-slate-700 text-white shadow-lg shadow-black/40"
                        : "text-slate-400 hover:text-slate-200 hover:bg-slate-900/60 border border-transparent"
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className="w-8 h-8 rounded-xl flex items-center justify-center transition-colors shrink-0"
                        style={{
                          backgroundColor: isActive ? `${item.color}25` : "rgba(30, 41, 59, 0.5)",
                          color: item.color,
                        }}
                      >
                        <Icon className="w-4 h-4 shrink-0" />
                      </div>
                      <div className="min-w-0">
                        <div
                          className={`text-xs font-bold leading-tight truncate ${
                            isActive ? "text-white" : "text-slate-300"
                          }`}
                        >
                          {item.label}
                        </div>
                        <div className="text-[10px] text-slate-400 truncate">{item.subLabel}</div>
                      </div>
                    </div>
                    {isActive && (
                      <ChevronRight className="w-4 h-4 text-slate-400 group-hover:translate-x-0.5 transition-transform shrink-0" />
                    )}
                  </Link>
                );
              })}
            </nav>
          </div>
        </aside>

        {/* NỘI DUNG CHÍNH (MAIN SCROLLABLE CONTENT) */}
        <main className="flex-1 overflow-y-auto">
          {/* Mobile Navigation Bar */}
          <div className="md:hidden flex items-center justify-start sm:justify-around gap-1.5 p-2 bg-[#090E1A] border-b border-slate-800 overflow-x-auto scrollbar-none">
            {navItems.map((item) => {
              const isActive = pathname === item.href || pathname?.startsWith(`${item.href}/`);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex flex-col items-center gap-1 px-2.5 py-2 rounded-xl text-[10px] font-bold shrink-0 min-w-[68px] ${
                    isActive
                      ? "bg-slate-800 text-[#00F5D4] border border-slate-700"
                      : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="whitespace-nowrap">{item.shortLabel}</span>
                </Link>
              );
            })}
          </div>

          <div className="p-4 sm:p-6 lg:p-8 pb-16 max-w-7xl mx-auto space-y-6">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
