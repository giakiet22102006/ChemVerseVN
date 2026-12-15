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
  const tabs: {
    id: ClassroomTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    count?: number;
    badge?: { text: string; tone: "warning" | "phenol" };
  }[] = [
    {
      id: "STREAM",
      label: "Bảng tin & học liệu",
      icon: Megaphone,
      count: announcementsCount,
    },
    {
      id: "ASSIGNMENTS",
      label: "Bài tập & kiểm tra",
      icon: FileCheck2,
      count: assignmentsCount,
    },
    {
      id: "MEMBERS",
      label: "Thành viên lớp",
      icon: Users,
      count: membersCount,
      badge:
        pendingMembersCount > 0
          ? { text: `${pendingMembersCount} chờ`, tone: "warning" }
          : undefined,
    },
    {
      id: "GRADEBOOK",
      label: "Bảng điểm & lỗ hổng",
      icon: FileSpreadsheet,
    },
    {
      id: "PROCTOR",
      label: "Giám sát thi trực tiếp",
      icon: Video,
      badge:
        activeProctorCount > 0
          ? { text: `${activeProctorCount} đang thi`, tone: "phenol" }
          : undefined,
    },
  ];

  return (
    <div
      role="tablist"
      aria-label="Khu vực quản lý lớp học"
      className="flex items-center gap-1 overflow-x-auto border-b border-line w-full max-w-full"
    >
      {tabs.map((tab) => {
        const Icon = tab.icon;
        const isActive = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onSelectTab(tab.id)}
            className={`shrink-0 whitespace-nowrap px-4 py-3 text-sm flex items-center gap-2 border-b-2 -mb-px transition-colors cursor-pointer ${
              isActive
                ? "border-accent text-accent-ink font-semibold bg-accent-soft/50 rounded-t-xl"
                : "border-transparent text-ink-secondary hover:text-ink hover:bg-subtle/70 font-medium rounded-t-xl"
            }`}
          >
            <Icon
              className={`w-4 h-4 shrink-0 ${
                isActive ? "text-accent" : "text-ink-muted"
              }`}
            />
            <span>{tab.label}</span>
            {typeof tab.count === "number" && (
              <span
                className={`px-2 py-0.5 rounded-full text-xs tabular-nums ${
                  isActive
                    ? "bg-accent-soft text-accent-ink font-semibold"
                    : "bg-subtle text-ink-muted font-medium"
                }`}
              >
                {tab.count}
              </span>
            )}
            {tab.badge && (
              <span
                className={`px-2 py-0.5 rounded-full text-xs font-semibold tabular-nums border ${
                  tab.badge.tone === "phenol"
                    ? "bg-phenol-soft text-phenol-ink border-phenol/30"
                    : "bg-warning-soft text-warning-ink border-warning/30"
                }`}
              >
                {tab.badge.text}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
