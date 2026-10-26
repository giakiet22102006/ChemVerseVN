import React from "react";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { PeriodicElementCard } from "@/components/chem/PeriodicElementCard";
import { ChemFormula } from "@/components/chem/ChemFormula";
import { TitrationProgressBar } from "@/components/chem/TitrationProgressBar";
import {
  ArrowRight,
  Atom,
  BatteryCharging,
  BookOpen,
  Bot,
  CheckCircle2,
  Droplets,
  Flame,
  GraduationCap,
  Layers,
  Lock,
  Mail,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  TableProperties,
  Users,
  Zap,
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
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-12">
      {/* ========================================================================= */}
      {/* 1. HERO SECTION: MOLECULAR LAB & BENZENE RING ARCHITECTURE                 */}
      {/* ========================================================================= */}
      <section className="relative lab-glass-card rounded-3xl p-8 sm:p-12 border border-[#00F5D4]/30 overflow-hidden shadow-2xl">
        {/* Glow hiệu ứng vòng Benzen và nguyên tử */}
        <div className="absolute -right-24 -top-24 w-96 h-96 rounded-full bg-[#00F5D4]/10 blur-3xl pointer-events-none" />
        <div className="absolute -left-20 -bottom-20 w-80 h-80 rounded-full bg-[#8B5CF6]/15 blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row items-center justify-between gap-10">
          <div className="space-y-5 max-w-2xl text-center lg:text-left">
            <div className="flex flex-wrap items-center gap-2.5 justify-center lg:justify-start">
              <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-mono font-semibold bg-[#00F5D4]/15 text-[#00F5D4] border border-[#00F5D4]/40">
                <Atom className="w-3.5 h-3.5 animate-spin" />
                MOLECULAR LAB THEME • GDPT 2018 • ĐỀ THI 2025
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                Single-Device Guard Active
              </span>
            </div>

            <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-white leading-tight">
              ChemVerse <span className="text-[#00F5D4]">VN</span> — Nền Tảng Hóa Học THPT Chuẩn 2025
            </h1>

            <p className="text-slate-300 text-sm sm:text-base leading-relaxed">
              Hệ sinh thái Hóa học hiện đại tích hợp danh pháp IUPAC mới (Sodium, Potassium, Iron, Copper, Ester, Carboxylic acid...),
              Gia sư AI Socratic theo 4 định luật Bảo toàn và cơ chế bảo mật phiên hoạt động 1 thiết bị tối tân.
            </p>

            {/* Quick Action Buttons */}
            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-3 pt-2">
              <Link
                href="/auth/register"
                className="px-5 py-3 rounded-xl bg-[#00F5D4] hover:brightness-110 text-slate-950 font-black text-sm shadow-lg shadow-[#00F5D4]/25 transition flex items-center gap-2"
              >
                <span>Bắt Đầu Với Gmail OTP</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/tools/periodic-table"
                className="px-5 py-3 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-[#00F5D4]/40 text-white font-bold text-sm transition flex items-center gap-2"
              >
                <TableProperties className="w-4 h-4 text-[#00F5D4]" />
                <span>Bảng Tuần Hoàn 118 Nguyên Tố</span>
              </Link>
              <Link
                href="/tools/chem-reference"
                className="px-4 py-3 rounded-xl bg-slate-900/80 hover:bg-slate-800 border border-[#8B5CF6]/40 text-purple-300 font-semibold text-sm transition flex items-center gap-2"
              >
                <Droplets className="w-4 h-4 text-purple-400" />
                <span>Tính Tan & Điện Hóa</span>
              </Link>
            </div>
          </div>

          {/* Mô phỏng Vòng Benzen & Minh họa Phương trình Phản ứng */}
          <div className="w-full lg:w-[420px] space-y-4">
            <div className="p-5 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-3 shadow-xl">
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="text-[#00F5D4] font-bold flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  PHƯƠNG TRÌNH PHẢN ỨNG (KaTeX + mhchem):
                </span>
                <span className="text-slate-400">GDPT 2018</span>
              </div>
              <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 text-sm text-white overflow-x-auto text-center">
                <ChemFormula content="$$\ce{3Fe3O4 + 28HNO3 -> 9Fe(NO3)3 + NO ^ + 14H2O}$$" />
              </div>
              <div className="text-[11px] text-slate-400 font-mono">
                <ChemFormula content="✓ Nhận diện chính xác ký hiệu kết tủa $\downarrow$, chất khí bay hơi $\uparrow$, điều kiện nhiệt độ $t^\circ$ và mũi tên thuận nghịch $\rightleftharpoons$." />
              </div>
            </div>

            {/* Thống kê nhanh CSDL */}
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 rounded-xl bg-slate-900/70 border border-[#00F5D4]/30 text-center">
                <div className="text-xs text-slate-400 font-mono">Chuyên đề IUPAC</div>
                <div className="text-xl font-black text-[#00F5D4]">{topics.length} Chuyên đề</div>
              </div>
              <div className="p-3 rounded-xl bg-slate-900/70 border border-[#FF2A85]/30 text-center">
                <div className="text-xs text-slate-400 font-mono">Ngân hàng Câu hỏi 2025</div>
                <div className="text-xl font-black text-[#FF2A85]">{questionCount} Câu (3 Phần)</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 2. KIẾN TRÚC 3 PHÂN LUỒNG ĐỘC LẬP (TRI-PORTAL ARCHITECTURE)                */}
      {/* ========================================================================= */}
      <section className="space-y-6">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <span className="text-xs font-mono font-bold text-[#00F5D4] uppercase tracking-wider">
            TRI-PORTAL ARCHITECTURE • PHÂN TÁCH ROLE-BASED ACCESS
          </span>
          <h2 className="text-2xl sm:text-3xl font-black text-white">
            3 Phân Luồng Truy Cập Độc Lập Chuyên Biệt
          </h2>
          <p className="text-xs sm:text-sm text-slate-400">
            Hệ thống phân quyền nghiêm ngặt qua Middleware bảo mật và cơ chế khóa phiên 1 thiết bị tức thời.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* PHÂN LUỒNG 1: HỌC SINH */}
          <div className="lab-glass-card rounded-3xl p-6 border border-[#00F5D4]/40 flex flex-col justify-between hover:border-[#00F5D4] transition duration-300 group">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="w-12 h-12 rounded-2xl bg-[#00F5D4]/20 border border-[#00F5D4]/40 flex items-center justify-center text-[#00F5D4] group-hover:scale-110 transition">
                  <GraduationCap className="w-6 h-6" />
                </div>
                <span className="text-xs font-mono font-bold px-2.5 py-0.5 rounded-full bg-[#00F5D4]/15 text-[#00F5D4] border border-[#00F5D4]/30">
                  ROLE: STUDENT
                </span>
              </div>

              <div>
                <h3 className="text-xl font-black text-white">Phân Luồng Học Sinh</h3>
                <p className="text-xs text-slate-300 mt-1">
                  Định tuyến: <code className="text-[#00F5D4] font-mono">/student/*</code>
                </p>
              </div>

              <ul className="space-y-2 text-xs text-slate-300 font-mono">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#00F5D4]" />
                  <span>Dashboard cá nhân hóa theo Lớp 10, 11, 12</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#00F5D4]" />
                  <span>Phòng thi Tốt nghiệp THPT 2025 chuẩn 3 phần</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#00F5D4]" />
                  <span>Gia sư AI Socratic (Phương pháp Bảo toàn)</span>
                </li>
              </ul>
            </div>

            <div className="pt-6 border-t border-slate-800/80 mt-6">
              <Link
                href="/student/dashboard"
                className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-[#00F5D4] hover:text-slate-950 text-white font-bold text-xs font-mono transition flex items-center justify-center gap-2 border border-[#00F5D4]/40 cursor-pointer"
              >
                <span>Vào Cổng Học Sinh</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          {/* PHÂN LUỒNG 2: GIÁO VIÊN */}
          <div className="lab-glass-card-purple rounded-3xl p-6 border border-[#8B5CF6]/40 flex flex-col justify-between hover:border-[#8B5CF6] transition duration-300 group">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="w-12 h-12 rounded-2xl bg-[#8B5CF6]/20 border border-[#8B5CF6]/40 flex items-center justify-center text-[#8B5CF6] group-hover:scale-110 transition">
                  <Users className="w-6 h-6" />
                </div>
                <span className="text-xs font-mono font-bold px-2.5 py-0.5 rounded-full bg-[#8B5CF6]/15 text-purple-300 border border-[#8B5CF6]/30">
                  ROLE: TEACHER
                </span>
              </div>

              <div>
                <h3 className="text-xl font-black text-white">Phân Luồng Giáo Viên</h3>
                <p className="text-xs text-slate-300 mt-1">
                  Định tuyến: <code className="text-purple-300 font-mono">/teacher/*</code>
                </p>
              </div>

              <ul className="space-y-2 text-xs text-slate-300 font-mono">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-purple-400" />
                  <span>Soạn thảo đề thi Live Preview KaTeX + mhchem</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-purple-400" />
                  <span>AI Exam Generator sinh đề chuẩn ma trận 2025</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-purple-400" />
                  <span>Phân tích phổ điểm & mệnh đề Đúng/Sai hay mắc bẫy</span>
                </li>
              </ul>
            </div>

            <div className="pt-6 border-t border-slate-800/80 mt-6">
              <Link
                href="/teacher/dashboard"
                className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-[#8B5CF6] hover:text-white text-white font-bold text-xs font-mono transition flex items-center justify-center gap-2 border border-[#8B5CF6]/40 cursor-pointer"
              >
                <span>Vào Cổng Giáo Viên</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          {/* PHÂN LUỒNG 3: CỔNG RIÊNG ADMIN (BẢO MẬT CAO) */}
          <div className="lab-glass-card-pink rounded-3xl p-6 border border-[#FF2A85]/50 flex flex-col justify-between hover:border-[#FF2A85] transition duration-300 group shadow-lg shadow-[#FF2A85]/10">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="w-12 h-12 rounded-2xl bg-[#FF2A85]/20 border border-[#FF2A85]/50 flex items-center justify-center text-[#FF2A85] group-hover:scale-110 transition">
                  <ShieldAlert className="w-6 h-6 animate-pulse" />
                </div>
                <span className="text-xs font-mono font-bold px-2.5 py-0.5 rounded-full bg-[#FF2A85]/20 text-[#FF2A85] border border-[#FF2A85]/50">
                  PORTAL RIÊNG: ADMIN
                </span>
              </div>

              <div>
                <h3 className="text-xl font-black text-white flex items-center gap-2">
                  <span>Cổng Riêng Admin</span>
                  <Lock className="w-4 h-4 text-[#FF2A85]" />
                </h3>
                <p className="text-xs text-slate-300 mt-1">
                  Định tuyến biệt lập: <code className="text-[#FF2A85] font-mono">/admin-portal/*</code>
                </p>
              </div>

              <ul className="space-y-2 text-xs text-slate-300 font-mono">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#FF2A85]" />
                  <span>Giám sát thời gian thực phiên hoạt động (Real-time)</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#FF2A85]" />
                  <span>Khóa 1-Device Lock & Thu hồi phiên cưỡng bức</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#FF2A85]" />
                  <span>Audit Logs & Cảnh báo an ninh Gmail tức thì</span>
                </li>
              </ul>
            </div>

            <div className="pt-6 border-t border-slate-800/80 mt-6">
              <Link
                href="/admin-portal/dashboard"
                className="w-full py-2.5 rounded-xl bg-gradient-to-r from-rose-900/80 to-[#FF2A85] hover:brightness-110 text-white font-black text-xs font-mono transition flex items-center justify-center gap-2 shadow-md shadow-[#FF2A85]/25 cursor-pointer"
              >
                <ShieldAlert className="w-4 h-4" />
                <span>Vào Cổng Riêng Admin →</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 3. CÔNG CỤ TRA CỨU HÓA HỌC TƯƠNG TÁC (INTERACTIVE CHEMICAL TOOLS)          */}
      {/* ========================================================================= */}
      <section className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="text-xs font-mono font-bold text-[#00F5D4] uppercase tracking-wider">
              INTERACTIVE TOOLS
            </span>
            <h2 className="text-2xl font-black text-white">
              Công Cụ Tra Cứu Hóa Học Trực Quan
            </h2>
          </div>
          <div className="text-xs font-mono text-slate-400">
            Dữ liệu Hóa học chính xác 100% theo chương trình GDPT 2018
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Tool Card 1: Bảng Tuần Hoàn */}
          <Link
            href="/tools/periodic-table"
            className="group lab-glass-card rounded-3xl p-6 border border-[#00F5D4]/40 hover:border-[#00F5D4] transition duration-300 block space-y-4"
          >
            <div className="flex items-center justify-between">
              <div className="w-12 h-12 rounded-2xl bg-[#00F5D4]/15 border border-[#00F5D4]/40 flex items-center justify-center text-[#00F5D4] group-hover:scale-105 transition">
                <TableProperties className="w-6 h-6" />
              </div>
              <span className="text-xs font-mono font-bold text-[#00F5D4]">
                118 NGUYÊN TỐ →
              </span>
            </div>
            <div>
              <h3 className="text-xl font-bold text-white group-hover:text-[#00F5D4] transition">
                Bảng Tuần Hoàn Tương Tác Chuẩn GDPT 2018
              </h3>
              <p className="text-xs text-slate-300 mt-2 leading-relaxed">
                Đầy đủ 118 nguyên tố hóa học, phân nhóm màu sắc rõ ràng, tích hợp{" "}
                <strong className="text-[#00F5D4]">phát âm tiếng Anh chuẩn Web Speech API</strong>{" "}
                (Sodium, Potassium, Iron, Copper, Aluminium...), cấu hình electron, độ âm điện và phản ứng đặc trưng THPT.
              </p>
            </div>
          </Link>

          {/* Tool Card 2: Bảng Tính Tan & Dãy Điện Hóa */}
          <Link
            href="/tools/chem-reference"
            className="group lab-glass-card rounded-3xl p-6 border border-[#8B5CF6]/40 hover:border-[#8B5CF6] transition duration-300 block space-y-4"
          >
            <div className="flex items-center justify-between">
              <div className="w-12 h-12 rounded-2xl bg-[#8B5CF6]/15 border border-[#8B5CF6]/40 flex items-center justify-center text-[#8B5CF6] group-hover:scale-105 transition">
                <Droplets className="w-6 h-6" />
              </div>
              <span className="text-xs font-mono font-bold text-purple-300">
                QUY TẮC ALPHA & PIN GALVANI →
              </span>
            </div>
            <div>
              <h3 className="text-xl font-bold text-white group-hover:text-purple-300 transition">
                Bảng Tính Tan, Màu Kết Tủa & Dãy Điện Hóa
              </h3>
              <p className="text-xs text-slate-300 mt-2 leading-relaxed">
                Click giao điểm Cation x Anion để xem màu kết tủa thực tế (AgCl trắng, Cu(OH)₂ xanh lam, Fe(OH)₃ nâu đỏ) kèm công cụ{" "}
                <strong className="text-purple-300">mô phỏng quy tắc Alpha (α)</strong> và tính sức điện động chuẩn của Pin Galvani (E°pin).
              </p>
            </div>
          </Link>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 4. COMPONENT ĐẶC TRƯNG: ỐNG CHUẨN ĐỘ & BÌNH ERLENMEYER TIẾN ĐỘ            */}
      {/* ========================================================================= */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <span>Mô Phỏng Tiến Độ Chuẩn Độ Hóa Học</span>
            <span className="text-xs font-mono font-normal text-slate-400">
              (TitrationProgressBar Component)
            </span>
          </h2>
          <span className="text-xs font-mono text-[#00F5D4]">
            Meniscus & Phenolphthalein Indicator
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
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-bold text-white">
            Chuyên Đề Hóa Học THPT (Periodic Element Cards — Chuẩn Danh Pháp IUPAC)
          </h2>
          <span className="text-xs font-mono text-slate-400">
            {topics.length} chuyên đề đã cấu hình
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {topics.map((topic) => {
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
                colorAccent={topic.colorAccent}
                iupacTerms={parsedIupac}
                href={`/student/learn`}
              />
            );
          })}
        </div>
      </section>
    </main>
  );
}
