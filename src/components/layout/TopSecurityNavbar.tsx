"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Atom, Menu, UserPlus, X } from "lucide-react";
import { useSessionGuard } from "@/components/security/SessionGuardProvider";
import { DesktopNavMenus } from "./navbar/DesktopNavMenus";
import { UserAccountDropdown } from "./navbar/UserAccountDropdown";
import { MobileNavDrawer } from "./navbar/MobileNavDrawer";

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
    } catch {
      // Storage may be disabled in private browsing mode
    }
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

        {/* Desktop Nav */}
        <DesktopNavMenus
          user={user}
          pathname={pathname}
          labDropdownOpen={labDropdownOpen}
          setLabDropdownOpen={setLabDropdownOpen}
          studyDropdownOpen={studyDropdownOpen}
          setStudyDropdownOpen={setStudyDropdownOpen}
          labDropdownRef={labDropdownRef}
          studyDropdownRef={studyDropdownRef}
        />

        {/* Right Section: Tài Khoản / Đăng Nhập */}
        <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
          {!isLoading && user ? (
            <UserAccountDropdown
              user={user}
              roleBadge={roleBadge}
              isOpen={userDropdownOpen}
              setIsOpen={setUserDropdownOpen}
              dropdownRef={userDropdownRef}
              onLogout={logout}
            />
          ) : (
            !isLoading && (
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

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <MobileNavDrawer user={user} onClose={() => setMobileMenuOpen(false)} />
      )}
    </header>
  );
}
