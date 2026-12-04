"use client";

import React from "react";
import Link from "next/link";
import {
  Award,
  FileCheck2,
  GraduationCap,
  KeyRound,
  LogOut,
  Mail,
  ShieldCheck,
} from "lucide-react";

interface ProfileHeaderBannerProps {
  fullName?: string | null;
  email?: string | null;
  userId?: string | null;
  grade: number;
  textbookSeries: string;
  classroomsCount: number;
  submissionsCount: number;
  avgScore: string;
  onLogout: () => void;
}

export function ProfileHeaderBanner({
  fullName,
  email,
  userId,
  grade,
  textbookSeries,
  classroomsCount,
  submissionsCount,
  avgScore,
  onLogout,
}: ProfileHeaderBannerProps) {
  return (
    <section className="relative overflow-hidden rounded-3xl lab-glass-card border border-[#00F5D4]/30 p-6 sm:p-8 bg-gradient-to-br from-slate-900/90 via-[#0A0F1D] to-slate-950">
      <div className="absolute -right-20 -top-20 w-80 h-80 bg-[#00F5D4]/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -left-20 -bottom-20 w-80 h-80 bg-purple-600/10 rounded-full blur-3xl pointer-events-none" />

      <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="flex items-center gap-4 sm:gap-5 min-w-0">
          <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-gradient-to-tr from-[#00F5D4] via-cyan-500 to-purple-600 p-0.5 shadow-xl shadow-[#00F5D4]/20 shrink-0">
            <div className="w-full h-full rounded-[14px] bg-slate-950 flex items-center justify-center text-2xl sm:text-3xl font-black text-[#00F5D4]">
              {fullName?.charAt(0)?.toUpperCase() || "H"}
            </div>
          </div>

          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight">
                {fullName || "Học Sinh ChemVerse"}
              </h1>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#00F5D4]/15 text-[#00F5D4] border border-[#00F5D4]/40 whitespace-nowrap shrink-0">
                <ShieldCheck className="w-3.5 h-3.5 text-[#00F5D4] shrink-0" />
                Tài khoản Học sinh
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400">
              {email ? (
                <>
                  <span className="flex items-center gap-1.5 text-slate-300 min-w-0">
                    <Mail className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                    <span className="truncate">{email}</span>
                  </span>
                  <span>•</span>
                </>
              ) : null}
              <span className="text-slate-300 font-mono text-[11px] whitespace-nowrap">
                ID: #{userId?.slice(-8) || "CHEM2025"}
              </span>
              <span>•</span>
              <span className="text-slate-400">
                Đang học: <strong className="text-white">Lớp {grade}</strong> ({textbookSeries})
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto shrink-0">
          <Link
            href="/auth/forgot-password"
            className="flex-1 md:flex-initial inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-800/80 hover:bg-slate-700 text-slate-200 border border-slate-700 transition"
          >
            <KeyRound className="w-3.5 h-3.5 text-amber-400" />
            <span>Đổi Mật Khẩu</span>
          </Link>
          <button
            type="button"
            onClick={onLogout}
            className="flex-1 md:flex-initial inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/30 transition cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Đăng Xuất</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 mt-6 pt-6 border-t border-slate-800/80">
        <div className="p-3.5 rounded-2xl bg-slate-950/70 border border-slate-800/80">
          <div className="text-[11px] font-medium text-slate-400 flex items-center gap-1.5">
            <GraduationCap className="w-3.5 h-3.5 text-pink-400" />
            Lớp trực tuyến
          </div>
          <div className="text-lg font-black text-white mt-1">{classroomsCount} lớp</div>
        </div>

        <div className="p-3.5 rounded-2xl bg-slate-950/70 border border-slate-800/80">
          <div className="text-[11px] font-medium text-slate-400 flex items-center gap-1.5">
            <FileCheck2 className="w-3.5 h-3.5 text-amber-400" />
            Bài thi hoàn thành
          </div>
          <div className="text-lg font-black text-white mt-1">{submissionsCount} bài</div>
        </div>

        <div className="p-3.5 rounded-2xl bg-slate-950/70 border border-slate-800/80">
          <div className="text-[11px] font-medium text-slate-400 flex items-center gap-1.5">
            <Award className="w-3.5 h-3.5 text-[#00F5D4]" />
            Điểm trung bình
          </div>
          <div className="text-lg font-black text-[#00F5D4] mt-1">{avgScore}</div>
        </div>

        <div className="p-3.5 rounded-2xl bg-slate-950/70 border border-slate-800/80">
          <div className="text-[11px] font-medium text-slate-400 flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            Khóa bảo mật phiên
          </div>
          <div className="text-xs font-bold text-emerald-400 mt-1 flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            1 Thiết bị duy nhất
          </div>
        </div>
      </div>
    </section>
  );
}
