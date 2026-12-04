"use client";

import React from "react";
import { Check, Copy, Download, Sparkles } from "lucide-react";
import type { ClassroomInfo, GradebookData } from "../_types";

interface ClassroomHeroBannerProps {
  classroom: ClassroomInfo;
  gradebook?: GradebookData;
  copiedCode: boolean;
  onCopyCode: () => void;
  onDownloadCsv: () => void;
  onOpenAiAdvisor: () => void;
}

export function ClassroomHeroBanner({
  classroom,
  gradebook,
  copiedCode,
  onCopyCode,
  onDownloadCsv,
  onOpenAiAdvisor,
}: ClassroomHeroBannerProps) {
  return (
    <section className="lab-glass-card rounded-3xl p-6 sm:p-8 border border-[#00F5D4]/35 space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-6">
        <div className="space-y-2 max-w-3xl">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="px-3 py-1 rounded-full bg-[#00F5D4]/15 text-[#00F5D4] border border-[#00F5D4]/40 text-xs font-mono font-bold flex items-center gap-1.5">
              MÃ LỚP: {classroom.classCode}
            </span>
            <span className="text-xs text-purple-300 font-semibold">
              Khối {classroom.grade} • Bộ sách {classroom.textbookSeries}
            </span>
            <span className="text-xs text-slate-400">
              Phụ trách: {classroom.teacher?.fullName}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-white">{classroom.name}</h1>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            {classroom.description ||
              "Lớp học trực tuyến ôn tập Hóa học THPT chương trình GDPT 2018."}
          </p>
        </div>

        {/* Actions: Copy Code, Export CSV & AI Advisor */}
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onCopyCode}
            className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-[#00F5D4]/50 text-[#00F5D4] text-xs font-bold flex items-center gap-2 shadow-md cursor-pointer transition"
            title="Sao chép mã lớp 6 ký tự để gửi cho học sinh"
          >
            {copiedCode ? (
              <Check className="w-4 h-4 text-emerald-400" />
            ) : (
              <Copy className="w-4 h-4" />
            )}
            <span>
              {copiedCode ? "Đã sao chép mã!" : `Sao chép mã lớp: ${classroom.classCode}`}
            </span>
          </button>

          <button
            type="button"
            onClick={onDownloadCsv}
            className="px-4 py-2.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-300 text-xs font-bold flex items-center gap-2 cursor-pointer transition"
          >
            <Download className="w-4 h-4" />
            <span>Xuất Bảng Điểm CSV</span>
          </button>

          <button
            type="button"
            onClick={onOpenAiAdvisor}
            className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#00F5D4]/20 to-purple-500/20 hover:from-[#00F5D4]/30 hover:to-purple-500/30 border border-[#00F5D4]/50 text-[#00F5D4] text-xs font-bold flex items-center gap-2 cursor-pointer transition"
          >
            <Sparkles className="w-4 h-4" />
            <span>AI Cố Vấn Lớp Học</span>
          </button>
        </div>
      </div>

      {/* Quick Classroom KPI Metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t border-slate-800/80">
        <div className="p-3.5 rounded-2xl bg-slate-950/70 border border-slate-800">
          <span className="text-[11px] text-slate-400 block">Sĩ số chính thức</span>
          <strong className="text-xl font-black text-white">
            {gradebook?.approvedMembersCount || 0} học sinh
          </strong>
        </div>

        <div className="p-3.5 rounded-2xl bg-slate-950/70 border border-slate-800">
          <span className="text-[11px] text-slate-400 block">Chờ phê duyệt</span>
          <strong className="text-xl font-black text-amber-400">
            {gradebook?.pendingMembersCount || 0} yêu cầu
          </strong>
        </div>

        <div className="p-3.5 rounded-2xl bg-slate-950/70 border border-slate-800">
          <span className="text-[11px] text-slate-400 block">Điểm trung bình lớp</span>
          <strong className="text-xl font-black text-[#00F5D4]">
            {gradebook?.classAverageScore?.toFixed(2) || "0.00"} / 10
          </strong>
        </div>

        <div className="p-3.5 rounded-2xl bg-slate-950/70 border border-slate-800">
          <span className="text-[11px] text-slate-400 block">Tỷ lệ nộp bài tập</span>
          <strong className="text-xl font-black text-purple-300">
            {gradebook?.overallCompletionRate || 0}%
          </strong>
        </div>
      </div>
    </section>
  );
}
