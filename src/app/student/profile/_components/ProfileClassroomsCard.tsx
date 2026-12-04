"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, School, Sparkles } from "lucide-react";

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
    badgeColor: "border-[#00F5D4]/40 text-[#00F5D4] bg-[#00F5D4]/10",
  },
  {
    code: "CTST",
    name: "Chân trời sáng tạo",
    desc: "Chương trình GDPT 2018 NXB Giáo Dục",
    badgeColor: "border-sky-500/40 text-sky-400 bg-sky-500/10",
  },
  {
    code: "CD",
    name: "Cánh diều",
    desc: "Chương trình GDPT 2018 NXB ĐH Sư Phạm",
    badgeColor: "border-purple-500/40 text-purple-400 bg-purple-500/10",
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
    <div className="rounded-3xl lab-glass-card border border-slate-800 p-6 sm:p-7 space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-base font-bold text-white flex items-center gap-2">
          <School className="w-4 h-4 text-pink-400" />
          Lớp Học Trực Tuyến Đang Tham Gia ({classroomsCount})
        </h3>
        <Link
          href="/student/classrooms"
          className="text-xs font-semibold text-[#00F5D4] hover:underline flex items-center gap-1"
        >
          <span>Vào lớp học</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {classroomsCount === 0 ? (
        <div className="p-6 rounded-2xl bg-slate-950/60 border border-slate-800/60 text-center text-xs text-slate-400">
          <p>Bạn chưa tham gia lớp học trực tuyến nào.</p>
          <Link
            href="/student/classrooms"
            className="mt-3 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-[#00F5D4]/15 text-[#00F5D4] border border-[#00F5D4]/30 hover:bg-[#00F5D4]/25 transition"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Nhập mã tham gia lớp học ngay
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {classrooms?.map((cls) => (
            <Link
              key={cls.id}
              href="/student/classrooms"
              className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 hover:border-pink-500/40 transition group"
            >
              <div className="flex items-start justify-between gap-2">
                <span className="font-bold text-sm text-white group-hover:text-pink-300 transition">
                  {cls.name}
                </span>
                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-pink-500/15 text-pink-300 border border-pink-500/30">
                  {cls.classCode || cls.code}
                </span>
              </div>
              <div className="text-xs text-slate-400 mt-2 space-y-0.5">
                <div>
                  GV phụ trách:{" "}
                  <span className="text-slate-200">{cls.teacher?.fullName || "Thầy/Cô"}</span>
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
