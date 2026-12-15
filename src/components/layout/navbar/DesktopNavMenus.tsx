"use client";

import React from "react";
import Link from "next/link";
import { AnimatePresence, m } from "framer-motion";
import {
  Bot,
  Box,
  ChevronDown,
  Droplets,
  FileCheck2,
  FlaskConical,
  GitFork,
  Swords,
  TableProperties,
  type LucideIcon,
} from "lucide-react";
import { EASE_OUT_SOFT, TACTILE_SPRING } from "@/components/motion/motion-tokens";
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

interface MenuEntry {
  href: string;
  title: string;
  description: string;
  icon: LucideIcon;
}

const LAB_ENTRIES: MenuEntry[] = [
  { href: "/student/virtual-lab", title: "Phòng thí nghiệm ảo", description: "Điện phân, chuẩn độ, ăn mòn kim loại", icon: FlaskConical },
  { href: "/student/molecular-3d", title: "Mô hình phân tử 3D", description: "Xoay 360°, tự lắp ghép phân tử", icon: Box },
  { href: "/student/chembattle", title: "ChemBattle 1v1", description: "Thi đấu kiến thức với bạn cùng lớp", icon: Swords },
  { href: "/student/reaction-chains", title: "Chuỗi phản ứng", description: "Sơ đồ biến hóa trọng tâm THPT", icon: GitFork },
];

const STUDY_ENTRIES: MenuEntry[] = [
  { href: "/student/exams", title: "Phòng thi 2025", description: "Đề 3 phần theo cấu trúc Bộ GD&ĐT", icon: FileCheck2 },
  { href: "/student/ai-tutor", title: "Gia sư AI", description: "Gợi mở từng bước, không giải hộ", icon: Bot },
  { href: "/tools/periodic-table", title: "Bảng tuần hoàn", description: "118 nguyên tố, phát âm IUPAC", icon: TableProperties },
  { href: "/tools/chem-reference", title: "Bảng tính tan & dãy điện hóa", description: "Màu kết tủa, pin Galvani", icon: Droplets },
];

const linkBase =
  "relative h-16 inline-flex items-center gap-1.5 px-3 text-sm whitespace-nowrap transition-colors cursor-pointer";

/** Chỉ báo trang hiện tại không chỉ dựa vào màu: gạch dưới 2px + chữ đậm hơn (WCAG 1.4.1). */
function ActiveBar() {
  return (
    <m.span
      layoutId="top-nav-active-bar"
      transition={TACTILE_SPRING}
      aria-hidden="true"
      className="absolute inset-x-3 bottom-0 h-0.5 rounded-full bg-accent"
    />
  );
}

function NavLink({ href, label, active }: { href: string; label: string; active: boolean }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`${linkBase} ${active ? "text-ink font-semibold" : "text-ink-secondary font-medium hover:text-ink"}`}
    >
      {label}
      {active && <ActiveBar />}
    </Link>
  );
}

function NavDropdown({
  id,
  label,
  entries,
  active,
  open,
  onToggle,
  onClose,
  containerRef,
}: {
  id: string;
  label: string;
  entries: MenuEntry[];
  active: boolean;
  open: boolean;
  onToggle: () => void;
  onClose: () => void;
  containerRef: React.RefObject<HTMLDivElement | null>;
}) {
  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        aria-controls={id}
        className={`${linkBase} ${active ? "text-ink font-semibold" : "text-ink-secondary font-medium hover:text-ink"}`}
      >
        <span>{label}</span>
        <ChevronDown
          aria-hidden="true"
          className={`w-4 h-4 shrink-0 transition-transform duration-200 ${open ? "rotate-180" : ""}`}
        />
        {active && <ActiveBar />}
      </button>

      <AnimatePresence>
        {open && (
          <m.div
            id={id}
            initial={{ opacity: 0, y: -4, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.98 }}
            transition={{ duration: 0.16, ease: EASE_OUT_SOFT }}
            className="absolute left-0 top-full mt-1 w-80 rounded-2xl bg-surface border border-line shadow-lg shadow-slate-900/5 p-2 z-50"
          >
            <ul className="space-y-0.5">
              {entries.map((entry) => {
                const Icon = entry.icon;
                return (
                  <li key={entry.href}>
                    <Link
                      href={entry.href}
                      onClick={onClose}
                      className="group flex items-start gap-3 p-2.5 rounded-xl hover:bg-subtle transition-colors"
                    >
                      <span className="w-9 h-9 rounded-xl bg-subtle text-ink-secondary group-hover:bg-accent-soft group-hover:text-accent flex items-center justify-center shrink-0 transition-colors">
                        <Icon aria-hidden="true" className="w-[18px] h-[18px]" />
                      </span>
                      <span className="min-w-0">
                        <span className="block text-sm font-medium text-ink">{entry.title}</span>
                        <span className="block text-[13px] leading-5 text-ink-muted">{entry.description}</span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </m.div>
        )}
      </AnimatePresence>
    </div>
  );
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
  const starts = (prefix: string) => Boolean(pathname?.startsWith(prefix));

  const isLabActive = LAB_ENTRIES.some((entry) => starts(entry.href));
  const isStudyActive = starts("/student/exams") || starts("/student/ai-tutor") || starts("/tools");

  const primaryLink =
    user?.role === "ADMIN"
      ? { href: "/admin-portal/dashboard", label: "Quản trị", active: starts("/admin-portal") }
      : user?.role === "TEACHER"
      ? { href: "/teacher/dashboard", label: "Bảng điều khiển", active: starts("/teacher/dashboard") }
      : {
          href: "/student/learn",
          label: "Lộ trình học",
          active: starts("/student/learn") || pathname === "/student/dashboard",
        };

  const classroomHref =
    user?.role === "ADMIN"
      ? "/admin-portal/classrooms"
      : user?.role === "TEACHER"
      ? "/teacher/classrooms"
      : "/student/classrooms";
  const isClassroomActive =
    starts("/teacher/classrooms") || starts("/student/classrooms") || starts("/admin-portal/classrooms");

  return (
    <nav aria-label="Điều hướng chính" className="hidden lg:flex items-center">
      <NavLink href={primaryLink.href} label={primaryLink.label} active={primaryLink.active} />
      <NavLink href={classroomHref} label="Lớp học" active={isClassroomActive} />
      <NavDropdown
        id="nav-lab-menu"
        label="Phòng lab & 3D"
        entries={LAB_ENTRIES}
        active={isLabActive}
        open={labDropdownOpen}
        onToggle={() => {
          setLabDropdownOpen((prev) => !prev);
          setStudyDropdownOpen(false);
        }}
        onClose={() => setLabDropdownOpen(false)}
        containerRef={labDropdownRef}
      />
      <NavDropdown
        id="nav-study-menu"
        label="Luyện thi & tra cứu"
        entries={STUDY_ENTRIES}
        active={isStudyActive}
        open={studyDropdownOpen}
        onToggle={() => {
          setStudyDropdownOpen((prev) => !prev);
          setLabDropdownOpen(false);
        }}
        onClose={() => setStudyDropdownOpen(false)}
        containerRef={studyDropdownRef}
      />
    </nav>
  );
}
