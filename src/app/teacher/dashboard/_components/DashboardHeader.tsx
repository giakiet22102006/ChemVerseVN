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

export function DashboardHeader({
  forbiddenPortal,
  data,
  analytics,
  activeTab,
  onSelectTab,
  overviewError,
}: DashboardHeaderProps) {
  return (
    <>
      {forbiddenPortal && (
        <div className="flex items-center gap-3 p-4 rounded-2xl bg-rose-500/15 border border-[#FF2A85]/50 text-xs text-rose-200">
          <ShieldAlert className="w-5 h-5 text-[#FF2A85] shrink-0" />
          <span>
            <strong>Thông báo:</strong> Bạn không có quyền truy cập khu vực{" "}
            {forbiddenPortal}.
          </span>
        </div>
      )}

      {overviewError && (
        <div className="flex items-center gap-3 p-4 rounded-2xl bg-rose-500/15 border border-rose-500/40 text-xs text-rose-200">
          <ShieldAlert className="w-5 h-5 text-rose-400 shrink-0" />
          <span>{overviewError}</span>
        </div>
      )}

      {/* HEADER BANNER */}
      <section className="lab-glass-card rounded-3xl p-6 sm:p-8 border border-[#8B5CF6]/40 space-y-6 min-w-0 max-w-full">
        <div className="flex flex-wrap items-start justify-between gap-4 min-w-0">
          <div className="space-y-2 min-w-0 max-w-full">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-[10px] sm:text-xs font-bold bg-[#8B5CF6]/20 text-purple-300 border border-[#8B5CF6]/40 max-w-full">
              <Sparkles className="w-3.5 h-3.5 text-[#00F5D4] shrink-0" />
              <span className="truncate">KHÔNG GIAN GIẢNG DẠY • CHEMVERSE VN</span>
            </span>
            <h1 className="text-2xl sm:text-3xl font-black text-white break-words">
              Phòng Nghiên Cứu Giảng Dạy &amp; AI Soạn Đề — {data?.user.fullName}
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 break-words">
              Tài khoản giáo viên:{" "}
              <strong className="text-purple-300 break-all">
                {data?.user.email}
              </strong>{" "}
              • Chuyên môn:{" "}
              <strong className="text-[#00F5D4]">Hóa học THPT (GDPT 2018)</strong>
            </p>
          </div>

          <div className="w-full sm:w-auto max-w-full min-w-0 overflow-x-auto px-4 py-3 rounded-2xl bg-slate-950/90 border border-slate-800 text-xs font-mono">
            <div className="text-[#00F5D4] font-bold mb-1">
              Phương trình &amp; Danh pháp IUPAC 2018:
            </div>
            <div className="overflow-x-auto max-w-full">
              <ChemFormula content="$\ce{CH3COOC6H5 + 2NaOH ->[t^\circ] CH3COONa + C6H5ONa + H2O}$" />
            </div>
          </div>
        </div>

        {/* QUICK NAVIGATION TO DEDICATED TEACHER STUDIO ROUTES */}
        <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-slate-800/80">
          <Link
            href="/teacher/exams/create"
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#00F5D4]/15 hover:bg-[#00F5D4]/25 border border-[#00F5D4]/40 text-[#00F5D4] text-xs font-bold transition"
          >
            <Plus className="w-3.5 h-3.5 shrink-0" />
            <span>Studio Tạo Đề Thi</span>
          </Link>
          <Link
            href="/teacher/questions"
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#8B5CF6]/15 hover:bg-[#8B5CF6]/25 border border-[#8B5CF6]/40 text-purple-300 text-xs font-bold transition"
          >
            <Pencil className="w-3.5 h-3.5 shrink-0" />
            <span>Biên Tập &amp; Ngân Hàng Câu Hỏi</span>
          </Link>
          <Link
            href="/teacher/lessons"
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-300 text-xs font-bold transition"
          >
            <BookOpen className="w-3.5 h-3.5 shrink-0" />
            <span>Học Liệu &amp; Bài Giảng GDPT 2018</span>
          </Link>
        </div>

        {/* TOP STATS CARDS */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-4 rounded-2xl bg-slate-900/80 border border-[#00F5D4]/30 flex items-center gap-4">
            <Users className="w-8 h-8 text-[#00F5D4]" />
            <div>
              <div className="text-xs text-slate-400">Học sinh THPT trong lớp</div>
              <div className="text-2xl font-black text-white">
                {analytics?.overview.uniqueStudents || data?.stats.studentCount || 0}
              </div>
            </div>
          </div>
          <div className="p-4 rounded-2xl bg-slate-900/80 border border-[#8B5CF6]/30 flex items-center gap-4">
            <FileSpreadsheet className="w-8 h-8 text-purple-400" />
            <div>
              <div className="text-xs text-slate-400">Số bài thi đã nộp</div>
              <div className="text-2xl font-black text-white">
                {analytics?.overview.totalSubmissions || 0}
              </div>
            </div>
          </div>
          <div className="p-4 rounded-2xl bg-slate-900/80 border border-[#F59E0B]/30 flex items-center gap-4">
            <Award className="w-8 h-8 text-[#F59E0B]" />
            <div>
              <div className="text-xs text-slate-400">Điểm trung bình cả lớp</div>
              <div className="text-2xl font-black text-white">
                {analytics?.overview.averageScore.toFixed(2) || "0.00"}{" "}
                <span className="text-xs text-slate-400">/ 10</span>
              </div>
            </div>
          </div>
        </div>

        {/* TABS SWITCHER */}
        <div className="flex items-center gap-1.5 pt-2 border-t border-slate-800/80 overflow-x-auto 2xl:flex-wrap scrollbar-none">
          <button
            onClick={() => onSelectTab("OVERVIEW")}
            className={`h-9 shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 px-3 rounded-xl text-xs font-bold border transition cursor-pointer ${
              activeTab === "OVERVIEW"
                ? "bg-purple-600 text-white border-purple-500 shadow-lg shadow-purple-600/25"
                : "bg-slate-900 text-slate-300 hover:bg-slate-800 border-slate-700"
            }`}
          >
            <Activity className="w-4 h-4 shrink-0 text-[#00F5D4]" />
            <span>Bảng Điều Khiển &amp; Bài Nộp</span>
          </button>

          <button
            onClick={() => onSelectTab("CLASSROOMS")}
            className={`h-9 shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 px-3 rounded-xl text-xs font-bold border transition cursor-pointer ${
              activeTab === "CLASSROOMS"
                ? "bg-gradient-to-r from-[#00F5D4] to-cyan-400 text-slate-950 border-[#00F5D4] shadow-lg shadow-[#00F5D4]/25"
                : "bg-slate-900 text-slate-300 hover:bg-slate-800 border-slate-700"
            }`}
          >
            <GraduationCap
              className={`w-4 h-4 shrink-0 ${
                activeTab === "CLASSROOMS" ? "text-slate-950" : "text-purple-400"
              }`}
            />
            <span>Quản Lý Lớp Học Trực Tuyến</span>
          </button>

          <button
            onClick={() => onSelectTab("AI_GENERATOR")}
            className={`h-9 shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 px-3 rounded-xl text-xs font-bold border transition cursor-pointer ${
              activeTab === "AI_GENERATOR"
                ? "bg-[#00F5D4] text-slate-950 border-[#00F5D4] shadow-lg shadow-[#00F5D4]/25"
                : "bg-slate-900 text-slate-300 hover:bg-slate-800 border-slate-700"
            }`}
          >
            <Sparkles
              className={`w-4 h-4 shrink-0 ${
                activeTab === "AI_GENERATOR" ? "text-slate-950" : "text-amber-400"
              }`}
            />
            <span>Soạn Đề &amp; Tạo Đề AI</span>
          </button>

          <button
            onClick={() => onSelectTab("UPLOAD_EXAM")}
            className={`h-9 shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 px-3 rounded-xl text-xs font-bold border transition cursor-pointer ${
              activeTab === "UPLOAD_EXAM"
                ? "bg-gradient-to-r from-emerald-500 to-teal-500 text-white border-emerald-400 shadow-lg shadow-emerald-500/25"
                : "bg-slate-900 text-slate-300 hover:bg-slate-800 border-slate-700"
            }`}
          >
            <UploadCloud className="w-4 h-4 shrink-0 text-emerald-300" />
            <span>Tải Lên File Đề Thi (Word/PDF)</span>
            <span className="px-1.5 py-0.5 rounded-md bg-amber-400 text-slate-950 text-[10px] font-black uppercase shrink-0">
              Mới
            </span>
          </button>

          <button
            onClick={() => onSelectTab("HEATMAP")}
            className={`h-9 shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 px-3 rounded-xl text-xs font-bold border transition cursor-pointer ${
              activeTab === "HEATMAP"
                ? "bg-[#FF2A85] text-white border-[#FF2A85] shadow-lg shadow-[#FF2A85]/25"
                : "bg-slate-900 text-slate-300 hover:bg-slate-800 border-slate-700"
            }`}
          >
            <Flame className="w-4 h-4 shrink-0 text-amber-300" />
            <span>Bản Đồ Nhiệt Lỗ Hổng Kiến Thức</span>
          </button>
        </div>
      </section>
    </>
  );
}
