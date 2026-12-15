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
  const pendingCount = gradebook?.pendingMembersCount || 0;

  return (
    <section className="surface-card p-6 sm:p-8 space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-6">
        <div className="space-y-2.5 max-w-3xl">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-accent-soft text-accent-ink border border-accent/20 text-xs font-medium">
              <span>Mã lớp:</span>
              <span className="font-code font-semibold tabular-nums">
                {classroom.classCode}
              </span>
            </span>
            <span className="px-2.5 py-1 rounded-full bg-subtle text-ink-secondary text-xs font-medium tabular-nums">
              Khối {classroom.grade} · Bộ sách {classroom.textbookSeries}
            </span>
            {classroom.teacher?.fullName && (
              <span className="text-xs text-ink-muted">
                Phụ trách: {classroom.teacher.fullName}
              </span>
            )}
          </div>

          <h1 className="font-display text-2xl sm:text-3xl font-bold text-ink tracking-tight">
            {classroom.name}
          </h1>

          <p className="text-sm text-ink-secondary leading-relaxed">
            {classroom.description ||
              "Lớp học trực tuyến ôn tập Hóa học THPT chương trình GDPT 2018."}
          </p>
        </div>

        {/* Actions: Copy Code, Export CSV & AI Advisor */}
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onCopyCode}
            className="btn-secondary text-sm"
            title="Sao chép mã lớp 6 ký tự để gửi cho học sinh"
          >
            {copiedCode ? (
              <Check className="w-4 h-4 text-success shrink-0" />
            ) : (
              <Copy className="w-4 h-4 text-ink-muted shrink-0" />
            )}
            <span>
              {copiedCode ? (
                "Đã sao chép mã"
              ) : (
                <>
                  Sao chép mã{" "}
                  <span className="font-code font-semibold">
                    {classroom.classCode}
                  </span>
                </>
              )}
            </span>
          </button>

          <button
            type="button"
            onClick={onDownloadCsv}
            className="btn-secondary text-sm"
          >
            <Download className="w-4 h-4 text-ink-muted shrink-0" />
            <span>Xuất bảng điểm CSV</span>
          </button>

          <button
            type="button"
            onClick={onOpenAiAdvisor}
            className="btn-primary text-sm"
          >
            <Sparkles className="w-4 h-4 shrink-0" />
            <span>AI cố vấn lớp học</span>
          </button>
        </div>
      </div>

      {/* Quick Classroom KPI Metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-6 border-t border-line">
        <div className="p-4 rounded-xl bg-subtle">
          <span className="text-xs text-ink-secondary block">
            Sĩ số chính thức
          </span>
          <strong className="font-display text-xl font-bold text-ink tabular-nums mt-1 block">
            {gradebook?.approvedMembersCount || 0} học sinh
          </strong>
        </div>

        <div className="p-4 rounded-xl bg-subtle">
          <span className="text-xs text-ink-secondary block">
            Chờ phê duyệt
          </span>
          <strong
            className={`font-display text-xl font-bold tabular-nums mt-1 block ${
              pendingCount > 0 ? "text-warning-ink" : "text-ink"
            }`}
          >
            {pendingCount} yêu cầu
          </strong>
        </div>

        <div className="p-4 rounded-xl bg-subtle">
          <span className="text-xs text-ink-secondary block">
            Điểm trung bình lớp
          </span>
          <strong className="font-display text-xl font-bold text-accent-ink tabular-nums mt-1 block">
            {gradebook?.classAverageScore?.toFixed(2) || "0.00"} / 10
          </strong>
        </div>

        <div className="p-4 rounded-xl bg-subtle">
          <span className="text-xs text-ink-secondary block">
            Tỷ lệ nộp bài tập
          </span>
          <strong className="font-display text-xl font-bold text-copper-ink tabular-nums mt-1 block">
            {gradebook?.overallCompletionRate || 0}%
          </strong>
        </div>
      </div>
    </section>
  );
}
