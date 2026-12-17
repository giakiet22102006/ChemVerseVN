"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  BookOpen,
  ChevronRight,
  Globe,
  GraduationCap,
  Layers,
  LogOut,
  Mail,
  ShieldAlert,
  ShieldCheck,
  Users,
} from "lucide-react";
import { useSessionGuard } from "@/components/security/SessionGuardProvider";
import { BrandTile } from "@/components/layout/BrandTile";

interface AdminPortalLayoutProps {
  children: React.ReactNode;
}

const NAV_ITEMS = [
  {
    href: "/admin-portal/dashboard",
    label: "Tổng quan hệ thống",
    shortLabel: "Tổng quan",
    subLabel: "Báo cáo chỉ số và hoạt động",
    icon: Activity,
  },
  {
    href: "/admin-portal/users",
    label: "Quản trị người dùng",
    shortLabel: "Người dùng",
    subLabel: "Học sinh và giáo viên",
    icon: Users,
  },
  {
    href: "/admin-portal/security-logs",
    label: "Nhật ký bảo mật",
    shortLabel: "Bảo mật",
    subLabel: "Kiểm toán phiên đăng nhập",
    icon: ShieldAlert,
  },
  {
    href: "/admin-portal/classrooms",
    label: "Lớp học trực tuyến",
    shortLabel: "Lớp học",
    subLabel: "Quản lý lớp học và sĩ số",
    icon: GraduationCap,
  },
  {
    href: "/admin-portal/exams",
    label: "Ngân hàng đề & học liệu",
    shortLabel: "Đề thi",
    subLabel: "Kiểm duyệt chuẩn GDPT 2018",
    icon: BookOpen,
  },
  {
    href: "/admin-portal/curriculum",
    label: "Học liệu & Chuyên đề",
    shortLabel: "Học liệu",
    subLabel: "Chuyên đề & bài giảng GDPT 2018",
    icon: Layers,
  },
  {
    href: "/admin-portal/contacts",
    label: "Hộp thư liên hệ",
    shortLabel: "Liên hệ",
    subLabel: "Phản hồi & hỗ trợ người dùng",
    icon: Mail,
  },
] as const;

export default function AdminPortalLayout({ children }: AdminPortalLayoutProps) {
  const pathname = usePathname();
  const { user, logout } = useSessionGuard();

  return (
    <div className="min-h-screen bg-canvas text-ink flex flex-col font-sans">
      {/* 1. Top Header */}
      <header className="sticky top-0 z-40 h-16 border-b border-line bg-surface">
        <div className="w-full px-4 sm:px-6 h-full flex items-center justify-between gap-3">
          {/* Brand */}
          <div className="flex items-center gap-3 min-w-0">
            <Link
              href="/admin-portal/dashboard"
              className="flex items-center gap-2.5 min-w-0"
            >
              <BrandTile size="md" />
              <div className="min-w-0">
                <div className="font-display text-sm font-bold text-ink flex items-center gap-2 whitespace-nowrap">
                  <span className="truncate">ChemVerse VN</span>
                  <span className="px-2 py-0.5 rounded-md text-xs font-medium bg-accent-soft text-accent-ink shrink-0">
                    Quản trị
                  </span>
                </div>
                <div className="text-xs text-ink-muted hidden sm:block truncate">
                  Hệ thống quản trị nền tảng Hóa học THPT
                </div>
              </div>
            </Link>

            <div className="hidden xl:flex items-center gap-2 pl-4 border-l border-line text-xs text-ink-secondary">
              <ShieldCheck className="w-4 h-4 text-copper-ink shrink-0" />
              <span>Bảo vệ phiên đăng nhập đơn thiết bị</span>
            </div>
          </div>

          {/* Profile & Actions */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <Link
              href="/"
              target="_blank"
              className="hidden lg:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-surface hover:bg-subtle border border-line-strong text-xs font-medium text-ink transition-colors"
              title="Mở trang chủ người dùng trong tab mới"
            >
              <Globe className="w-4 h-4 text-ink-muted shrink-0" />
              <span>Xem trang chủ</span>
            </Link>

            <div className="flex items-center gap-2.5 sm:pl-3 sm:border-l sm:border-line">
              <div className="hidden sm:block text-right">
                <div className="text-xs font-semibold text-ink max-w-[160px] truncate">
                  {user?.fullName || "Quản trị viên"}
                </div>
                <div className="text-xs text-ink-muted max-w-[160px] truncate">
                  {user?.email}
                </div>
              </div>

              <button
                type="button"
                onClick={logout}
                className="p-2 rounded-xl bg-phenol-soft hover:bg-phenol/15 border border-phenol/20 text-phenol-ink transition-colors cursor-pointer shrink-0"
                title="Đăng xuất khỏi Cổng Quản trị"
                aria-label="Đăng xuất khỏi Cổng Quản trị"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* 2. Body Layout: Sidebar + Main Content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Desktop Sidebar */}
        <aside className="w-64 lg:w-72 shrink-0 border-r border-line bg-surface hidden md:flex flex-col justify-between">
          <div className="p-4 space-y-6 overflow-y-auto">
            <div className="p-3.5 rounded-xl bg-subtle space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-ink">
                <ShieldCheck className="w-4 h-4 text-accent shrink-0" />
                <span>Chính sách phiên học tập</span>
              </div>
              <p className="text-xs text-ink-secondary leading-relaxed">
                Bảo vệ tài khoản học sinh và giáo viên, tự động thu hồi phiên khi phát hiện thiết
                bị mới.
              </p>
            </div>

            <nav aria-label="Điều hướng cổng quản trị" className="space-y-1">
              <div className="px-3 pb-1.5 text-xs font-medium text-ink-muted">
                Phân hệ quản trị
              </div>
              {NAV_ITEMS.map((item) => {
                const isActive =
                  pathname === item.href || pathname?.startsWith(`${item.href}/`);
                const Icon = item.icon;

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={isActive ? "page" : undefined}
                    className={`flex items-center justify-between px-3 py-2.5 rounded-xl transition-colors ${
                      isActive
                        ? "bg-accent-soft text-accent border-l-2 border-accent font-semibold"
                        : "text-ink-secondary hover:text-ink hover:bg-subtle border-l-2 border-transparent"
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Icon
                        className={`w-4 h-4 shrink-0 ${
                          isActive ? "text-accent" : "text-ink-muted"
                        }`}
                      />
                      <div className="min-w-0">
                        <div
                          className={`text-sm leading-tight truncate ${
                            isActive ? "font-semibold text-accent-ink" : "font-medium text-ink"
                          }`}
                        >
                          {item.label}
                        </div>
                        <div className="text-xs text-ink-muted truncate mt-0.5">
                          {item.subLabel}
                        </div>
                      </div>
                    </div>
                    {isActive && (
                      <ChevronRight className="w-4 h-4 text-accent shrink-0" />
                    )}
                  </Link>
                );
              })}
            </nav>
          </div>
        </aside>

        {/* Main Content */}
        <main className="flex-1 overflow-y-auto">
          {/* Mobile Navigation Bar */}
          <nav
            aria-label="Điều hướng quản trị di động"
            className="md:hidden flex items-center justify-start sm:justify-around gap-1.5 p-2 bg-surface border-b border-line overflow-x-auto"
          >
            {NAV_ITEMS.map((item) => {
              const isActive =
                pathname === item.href || pathname?.startsWith(`${item.href}/`);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={isActive ? "page" : undefined}
                  className={`flex flex-col items-center gap-1 px-3 py-2 rounded-xl text-xs font-medium shrink-0 min-w-[76px] transition-colors ${
                    isActive
                      ? "bg-accent-soft text-accent-ink font-semibold"
                      : "text-ink-secondary hover:bg-subtle hover:text-ink"
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      isActive ? "text-accent" : "text-ink-muted"
                    }`}
                  />
                  <span className="whitespace-nowrap">{item.shortLabel}</span>
                </Link>
              );
            })}
          </nav>

          <div className="p-4 sm:p-6 lg:p-8 pb-16 max-w-7xl mx-auto space-y-6">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
