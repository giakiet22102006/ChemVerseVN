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
    <section className="rounded-3xl bg-surface border border-line p-6 sm:p-8">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="flex items-center gap-4 sm:gap-5 min-w-0">
          {/* Ô avatar kiểu nguyên tố bảng tuần hoàn */}
          <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-accent-soft border-2 border-accent flex flex-col items-center justify-between p-1.5 shrink-0">
            <span className="text-[10px] font-semibold text-accent-ink self-start tabular-nums leading-none">
              K{grade}
            </span>
            <span className="font-display text-2xl sm:text-3xl font-bold text-accent-ink leading-none">
              {fullName?.charAt(0)?.toUpperCase() || "H"}
            </span>
            <span className="text-[10px] font-medium text-ink-muted leading-none">
              {textbookSeries}
            </span>
          </div>

          <div className="space-y-1.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display text-xl sm:text-2xl font-bold text-ink tracking-tight">
                {fullName || "Học sinh ChemVerse"}
              </h1>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-accent-soft text-accent-ink border border-accent/25 whitespace-nowrap shrink-0">
                <ShieldCheck className="w-3.5 h-3.5 text-accent shrink-0" />
                Tài khoản học sinh
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-secondary">
              {email ? (
                <>
                  <span className="flex items-center gap-1.5 text-ink min-w-0">
                    <Mail className="w-3.5 h-3.5 text-ink-muted shrink-0" />
                    <span className="truncate">{email}</span>
                  </span>
                  <span className="text-ink-muted">•</span>
                </>
              ) : null}
              <span className="text-ink-secondary font-code text-xs whitespace-nowrap">
                ID: #{userId?.slice(-8) || "CHEM2025"}
              </span>
              <span className="text-ink-muted">•</span>
              <span>
                Đang học: <strong className="text-ink font-semibold">Lớp {grade}</strong> (
                {textbookSeries})
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5 w-full md:w-auto shrink-0">
          <Link
            href="/auth/forgot-password"
            className="btn-secondary flex-1 md:flex-initial text-sm"
          >
            <KeyRound className="w-4 h-4 text-ink-secondary shrink-0" />
            <span>Đổi mật khẩu</span>
          </Link>
          <button
            type="button"
            onClick={onLogout}
            className="flex-1 md:flex-initial inline-flex items-center justify-center gap-1.5 min-h-11 px-4 py-2 rounded-xl text-sm font-semibold bg-phenol-soft hover:bg-phenol/15 text-phenol-ink border border-phenol/30 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span>Đăng xuất</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 mt-6 pt-6 border-t border-line">
        <div className="p-4 rounded-2xl bg-subtle border border-line">
          <div className="text-xs font-medium text-ink-secondary flex items-center gap-1.5">
            <GraduationCap className="w-4 h-4 text-accent shrink-0" />
            Lớp trực tuyến
          </div>
          <div className="font-display text-xl font-bold text-ink mt-1 tabular-nums">
            {classroomsCount} lớp
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-subtle border border-line">
          <div className="text-xs font-medium text-ink-secondary flex items-center gap-1.5">
            <FileCheck2 className="w-4 h-4 text-accent shrink-0" />
            Bài thi hoàn thành
          </div>
          <div className="font-display text-xl font-bold text-ink mt-1 tabular-nums">
            {submissionsCount} bài
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-subtle border border-line">
          <div className="text-xs font-medium text-ink-secondary flex items-center gap-1.5">
            <Award className="w-4 h-4 text-sodium shrink-0" />
            Điểm trung bình
          </div>
          <div className="font-display text-xl font-bold text-accent-ink mt-1 tabular-nums">
            {avgScore}
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-subtle border border-line">
          <div className="text-xs font-medium text-ink-secondary flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-success shrink-0" />
            Khóa bảo mật phiên
          </div>
          <div className="text-sm font-semibold text-success-ink mt-1.5">1 thiết bị duy nhất</div>
        </div>
      </div>
    </section>
  );
}
