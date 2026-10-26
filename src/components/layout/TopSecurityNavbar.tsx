"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Atom,
  BatteryCharging,
  Droplets,
  FlaskConical,
  LayoutDashboard,
  LogIn,
  LogOut,
  Mail,
  ShieldAlert,
  ShieldCheck,
  TableProperties,
  UserPlus,
  GitFork,
  FileCheck2,
  Bot,
  Zap,
} from "lucide-react";
import { useSessionGuard } from "@/components/security/SessionGuardProvider";
import { triggerOpenSimulatedGmail } from "@/lib/client-device";

export function TopSecurityNavbar() {
  const pathname = usePathname();
  const { user, logout, isLoading } = useSessionGuard();
  const [isSimulating, setIsSimulating] = useState(false);

  const handleSimulateConcurrent = async () => {
    if (isSimulating) return;
    setIsSimulating(true);
    try {
      await fetch("/api/auth/session/simulate-concurrent-login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: user?.email }),
      });
    } catch {
      // ignore
    } finally {
      setIsSimulating(false);
    }
  };

  // Tách biệt hoàn toàn cổng Admin Portal: ẩn thanh điều hướng chung khi đang ở trong /admin-portal/*
  if (pathname?.startsWith("/admin-portal")) {
    return null;
  }

  const portalHref =
    user?.role === "ADMIN"
      ? "/admin-portal/dashboard"
      : user?.role === "TEACHER"
      ? "/teacher/dashboard"
      : "/student/dashboard";

  const roleBadgeStyle =
    user?.role === "ADMIN"
      ? "bg-[#FF2A85]/20 text-[#FF2A85] border-[#FF2A85]/40"
      : user?.role === "TEACHER"
      ? "bg-[#8B5CF6]/20 text-purple-300 border-[#8B5CF6]/40"
      : "bg-[#00F5D4]/15 text-[#00F5D4] border-[#00F5D4]/40";

  return (
    <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-[#0A0F1D]/90 backdrop-blur-xl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
        {/* Brand Logo & Tag */}
        <div className="flex items-center gap-6">
          <Link href="/" className="flex items-center gap-2.5 group">
            <div className="w-10 h-10 rounded-2xl bg-[#00F5D4]/15 border border-[#00F5D4]/40 flex items-center justify-center text-[#00F5D4] group-hover:scale-105 transition shadow-lg shadow-[#00F5D4]/10">
              <Atom className="w-5 h-5 animate-spin-slow" />
            </div>
            <div>
              <div className="text-base font-black tracking-tight text-white flex items-center gap-1.5">
                ChemVerse <span className="text-[#00F5D4]">VN</span>
              </div>
              <div className="text-[10px] font-mono text-slate-400 hidden sm:block">
                MOLECULAR LAB • GDPT 2018
              </div>
            </div>
          </Link>

          {/* Quick Nav Tools & Student Features Links */}
          <nav className="hidden xl:flex items-center gap-1 font-mono text-xs">
            <Link
              href="/student/dashboard"
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-slate-300 hover:text-[#00F5D4] hover:bg-slate-900 border border-transparent hover:border-slate-800 transition"
            >
              <LayoutDashboard className="w-3.5 h-3.5 text-[#00F5D4]" />
              <span>Lộ Trình</span>
            </Link>
            <Link
              href="/student/reaction-chains"
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-slate-300 hover:text-[#00F5D4] hover:bg-slate-900 border border-transparent hover:border-slate-800 transition"
            >
              <GitFork className="w-3.5 h-3.5 text-[#38BDF8]" />
              <span>Chuỗi Phản Ứng</span>
            </Link>
            <Link
              href="/student/exams"
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-slate-300 hover:text-[#00F5D4] hover:bg-slate-900 border border-transparent hover:border-slate-800 transition"
            >
              <FileCheck2 className="w-3.5 h-3.5 text-[#F59E0B]" />
              <span>Thi Thử 2025</span>
            </Link>
            <Link
              href="/student/virtual-lab"
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-slate-300 hover:text-[#00F5D4] hover:bg-slate-900 border border-transparent hover:border-slate-800 transition"
            >
              <FlaskConical className="w-3.5 h-3.5 text-[#10B981]" />
              <span>Thí Nghiệm Ảo</span>
            </Link>
            <Link
              href="/student/ai-tutor"
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-slate-300 hover:text-[#00F5D4] hover:bg-slate-900 border border-transparent hover:border-slate-800 transition"
            >
              <Bot className="w-3.5 h-3.5 text-[#8B5CF6]" />
              <span>Gia Sư AI</span>
            </Link>
            <Link
              href="/tools/periodic-table"
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-slate-400 hover:text-slate-200 hover:bg-slate-900 border border-transparent hover:border-slate-800 transition"
            >
              <TableProperties className="w-3.5 h-3.5 text-slate-400" />
              <span>Bảng Tuần Hoàn</span>
            </Link>
          </nav>
        </div>

        {/* Right Actions & Portal Shortcuts */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Huy hiệu Single-Device Guard Active */}
          <div className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-[11px] font-mono text-emerald-400">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Single-Device Guard Active</span>
          </div>

          {/* Nút kiểm thử nhanh: Simulate Concurrent Login */}
          {!isLoading && user && (
            <button
              type="button"
              onClick={handleSimulateConcurrent}
              disabled={isSimulating}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-[#FF2A85]/15 hover:bg-[#FF2A85]/25 border border-[#FF2A85]/40 text-[11px] font-mono font-bold text-[#FF2A85] transition cursor-pointer disabled:opacity-50"
              title="Mô phỏng tức thì thiết bị thứ 2 đăng nhập để kiểm chứng ngắt phiên và cảnh báo đỏ"
            >
              <Zap className="w-3 h-3 text-[#FF2A85] animate-pulse" />
              <span>{isSimulating ? "Đang gửi..." : "Simulate Concurrent Login"}</span>
            </button>
          )}

          {/* Nút Cổng Riêng Admin với khiên bảo mật */}
          <Link
            href="/admin-portal/dashboard"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-rose-950/80 to-purple-950/80 hover:from-rose-900/90 hover:to-purple-900/90 border border-[#FF2A85]/50 text-xs font-mono font-bold text-[#FF2A85] shadow-md shadow-[#FF2A85]/15 transition"
            title="Truy cập Cổng Quản trị Hệ thống Độc lập (Admin Portal)"
          >
            <ShieldAlert className="w-3.5 h-3.5 text-[#FF2A85]" />
            <span className="hidden md:inline">Cổng Riêng Admin</span>
            <span className="md:hidden">Admin</span>
          </Link>

          {/* Hộp thư Gmail Giả lập */}
          <button
            type="button"
            onClick={() => triggerOpenSimulatedGmail(user?.email)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-slate-200 transition cursor-pointer"
            title="Mở Hộp thư Gmail Giả lập để xem mã OTP"
          >
            <Mail className="w-3.5 h-3.5 text-[#00F5D4]" />
            <span className="hidden xl:inline">Gmail Giả lập</span>
          </button>

          {!isLoading && user ? (
            <>
              <Link
                href={portalHref}
                className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-[#00F5D4]/40 text-xs font-bold text-white transition"
              >
                <LayoutDashboard className="w-3.5 h-3.5 text-[#00F5D4]" />
                <span className="max-w-[120px] truncate">{user.fullName}</span>
                <span className={`px-1.5 py-0.5 rounded text-[10px] font-mono border ${roleBadgeStyle}`}>
                  {user.role}
                </span>
              </Link>

              <button
                type="button"
                onClick={logout}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/40 text-xs font-bold text-rose-300 transition cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Đăng xuất</span>
              </button>
            </>
          ) : (
            !isLoading && (
              <>
                <Link
                  href="/auth/login"
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-slate-200 transition"
                >
                  <LogIn className="w-3.5 h-3.5 text-[#00F5D4]" />
                  <span>Đăng nhập</span>
                </Link>

                <Link
                  href="/auth/register"
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#00F5D4] hover:brightness-110 text-xs font-black text-slate-950 shadow-md shadow-[#00F5D4]/20 transition"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Đăng ký Gmail</span>
                </Link>
              </>
            )
          )}
        </div>
      </div>
    </header>
  );
}
