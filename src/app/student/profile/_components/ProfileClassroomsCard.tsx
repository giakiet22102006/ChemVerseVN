"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, KeyRound, School } from "lucide-react";

export interface ProfileClassroomInfo {
  id: string;
  classCode?: string;
  code?: string;
  name: string;
  grade: number;
  textbookSeries: string;
  teacher?: { fullName: string };
  _count?: { assignments: number; members: number };
  status?: string;
  joinedAt?: string;
}

export const TEXTBOOK_OPTIONS = [
  {
    code: "KNTT",
    name: "Kết nối tri thức",
    desc: "Chương trình GDPT 2018 NXB Giáo Dục",
    badgeColor: "border-accent/30 text-accent-ink bg-accent-soft",
  },
  {
    code: "CTST",
    name: "Chân trời sáng tạo",
    desc: "Chương trình GDPT 2018 NXB Giáo Dục",
    badgeColor: "border-copper/30 text-copper-ink bg-copper-soft",
  },
  {
    code: "CD",
    name: "Cánh diều",
    desc: "Chương trình GDPT 2018 NXB ĐH Sư Phạm",
    badgeColor: "border-sodium/30 text-sodium-ink bg-sodium-soft",
  },
];

export const GRADE_OPTIONS = [
  {
    grade: 10,
    label: "Lớp 10",
    desc: "Nguyên tử, Liên kết hóa học, Năng lượng hóa học & Tốc độ phản ứng",
  },
  {
    grade: 11,
    label: "Lớp 11",
    desc: "Cân bằng hóa học, Nitrogen - Sulfur, Hóa học hữu cơ & Hydrocarbon",
  },
  {
    grade: 12,
    label: "Lớp 12 (Trọng tâm)",
    desc: "Ester - Lipid, Carbohydrate, Hợp chất chứa Nitơ, Polyme & Kim loại",
  },
];

interface ProfileClassroomsCardProps {
  classrooms?: ProfileClassroomInfo[];
}

export function ProfileClassroomsCard({ classrooms }: ProfileClassroomsCardProps) {
  const classroomsCount = classrooms?.length || 0;

  return (
    <div className="rounded-3xl bg-surface border border-line p-6 sm:p-7 space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h3 className="font-display text-base font-bold text-ink flex items-center gap-2">
          <School className="w-4 h-4 text-accent shrink-0" />
          Lớp học trực tuyến đang tham gia{" "}
          <span className="tabular-nums">({classroomsCount})</span>
        </h3>
        <Link
          href="/student/classrooms"
          className="text-sm font-semibold text-accent hover:text-accent-hover hover:underline flex items-center gap-1"
        >
          <span>Vào lớp học</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {classroomsCount === 0 ? (
        <div className="p-6 rounded-2xl bg-subtle border border-line text-center text-sm text-ink-secondary">
          <p>Bạn chưa tham gia lớp học trực tuyến nào.</p>
          <Link href="/student/classrooms" className="btn-secondary mt-3 text-sm">
            <KeyRound className="w-4 h-4 text-accent shrink-0" />
            Nhập mã tham gia lớp học
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {classrooms?.map((cls) => (
            <Link
              key={cls.id}
              href="/student/classrooms"
              className="p-4 rounded-2xl bg-subtle border border-line hover:border-accent/40 hover:bg-accent-soft/30 transition-colors group"
            >
              <div className="flex items-start justify-between gap-2">
                <span className="font-semibold text-sm text-ink group-hover:text-accent-ink transition-colors">
                  {cls.name}
                </span>
                <span className="text-xs font-code font-semibold px-2 py-0.5 rounded-lg bg-accent-soft text-accent-ink border border-accent/25 shrink-0">
                  {cls.classCode || cls.code}
                </span>
              </div>
              <div className="text-xs text-ink-secondary mt-2 space-y-0.5">
                <div>
                  GV phụ trách:{" "}
                  <span className="text-ink font-medium">{cls.teacher?.fullName || "Thầy/Cô"}</span>
                </div>
                <div>
                  Khối {cls.grade} • Sách {cls.textbookSeries}
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
