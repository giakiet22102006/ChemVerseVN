"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  GitFork,
  FileCheck2,
  FlaskConical,
  Bot,
  Atom,
} from "lucide-react";

const STUDENT_NAV_ITEMS = [
  {
    href: "/student/dashboard",
    label: "Dashboard & Lộ Trình",
    icon: LayoutDashboard,
    color: "#00F5D4",
  },
  {
    href: "/student/reaction-chains",
    label: "Chuỗi Phản Ứng Động",
    icon: GitFork,
    color: "#38BDF8",
  },
  {
    href: "/student/exams",
    label: "Phòng Thi Thử 2025",
    icon: FileCheck2,
    color: "#F59E0B",
  },
  {
    href: "/student/virtual-lab",
    label: "Phòng Thí Nghiệm Ảo",
    icon: FlaskConical,
    color: "#10B981",
  },
  {
    href: "/student/ai-tutor",
    label: "Gia Sư Socratic AI",
    icon: Bot,
    color: "#8B5CF6",
  },
];

export default function StudentLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  return (
    <div className="min-h-screen bg-[#0A0F1D] text-slate-100 flex flex-col">
      {/* Student Sub-Navigation Bar */}
      <nav className="border-b border-slate-800/80 bg-slate-950/80 backdrop-blur-xl sticky top-16 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex items-center justify-between overflow-x-auto scrollbar-none py-2 gap-2">
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <span className="hidden md:inline-flex items-center gap-1.5 text-xs font-mono font-bold text-slate-400 mr-2 border-r border-slate-800 pr-3">
              <Atom className="w-4 h-4 text-[#00F5D4]" /> PHÂN LUỒNG HỌC SINH
            </span>
            {STUDENT_NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive =
                pathname === item.href ||
                (item.href !== "/student/dashboard" && pathname.startsWith(item.href)) ||
                (item.href === "/student/exams" && pathname.startsWith("/student/exam/"));

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-medium transition-all shrink-0 ${
                    isActive
                      ? "bg-slate-900 border font-bold shadow-sm"
                      : "text-slate-400 hover:text-slate-200 hover:bg-slate-900/50 border border-transparent"
                  }`}
                  style={
                    isActive
                      ? {
                          borderColor: `${item.color}60`,
                          color: item.color,
                          boxShadow: `0 0 12px ${item.color}20`,
                        }
                      : {}
                  }
                >
                  <Icon
                    className="w-4 h-4"
                    style={{ color: isActive ? item.color : undefined }}
                  />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>
        </div>
      </nav>

      {/* Main Content Area */}
      <div className="flex-1">{children}</div>
    </div>
  );
}
