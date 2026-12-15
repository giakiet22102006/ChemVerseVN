"use client";

import React from "react";
import { Check, Copy, GraduationCap, RefreshCw } from "lucide-react";
import { ClassroomSummary } from "./types";

interface ClassroomListGridProps {
  classrooms: ClassroomSummary[];
  loadingList: boolean;
  loadError: string | null;
  selectedClassroomId: string | null;
  copiedCode: string | null;
  onSelectClassroom: (classroomId: string) => void;
  onCopyCode: (code: string) => void;
}

export function ClassroomListGrid({
  classrooms,
  loadingList,
  loadError,
  selectedClassroomId,
  copiedCode,
  onSelectClassroom,
  onCopyCode,
}: ClassroomListGridProps) {
  if (loadingList && classrooms.length === 0) {
    return (
      <div className="surface-card p-10 text-center space-y-2.5">
        <RefreshCw className="w-7 h-7 text-accent animate-spin mx-auto" />
        <div className="text-sm font-semibold text-ink">Đang tải danh sách lớp học...</div>
        <p className="text-xs text-ink-secondary">
          Hệ thống đang đồng bộ dữ liệu lớp học của bạn.
        </p>
      </div>
    );
  }

  if (classrooms.length === 0 && !loadError) {
    return (
      <div className="surface-card p-10 text-center space-y-3">
        <GraduationCap className="w-9 h-9 text-ink-muted mx-auto" />
        <div className="text-sm font-semibold text-ink">Bạn chưa tạo lớp học nào</div>
        <p className="text-xs text-ink-secondary max-w-md mx-auto">
          Bấm nút &quot;Tạo lớp học mới&quot; ở trên để khởi tạo lớp học và nhận mã lớp 6 ký tự cho học sinh.
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {classrooms.map((cls) => {
        const isSelected = cls.id === selectedClassroomId;
        return (
          <div
            key={cls.id}
            onClick={() => onSelectClassroom(cls.id)}
            className={`p-5 rounded-2xl border transition-colors cursor-pointer flex flex-col justify-between h-full gap-3 ${
              isSelected
                ? "bg-accent-soft/50 border-accent shadow-sm"
                : "bg-surface border-line hover:border-line-strong"
            }`}
          >
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <span className="inline-block px-2 py-0.5 rounded-md bg-subtle text-ink-secondary border border-line text-xs font-medium mb-1 whitespace-nowrap tabular-nums">
                    Lớp {cls.grade} · {cls.textbookSeries}
                  </span>
                  <h3 className="text-base font-bold text-ink line-clamp-1">{cls.name}</h3>
                </div>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onCopyCode(cls.classCode);
                  }}
                  className="px-2.5 py-1 rounded-lg bg-accent-soft border border-accent/25 text-accent-ink font-code text-xs font-semibold flex items-center gap-1.5 hover:bg-accent/15 transition-colors shrink-0 whitespace-nowrap cursor-pointer"
                  title="Sao chép mã lớp 6 ký tự"
                >
                  <span>{cls.classCode}</span>
                  {copiedCode === cls.classCode ? (
                    <Check className="w-3.5 h-3.5 text-success shrink-0" />
                  ) : (
                    <Copy className="w-3.5 h-3.5 shrink-0" />
                  )}
                </button>
              </div>

              <p className="text-xs text-ink-secondary line-clamp-2">{cls.description}</p>
            </div>

            <div className="grid grid-cols-3 gap-2 pt-3 border-t border-line text-xs mt-auto tabular-nums">
              <div className="text-ink-secondary">
                <span className="text-ink-muted block">Học sinh</span>
                <strong className="font-semibold text-ink">{cls.stats.approvedMembers}</strong>{" "}
                chính thức
                {cls.stats.pendingMembers > 0 && (
                  <span className="ml-1 px-1.5 py-0.5 whitespace-nowrap shrink-0 inline-block rounded bg-warning-soft text-warning-ink border border-warning/25 text-[11px] font-semibold">
                    +{cls.stats.pendingMembers} chờ
                  </span>
                )}
              </div>
              <div className="text-ink-secondary">
                <span className="text-ink-muted block">Bài kiểm tra</span>
                <strong className="font-semibold text-accent-ink">{cls.stats.assignmentCount}</strong>{" "}
                đề đã giao
              </div>
              <div className="text-ink-secondary">
                <span className="text-ink-muted block">Bảng tin</span>
                <strong className="font-semibold text-ink">{cls.stats.announcementCount}</strong>{" "}
                thông báo
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
