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
      <div className="p-10 rounded-2xl bg-slate-900/60 border border-slate-800 text-center space-y-2.5">
        <RefreshCw className="w-7 h-7 text-[#00F5D4] animate-spin mx-auto" />
        <div className="text-sm font-bold text-white">Đang tải danh sách lớp học...</div>
        <p className="text-xs text-slate-400">
          Hệ thống đang đồng bộ dữ liệu lớp học của bạn.
        </p>
      </div>
    );
  }

  if (classrooms.length === 0 && !loadError) {
    return (
      <div className="p-10 rounded-2xl bg-slate-900/60 border border-slate-800 text-center space-y-3">
        <GraduationCap className="w-9 h-9 text-slate-500 mx-auto" />
        <div className="text-sm font-bold text-white">Bạn chưa tạo lớp học nào</div>
        <p className="text-xs text-slate-400 max-w-md mx-auto">
          Bấm nút &quot;Tạo Lớp Học Mới&quot; ở trên để khởi tạo lớp học và nhận mã lớp 6 ký tự cho học sinh.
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
            className={`p-5 rounded-2xl border transition cursor-pointer flex flex-col justify-between h-full gap-3 ${
              isSelected
                ? "bg-slate-900 border-[#00F5D4] shadow-lg shadow-[#00F5D4]/10"
                : "bg-slate-900/60 border-slate-800 hover:border-slate-700"
            }`}
          >
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <span className="inline-block px-2 py-0.5 rounded-md bg-purple-500/20 text-purple-300 border border-purple-500/30 text-[10px] font-bold mb-1 whitespace-nowrap">
                    Lớp {cls.grade} • {cls.textbookSeries}
                  </span>
                  <h3 className="text-sm font-black text-white line-clamp-1">{cls.name}</h3>
                </div>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onCopyCode(cls.classCode);
                  }}
                  className="px-2.5 py-1 rounded-lg bg-slate-950 border border-[#00F5D4]/40 text-[#00F5D4] font-mono text-xs font-black flex items-center gap-1.5 hover:bg-[#00F5D4]/10 shrink-0 whitespace-nowrap"
                  title="Sao chép mã lớp 6 ký tự"
                >
                  <span>{cls.classCode}</span>
                  {copiedCode === cls.classCode ? (
                    <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  ) : (
                    <Copy className="w-3.5 h-3.5 shrink-0" />
                  )}
                </button>
              </div>

              <p className="text-xs text-slate-400 line-clamp-2">{cls.description}</p>
            </div>

            <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-800/80 text-[11px] mt-auto">
              <div className="text-slate-300">
                <span className="text-slate-400 block">Học sinh:</span>
                <strong className="text-white">{cls.stats.approvedMembers}</strong> chính thức
                {cls.stats.pendingMembers > 0 && (
                  <span className="ml-1 px-1.5 py-0.5 whitespace-nowrap shrink-0 inline-block rounded bg-amber-500/20 text-amber-300 text-[10px] font-bold">
                    +{cls.stats.pendingMembers} chờ
                  </span>
                )}
              </div>
              <div className="text-slate-300">
                <span className="text-slate-400 block">Bài kiểm tra:</span>
                <strong className="text-[#00F5D4]">{cls.stats.assignmentCount}</strong> đề đã giao
              </div>
              <div className="text-slate-300">
                <span className="text-slate-400 block">Bảng tin:</span>
                <strong className="text-purple-300">{cls.stats.announcementCount}</strong> thông báo
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
