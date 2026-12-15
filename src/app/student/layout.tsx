"use client";

import React, { useRef, useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { m } from "framer-motion";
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
import { TACTILE_SPRING } from "@/components/motion/motion-tokens";
import { useSessionGuard } from "@/components/security/SessionGuardProvider";

const STUDENT_NAV_ITEMS = [
  {
    href: "/student/dashboard",
    label: "Tổng quan",
    icon: LayoutDashboard,
  },
  {
    href: "/student/molecular-3d",
    label: "Phân tử 3D",
    icon: Atom,
  },
  {
    href: "/student/chembattle",
    label: "Đấu trường 1v1",
    icon: Swords,
  },
  {
    href: "/student/learn",
    label: "Lộ trình học",
    icon: BookOpen,
  },
  {
    href: "/student/classrooms",
    label: "Lớp học",
    icon: GraduationCap,
  },
  {
    href: "/student/reaction-chains",
    label: "Chuỗi phản ứng",
    icon: GitFork,
  },
  {
    href: "/student/exams",
    label: "Thi thử 2025",
    icon: FileCheck2,
  },
  {
    href: "/student/virtual-lab",
    label: "Thí nghiệm ảo",
    icon: FlaskConical,
  },
  {
    href: "/student/ai-tutor",
    label: "Gia sư AI",
    icon: Bot,
  },
  {
    href: "/student/profile",
    label: "Tài khoản",
    icon: IdCard,
  },
];

export default function StudentLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const { user } = useSessionGuard();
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
    <div className="min-h-screen bg-canvas text-ink flex flex-col">
      {/* Student Sub-Navigation Bar (ẩn khi đang thi thật hoặc khách vãng lai xem 3D) */}
      {!hideSubNav && (
        <nav
          aria-label="Điều hướng cổng học sinh"
          className="border-b border-line bg-surface sticky top-16 z-30"
        >
          <div className="max-w-7xl mx-auto px-1 sm:px-4 lg:px-6 relative flex items-center">
            {canScrollLeft && (
              <button
                type="button"
                onClick={() => scroll("left")}
                className="absolute left-1 z-20 w-7 h-7 rounded-full bg-surface border border-line-strong text-ink-secondary flex items-center justify-center hover:bg-subtle hover:text-ink transition-colors shadow-sm cursor-pointer"
                aria-label="Cuộn sang trái"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
            )}

            <div
              ref={scrollContainerRef}
              onScroll={checkScroll}
              className="w-full overflow-x-auto py-2 scrollbar-none scroll-smooth px-2 sm:px-3"
            >
              {/* Dùng inner wrapper w-max mx-auto thay vì justify-center trên scroll container
                  để tránh lỗi Flexbox đẩy item đầu tiên vào vùng âm bên trái khi bị tràn */}
              <div className="flex items-center gap-1 w-max mx-auto">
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
                      aria-current={isActive ? "page" : undefined}
                      className={`relative z-0 h-9 inline-flex items-center gap-1.5 px-2.5 rounded-xl text-[13px] whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                        isActive
                          ? "text-accent-ink font-semibold border border-transparent"
                          : "text-ink-secondary hover:text-ink hover:bg-subtle font-medium border border-transparent"
                      }`}
                    >
                      {isActive && (
                        <m.span
                          layoutId="student-subnav-bg"
                          transition={TACTILE_SPRING}
                          aria-hidden="true"
                          className="absolute inset-0 rounded-xl bg-accent-soft border border-accent/30 -z-10"
                        />
                      )}
                      <Icon
                        className={`w-3.5 h-3.5 shrink-0 ${
                          isActive ? "text-accent" : "text-ink-muted"
                        }`}
                      />
                      <span>{item.label}</span>
                      {isActive && (
                        <m.span
                          layoutId="student-subnav-bar"
                          transition={TACTILE_SPRING}
                          aria-hidden="true"
                          className="absolute bottom-0.5 left-2.5 right-2.5 h-0.5 rounded-full bg-accent"
                        />
                      )}
                    </Link>
                  );
                })}
              </div>
            </div>

            {canScrollRight && (
              <button
                type="button"
                onClick={() => scroll("right")}
                className="absolute right-1 z-20 w-7 h-7 rounded-full bg-surface border border-line-strong text-ink-secondary flex items-center justify-center hover:bg-subtle hover:text-ink transition-colors shadow-sm cursor-pointer"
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
