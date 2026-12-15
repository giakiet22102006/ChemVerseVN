import React from "react";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { PeriodicElementCard } from "@/components/chem/PeriodicElementCard";
import { TitrationProgressBar } from "@/components/chem/TitrationProgressBar";
import { HeroFeatureSlider } from "@/components/home/HeroFeatureSlider";
import { HeroMoleculeStage } from "@/components/home/HeroMoleculeStage";
import { HeroShowcaseProvider } from "@/components/home/HeroShowcaseProvider";
import { InteractiveElementTile } from "@/components/home/InteractiveElementTile";
import { RevealSection, StaggerGrid, StaggerItem } from "@/components/motion/ScrollReveal";
import { ArrowRight } from "lucide-react";

export const dynamic = "force-dynamic";

interface IupacTerm {
  symbol: string;
  oldName?: string;
  iupacName: string;
}

function parseIupacTerms(rawJson: string | null | undefined): IupacTerm[] {
  if (!rawJson) return [];
  try {
    const parsed: unknown = JSON.parse(rawJson);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is IupacTerm =>
        Boolean(item) &&
        typeof item === "object" &&
        typeof (item as Record<string, unknown>).symbol === "string" &&
        typeof (item as Record<string, unknown>).iupacName === "string"
    );
  } catch {
    return [];
  }
}

const STUDENT_POINTS = [
  "Lộ trình lớp 10, 11, 12 theo sách giáo khoa mới, tên chất theo IUPAC",
  "Phòng thi thử đủ 3 phần: trắc nghiệm, đúng/sai, trả lời ngắn",
  "Gia sư AI gợi mở từng bước thay vì đưa đáp án",
  "Thí nghiệm ảo và mô hình 3D để thấy điều sách chỉ mô tả",
];

const TEACHER_POINTS = [
  "Soạn câu hỏi có công thức hóa học, xem trước ngay khi gõ",
  "Tạo đề theo ma trận 2025 với 4 mức độ nhận thức",
  "Bản đồ nhiệt cho thấy chuyên đề nào cả lớp hay sai",
  "Quản lý lớp, giao bài và chấm điểm tự động",
];

// Màu kết tủa thật — dùng làm điểm nhấn màu có nghĩa cho thẻ bảng tính tan
const PRECIPITATES = [
  { formula: "AgCl", color: "#F8FAFC", label: "trắng" },
  { formula: "Cu(OH)₂", color: "#38BDF8", label: "xanh lam" },
  { formula: "Fe(OH)₃", color: "#9A3412", label: "nâu đỏ" },
  { formula: "PbI₂", color: "#FACC15", label: "vàng" },
  { formula: "Fe(OH)₂", color: "#D1FAE5", label: "trắng xanh" },
  { formula: "Ag₂S", color: "#1E293B", label: "đen" },
];

const PERIODIC_SAMPLE = [
  { z: 11, s: "Na" },
  { z: 12, s: "Mg" },
  { z: 13, s: "Al" },
  { z: 26, s: "Fe" },
  { z: 29, s: "Cu" },
  { z: 30, s: "Zn" },
];

export default async function HomePage() {
  const [topics, questionCount] = await Promise.all([
    prisma.topic.findMany({ orderBy: { orderIndex: "asc" } }),
    prisma.question.count(),
  ]);

  return (
    <main>
      {/* 1. HERO: bố cục 2 cột (tiêu đề + ô [6 C] đồng bộ sân khấu phân tử 3D) & bàn thực hành bên dưới */}
      <HeroShowcaseProvider>
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 sm:pt-14 lg:pt-16 pb-16 sm:pb-24">
          <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] items-center gap-10 lg:gap-12">
            <div className="text-center lg:text-left">
              <h1 className="font-display font-bold text-ink text-[clamp(2.25rem,4.6vw,3.85rem)] leading-[1.14] tracking-[-0.015em] text-balance">
                <span className="sr-only">ChemVerse VN: </span>
                Học Hóa
                <InteractiveElementTile />
                bằng cách tự tay làm thí nghiệm
              </h1>
              <p className="mt-6 text-lg text-ink-secondary leading-relaxed max-w-xl mx-auto lg:mx-0 text-pretty">
                Thí nghiệm ảo, mô hình phân tử 3D, gia sư AI và đề thi đúng cấu trúc 2025 cho học sinh lớp 10, 11, 12.
              </p>
              <div className="mt-8 flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4">
                <Link href="/student/learn" className="btn-primary min-h-12 px-6 text-base">
                  Bắt đầu học miễn phí
                  <ArrowRight aria-hidden="true" className="w-4 h-4" />
                </Link>
                <Link
                  href="/teacher/dashboard"
                  className="inline-flex items-center gap-1.5 text-[15px] font-medium text-ink-secondary hover:text-accent transition-colors"
                >
                  Tôi là giáo viên
                  <ArrowRight aria-hidden="true" className="w-4 h-4" />
                </Link>
              </div>
            </div>

            <div className="w-full min-w-0">
              <HeroMoleculeStage />
            </div>
          </div>

          <RevealSection className="mt-12 sm:mt-16">
            <HeroFeatureSlider />
          </RevealSection>
        </section>
      </HeroShowcaseProvider>

      {/* 2. HỌC SINH & GIÁO VIÊN */}
      <section className="border-y border-line bg-surface">
        <RevealSection className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
          <h2 className="font-display font-semibold text-3xl sm:text-4xl text-ink tracking-[-0.02em] max-w-2xl text-balance">
            Một nơi cho cả người học và người dạy
          </h2>

          <div className="mt-10 grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-line">
            <div className="pb-10 md:pb-0 md:pr-12">
              <h3 className="font-display font-semibold text-xl text-ink">Cho học sinh</h3>
              <p className="mt-2 text-ink-secondary">Ôn kiến thức, luyện kỹ năng giải bài và tự tin bước vào kỳ thi.</p>
              <ul className="mt-6 space-y-3">
                {STUDENT_POINTS.map((point) => (
                  <li key={point} className="flex items-start gap-3 text-ink">
                    <span aria-hidden="true" className="mt-2 w-1.5 h-1.5 rounded-full bg-accent shrink-0" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
              <Link
                href="/student/learn"
                className="mt-8 inline-flex items-center gap-1.5 font-medium text-accent hover:text-accent-hover transition-colors"
              >
                Vào lộ trình học
                <ArrowRight aria-hidden="true" className="w-4 h-4" />
              </Link>
            </div>

            <div className="pt-10 md:pt-0 md:pl-12">
              <h3 className="font-display font-semibold text-xl text-ink">Cho giáo viên</h3>
              <p className="mt-2 text-ink-secondary">Soạn đề nhanh hơn và biết chính xác học sinh đang vướng ở đâu.</p>
              <ul className="mt-6 space-y-3">
                {TEACHER_POINTS.map((point) => (
                  <li key={point} className="flex items-start gap-3 text-ink">
                    <span aria-hidden="true" className="mt-2 w-1.5 h-1.5 rounded-full bg-copper shrink-0" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
              <Link
                href="/teacher/dashboard"
                className="mt-8 inline-flex items-center gap-1.5 font-medium text-accent hover:text-accent-hover transition-colors"
              >
                Mở bảng điều khiển giáo viên
                <ArrowRight aria-hidden="true" className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </RevealSection>
      </section>

      {/* 3. CÔNG CỤ TRA CỨU */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
        <RevealSection>
          <h2 className="font-display font-semibold text-3xl sm:text-4xl text-ink tracking-[-0.02em] text-balance">
            Tra cứu nhanh khi đang làm bài
          </h2>
          <p className="mt-3 text-ink-secondary max-w-2xl">Dữ liệu theo chương trình GDPT 2018, mở được trên cả điện thoại.</p>

          <StaggerGrid className="mt-10 grid grid-cols-1 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] gap-6">
            <StaggerItem className="h-full">
              <Link
                href="/tools/periodic-table"
                className="group block h-full surface-card p-6 sm:p-8 hover:border-accent hover:-translate-y-0.5 transition-[transform,border-color] duration-200"
              >
                <ul className="grid grid-cols-6 gap-2 max-w-md" aria-hidden="true">
                  {PERIODIC_SAMPLE.map((el) => (
                    <li key={el.z} className="aspect-square rounded-xl bg-accent-soft text-accent-ink relative flex items-center justify-center">
                      <span className="absolute left-1.5 top-1 text-[10px] tabular-nums opacity-80">{el.z}</span>
                      <span className="font-display font-semibold text-xl">{el.s}</span>
                    </li>
                  ))}
                </ul>
                <h3 className="mt-8 font-display font-semibold text-xl text-ink group-hover:text-accent-ink transition-colors">
                  Bảng tuần hoàn 118 nguyên tố
                </h3>
                <p className="mt-2 text-ink-secondary max-w-lg">
                  Cấu hình electron, độ âm điện và cách đọc tên tiếng Anh theo IUPAC: Sodium, Potassium, Iron, Copper,
                  Aluminium.
                </p>
                <span className="mt-6 inline-flex items-center gap-1.5 font-medium text-accent">
                  Mở bảng tuần hoàn
                  <ArrowRight aria-hidden="true" className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
                </span>
              </Link>
            </StaggerItem>

            <StaggerItem className="h-full">
              <Link
                href="/tools/chem-reference"
                className="group block h-full surface-card p-6 sm:p-8 hover:border-accent hover:-translate-y-0.5 transition-[transform,border-color] duration-200"
              >
                <ul className="grid grid-cols-3 gap-x-3 gap-y-4" aria-label="Màu một số kết tủa thường gặp">
                  {PRECIPITATES.map((p) => (
                    <li key={p.formula} className="flex items-center gap-2 min-w-0">
                      <span
                        aria-hidden="true"
                        className="w-5 h-5 rounded-full border border-line-strong shrink-0"
                        style={{ backgroundColor: p.color }}
                      />
                      <span className="min-w-0">
                        <span className="block text-sm font-medium text-ink truncate">{p.formula}</span>
                        <span className="block text-xs text-ink-muted truncate">{p.label}</span>
                      </span>
                    </li>
                  ))}
                </ul>
                <h3 className="mt-8 font-display font-semibold text-xl text-ink group-hover:text-accent-ink transition-colors">
                  Bảng tính tan và dãy điện hóa
                </h3>
                <p className="mt-2 text-ink-secondary">
                  Chọn cation và anion để xem màu kết tủa thực tế, kèm công cụ tính sức điện động chuẩn của pin Galvani.
                </p>
                <span className="mt-6 inline-flex items-center gap-1.5 font-medium text-accent">
                  Mở bảng tra cứu
                  <ArrowRight aria-hidden="true" className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
                </span>
              </Link>
            </StaggerItem>
          </StaggerGrid>
        </RevealSection>
      </section>

      {/* 4. TIẾN ĐỘ LÀM BÀI NHƯ PHÉP CHUẨN ĐỘ */}
      <section className="border-y border-line bg-surface">
        <RevealSection className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24 grid grid-cols-1 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] gap-10 items-center">
          <div>
            <h2 className="font-display font-semibold text-3xl sm:text-4xl text-ink tracking-[-0.02em] text-balance">
              Tiến độ làm bài là một phép chuẩn độ
            </h2>
            <p className="mt-4 text-ink-secondary leading-relaxed max-w-lg">
              Mỗi câu trả lời nhỏ thêm một ít dung dịch từ buret. Trả lời đủ 28 câu là chạm điểm tương đương và
              phenolphthalein trong bình chuyển sang màu hồng.
            </p>
          </div>
          <TitrationProgressBar answeredCount={28} totalQuestions={28} title="Đề thi thử tốt nghiệp THPT 2025" />
        </RevealSection>
      </section>

      {/* 5. CHUYÊN ĐỀ */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
        <RevealSection>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="font-display font-semibold text-3xl sm:text-4xl text-ink tracking-[-0.02em] text-balance">
                Chuyên đề theo chương trình GDPT 2018
              </h2>
              <p className="mt-3 text-ink-secondary tabular-nums">
                {topics.length} chuyên đề · {questionCount.toLocaleString("vi-VN")} câu hỏi trong ngân hàng đề
              </p>
            </div>
            <Link
              href="/student/learn"
              className="inline-flex items-center gap-1.5 font-medium text-accent hover:text-accent-hover transition-colors"
            >
              Xem toàn bộ lộ trình
              <ArrowRight aria-hidden="true" className="w-4 h-4" />
            </Link>
          </div>

          <StaggerGrid className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {topics.map((topic, idx) => {
              const parsedIupac = parseIupacTerms(topic.iupacTermsJson);
              return (
                <StaggerItem key={topic.id} className="h-full">
                  <PeriodicElementCard
                    atomicNumber={topic.atomicNumber}
                    elementSymbol={topic.elementSymbol}
                    atomicMass={topic.atomicMass}
                    title={topic.title}
                    grade={topic.grade}
                    textbookSeries={topic.textbookSeries}
                    topicCode={topic.code}
                    chapterIndex={idx + 1}
                    colorAccent={topic.colorAccent}
                    iupacTerms={parsedIupac}
                    href={`/student/learn?grade=${topic.grade}#${topic.code}`}
                  />
                </StaggerItem>
              );
            })}
          </StaggerGrid>
        </RevealSection>
      </section>
    </main>
  );
}
