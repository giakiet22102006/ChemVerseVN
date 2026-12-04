"use client";

import React from "react";
import {
  FileCheck2,
  FileSpreadsheet,
  Megaphone,
  Users,
  Video,
} from "lucide-react";
import type { ClassroomTab } from "../_types";

interface ClassroomTabsNavProps {
  activeTab: ClassroomTab;
  onSelectTab: (tab: ClassroomTab) => void;
  announcementsCount: number;
  assignmentsCount: number;
  membersCount: number;
  pendingMembersCount: number;
  activeProctorCount: number;
}

export function ClassroomTabsNav({
  activeTab,
  onSelectTab,
  announcementsCount,
  assignmentsCount,
  membersCount,
  pendingMembersCount,
  activeProctorCount,
}: ClassroomTabsNavProps) {
  return (
    <div className="flex items-center gap-2 overflow-x-auto sm:flex-wrap border-b border-slate-800/90 pb-3 scrollbar-none w-full max-w-full">
      <button
        type="button"
        onClick={() => onSelectTab("STREAM")}
        className={`shrink-0 whitespace-nowrap px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 transition cursor-pointer ${
          activeTab === "STREAM"
            ? "bg-[#00F5D4] text-slate-950 shadow-md shadow-[#00F5D4]/20"
            : "bg-slate-900 text-slate-300 hover:bg-slate-800 border border-slate-800"
        }`}
      >
        <Megaphone className="w-4 h-4 shrink-0" />
        <span>1. Bảng Tin &amp; Học Liệu ({announcementsCount})</span>
      </button>

      <button
        type="button"
        onClick={() => onSelectTab("ASSIGNMENTS")}
        className={`shrink-0 whitespace-nowrap px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 transition cursor-pointer ${
          activeTab === "ASSIGNMENTS"
            ? "bg-[#00F5D4] text-slate-950 shadow-md shadow-[#00F5D4]/20"
            : "bg-slate-900 text-slate-300 hover:bg-slate-800 border border-slate-800"
        }`}
      >
        <FileCheck2 className="w-4 h-4 shrink-0" />
        <span>2. Bài Tập &amp; Kiểm Tra ({assignmentsCount})</span>
      </button>

      <button
        type="button"
        onClick={() => onSelectTab("MEMBERS")}
        className={`shrink-0 whitespace-nowrap px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 transition cursor-pointer ${
          activeTab === "MEMBERS"
            ? "bg-[#00F5D4] text-slate-950 shadow-md shadow-[#00F5D4]/20"
            : "bg-slate-900 text-slate-300 hover:bg-slate-800 border border-slate-800"
        }`}
      >
        <Users className="w-4 h-4 shrink-0" />
        <span>3. Thành Viên Lớp ({membersCount})</span>
        {pendingMembersCount > 0 && (
          <span className="px-1.5 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[10px] font-black">
            {pendingMembersCount} chờ
          </span>
        )}
      </button>

      <button
        type="button"
        onClick={() => onSelectTab("GRADEBOOK")}
        className={`shrink-0 whitespace-nowrap px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 transition cursor-pointer ${
          activeTab === "GRADEBOOK"
            ? "bg-[#00F5D4] text-slate-950 shadow-md shadow-[#00F5D4]/20"
            : "bg-slate-900 text-slate-300 hover:bg-slate-800 border border-slate-800"
        }`}
      >
        <FileSpreadsheet className="w-4 h-4 shrink-0" />
        <span>4. Bảng Điểm &amp; Phân Tích Lỗ Hổng</span>
      </button>

      <button
        type="button"
        onClick={() => onSelectTab("PROCTOR")}
        className={`shrink-0 whitespace-nowrap px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 transition cursor-pointer ${
          activeTab === "PROCTOR"
            ? "bg-gradient-to-r from-rose-500 to-pink-600 text-white shadow-md shadow-rose-500/25"
            : "bg-slate-900 text-slate-300 hover:bg-slate-800 border border-slate-800"
        }`}
      >
        <Video className="w-4 h-4 shrink-0 text-rose-400" />
        <span>5. Giám Sát Thi Trực Tiếp &amp; Camera</span>
        {activeProctorCount > 0 && (
          <span className="px-2 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-black animate-pulse">
            {activeProctorCount} đang thi
          </span>
        )}
      </button>
    </div>
  );
}
