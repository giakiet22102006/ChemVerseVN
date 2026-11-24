"use client";

import React, { useRef, useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  GitFork,
  FileCheck2,
  FlaskConical,
  Bot,
  Atom,
  GraduationCap,
  IdCard,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Swords,
} from "lucide-react";
import { useSessionGuard } from "@/components/security/SessionGuardProvider";

const STUDENT_NAV_ITEMS = [
  {
    href: "/student/dashboard",
    label: "Tổng quan",
    shortLabel: "Tổng quan",
    icon: LayoutDashboard,
    color: "#00F5D4",
  },
  {
    href: "/student/molecular-3d",
    label: "Phân tử 3D",
    shortLabel: "3D Phân tử",
    icon: Atom,
    color: "#00F5D4",
  },
  {
    href: "/student/chembattle",
    label: "Đấu trường 1v1",
    shortLabel: "ChemBattle",
    icon: Swords,
    color: "#F43F5E",
  },
  {
    href: "/student/learn",
    label: "Lộ trình học",
    shortLabel: "Lộ trình",
    icon: BookOpen,
    color: "#38BDF8",
  },
  {
    href: "/student/classrooms",
    label: "Lớp học",
    shortLabel: "Lớp học",
    icon: GraduationCap,
    color: "#EC4899",
  },
  {
    href: "/student/reaction-chains",
    label: "Chuỗi phản ứng",
    shortLabel: "Chuỗi PỨ",
    icon: GitFork,
    color: "#38BDF8",
  },
  {
    href: "/student/exams",
    label: "Thi thử 2025",
    shortLabel: "Thi thử",
    icon: FileCheck2,
    color: "#F59E0B",
  },
  {
    href: "/student/virtual-lab",
    label: "Thí nghiệm ảo",
    shortLabel: "Lab ảo",
    icon: FlaskConical,
    color: "#10B981",
  },
  {
    href: "/student/ai-tutor",
    label: "Gia sư AI",
    shortLabel: "Gia sư AI",
    icon: Bot,
    color: "#8B5CF6",
  },
  {
    href: "/student/profile",
    label: "Tài khoản",
    shortLabel: "Hồ sơ",
    icon: IdCard,
    color: "#14B8A6",
  },
];

export default function StudentLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const { user, isLoading } = useSessionGuard();
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const [inActiveExam, setInActiveExam] = useState(false);

  const checkScroll = () => {
    const el = scrollContainerRef.current;
    if (el) {
      setCanScrollLeft(el.scrollLeft > 4);
      setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
    }
  };

  useEffect(() => {
    checkScroll();
    window.addEventListener("resize", checkScroll);
    return () => window.removeEventListener("resize", checkScroll);
  }, []);

  useEffect(() => {
    const syncFromDom = () => {
      setInActiveExam(document.body.dataset.inActiveExam === "true");
    };
    syncFromDom();

    const handleExamState = (event: Event) => {
      const custom = event as CustomEvent<{ inActiveExam?: boolean }>;
      if (typeof custom.detail?.inActiveExam === "boolean") {
        setInActiveExam(custom.detail.inActiveExam);
      } else {
        syncFromDom();
      }
    };

    window.addEventListener("chemverse:exam-state", handleExamState);
    return () => window.removeEventListener("chemverse:exam-state", handleExamState);
  }, []);

  useEffect(() => {
    if (!pathname?.startsWith("/student/exam")) {
      setInActiveExam(false);
    } else if (typeof document !== "undefined") {
      setInActiveExam(document.body.dataset.inActiveExam === "true");
    }
  }, [pathname]);

  const isGuestOnPublic3D =
    (pathname === "/student/molecular-3d" || pathname?.startsWith("/student/molecular-3d/")) &&
    !isLoading &&
    !user;

  const hideSubNav = inActiveExam || isGuestOnPublic3D;

  const scroll = (direction: "left" | "right") => {
    const el = scrollContainerRef.current;
    if (el) {
      const scrollAmount = direction === "left" ? -240 : 240;
      el.scrollBy({ left: scrollAmount, behavior: "smooth" });
    }
  };

  return (
    <div className="min-h-screen bg-[#0A0F1D] text-slate-100 flex flex-col">
      {/* Student Sub-Navigation Bar (ẩn khi đang thi thật hoặc khách vãng lai xem 3D) */}
      {!hideSubNav && (
        <nav className="border-b border-slate-800/80 bg-slate-950/90 backdrop-blur-xl sticky top-16 z-30">
        <div className="max-w-7xl mx-auto px-1 sm:px-4 lg:px-6 relative flex items-center">
          {/* Scroll Left Button (if overflow) */}
          {canScrollLeft && (
            <button
              onClick={() => scroll("left")}
              className="absolute left-1 z-20 w-7 h-7 rounded-full bg-slate-900/95 border border-slate-700 text-teal-400 flex items-center justify-center hover:bg-slate-800 hover:scale-105 transition shadow-xl cursor-pointer"
              aria-label="Cuộn sang trái"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          )}

          {/* Nav Items Container */}
          <div
            ref={scrollContainerRef}
            onScroll={checkScroll}
            className="w-full flex items-center justify-start lg:justify-center overflow-x-auto py-2 gap-1 sm:gap-1.5 scrollbar-none scroll-smooth px-6 sm:px-8"
          >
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
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                    isActive
                      ? "bg-slate-900 border font-bold shadow-sm"
                      : "text-slate-400 hover:text-slate-200 hover:bg-slate-900/60 border border-transparent"
                  }`}
                  style={
                    isActive
                      ? {
                          borderColor: `${item.color}70`,
                          color: item.color,
                          boxShadow: `0 0 12px ${item.color}20`,
                        }
                      : {}
                  }
                >
                  <Icon
                    className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0"
                    style={{ color: isActive ? item.color : undefined }}
                  />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>

          {/* Scroll Right Button (if overflow) */}
          {canScrollRight && (
            <button
              onClick={() => scroll("right")}
              className="absolute right-1 z-20 w-7 h-7 rounded-full bg-slate-900/95 border border-slate-700 text-teal-400 flex items-center justify-center hover:bg-slate-800 hover:scale-105 transition shadow-xl cursor-pointer"
              aria-label="Cuộn sang phải"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </nav>
      )}

      {/* Main Content Area */}
      <div className="flex-1">{children}</div>
    </div>
  );
}
