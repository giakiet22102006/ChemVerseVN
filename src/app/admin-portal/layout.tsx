"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  Atom,
  BookOpen,
  ChevronRight,
  Flame,
  LayoutDashboard,
  LogOut,
  Mail,
  Radio,
  RefreshCw,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import { useSessionGuard } from "@/components/security/SessionGuardProvider";
import { triggerOpenSimulatedGmail } from "@/lib/client-device";

interface AdminPortalLayoutProps {
  children: React.ReactNode;
}

export default function AdminPortalLayout({ children }: AdminPortalLayoutProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useSessionGuard();

  const [isSimulateModalOpen, setIsSimulateModalOpen] = useState(false);
  const [simulationLoading, setSimulationLoading] = useState(false);
  const [simulationResult, setSimulationResult] = useState<string | null>(null);

  const navItems = [
    {
      href: "/admin-portal/dashboard",
      label: "Tổng Quan Hệ Thống",
      subLabel: "Command Center & KPIs",
      icon: Activity,
      color: "#00F5D4",
    },
    {
      href: "/admin-portal/users",
      label: "Quản Trị Tài Khoản",
      subLabel: "Học sinh & Giáo viên",
      icon: Users,
      color: "#38BDF8",
    },
    {
      href: "/admin-portal/security-logs",
      label: "Trung Tâm An Ninh SOC",
      subLabel: "Đăng nhập Đa Thiết bị",
      icon: ShieldAlert,
      color: "#FF2A85",
    },
    {
      href: "/admin-portal/exams",
      label: "Ngân Hàng Đề & Học Liệu",
      subLabel: "Kiểm duyệt GDPT 2018",
      icon: BookOpen,
      color: "#8B5CF6",
    },
  ];

  const handleSimulateIntruderLogin = async () => {
    try {
      setSimulationLoading(true);
      setSimulationResult(null);

      const res = await fetch("/api/admin/security/simulate-concurrent-login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetUserId: user?.id,
          deviceName: "iPhone 16 Pro Max — Apple Safari 18.2",
          browser: "Mobile Safari 18.2",
          os: "iOS 18.2",
          ipAddress: "113.161.45.22 (TP. Hồ Chí Minh)",
        }),
      });

      const json = await res.json();
      if (json.ok) {
        setSimulationResult(json.message);
        // Tự động mở Hộp thư Gmail Giả lập sau 1.5s để xem email cảnh báo nếu chưa bị ngắt phiên
        setTimeout(() => {
          triggerOpenSimulatedGmail(user?.email);
        }, 1500);
      } else {
        setSimulationResult(json.error || "Mô phỏng thất bại");
      }
    } catch {
      setSimulationResult("Lỗi kết nối khi gửi lệnh mô phỏng.");
    } finally {
      setSimulationLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#070B14] text-slate-100 flex flex-col selection:bg-[#00F5D4] selection:text-slate-950 font-sans">
      {/* 1. TOP HEADER CỦA RIÊNG ADMIN (ISOLATED CONTROL ROOM HEADER) */}
      <header className="sticky top-0 z-50 h-16 border-b border-rose-500/30 bg-[#0A0F1D]/95 backdrop-blur-2xl shadow-xl shadow-rose-950/20">
        <div className="w-full px-4 sm:px-6 h-full flex items-center justify-between gap-4">
          {/* Logo & Brand Identity */}
          <div className="flex items-center gap-3">
            <Link
              href="/admin-portal/dashboard"
              className="flex items-center gap-2.5 group"
            >
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-rose-500/20 to-purple-500/20 border border-[#FF2A85]/50 flex items-center justify-center text-[#FF2A85] shadow-lg shadow-[#FF2A85]/20 group-hover:scale-105 transition-transform">
                <Shield className="w-5 h-5 animate-pulse text-[#FF2A85]" />
              </div>
              <div>
                <div className="text-sm font-black tracking-wider text-white flex items-center gap-1.5 uppercase font-mono">
                  ChemVerse <span className="text-[#00F5D4]">SOC</span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-[#FF2A85]/20 text-[#FF2A85] border border-[#FF2A85]/40 animate-pulse">
                    ADMIN
                  </span>
                </div>
                <div className="text-[10px] font-mono text-slate-400 hidden sm:block">
                  CHEMICAL SECURITY CONTROL ROOM • GDPT 2018
                </div>
              </div>
            </Link>

            {/* SOC Indicators */}
            <div className="hidden xl:flex items-center gap-2 pl-4 border-l border-slate-800 font-mono text-[11px]">
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                SINGLE-DEVICE LOCK: ACTIVE
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#00F5D4]/10 text-[#00F5D4] border border-[#00F5D4]/30">
                <Atom className="w-3.5 h-3.5" />
                REALTIME AUDIT
              </span>
            </div>
          </div>

          {/* Quick Header Tools & User Badge */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Nút Demo: Mô phỏng Đăng nhập Thiết bị Lạ */}
            <button
              type="button"
              onClick={() => setIsSimulateModalOpen(true)}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-gradient-to-r from-[#FF2A85]/20 to-rose-950/60 hover:from-[#FF2A85]/30 hover:to-rose-900/70 border border-[#FF2A85]/60 text-xs font-mono font-bold text-[#FF2A85] shadow-lg shadow-[#FF2A85]/20 transition-all cursor-pointer"
              title="Mô phỏng 1 thiết bị khác đăng nhập để kiểm tra cơ chế ngắt phiên và email cảnh báo"
            >
              <Smartphone className="w-3.5 h-3.5 animate-bounce" />
              <span className="hidden md:inline">Mô Phỏng Thiết Bị Lạ</span>
              <span className="md:hidden">Giả lập</span>
            </button>

            {/* Hộp thư Gmail Giả lập In-App */}
            <button
              type="button"
              onClick={() => triggerOpenSimulatedGmail(user?.email)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-slate-200 transition cursor-pointer"
              title="Mở Hộp thư Gmail Giả lập để xem mã OTP và cảnh báo bảo mật"
            >
              <Mail className="w-3.5 h-3.5 text-[#00F5D4]" />
              <span className="hidden lg:inline">Gmail Giả Lập</span>
            </button>

            {/* Admin User Profile */}
            <div className="flex items-center gap-2 pl-2 border-l border-slate-800">
              <div className="hidden sm:block text-right">
                <div className="text-xs font-bold text-white max-w-[140px] truncate">
                  {user?.fullName || "Quản trị viên"}
                </div>
                <div className="text-[10px] font-mono text-slate-400 max-w-[140px] truncate">
                  {user?.email}
                </div>
              </div>

              <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-[#FF2A85]/20 text-[#FF2A85] border border-[#FF2A85]/40">
                ADMIN
              </span>

              <button
                type="button"
                onClick={logout}
                className="p-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-300 transition cursor-pointer"
                title="Đăng xuất khỏi Cổng Quản trị"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* 2. BODY LAYOUT: SIDEBAR + MAIN CONTENT */}
      <div className="flex-1 flex overflow-hidden">
        {/* SIDEBAR CỔNG ADMIN RIÊNG BIỆT */}
        <aside className="w-64 lg:w-72 shrink-0 border-r border-slate-800/80 bg-[#090E1A]/90 backdrop-blur-xl flex flex-col justify-between hidden md:flex">
          <div className="p-4 space-y-6 overflow-y-auto">
            {/* Status Card in Sidebar */}
            <div className="p-3.5 rounded-2xl bg-gradient-to-br from-slate-950 to-slate-900 border border-slate-800 text-xs space-y-2">
              <div className="flex items-center justify-between text-slate-400 font-mono text-[10px]">
                <span className="flex items-center gap-1.5 text-[#00F5D4]">
                  <Radio className="w-3 h-3 text-[#00F5D4] animate-pulse" />
                  SOC RADAR ONLINE
                </span>
                <span className="text-emerald-400 font-bold">24/7 GUARD</span>
              </div>
              <div className="font-semibold text-slate-200">
                Chính sách Phiên Đơn Thiết Bị
              </div>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                Tự động chặn đăng nhập đồng thời &amp; phát mã OTP băm SHA-256 về Gmail.
              </p>
            </div>

            {/* Navigation Links */}
            <nav className="space-y-1.5">
              <div className="px-3 pb-2 text-[10px] font-mono font-bold text-slate-400 tracking-wider uppercase">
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
                    <div className="flex items-center gap-3">
                      <div
                        className="w-8 h-8 rounded-xl flex items-center justify-center transition-colors"
                        style={{
                          backgroundColor: isActive ? `${item.color}25` : "rgba(30, 41, 59, 0.5)",
                          color: item.color,
                        }}
                      >
                        <Icon className="w-4 h-4" />
                      </div>
                      <div>
                        <div
                          className={`text-xs font-bold leading-tight ${
                            isActive ? "text-white" : "text-slate-300"
                          }`}
                        >
                          {item.label}
                        </div>
                        <div className="text-[10px] text-slate-400">{item.subLabel}</div>
                      </div>
                    </div>
                    {isActive && (
                      <ChevronRight className="w-4 h-4 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
                    )}
                  </Link>
                );
              })}
            </nav>
          </div>

          {/* Sidebar Bottom Portal Shortcuts */}
          <div className="p-4 border-t border-slate-800/80 bg-slate-950/60 space-y-2">
            <Link
              href="/student/dashboard"
              className="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-900/60 hover:bg-slate-800 border border-slate-800 text-[11px] font-medium text-slate-300 hover:text-[#00F5D4] transition"
            >
              <span className="flex items-center gap-2">
                <Atom className="w-3.5 h-3.5 text-[#00F5D4]" />
                Xem Giao diện Học sinh
              </span>
              <ChevronRight className="w-3 h-3 text-slate-500" />
            </Link>

            <Link
              href="/teacher/dashboard"
              className="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-900/60 hover:bg-slate-800 border border-slate-800 text-[11px] font-medium text-slate-300 hover:text-[#8B5CF6] transition"
            >
              <span className="flex items-center gap-2">
                <Sparkles className="w-3.5 h-3.5 text-[#8B5CF6]" />
                Xem Giao diện Giáo viên
              </span>
              <ChevronRight className="w-3 h-3 text-slate-500" />
            </Link>
          </div>
        </aside>

        {/* NỘI DUNG CHÍNH (MAIN SCROLLABLE CONTENT) */}
        <main className="flex-1 overflow-y-auto">
          {/* Mobile Navigation Bar */}
          <div className="md:hidden flex items-center justify-around gap-1 p-2 bg-[#090E1A] border-b border-slate-800 overflow-x-auto">
            {navItems.map((item) => {
              const isActive = pathname === item.href || pathname?.startsWith(`${item.href}/`);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex flex-col items-center gap-1 p-2 rounded-xl text-[10px] font-bold ${
                    isActive
                      ? "bg-slate-800 text-[#00F5D4] border border-slate-700"
                      : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span className="truncate max-w-[70px]">{item.label.split(" ")[0]}</span>
                </Link>
              );
            })}
          </div>

          <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
            {children}
          </div>
        </main>
      </div>

      {/* 3. MODAL MÔ PHỎNG ĐĂNG NHẬP TỪ THIẾT BỊ LẠ (SIMULATE CONCURRENT LOGIN) */}
      {isSimulateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
          <div className="max-w-md w-full bg-[#0D1322] border-2 border-[#FF2A85] rounded-3xl p-6 shadow-2xl shadow-[#FF2A85]/30 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-[#FF2A85]/20 border border-[#FF2A85]/50 flex items-center justify-center text-[#FF2A85]">
                  <Smartphone className="w-5 h-5 animate-bounce" />
                </div>
                <div>
                  <h3 className="text-base font-black text-white">
                    Mô Phỏng Thiết Bị Thứ 2 Đăng Nhập
                  </h3>
                  <p className="text-[11px] font-mono text-[#FF2A85]">
                    PHENOLPHTHALEIN CONCURRENT SESSION TEST
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsSimulateModalOpen(false)}
                className="p-1.5 rounded-xl hover:bg-slate-800 text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              Hệ thống sẽ giả lập một thiết bị lạ (<strong>iPhone 16 Pro Max - Safari Mobile</strong> tại <strong>TP. Hồ Chí Minh</strong>) đăng nhập vào tài khoản của bạn:
            </p>

            <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 text-xs font-mono space-y-1.5 text-slate-400">
              <div>• <strong>Tài khoản mục tiêu:</strong> <span className="text-[#00F5D4]">{user?.email}</span></div>
              <div>• <strong>Thiết bị lạ giả lập:</strong> iPhone 16 Pro Max (iOS 18.2)</div>
              <div>• <strong>Trình duyệt:</strong> Apple Safari Mobile 18.2</div>
              <div>• <strong>Địa chỉ IP:</strong> 113.161.45.22</div>
              <div>• <strong>Kỳ vọng:</strong> Ngắt kết nối phiên hiện tại, kích hoạt Modal đỏ Phenolphthalein và gửi cảnh báo Gmail!</div>
            </div>

            {simulationResult && (
              <div className="p-3 rounded-xl bg-[#00F5D4]/15 border border-[#00F5D4]/40 text-xs text-[#00F5D4] font-semibold">
                ⚡ {simulationResult}
              </div>
            )}

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setIsSimulateModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-300 cursor-pointer"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                disabled={simulationLoading}
                onClick={handleSimulateIntruderLogin}
                className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-gradient-to-r from-[#FF2A85] to-rose-600 hover:brightness-110 text-xs font-black text-white shadow-lg shadow-[#FF2A85]/30 cursor-pointer disabled:opacity-50"
              >
                {simulationLoading ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    Đang mô phỏng...
                  </>
                ) : (
                  <>
                    <Flame className="w-3.5 h-3.5" />
                    Kích Hoạt Giả Lập Ngay
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
