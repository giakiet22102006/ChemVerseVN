import React from "react";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { PeriodicElementCard } from "@/components/chem/PeriodicElementCard";
import { TitrationProgressBar } from "@/components/chem/TitrationProgressBar";
import { HeroFeatureSlider } from "@/components/home/HeroFeatureSlider";
import {
  ArrowRight,
  Atom,
  BookOpen,
  CheckCircle2,
  Droplets,
  FlaskConical,
  GraduationCap,
  Layers,
  Sparkles,
  TableProperties,
  Users,
  FileCheck2,
} from "lucide-react";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [topics, exams, userCount, questionCount] = await Promise.all([
    prisma.topic.findMany({ orderBy: { orderIndex: "asc" } }),
    prisma.exam.findMany({
      include: { _count: { select: { questions: true } } },
    }),
    prisma.user.count(),
    prisma.question.count(),
  ]);

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-10 sm:py-16 space-y-20 sm:space-y-28">
      {/* ========================================================================= */}
      {/* 1. HERO SECTION: CHINH PHỤC HÓA HỌC THPT & KỲ THI TỐT NGHIỆP 2025+        */}
      {/* ========================================================================= */}
      <section className="relative lab-glass-card rounded-3xl p-5 sm:p-10 lg:p-12 overflow-hidden shadow-xl border border-slate-800/90">
        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Cột trái: Giới thiệu & Truyền cảm hứng học tập */}
          <div className="lg:col-span-7 flex flex-col items-center lg:items-start gap-6 text-center lg:text-left min-w-0">
            {/* Badge tinh tế duy nhất: Đủ thông tin, chuẩn Academic Tech */}
            <div className="inline-flex flex-wrap items-center justify-center lg:justify-start gap-2 px-3.5 py-1.5 rounded-full text-xs font-medium bg-slate-900/90 text-slate-300 border border-slate-700 max-w-full">
              <span className="w-2 h-2 rounded-full bg-[#00F5D4] shrink-0" />
              <span>Chương trình GDPT 2018</span>
              <span className="text-slate-500">•</span>
              <span className="text-[#00F5D4] font-semibold">Đề thi THPT 2025+</span>
            </div>

            {/* Tiêu đề truyền cảm hứng */}
            <div className="space-y-2">
              <h1 className="text-3xl sm:text-5xl lg:text-[46px] font-black tracking-tight text-white leading-[1.18] text-balance">
                <span className="block text-2xl sm:text-3xl font-extrabold text-[#00F5D4] mb-1">ChemVerse VN</span>
                Chinh Phục Hóa Học THPT &amp;{" "}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#00F5D4] via-teal-200 to-cyan-300">
                  Kỳ Thi Tốt Nghiệp 2025+
                </span>
              </h1>
            </div>

            {/* Đoạn mô tả với chuẩn tương phản WCAG 2.1 AA (≥ 4.5:1), chống mỏi mắt */}
            <p className="text-slate-300 text-sm sm:text-base leading-relaxed max-w-xl font-normal mx-auto lg:mx-0">
              Nền tảng học tập &amp; ôn thi toàn diện theo chương trình mới: Thực hành phòng lab ảo,
              khám phá mô hình 3D phân tử, tra cứu danh pháp IUPAC và Gia sư AI Socratic đồng hành 24/7.
            </p>

            {/* Nút hành động: Tiết chế Neon Glow, vững chãi, trang nhã */}
            <div className="pt-2 flex flex-wrap items-center justify-center lg:justify-start gap-3">
              <Link
                href="/student/learn"
                className="inline-flex items-center justify-center gap-2 px-5 sm:px-6 py-3.5 rounded-xl bg-[#00F5D4] hover:bg-[#1efadb] text-slate-950 font-bold text-sm shadow-sm transition-all duration-200 hover:scale-[1.01] active:scale-[0.99] cursor-pointer whitespace-nowrap"
              >
                <GraduationCap className="w-4 h-4 shrink-0" />
                <span>Khám Phá Lộ Trình Học</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </Link>

              <Link
                href="/student/exams"
                className="inline-flex items-center justify-center gap-2 px-4 sm:px-5 py-3.5 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-700 text-slate-200 font-semibold text-sm transition whitespace-nowrap"
              >
                <FileCheck2 className="w-4 h-4 text-[#00F5D4] shrink-0" />
                <span>Luyện Đề Chuẩn 2025</span>
              </Link>

              <Link
                href="/student/molecular-3d"
                className="inline-flex items-center justify-center gap-2 px-4 sm:px-5 py-3.5 rounded-xl bg-teal-500/15 hover:bg-teal-500/25 border border-[#00F5D4]/50 text-[#00F5D4] font-bold text-sm transition whitespace-nowrap"
              >
                <Atom className="w-4 h-4 shrink-0" />
                <span>Mô Hình Phân Tử 3D</span>
              </Link>

              <Link
                href="/student/virtual-lab"
                className="inline-flex items-center justify-center gap-2 px-4 sm:px-5 py-3.5 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-700 text-slate-200 font-semibold text-sm transition whitespace-nowrap"
              >
                <FlaskConical className="w-4 h-4 text-purple-400 shrink-0" />
                <span>Phòng Thí Nghiệm Ảo</span>
              </Link>
            </div>
          </div>

          {/* Cột phải: Slider giới thiệu tính năng với chuyển động Morphing */}
          <div className="lg:col-span-5 min-w-0">
            <HeroFeatureSlider />
          </div>
        </div>

        {/* Thanh chỉ số nền tảng Solid Ribbon: Chữ sắc nét, tương phản cao */}
        <div className="mt-12 pt-8 border-t border-slate-800/90 grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
          <div>
            <div className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">{topics.length}+</div>
            <div className="text-xs text-slate-300 mt-1 font-medium">Chuyên Đề Chuẩn IUPAC</div>
          </div>
          <div>
            <div className="text-2xl sm:text-3xl font-extrabold text-[#00F5D4] tracking-tight">{questionCount.toLocaleString("vi-VN")}+</div>
            <div className="text-xs text-slate-300 mt-1 font-medium">Câu Hỏi Ma Trận 2025</div>
          </div>
          <div>
            <div className="text-2xl sm:text-3xl font-extrabold text-purple-400 tracking-tight">100%</div>
            <div className="text-xs text-slate-300 mt-1 font-medium">Mô Phỏng Ảo &amp; 3D</div>
          </div>
          <div>
            <div className="text-2xl sm:text-3xl font-extrabold text-cyan-400 tracking-tight">24/7</div>
            <div className="text-xs text-slate-300 mt-1 font-medium">Gia Sư AI Socratic</div>
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 2. KHÔNG GIAN HỌC TẬP & GIẢNG DẠY CHUYÊN BIỆT (STUDENT & TEACHER)          */}
      {/* ========================================================================= */}
      <section className="space-y-8">
        <div className="text-center max-w-4xl mx-auto space-y-2.5">
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black text-white tracking-tight">
            <span>Đồng Hành Cùng Học Sinh</span> &amp; <span>Giáo Viên THPT</span>
          </h2>
          <p className="text-sm sm:text-base text-slate-300 leading-relaxed font-normal max-w-2xl mx-auto">
            Trang bị đầy đủ học liệu số hóa, công cụ thực hành ảo và phòng luyện thi chuẩn cấu trúc mới nhất.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-stretch">
          {/* KHÔNG GIAN 1: DÀNH CHO HỌC SINH */}
          <div className="bg-slate-900/95 rounded-3xl p-8 border border-slate-800 flex flex-col justify-between hover:border-[#00F5D4]/50 transition duration-200 group shadow-lg">
            <div className="space-y-6">
              <div className="flex items-center justify-between gap-3">
                <div className="w-12 h-12 shrink-0 rounded-2xl bg-[#00F5D4]/15 border border-[#00F5D4]/30 flex items-center justify-center text-[#00F5D4] transition">
                  <GraduationCap className="w-6 h-6 shrink-0" />
                </div>
                <span className="text-xs font-semibold px-3 py-1 rounded-full bg-slate-950 text-[#00F5D4] border border-slate-800">
                  HỌC SINH
                </span>
              </div>

              <div>
                <h3 className="text-2xl font-bold text-white">Cổng Học Sinh THPT</h3>
                <p className="text-xs sm:text-sm text-slate-300 mt-1">
                  Ôn luyện kiến thức, rèn luyện kỹ năng giải bài và tự tin bước vào kỳ thi
                </p>
              </div>

              <ul className="space-y-3 text-sm text-slate-300">
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="w-4 h-4 text-[#00F5D4] shrink-0 mt-0.5" />
                  <span><strong className="text-white">Lộ trình học theo khối lớp:</strong> Kiến thức Lớp 10, 11, 12 với phiên âm IUPAC mới.</span>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="w-4 h-4 text-[#00F5D4] shrink-0 mt-0.5" />
                  <span><strong className="text-white">Phòng thi thử THPT 2025:</strong> Đủ 3 phần trắc nghiệm, đúng/sai và trả lời ngắn.</span>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="w-4 h-4 text-[#00F5D4] shrink-0 mt-0.5" />
                  <span><strong className="text-white">Gia sư AI Socratic:</strong> Hướng dẫn giải chi tiết bằng 4 định luật Bảo toàn 24/7.</span>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="w-4 h-4 text-[#00F5D4] shrink-0 mt-0.5" />
                  <span><strong className="text-white">Thí nghiệm ảo &amp; 3D:</strong> Quan sát hiện tượng đổi màu, kết tủa và tự ghép phân tử.</span>
                </li>
              </ul>
            </div>

            <div className="pt-6 border-t border-slate-800 mt-8">
              <Link
                href="/student/learn"
                className="w-full py-3.5 rounded-xl bg-[#00F5D4] hover:bg-[#1efadb] text-slate-950 font-bold text-sm transition flex items-center justify-center gap-2 cursor-pointer shadow-sm"
              >
                <span>Bắt Đầu Học Ngay</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </Link>
            </div>
          </div>

          {/* KHÔNG GIAN 2: DÀNH CHO GIÁO VIÊN */}
          <div className="bg-slate-900/95 rounded-3xl p-8 border border-slate-800 flex flex-col justify-between hover:border-purple-400/50 transition duration-200 group shadow-lg">
            <div className="space-y-6">
              <div className="flex items-center justify-between gap-3">
                <div className="w-12 h-12 shrink-0 rounded-2xl bg-purple-500/15 border border-purple-500/30 flex items-center justify-center text-purple-300 transition">
                  <Users className="w-6 h-6 shrink-0" />
                </div>
                <span className="text-xs font-semibold px-3 py-1 rounded-full bg-slate-950 text-purple-300 border border-slate-800">
                  GIÁO VIÊN
                </span>
              </div>

              <div>
                <h3 className="text-2xl font-bold text-white">Cổng Giáo Viên &amp; Giảng Dạy</h3>
                <p className="text-xs sm:text-sm text-slate-300 mt-1">
                  Trợ lý số hóa bài giảng, tạo đề thi ma trận tự động và thống kê học tập
                </p>
              </div>

              <ul className="space-y-3 text-sm text-slate-300">
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="w-4 h-4 text-purple-400 shrink-0 mt-0.5" />
                  <span><strong className="text-white">Soạn thảo đề thi KaTeX:</strong> Live Preview công thức hóa học phức tạp và ion thu gọn.</span>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="w-4 h-4 text-purple-400 shrink-0 mt-0.5" />
                  <span><strong className="text-white">AI Exam Generator:</strong> Tự động sinh đề thi chuẩn ma trận 2025 với 4 cấp độ nhận thức.</span>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="w-4 h-4 text-purple-400 shrink-0 mt-0.5" />
                  <span><strong className="text-white">Bản đồ nhiệt kiến thức:</strong> Thống kê chi tiết tỷ lệ đúng/sai và các bẫy học sinh hay mắc.</span>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="w-4 h-4 text-purple-400 shrink-0 mt-0.5" />
                  <span><strong className="text-white">Ngân hàng câu hỏi phân loại:</strong> Sắp xếp theo chuyên đề và mức độ nhận thức GDPT 2018.</span>
                </li>
              </ul>
            </div>

            <div className="pt-6 border-t border-slate-800 mt-8">
              <Link
                href="/teacher/dashboard"
                className="w-full py-3.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white font-bold text-sm transition flex items-center justify-center gap-2 cursor-pointer shadow-sm"
              >
                <span>Vào Cổng Giảng Dạy</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 3. CÔNG CỤ TRA CỨU HÓA HỌC TƯƠNG TÁC (INTERACTIVE CHEMICAL TOOLS)          */}
      {/* ========================================================================= */}
      <section className="space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
              Công Cụ Tra Cứu Hóa Học Trực Quan
            </h2>
            <p className="text-xs sm:text-sm text-slate-300">
              Dữ liệu Hóa học chính xác 100% theo chương trình GDPT 2018
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8">
          {/* Tool Card 1: Bảng Tuần Hoàn */}
          <Link
            href="/tools/periodic-table"
            className="group bg-slate-900/95 rounded-3xl p-7 border border-slate-800 hover:border-[#00F5D4]/40 transition duration-200 block space-y-4 shadow-lg"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="w-12 h-12 shrink-0 rounded-2xl bg-[#00F5D4]/15 border border-[#00F5D4]/30 flex items-center justify-center text-[#00F5D4] transition">
                <TableProperties className="w-6 h-6 shrink-0" />
              </div>
              <span className="text-xs font-semibold text-[#00F5D4] text-right flex items-center gap-1 group-hover:translate-x-1 transition">
                <span>118 NGUYÊN TỐ</span>
                <ArrowRight className="w-3.5 h-3.5 shrink-0" />
              </span>
            </div>
            <div>
              <h3 className="text-xl font-bold text-white group-hover:text-[#00F5D4] transition">
                Bảng Tuần Hoàn Tương Tác Chuẩn GDPT 2018
              </h3>
              <p className="text-sm text-slate-300 mt-2 leading-relaxed font-normal">
                Đầy đủ 118 nguyên tố hóa học, phân nhóm màu sắc rõ ràng, tích hợp{" "}
                <strong className="text-white">phát âm tiếng Anh chuẩn IUPAC</strong>{" "}
                (Sodium, Potassium, Iron, Copper, Aluminium...), cấu hình electron và độ âm điện.
              </p>
            </div>
          </Link>

          {/* Tool Card 2: Bảng Tính Tan & Dãy Điện Hóa */}
          <Link
            href="/tools/chem-reference"
            className="group bg-slate-900/95 rounded-3xl p-7 border border-slate-800 hover:border-indigo-400/40 transition duration-200 block space-y-4 shadow-lg"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="w-12 h-12 shrink-0 rounded-2xl bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center text-indigo-400 transition">
                <Droplets className="w-6 h-6 shrink-0" />
              </div>
              <span className="text-xs font-semibold text-indigo-300 text-right flex items-center gap-1 group-hover:translate-x-1 transition">
                <span>QUY TẮC ALPHA &amp; PIN GALVANI</span>
                <ArrowRight className="w-3.5 h-3.5 shrink-0" />
              </span>
            </div>
            <div>
              <h3 className="text-xl font-bold text-white group-hover:text-indigo-300 transition">
                Bảng Tính Tan, Màu Kết Tủa &amp; Dãy Điện Hóa
              </h3>
              <p className="text-sm text-slate-300 mt-2 leading-relaxed font-normal">
                Click giao điểm Cation x Anion để xem màu kết tủa thực tế (AgCl trắng, Cu(OH)₂ xanh lam, Fe(OH)₃ nâu đỏ) kèm công cụ{" "}
                <strong className="text-white">mô phỏng quy tắc Alpha (α)</strong> và tính sức điện động chuẩn của Pin Galvani.
              </p>
            </div>
          </Link>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 4. MÔ PHỎNG TIẾN ĐỘ THỰC HÀNH CHUẨN ĐỘ HÓA HỌC                             */}
      {/* ========================================================================= */}
      <section className="space-y-4 bg-slate-900/50 backdrop-blur-xl rounded-3xl p-6 sm:p-8 border border-white/10">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg sm:text-xl font-bold text-white flex flex-wrap items-baseline gap-x-2 gap-y-1">
            <span>Mô Phỏng Tiến Độ Chuẩn Độ Hóa Học</span>
            <span className="text-xs font-normal text-slate-400">
              (Thực hành thể tích buret &amp; bình tam giác)
            </span>
          </h2>
          <span className="text-xs font-medium text-[#00F5D4] bg-white/5 px-2.5 py-1 rounded-full border border-white/10 whitespace-nowrap shrink-0">
            Chỉ thị Phenolphthalein
          </span>
        </div>
        <TitrationProgressBar
          answeredCount={28}
          totalQuestions={28}
          title="Tiến độ làm bài thi thử Tốt nghiệp THPT 2025 (Mẫu 28 câu)"
          variant="combined"
        />
      </section>

      {/* ========================================================================= */}
      {/* 5. DANH SÁCH CHUYÊN ĐỀ: PERIODIC ELEMENT CARDS CHUẨN DANH PHÁP MỚI        */}
      {/* ========================================================================= */}
      <section className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight">
              Chuyên Đề Hóa Học THPT (Chuẩn Danh Pháp Quốc Tế IUPAC)
            </h2>
            <p className="text-xs sm:text-sm text-slate-400 mt-1">
              Hệ thống hóa toàn bộ kiến thức Hóa học 10, 11, 12 với phiên âm danh pháp mới nhất
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/student/learn"
              className="h-9 inline-flex items-center gap-1.5 px-4 rounded-xl text-xs font-bold whitespace-nowrap bg-[#00F5D4] text-slate-950 hover:brightness-110 shadow-lg shadow-[#00F5D4]/20 transition cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5 shrink-0" />
              <span>Vào lộ trình học chi tiết</span>
              <ArrowRight className="w-3.5 h-3.5 shrink-0" />
            </Link>
            <span className="h-9 inline-flex items-center whitespace-nowrap text-xs font-medium text-slate-300 bg-white/5 px-3.5 rounded-xl border border-white/10">
              {topics.length} chuyên đề đã kích hoạt
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {topics.map((topic, idx) => {
            const parsedIupac = JSON.parse(topic.iupacTermsJson || "[]");
            return (
              <PeriodicElementCard
                key={topic.id}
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
            );
          })}
        </div>
      </section>
    </main>
  );
}
