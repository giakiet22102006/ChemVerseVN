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
  Swords,
  Wrench,
} from "lucide-react";

const QUICK_HUB_CARDS = [
  {
    href: "/student/molecular-3d",
    title: "Phân tử 3D WebGL",
    description: "Xoay 360°, soi góc VSEPR, độ âm điện và lai hóa orbital.",
    iconBg: "bg-copper-soft text-copper-ink",
    Icon: Atom,
  },
  {
    href: "/student/chembattle",
    title: "ChemBattle 1v1",
    description: "Đấu trường đối kháng 60s, chuỗi combo và tích lũy XP nguyên tố.",
    iconBg: "bg-sodium-soft text-sodium-ink",
    Icon: Swords,
  },
  {
    href: "/student/classrooms",
    title: "Lớp học trực tuyến",
    description: "Nhập mã lớp 6 ký tự, làm đề kiểm tra giao và xem bảng xếp hạng.",
    iconBg: "bg-accent-soft text-accent-ink",
    Icon: GraduationCap,
  },
  {
    href: "/student/reaction-chains",
    title: "Chuỗi phản ứng",
    description: "Sơ đồ chuyển hóa hữu cơ và vô cơ, điều kiện xúc tác và hiện tượng.",
    iconBg: "bg-accent-soft text-accent-ink",
    Icon: GitFork,
  },
  {
    href: "/student/exams",
    title: "Thi thử 2025",
    description: "Cấu trúc 3 phần Bộ GD&ĐT: trắc nghiệm, đúng/sai lũy tiến và trả lời ngắn.",
    iconBg: "bg-warning-soft text-warning-ink",
    Icon: FileCheck2,
  },
  {
    href: "/student/virtual-lab",
    title: "Phòng lab ảo",
    description: "Mô phỏng điện phân, pin Galvani, buret chuẩn độ và phản ứng kết tủa.",
    iconBg: "bg-copper-soft text-copper-ink",
    Icon: FlaskConical,
  },
  {
    href: "/student/ai-tutor",
    title: "Gia sư AI",
    description: "Hỗ trợ phân tích phương trình và giải toán bảo toàn theo từng bước.",
    iconBg: "bg-accent-soft text-accent-ink",
    Icon: Bot,
  },
];

export function QuickActionHub() {
  return (
    <section
      aria-label="Lối tắt chức năng học tập"
      className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7 gap-3.5"
    >
      {QUICK_HUB_CARDS.map(({ href, title, description, iconBg, Icon }) => (
        <Link
          key={href}
          href={href}
          className="group rounded-2xl p-4 bg-surface border border-line hover:border-accent/40 hover:bg-accent-soft/20 transition-colors flex flex-col"
        >
          <div
            className={`w-9 h-9 rounded-xl flex items-center justify-center mb-2.5 shrink-0 ${iconBg}`}
          >
            <Icon className="w-4 h-4 shrink-0" />
          </div>
          <h3 className="text-sm font-semibold text-ink group-hover:text-accent-ink transition-colors flex items-center justify-between gap-1.5">
            <span>{title}</span>
            <ArrowRight className="w-3.5 h-3.5 shrink-0 text-accent opacity-0 group-hover:opacity-100 transition-opacity" />
          </h3>
          <p className="text-xs text-ink-secondary mt-1 line-clamp-2 leading-relaxed">
            {description}
          </p>
        </Link>
      ))}
    </section>
  );
}

export function AuxiliaryToolsSection() {
  return (
    <section className="bg-surface border border-line rounded-3xl p-6 space-y-5">
      <div>
        <h3 className="font-display text-lg font-bold text-ink flex items-center gap-2">
          <Wrench className="w-4 h-4 text-accent shrink-0" />
          Công cụ ôn luyện bổ trợ
        </h3>
        <p className="text-sm text-ink-secondary mt-1">
          Tra cứu nhanh bảng tuần hoàn, luyện đề chuẩn cấu trúc và thực hành thí nghiệm mô phỏng.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Link
          href="/student/exams"
          className="p-4 rounded-2xl bg-subtle border border-line hover:border-accent/40 hover:bg-accent-soft/30 transition-colors group space-y-2 flex flex-col"
        >
          <div className="flex items-center gap-2 text-ink group-hover:text-accent-ink font-semibold text-sm transition-colors">
            <FileCheck2 className="w-4 h-4 text-accent shrink-0" />
            Ngân hàng đề thi 2025
          </div>
          <p className="text-xs text-ink-secondary leading-relaxed">
            Trắc nghiệm 4 lựa chọn, Đúng/Sai đa ý và Trả lời ngắn bám sát cấu trúc đề minh họa.
          </p>
        </Link>

        <Link
          href="/student/virtual-lab"
          className="p-4 rounded-2xl bg-subtle border border-line hover:border-accent/40 hover:bg-accent-soft/30 transition-colors group space-y-2 flex flex-col"
        >
          <div className="flex items-center gap-2 text-ink group-hover:text-accent-ink font-semibold text-sm transition-colors">
            <FlaskConical className="w-4 h-4 text-copper shrink-0" />
            Phòng thí nghiệm ảo
          </div>
          <p className="text-xs text-ink-secondary leading-relaxed">
            Mô phỏng phản ứng chuẩn độ acid-base, tạo kết tủa và ăn mòn điện hóa trực quan.
          </p>
        </Link>

        <Link
          href="/tools/periodic-table"
          className="p-4 rounded-2xl bg-subtle border border-line hover:border-accent/40 hover:bg-accent-soft/30 transition-colors group space-y-2 flex flex-col"
        >
          <div className="flex items-center gap-2 text-ink group-hover:text-accent-ink font-semibold text-sm transition-colors">
            <BookOpen className="w-4 h-4 text-accent shrink-0" />
            Bảng tuần hoàn &amp; Độ tan
          </div>
          <p className="text-xs text-ink-secondary leading-relaxed">
            Tra cứu cấu hình electron, độ âm điện Pauling, bán kính nguyên tử và màu sắc kết tủa.
          </p>
        </Link>
      </div>
    </section>
  );
}
