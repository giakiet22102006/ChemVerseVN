"use client";

import React, { useId, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, m } from "framer-motion";
import {
  ArrowRight,
  Bot,
  Box,
  FileCheck2,
  FlaskConical,
  Swords,
  TableProperties,
  type LucideIcon,
} from "lucide-react";
import { EASE_OUT_SOFT, TACTILE_SPRING } from "@/components/motion/motion-tokens";

/**
 * "Bàn thực hành" ngay dưới hero trang chủ: mỗi tab là một bản xem trước tĩnh, gọn,
 * dựng bằng HTML/SVG (không tải 3D/KaTeX) để giữ LCP thấp.
 * Tab do người dùng chủ động chọn — bỏ autoplay để không có chuyển động ngoài ý muốn.
 * Tên file giữ nguyên vì tests/agent-readiness.test.ts kiểm tra cấu trúc heading ở đây.
 */

interface WorkbenchTab {
  id: string;
  label: string;
  icon: LucideIcon;
  title: string;
  description: string;
  points: string[];
  cta: { label: string; href: string };
  Preview: () => React.ReactElement;
}

/* ---------- Previews ---------- */

function ElectrolysisPreview() {
  return (
    <div className="surface-optical rounded-2xl h-full min-h-[240px] p-5 flex flex-col">
      <svg viewBox="0 0 240 150" className="w-full max-w-sm mx-auto flex-1" role="img" aria-label="Bình điện phân dung dịch đồng(II) sunfat">
        {/* Bình */}
        <path d="M40 30 L40 130 Q40 140 50 140 L190 140 Q200 140 200 130 L200 30" fill="none" stroke="#94A3B8" strokeWidth="2.5" />
        {/* Dung dịch CuSO4 xanh lam */}
        <path d="M42 62 L198 62 L198 130 Q198 138 190 138 L50 138 Q42 138 42 130 Z" fill="#38BDF8" fillOpacity="0.35" />
        {/* Điện cực */}
        <rect x="78" y="14" width="8" height="104" rx="2" fill="#CBD5E1" />
        <rect x="154" y="14" width="8" height="104" rx="2" fill="#F97316" fillOpacity="0.85" />
        {/* Bọt khí O2 ở anode */}
        <circle cx="74" cy="104" r="2.5" fill="#E2E8F0" className="animate-chem-bubble" />
        <circle cx="90" cy="96" r="2" fill="#E2E8F0" className="animate-chem-bubble" style={{ animationDelay: "0.9s" }} />
        <circle cx="76" cy="84" r="1.8" fill="#E2E8F0" className="animate-chem-bubble" style={{ animationDelay: "1.7s" }} />
        <text x="82" y="10" textAnchor="middle" fontSize="10" fill="#CBD5E1">Anode (+)</text>
        <text x="158" y="10" textAnchor="middle" fontSize="10" fill="#FDBA74">Cathode (−)</text>
      </svg>
      <dl className="grid grid-cols-2 gap-3 text-sm mt-3">
        <div>
          <dt className="text-slate-400">Anode</dt>
          <dd className="text-optical-ink">Thoát khí O₂</dd>
        </div>
        <div>
          <dt className="text-slate-400">Cathode</dt>
          <dd className="text-optical-ink">Đồng (Cu) bám vào</dd>
        </div>
      </dl>
    </div>
  );
}

function MoleculePreview() {
  // Ethanol C2H5OH dạng que-cầu, chiếu 2D
  const atoms = [
    { x: 90, y: 75, r: 14, fill: "#475569", label: "C" },
    { x: 140, y: 75, r: 14, fill: "#475569", label: "C" },
    { x: 185, y: 52, r: 13, fill: "#E11D48", label: "O" },
    { x: 215, y: 66, r: 8, fill: "#F1F5F9", label: "H" },
    { x: 62, y: 52, r: 8, fill: "#F1F5F9", label: "H" },
    { x: 62, y: 98, r: 8, fill: "#F1F5F9", label: "H" },
    { x: 90, y: 112, r: 8, fill: "#F1F5F9", label: "H" },
    { x: 140, y: 112, r: 8, fill: "#F1F5F9", label: "H" },
    { x: 150, y: 38, r: 8, fill: "#F1F5F9", label: "H" },
  ];
  const bonds: Array<[number, number]> = [[0, 1], [1, 2], [2, 3], [0, 4], [0, 5], [0, 6], [1, 7], [1, 8]];
  return (
    <div className="surface-optical rounded-2xl h-full min-h-[240px] p-5 flex flex-col">
      <svg viewBox="0 0 260 150" className="w-full max-w-sm mx-auto flex-1" role="img" aria-label="Mô hình que-cầu phân tử ethanol">
        {bonds.map(([a, b]) => (
          <line key={`${a}-${b}`} x1={atoms[a].x} y1={atoms[a].y} x2={atoms[b].x} y2={atoms[b].y} stroke="#64748B" strokeWidth="5" strokeLinecap="round" />
        ))}
        {atoms.map((atom, i) => (
          <g key={i}>
            <circle cx={atom.x} cy={atom.y} r={atom.r} fill={atom.fill} />
            <text x={atom.x} y={atom.y + 4} textAnchor="middle" fontSize={atom.r > 10 ? 12 : 9} fontWeight="600" fill={atom.fill === "#F1F5F9" ? "#0F172A" : "#FFFFFF"}>
              {atom.label}
            </text>
          </g>
        ))}
      </svg>
      <div className="flex items-baseline justify-between gap-3 text-sm mt-3">
        <span className="text-optical-ink">Ethanol · C₂H₅OH</span>
        <span className="text-slate-400 tabular-nums">C lai hóa sp³ · ≈ 109,5°</span>
      </div>
    </div>
  );
}

function ExamPreview() {
  const sections = [
    { name: "Phần I", detail: "Trắc nghiệm nhiều lựa chọn", count: 18, kind: "dot" as const },
    { name: "Phần II", detail: "Đúng / sai", count: 4, kind: "ds" as const },
    { name: "Phần III", detail: "Trả lời ngắn", count: 6, kind: "box" as const },
  ];
  return (
    <div className="rounded-2xl bg-subtle h-full min-h-[240px] p-5 space-y-4">
      <div className="flex items-baseline justify-between text-sm">
        <span className="font-medium text-ink">Phiếu trả lời mẫu</span>
        <span className="text-ink-muted tabular-nums">28 câu · 50 phút</span>
      </div>
      {sections.map((section) => (
        <div key={section.name} className="space-y-2">
          <div className="flex items-baseline justify-between text-sm">
            <span className="text-ink">
              <span className="font-medium">{section.name}</span> · {section.detail}
            </span>
            <span className="text-ink-muted tabular-nums">{section.count} câu</span>
          </div>
          <div className="flex flex-wrap gap-1.5" aria-hidden="true">
            {Array.from({ length: section.count }).map((_, i) =>
              section.kind === "dot" ? (
                <span key={i} className={`w-4 h-4 rounded-full border ${i < 7 ? "bg-accent border-accent" : "bg-surface border-line-strong"}`} />
              ) : section.kind === "ds" ? (
                <span key={i} className="inline-flex gap-0.5">
                  {["Đ", "S"].map((v, j) => (
                    <span key={v} className={`w-6 h-5 rounded text-[11px] leading-5 text-center ${i === 0 && j === 0 ? "bg-accent text-white" : "bg-surface border border-line-strong text-ink-muted"}`}>
                      {v}
                    </span>
                  ))}
                </span>
              ) : (
                <span key={i} className="w-9 h-5 rounded border border-line-strong bg-surface" />
              )
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

function TutorPreview() {
  return (
    <div className="rounded-2xl bg-subtle h-full min-h-[240px] p-5 flex flex-col justify-center gap-3 text-sm">
      <div className="self-end max-w-[85%] rounded-2xl rounded-br-md bg-accent text-white px-4 py-2.5">
        Cho 5,6 g Fe tác dụng với HCl dư. Tính thể tích H₂ ở đkc?
      </div>
      <div className="self-start max-w-[90%] rounded-2xl rounded-bl-md bg-surface border border-line text-ink px-4 py-2.5">
        Mình cùng làm từng bước nhé. Trước hết, em viết phương trình Fe + HCl. Trong muối tạo thành, sắt có hóa trị mấy?
      </div>
      <div className="self-end max-w-[85%] rounded-2xl rounded-br-md bg-accent text-white px-4 py-2.5">
        Fe + 2HCl → FeCl₂ + H₂, sắt hóa trị II
      </div>
      <div className="self-start text-ink-muted px-1">Gia sư đang gợi ý bước tiếp theo…</div>
    </div>
  );
}

function PeriodicPreview() {
  const elements = [
    { z: 1, s: "H", n: "Hydrogen", m: "1,008", c: "#0284C7" },
    { z: 3, s: "Li", n: "Lithium", m: "6,94", c: "#E11D48" },
    { z: 6, s: "C", n: "Carbon", m: "12,011", c: "#0284C7" },
    { z: 8, s: "O", n: "Oxygen", m: "15,999", c: "#0284C7" },
    { z: 11, s: "Na", n: "Sodium", m: "22,990", c: "#E11D48" },
    { z: 17, s: "Cl", n: "Chlorine", m: "35,45", c: "#16A34A" },
    { z: 26, s: "Fe", n: "Iron", m: "55,845", c: "#D97706" },
    { z: 29, s: "Cu", n: "Copper", m: "63,546", c: "#D97706" },
  ];
  return (
    <div className="rounded-2xl bg-subtle h-full min-h-[240px] p-5">
      <ul className="grid grid-cols-4 gap-2" aria-label="Một số nguyên tố trong bảng tuần hoàn">
        {elements.map((el) => (
          <li key={el.z} className="rounded-xl bg-surface border border-line p-2 min-w-0">
            <div className="flex justify-between text-[11px] text-ink-muted tabular-nums">
              <span>{el.z}</span>
              <span className="truncate pl-1">{el.m}</span>
            </div>
            <div className="font-display font-semibold text-2xl leading-tight" style={{ color: el.c }}>
              {el.s}
            </div>
            <div className="text-[11px] text-ink-secondary truncate">{el.n}</div>
          </li>
        ))}
      </ul>
    </div>
  );
}

function BattlePreview() {
  const steps = ["Tạo phòng và nhận mã", "Gửi mã cho bạn cùng lớp", "Trả lời nhanh, đúng để ghi điểm"];
  return (
    <div className="rounded-2xl bg-sodium-soft h-full min-h-[240px] p-5 flex flex-col justify-center gap-5">
      <div>
        <div className="text-sm text-sodium-ink mb-2">Ví dụ mã phòng</div>
        <div className="flex gap-1.5" aria-label="Mã phòng 482915">
          {"482915".split("").map((d, i) => (
            <span key={i} className="w-10 h-12 rounded-xl bg-surface border border-sodium/30 font-display font-semibold text-2xl text-ink flex items-center justify-center tabular-nums">
              {d}
            </span>
          ))}
        </div>
      </div>
      <ol className="space-y-2 text-sm">
        {steps.map((step, i) => (
          <li key={step} className="flex items-center gap-3 text-ink">
            <span className="w-6 h-6 rounded-full bg-sodium text-white text-xs font-semibold flex items-center justify-center tabular-nums shrink-0">
              {i + 1}
            </span>
            {step}
          </li>
        ))}
      </ol>
    </div>
  );
}

const TABS: WorkbenchTab[] = [
  {
    id: "virtual-lab",
    label: "Thí nghiệm ảo",
    icon: FlaskConical,
    title: "Làm thí nghiệm mà không sợ cháy nổ",
    description: "Điện phân, chuẩn độ acid–base, ăn mòn kim loại. Quan sát màu dung dịch, kết tủa và bọt khí đổi theo từng thao tác của bạn.",
    points: ["Chuẩn độ với buret và chỉ thị màu", "Điện phân dung dịch muối", "Đồ thị pH cập nhật theo thể tích"],
    cta: { label: "Vào phòng thí nghiệm", href: "/student/virtual-lab" },
    Preview: ElectrolysisPreview,
  },
  {
    id: "molecular-3d",
    label: "Phân tử 3D",
    icon: Box,
    title: "Xoay, soi và tự lắp phân tử",
    description: "Xem cấu trúc không gian 360°, góc liên kết theo VSEPR và tự ghép nguyên tử thành hợp chất mới.",
    points: ["Thư viện chất trong chương trình THPT", "Tự bão hòa nguyên tử hydrogen", "Xoay, phóng to bằng chuột hoặc cảm ứng"],
    cta: { label: "Mở xưởng phân tử", href: "/student/molecular-3d" },
    Preview: MoleculePreview,
  },
  {
    id: "exams-2025",
    label: "Luyện đề 2025",
    icon: FileCheck2,
    title: "Luyện đề đúng cấu trúc thi tốt nghiệp",
    description: "Đề 3 phần như đề của Bộ GD&ĐT: trắc nghiệm, đúng/sai theo ngữ cảnh thí nghiệm và trả lời ngắn điền số.",
    points: ["Chấm điểm ngay sau khi nộp", "Lời giải chi tiết từng câu", "In đề chuẩn khổ A4"],
    cta: { label: "Vào phòng thi", href: "/student/exams" },
    Preview: ExamPreview,
  },
  {
    id: "ai-tutor",
    label: "Gia sư AI",
    icon: Bot,
    title: "Gia sư hỏi lại để bạn tự nghĩ ra",
    description: "Gia sư không đưa đáp án ngay mà gợi mở từng bước theo các định luật bảo toàn khối lượng, electron, điện tích và nguyên tố.",
    points: ["Bám sát sách giáo khoa mới", "Gợi ý theo từng bước", "Hiển thị công thức hóa học rõ ràng"],
    cta: { label: "Hỏi gia sư", href: "/student/ai-tutor" },
    Preview: TutorPreview,
  },
  {
    id: "periodic-table",
    label: "Bảng tuần hoàn",
    icon: TableProperties,
    title: "118 nguyên tố, tra trong vài giây",
    description: "Độ âm điện, cấu hình electron, bán kính nguyên tử và cách đọc tên theo IUPAC cho từng nguyên tố.",
    points: ["Phát âm tên tiếng Anh", "Lọc theo nhóm và trạng thái", "Kèm bảng tính tan và dãy điện hóa"],
    cta: { label: "Mở bảng tuần hoàn", href: "/tools/periodic-table" },
    Preview: PeriodicPreview,
  },
  {
    id: "chembattle",
    label: "ChemBattle",
    icon: Swords,
    title: "Thách đấu bạn cùng lớp",
    description: "Tạo phòng riêng bằng mã, mời bạn vào và thi trả lời câu hỏi Hóa học theo thời gian thực.",
    points: ["Phòng riêng bằng mã", "Câu hỏi theo ma trận đề 2025", "Bảng xếp hạng"],
    cta: { label: "Vào đấu trường", href: "/student/chembattle" },
    Preview: BattlePreview,
  },
];

export function HeroFeatureSlider() {
  const [activeIndex, setActiveIndex] = useState(0);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const baseId = useId();
  const active = TABS[activeIndex];
  const Preview = active.Preview;

  // Điều hướng bàn phím chuẩn tablist: ←/→, Home/End
  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const last = TABS.length - 1;
    let next: number | null = null;
    if (e.key === "ArrowRight") next = activeIndex === last ? 0 : activeIndex + 1;
    if (e.key === "ArrowLeft") next = activeIndex === 0 ? last : activeIndex - 1;
    if (e.key === "Home") next = 0;
    if (e.key === "End") next = last;
    if (next === null) return;
    e.preventDefault();
    setActiveIndex(next);
    tabRefs.current[next]?.focus();
  };

  return (
    <div className="rounded-3xl border border-line bg-surface overflow-hidden">
      <div className="border-b border-line">
        {/* Mobile: tab tự xuống dòng thay vì dải cuộn ngang có thanh cuộn lộ ra */}
        <div
          role="tablist"
          aria-label="Khám phá công cụ học Hóa"
          onKeyDown={handleKeyDown}
          className="flex flex-wrap gap-1 p-2"
        >
          {TABS.map((tab, i) => {
            const Icon = tab.icon;
            const selected = i === activeIndex;
            return (
              <button
                key={tab.id}
                ref={(el) => {
                  tabRefs.current[i] = el;
                }}
                type="button"
                role="tab"
                id={`${baseId}-tab-${tab.id}`}
                aria-selected={selected}
                aria-controls={`${baseId}-panel`}
                tabIndex={selected ? 0 : -1}
                onClick={() => setActiveIndex(i)}
                className={`relative z-0 inline-flex items-center gap-2 h-10 px-3.5 rounded-xl text-sm whitespace-nowrap transition-colors cursor-pointer ${
                  selected ? "text-accent-ink font-semibold" : "text-ink-secondary font-medium hover:bg-subtle hover:text-ink"
                }`}
              >
                {selected && (
                  <m.span
                    layoutId="workbench-active-tab"
                    transition={TACTILE_SPRING}
                    aria-hidden="true"
                    className="absolute inset-0 rounded-xl bg-accent-soft -z-10"
                  />
                )}
                <Icon aria-hidden="true" className="w-[18px] h-[18px] shrink-0" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      <AnimatePresence mode="wait" initial={false}>
        <m.div
          key={active.id}
          role="tabpanel"
          id={`${baseId}-panel`}
          aria-labelledby={`${baseId}-tab-${active.id}`}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.18, ease: EASE_OUT_SOFT }}
          className="grid grid-cols-1 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] gap-6 md:gap-8 p-5 sm:p-8"
        >
          <div className="flex flex-col min-w-0">
            <h2 className="font-display font-semibold text-2xl sm:text-[28px] leading-tight text-ink text-balance">
              {active.title}
            </h2>
            <p className="mt-3 text-ink-secondary leading-relaxed">{active.description}</p>
            <ul className="mt-5 space-y-2 text-ink">
              {active.points.map((point) => (
                <li key={point} className="flex items-start gap-2.5">
                  <span aria-hidden="true" className="mt-2 w-1.5 h-1.5 rounded-full bg-accent shrink-0" />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
            <div className="mt-6 md:mt-auto md:pt-6">
              <Link href={active.cta.href} className="btn-secondary">
                {active.cta.label}
                <ArrowRight aria-hidden="true" className="w-4 h-4" />
              </Link>
            </div>
          </div>
          <div className="min-w-0">
            <Preview />
          </div>
        </m.div>
      </AnimatePresence>
    </div>
  );
}
