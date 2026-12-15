"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { useSessionGuard } from "@/components/security/SessionGuardProvider";
import { DesktopNavMenus } from "./navbar/DesktopNavMenus";
import { UserAccountDropdown } from "./navbar/UserAccountDropdown";
import { MobileNavDrawer } from "./navbar/MobileNavDrawer";
import { BrandTile } from "./BrandTile";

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

  // Đảm bảo loại bỏ hoàn toàn class light-theme nếu đã từng được lưu từ bản cũ
  useEffect(() => {
    try {
      localStorage.removeItem("chemverse-theme");
      document.documentElement.classList.remove("light-theme");
    } catch {
      // Storage may be disabled in private browsing mode
    }
  }, []);

  // Đóng dropdown khi click ra ngoài hoặc nhấn Escape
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
    function handleEscape(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      setUserDropdownOpen(false);
      setLabDropdownOpen(false);
      setStudyDropdownOpen(false);
      setMobileMenuOpen(false);
    }
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  // Đóng menu mobile khi chuyển trang
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  // Ẩn thanh điều hướng công khai khi đang ở trong Cổng Quản Trị Hệ Thống /admin-portal/*
  if (pathname?.startsWith("/admin-portal")) {
    return null;
  }

  const roleBadge =
    user?.role === "ADMIN"
      ? { label: "Quản trị viên", color: "bg-phenol-soft text-phenol-ink" }
      : user?.role === "TEACHER"
      ? { label: "Giáo viên", color: "bg-copper-soft text-copper-ink" }
      : { label: "Học sinh", color: "bg-accent-soft text-accent-ink" };

  // Giữ nguyên chốt chặn rời phòng thi: hỏi xác nhận khi bấm link trên navbar lúc đang làm bài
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
      className="sticky top-0 z-40 w-full max-w-full border-b border-line bg-surface"
    >
      <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-2.5 shrink-0 rounded-lg">
          <BrandTile />
          <span className="font-display font-semibold text-lg text-ink whitespace-nowrap">
            ChemVerse <span className="text-accent">VN</span>
          </span>
        </Link>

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

        <div className="flex items-center gap-2 shrink-0">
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
              <div className="flex items-center gap-1 sm:gap-2">
                <Link
                  href="/auth/login"
                  className="h-10 px-3 inline-flex items-center rounded-xl text-sm font-medium text-ink-secondary hover:text-ink hover:bg-subtle transition-colors whitespace-nowrap"
                >
                  Đăng nhập
                </Link>
                <Link href="/auth/register" className="btn-primary hidden sm:inline-flex min-h-10 py-2 px-4 text-sm">
                  Đăng ký miễn phí
                </Link>
              </div>
            )
          )}

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="lg:hidden w-10 h-10 inline-flex items-center justify-center rounded-xl border border-line text-ink-secondary hover:text-ink hover:bg-subtle transition-colors cursor-pointer shrink-0"
            aria-label={mobileMenuOpen ? "Đóng menu" : "Mở menu"}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-nav"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && <MobileNavDrawer user={user} onClose={() => setMobileMenuOpen(false)} />}
    </header>
  );
}
