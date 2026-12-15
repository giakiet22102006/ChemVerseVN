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
  Swords,
  TableProperties,
  type LucideIcon,
} from "lucide-react";
import type { AuthenticatedChemUser } from "@/components/security/SessionGuardProvider";

interface MobileNavDrawerProps {
  user: AuthenticatedChemUser | null;
  onClose: () => void;
}

interface DrawerLink {
  href: string;
  label: string;
  icon: LucideIcon;
}

function DrawerGroup({ title, links, onClose }: { title: string; links: DrawerLink[]; onClose: () => void }) {
  return (
    <div className="pt-3 first:pt-0">
      <div className="px-3 pb-1 text-[13px] font-medium text-ink-muted">{title}</div>
      <ul>
        {links.map((link) => {
          const Icon = link.icon;
          return (
            <li key={link.href}>
              <Link
                href={link.href}
                onClick={onClose}
                className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-[15px] text-ink hover:bg-subtle transition-colors"
              >
                <Icon aria-hidden="true" className="w-[18px] h-[18px] text-ink-muted shrink-0" />
                <span>{link.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function MobileNavDrawer({ user, onClose }: MobileNavDrawerProps) {
  const learningLinks: DrawerLink[] =
    user?.role === "ADMIN"
      ? [
          { href: "/admin-portal/dashboard", label: "Cổng quản trị", icon: LayoutDashboard },
          { href: "/admin-portal/classrooms", label: "Quản lý lớp học", icon: GraduationCap },
        ]
      : user?.role === "TEACHER"
      ? [
          { href: "/teacher/dashboard", label: "Bảng điều khiển giáo viên", icon: LayoutDashboard },
          { href: "/teacher/classrooms", label: "Quản lý lớp học", icon: GraduationCap },
        ]
      : [
          { href: "/student/learn", label: "Lộ trình học lớp 10, 11, 12", icon: BookOpen },
          { href: "/student/classrooms", label: "Lớp học", icon: GraduationCap },
        ];

  const labLinks: DrawerLink[] = [
    { href: "/student/virtual-lab", label: "Phòng thí nghiệm ảo", icon: FlaskConical },
    { href: "/student/molecular-3d", label: "Mô hình phân tử 3D", icon: Box },
    { href: "/student/chembattle", label: "ChemBattle 1v1", icon: Swords },
    { href: "/student/reaction-chains", label: "Chuỗi phản ứng", icon: GitFork },
  ];

  const studyLinks: DrawerLink[] = [
    { href: "/student/exams", label: "Phòng thi 2025", icon: FileCheck2 },
    { href: "/student/ai-tutor", label: "Gia sư AI", icon: Bot },
    { href: "/tools/periodic-table", label: "Bảng tuần hoàn", icon: TableProperties },
    { href: "/tools/chem-reference", label: "Bảng tính tan & dãy điện hóa", icon: Droplets },
  ];

  const profileHref =
    user?.role === "ADMIN" ? "/admin-portal/users" : user?.role === "TEACHER" ? "/teacher/profile" : "/student/profile";

  return (
    <nav
      id="mobile-nav"
      aria-label="Điều hướng trên di động"
      className="lg:hidden w-full border-t border-line bg-surface px-4 py-4 max-h-[calc(100dvh-4rem)] overflow-y-auto"
    >
      {user ? (
        <Link
          href={profileHref}
          onClick={onClose}
          className="flex items-center gap-3 px-3 py-2.5 mb-3 rounded-xl bg-accent-soft text-accent-ink min-w-0"
        >
          <IdCard aria-hidden="true" className="w-[18px] h-[18px] shrink-0" />
          <span className="truncate text-[15px] font-medium">Hồ sơ của {user.fullName}</span>
        </Link>
      ) : (
        <Link href="/auth/register" onClick={onClose} className="btn-primary w-full mb-3">
          Đăng ký miễn phí
        </Link>
      )}

      <div className="divide-y divide-line">
        <DrawerGroup title="Học tập" links={learningLinks} onClose={onClose} />
        <DrawerGroup title="Phòng lab & 3D" links={labLinks} onClose={onClose} />
        <DrawerGroup title="Luyện thi & tra cứu" links={studyLinks} onClose={onClose} />
      </div>
    </nav>
  );
}
