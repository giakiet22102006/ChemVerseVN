"use client";

import React from "react";
import Link from "next/link";
import {
  Activity,
  Award,
  BookOpen,
  FileSpreadsheet,
  Flame,
  GraduationCap,
  Pencil,
  Plus,
  ShieldAlert,
  Sparkles,
  UploadCloud,
  Users,
} from "lucide-react";
import { ChemFormula } from "@/components/chem/ChemFormula";
import { AnalyticsData, TeacherOverviewResponse, TeacherTab } from "../_types";

interface DashboardHeaderProps {
  forbiddenPortal: string | null;
  data: TeacherOverviewResponse | null;
  analytics: AnalyticsData | null;
  activeTab: TeacherTab;
  onSelectTab: (tab: TeacherTab) => void;
  overviewError?: string | null;
}

const TEACHER_TABS: Array<{
  id: TeacherTab;
  label: string;
  badge?: string;
  Icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: "OVERVIEW", label: "Tổng quan & bài nộp", Icon: Activity },
  { id: "CLASSROOMS", label: "Lớp học trực tuyến", Icon: GraduationCap },
  { id: "HEATMAP", label: "Bản đồ nhiệt kiến thức", Icon: Flame },
  { id: "AI_GENERATOR", label: "Soạn đề AI", Icon: Sparkles },
  { id: "UPLOAD_EXAM", label: "Tải lên đề thi", badge: "Mới", Icon: UploadCloud },
];

export function DashboardHeader({
  forbiddenPortal,
  data,
  analytics,
  activeTab,
  onSelectTab,
  overviewError,
}: DashboardHeaderProps) {
  const studentCount = analytics?.overview.uniqueStudents || data?.stats.studentCount || 0;
  const totalSubmissions = analytics?.overview.totalSubmissions || 0;
  const averageScore = analytics?.overview.averageScore.toFixed(2) || "0.00";

  return (
    <>
      {forbiddenPortal && (
        <div className="flex items-center gap-3 p-4 rounded-2xl bg-phenol-soft border border-phenol/30 text-sm text-phenol-ink">
          <ShieldAlert className="w-5 h-5 text-phenol shrink-0" />
          <span>
            <strong className="font-semibold">Thông báo:</strong> Bạn không có quyền truy cập khu vực{" "}
            {forbiddenPortal}.
          </span>
        </div>
      )}

      {overviewError && (
        <div className="flex items-center gap-3 p-4 rounded-2xl bg-phenol-soft border border-phenol/30 text-sm text-phenol-ink">
          <ShieldAlert className="w-5 h-5 text-phenol shrink-0" />
          <span>{overviewError}</span>
        </div>
      )}

      {/* HEADER STUDIO SHELL */}
      <section className="surface-card rounded-3xl p-6 sm:p-8 space-y-6 min-w-0 max-w-full">
        <div className="flex flex-wrap items-start justify-between gap-4 min-w-0">
          <div className="space-y-2 min-w-0 max-w-full">
            <div className="inline-flex items-center gap-2 text-sm font-medium text-accent-ink">
              <GraduationCap className="w-4 h-4 text-accent shrink-0" />
              <span>Không gian giảng dạy ChemVerse VN</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-ink tracking-tight break-words">
              Phòng giảng dạy &amp; soạn đề — {data?.user.fullName || "Giáo viên"}
            </h1>
            <p className="text-sm text-ink-secondary break-words">
              Tài khoản:{" "}
              <strong className="font-semibold text-ink break-all">
                {data?.user.email}
              </strong>{" "}
              · Chuyên môn:{" "}
              <strong className="font-semibold text-accent-ink">
                Hóa học THPT (GDPT 2018)
              </strong>
            </p>
          </div>

          <div className="w-full sm:w-auto max-w-full min-w-0 overflow-x-auto px-4 py-3 rounded-2xl bg-subtle border border-line text-xs text-ink">
            <div className="text-ink-secondary font-medium mb-1">
              Phương trình &amp; danh pháp IUPAC 2018
            </div>
            <div className="overflow-x-auto max-w-full text-ink">
              <ChemFormula content="$\ce{CH3COOC6H5 + 2NaOH ->[t^\circ] CH3COONa + C6H5ONa + H2O}$" />
            </div>
          </div>
        </div>

        {/* QUICK NAVIGATION TO DEDICATED TEACHER STUDIO ROUTES */}
        <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-line">
          <Link
            href="/teacher/exams/create"
            className="btn-primary !min-h-10 !py-2 !px-4 !text-sm"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span>Tạo đề thi mới</span>
          </Link>
          <Link
            href="/teacher/questions"
            className="btn-secondary !min-h-10 !py-2 !px-4 !text-sm"
          >
            <Pencil className="w-4 h-4 shrink-0 text-ink-muted" />
            <span>Biên tập &amp; ngân hàng câu hỏi</span>
          </Link>
          <Link
            href="/teacher/lessons"
            className="btn-secondary !min-h-10 !py-2 !px-4 !text-sm"
          >
            <BookOpen className="w-4 h-4 shrink-0 text-ink-muted" />
            <span>Học liệu &amp; bài giảng GDPT 2018</span>
          </Link>
        </div>

        {/* TOP STATS ROW */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-4 rounded-2xl bg-subtle/70 border border-line flex items-center gap-4">
            <div className="w-11 h-11 rounded-xl bg-accent-soft border border-accent/20 flex items-center justify-center shrink-0">
              <Users className="w-5 h-5 text-accent" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-medium text-ink-secondary">
                Học sinh THPT trong lớp
              </div>
              <div className="font-display text-2xl font-bold text-ink tabular-nums">
                {studentCount}
              </div>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-subtle/70 border border-line flex items-center gap-4">
            <div className="w-11 h-11 rounded-xl bg-copper-soft border border-copper/20 flex items-center justify-center shrink-0">
              <FileSpreadsheet className="w-5 h-5 text-copper" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-medium text-ink-secondary">
                Số bài thi đã nộp
              </div>
              <div className="font-display text-2xl font-bold text-ink tabular-nums">
                {totalSubmissions}
              </div>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-subtle/70 border border-line flex items-center gap-4">
            <div className="w-11 h-11 rounded-xl bg-sodium-soft border border-sodium/20 flex items-center justify-center shrink-0">
              <Award className="w-5 h-5 text-sodium" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-medium text-ink-secondary">
                Điểm trung bình cả lớp
              </div>
              <div className="font-display text-2xl font-bold text-ink tabular-nums">
                {averageScore}{" "}
                <span className="text-sm font-sans font-medium text-ink-muted">/ 10</span>
              </div>
            </div>
          </div>
        </div>

        {/* CALM SEGMENTED TAB BAR — SINGLE COBALT ACTIVE INDICATOR */}
        <div className="pt-4 border-t border-line">
          <div
            role="tablist"
            aria-label="Khu vực quản lý giáo viên"
            className="inline-flex max-w-full items-center gap-1 p-1 rounded-2xl bg-subtle border border-line overflow-x-auto"
          >
            {TEACHER_TABS.map(({ id, label, badge, Icon }) => {
              const isActive = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => onSelectTab(id)}
                  className={`h-10 shrink-0 whitespace-nowrap inline-flex items-center gap-2 px-3.5 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
                    isActive
                      ? "bg-surface text-accent-ink border border-accent/25 shadow-sm"
                      : "text-ink-secondary hover:text-ink hover:bg-surface/60 border border-transparent"
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      isActive ? "text-accent" : "text-ink-muted"
                    }`}
                  />
                  <span>{label}</span>
                  {badge && (
                    <span className="px-1.5 py-0.5 rounded-md bg-accent-soft text-accent-ink text-[11px] font-semibold">
                      {badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </section>
    </>
  );
}
