import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { Atom, BookOpen, CheckCircle2, Award, Users, ShieldCheck, ArrowRight, Sparkles } from "lucide-react";

export const metadata: Metadata = {
  title: "Giới Thiệu Dự Án & Sứ Mệnh Giáo Dục",
  description:
    "Tìm hiểu về ChemVerse VN — Nền tảng học tập, ôn luyện và làm chủ môn Hóa học THPT theo chuẩn Chương trình GDPT 2018 và cấu trúc đề thi Tốt nghiệp THPT mới từ năm 2025.",
  alternates: {
    canonical: "/about",
  },
  openGraph: {
    title: "Về ChemVerse VN — Nền Tảng Hóa Học THPT Chuẩn 2025",
    description:
      "Sứ mệnh đổi mới phương pháp học Hóa học THPT với mô hình 3D, phòng lab ảo và gia sư AI Socratic theo chuẩn GDPT 2018.",
    url: "https://chem-verse-vn.vercel.app/about",
    type: "website",
  },
};

export default function AboutPage() {
  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-6 py-12 sm:py-16 space-y-12">
      {/* 1. Header Banner */}
      <section className="lab-glass-card rounded-3xl p-8 sm:p-12 text-center flex flex-col items-center gap-4">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-[#00F5D4]/10 text-[#00F5D4] border border-[#00F5D4]/20">
          <Atom className="w-4 h-4 animate-spin-slow shrink-0" />
          <span>Về Chúng Tôi — ChemVerse VN</span>
        </div>
        <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-white tracking-tight leading-tight">
          Hệ Sinh Thái Số Hóa Hóa Học THPT &amp; Đề Thi Chuẩn 2025
        </h1>
        <p className="text-slate-300 text-sm sm:text-base leading-relaxed max-w-3xl mx-auto font-normal">
          ChemVerse VN được phát triển với sứ mệnh hỗ trợ học sinh và giáo viên Trung học Phổ thông tại Việt Nam tiếp cận môn Hóa học một cách trực quan, khoa học, loại bỏ rào cản học vẹt nhờ công nghệ tương tác 3D, phòng thí nghiệm ảo và trợ lý AI Socratic.
        </p>
      </section>

      {/* 2. Sứ Mệnh & Tầm Nhìn */}
      <section className="space-y-6">
        <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
          Sứ Mệnh &amp; Triết Lý Giáo Dục Của ChemVerse VN
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-slate-900/60 backdrop-blur-xl border border-white/10 rounded-2xl p-6 space-y-3">
            <div className="w-10 h-10 shrink-0 rounded-xl bg-[#00F5D4]/15 border border-[#00F5D4]/30 flex items-center justify-center text-[#00F5D4]">
              <Sparkles className="w-5 h-5 shrink-0" />
            </div>
            <h3 className="text-lg font-bold text-white">Trực Quan Hóa Thế Giới Vi Mô</h3>
            <p className="text-sm text-slate-300 leading-relaxed">
              Các khái niệm trừu tượng như obitan nguyên tử, liên kết cộng hóa trị, cơ chế phản ứng hữu cơ hay chuyển dịch cân bằng Le Chatelier được mô phỏng sinh động qua đồ họa 3D không gian ba chiều và tương tác kéo thả.
            </p>
          </div>

          <div className="bg-slate-900/60 backdrop-blur-xl border border-white/10 rounded-2xl p-6 space-y-3">
            <div className="w-10 h-10 shrink-0 rounded-xl bg-purple-500/15 border border-purple-500/30 flex items-center justify-center text-purple-400">
              <Award className="w-5 h-5 shrink-0" />
            </div>
            <h3 className="text-lg font-bold text-white">Chuẩn Hóa Danh Pháp Quốc Tế IUPAC</h3>
            <p className="text-sm text-slate-300 leading-relaxed">
              Toàn bộ hệ thống bài giảng, bảng tuần hoàn và câu hỏi đều áp dụng chuẩn danh pháp tiếng Anh hóa học theo quy định mới của Chương trình GDPT 2018 (Sodium, Potassium, Copper, Iron, Acetic acid...), đi kèm phiên âm ngữ âm chuẩn.
            </p>
          </div>
        </div>
      </section>

      {/* 3. Bám Sát Đề Thi Tốt Nghiệp THPT 2025 */}
      <section className="bg-slate-900/40 border border-white/10 rounded-3xl p-8 space-y-6">
        <h2 className="text-2xl font-black text-white tracking-tight">
          Đồng Hành Cùng Kỳ Thi Tốt Nghiệp THPT Từ Năm 2025
        </h2>
        <p className="text-slate-300 text-sm leading-relaxed">
          Từ năm 2025, kỳ thi Tốt nghiệp THPT của Bộ Giáo dục &amp; Đào tạo áp dụng định dạng đề thi mới toàn diện. ChemVerse VN là nền tảng tiên phong xây dựng cấu trúc thi chuẩn xác:
        </p>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
          <div className="p-4 rounded-xl bg-white/5 border border-white/10 space-y-2">
            <span className="text-xs font-bold text-[#00F5D4] uppercase">Phần I</span>
            <h3 className="font-bold text-white">18 Câu Trắc Nghiệm Nhiều Lựa Chọn</h3>
            <p className="text-xs text-slate-400">Kiểm tra kiến thức cốt lõi, nhận biết và thông hiểu chuyên đề Hóa 10, 11, 12.</p>
          </div>
          <div className="p-4 rounded-xl bg-white/5 border border-white/10 space-y-2">
            <span className="text-xs font-bold text-purple-400 uppercase">Phần II</span>
            <h3 className="font-bold text-white">4 Câu Trắc Nghiệm Đúng / Sai</h3>
            <p className="text-xs text-slate-400">Mỗi câu gồm 4 lệnh nhỏ (a, b, c, d) đòi hỏi tư duy phân tích sâu và kiến thức liên môn.</p>
          </div>
          <div className="p-4 rounded-xl bg-white/5 border border-white/10 space-y-2">
            <span className="text-xs font-bold text-sky-400 uppercase">Phần III</span>
            <h3 className="font-bold text-white">6 Câu Trắc Nghiệm Trả Lời Ngắn</h3>
            <p className="text-xs text-slate-400">Điền số hoặc giá trị đo đạc sau khi tính toán bảo toàn (khối lượng, mol, electron, điện tích).</p>
          </div>
        </div>
      </section>

      {/* 4. Đội Ngũ & Cam Kết Chất Lượng */}
      <section className="space-y-6">
        <h2 className="text-2xl font-black text-white tracking-tight">
          Đội Ngũ Phát Triển &amp; Cam Kết Chất Lượng
        </h2>
        <p className="text-sm text-slate-300 leading-relaxed">
          Được khởi xướng bởi nhóm kỹ sư công nghệ giáo dục và các chuyên gia giảng dạy Hóa học giàu kinh nghiệm, ChemVerse VN cam kết duy trì nền tảng hoàn toàn miễn phí cho các công cụ học tập cộng đồng, không ngừng cập nhật ngân hàng câu hỏi và thuật toán phân tích năng lực học sinh.
        </p>
        <div className="flex flex-wrap items-center gap-4 pt-4">
          <Link
            href="/student/learn"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-[#00F5D4] to-cyan-400 text-slate-950 font-bold text-sm hover:brightness-110 shadow-lg shadow-[#00F5D4]/20 transition"
          >
            <span>Trải Nghiệm Lộ Trình Học</span>
            <ArrowRight className="w-4 h-4 shrink-0" />
          </Link>
          <Link
            href="/contact"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-white font-medium text-sm transition"
          >
            <span>Liên Hệ Với Chúng Tôi</span>
          </Link>
        </div>
      </section>
    </main>
  );
}
