"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Atom,
  BookOpen,
  Bot,
  FileCheck2,
  FlaskConical,
  GitFork,
  GraduationCap,
  Sparkles,
  Swords,
} from "lucide-react";

const QUICK_HUB_CARDS = [
  {
    href: "/student/molecular-3d",
    title: "Phân Tử 3D WebGL",
    description: "Xoay 360°, soi góc VSEPR, độ âm điện & lai hóa orbital.",
    hoverBorder: "hover:border-[#00F5D4]/60",
    hoverText: "group-hover:text-[#00F5D4]",
    iconBg: "bg-[#00F5D4]/15 border-[#00F5D4]/30 text-[#00F5D4]",
    Icon: Atom,
    spin: true,
  },
  {
    href: "/student/chembattle",
    title: "ChemBattle 1v1",
    description: "Đấu trường đối kháng 60s, combo streak & săn XP nguyên tố.",
    hoverBorder: "hover:border-rose-500/60",
    hoverText: "group-hover:text-rose-300",
    iconBg: "bg-rose-500/15 border-rose-500/30 text-rose-400",
    Icon: Swords,
  },
  {
    href: "/student/classrooms",
    title: "Lớp Học Online",
    description: "Mã lớp 6 ký tự, làm đề kiểm tra giao & xem bảng xếp hạng.",
    hoverBorder: "hover:border-[#00F5D4]/60",
    hoverText: "group-hover:text-[#00F5D4]",
    iconBg: "bg-[#00F5D4]/15 border-[#00F5D4]/30 text-[#00F5D4]",
    Icon: GraduationCap,
  },
  {
    href: "/student/reaction-chains",
    title: "Chuỗi Phản Ứng",
    description: "Sơ đồ chuỗi chuyển hóa hữu cơ/vô cơ, điều kiện xúc tác & hiện tượng.",
    hoverBorder: "hover:border-sky-500/60",
    hoverText: "group-hover:text-sky-300",
    iconBg: "bg-sky-500/15 border-sky-500/30 text-sky-400",
    Icon: GitFork,
  },
  {
    href: "/student/exams",
    title: "Thi Thử 2025",
    description: "Chuẩn cấu trúc 3 phần Bộ GD&ĐT: Lũy tiến Đúng/Sai & AI Trap Detector.",
    hoverBorder: "hover:border-amber-500/60",
    hoverText: "group-hover:text-amber-300",
    iconBg: "bg-amber-500/15 border-amber-500/30 text-amber-400",
    Icon: FileCheck2,
  },
  {
    href: "/student/virtual-lab",
    title: "Phòng Lab Ảo",
    description: "Mô phỏng điện phân, pin Galvani, buret chuẩn độ & kết tủa sinh động.",
    hoverBorder: "hover:border-emerald-500/60",
    hoverText: "group-hover:text-emerald-300",
    iconBg: "bg-emerald-500/15 border-emerald-500/30 text-emerald-400",
    Icon: FlaskConical,
  },
  {
    href: "/student/ai-tutor",
    title: "Gia Sư AI",
    description: "Mendeleev, Curie & ChemBro hướng dẫn giải toán bảo toàn.",
    hoverBorder: "hover:border-purple-500/60",
    hoverText: "group-hover:text-purple-300",
    iconBg: "bg-purple-500/15 border-purple-500/30 text-purple-400",
    Icon: Bot,
  },
];

export function QuickActionHub() {
  return (
    <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7 gap-3.5">
      {QUICK_HUB_CARDS.map(({ href, title, description, hoverBorder, hoverText, iconBg, Icon, spin }) => (
        <Link
          key={href}
          href={href}
          className={`group rounded-2xl p-4 bg-slate-900/95 border border-slate-800 ${hoverBorder} transition-all hover:-translate-y-0.5 flex flex-col shadow-sm`}
        >
          <div
            className={`w-9 h-9 rounded-xl border flex items-center justify-center mb-2.5 group-hover:scale-105 transition shrink-0 ${iconBg}`}
          >
            <Icon className={`w-5 h-5 shrink-0 ${spin ? "animate-spin-slow" : ""}`} />
          </div>
          <h3
            className={`text-sm font-bold text-white ${hoverText} flex items-center justify-between gap-1.5`}
          >
            <span>{title}</span>
            <ArrowRight className="w-3.5 h-3.5 shrink-0 opacity-0 group-hover:opacity-100 transition -translate-x-1 group-hover:translate-x-0" />
          </h3>
          <p className="text-[11px] text-slate-300 mt-1 line-clamp-2">{description}</p>
        </Link>
      ))}
    </section>
  );
}

export function AuxiliaryToolsSection() {
  return (
    <section className="bg-slate-900/95 border border-slate-800 rounded-3xl p-6 space-y-5 shadow-xl">
      <div>
        <h3 className="text-base font-bold text-white flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-[#00F5D4] shrink-0" />
          Công Cụ Ôn Luyện Bổ Trợ Dành Cho Bạn
        </h3>
        <p className="text-xs text-slate-300 mt-1">
          Tận dụng tối đa các công cụ học tập thông minh trên ChemVerse VN để bứt phá điểm số Hóa học.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Link
          href="/student/exams"
          className="p-4 rounded-2xl bg-slate-950/70 border border-slate-800/80 hover:border-[#00F5D4]/60 transition group space-y-2 flex flex-col"
        >
          <div className="flex items-center gap-2 text-[#00F5D4] font-bold text-sm">
            <FileCheck2 className="w-4 h-4 shrink-0" />
            Ngân Hàng Đề Thi 2025
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            Trắc nghiệm 4 lựa chọn, Đúng/Sai đa ý và Trả lời ngắn bám sát cấu trúc đề minh họa mới nhất.
          </p>
        </Link>

        <Link
          href="/student/virtual-lab"
          className="p-4 rounded-2xl bg-slate-950/70 border border-slate-800/80 hover:border-purple-400/60 transition group space-y-2 flex flex-col"
        >
          <div className="flex items-center gap-2 text-purple-300 font-bold text-sm">
            <FlaskConical className="w-4 h-4 shrink-0" />
            Phòng Thí Nghiệm Ảo
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            Mô phỏng phản ứng chuẩn độ acid-base, kết tủa và ăn mòn điện hóa trực quan, sinh động.
          </p>
        </Link>

        <Link
          href="/tools/periodic-table"
          className="p-4 rounded-2xl bg-slate-950/70 border border-slate-800/80 hover:border-amber-400/60 transition group space-y-2 flex flex-col"
        >
          <div className="flex items-center gap-2 text-amber-300 font-bold text-sm">
            <BookOpen className="w-4 h-4 shrink-0" />
            Bảng Tuần Hoàn &amp; Độ Tan
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            Tra cứu nhanh cấu hình electron, độ âm điện Pauling, bán kính nguyên tử và màu sắc kết tủa.
          </p>
        </Link>
      </div>
    </section>
  );
}
