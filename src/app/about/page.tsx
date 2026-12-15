import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { Award, ArrowRight, FlaskConical } from "lucide-react";

export const metadata: Metadata = {
  title: "Giới thiệu dự án & Sứ mệnh giáo dục",
  description:
    "Tìm hiểu về ChemVerse VN — Nền tảng học tập, ôn luyện và làm chủ môn Hóa học THPT theo chuẩn Chương trình GDPT 2018 và cấu trúc đề thi Tốt nghiệp THPT mới từ năm 2025.",
  alternates: {
    canonical: "/about",
  },
  openGraph: {
    title: "Về ChemVerse VN — Nền tảng Hóa học THPT chuẩn 2025",
    description:
      "Sứ mệnh đổi mới phương pháp học Hóa học THPT với mô hình 3D, phòng lab ảo và gia sư AI Socratic theo chuẩn GDPT 2018.",
    url: "https://chem-verse-vn.vercel.app/about",
    type: "website",
  },
};

export default function AboutPage() {
  return (
    <main className="max-w-4xl mx-auto px-4 sm:px-6 py-12 sm:py-16 space-y-12">
      {/* 1. Header */}
      <section className="surface-card rounded-3xl p-8 sm:p-12 space-y-4">
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-ink tracking-tight leading-tight">
          Hệ sinh thái học tập Hóa học THPT theo chuẩn đề thi 2025
        </h1>
        <p className="text-ink-secondary text-base leading-relaxed max-w-3xl">
          ChemVerse VN được phát triển nhằm hỗ trợ học sinh và giáo viên Trung học Phổ thông tại
          Việt Nam tiếp cận môn Hóa học một cách trực quan, khoa học, giảm học vẹt thông qua mô
          hình phân tử 3D, phòng thí nghiệm ảo và trợ lý AI gợi mở Socratic.
        </p>
      </section>

      {/* 2. Sứ mệnh & Triết lý giáo dục */}
      <section className="space-y-6">
        <h2 className="font-display text-2xl font-bold text-ink tracking-tight">
          Sứ mệnh và triết lý giáo dục
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="surface-card p-6 space-y-3">
            <div className="w-10 h-10 shrink-0 rounded-xl bg-copper-soft text-copper-ink flex items-center justify-center">
              <FlaskConical className="w-5 h-5 shrink-0" />
            </div>
            <h3 className="font-display text-lg font-semibold text-ink">
              Trực quan hóa thế giới vi mô
            </h3>
            <p className="text-sm text-ink-secondary leading-relaxed">
              Các khái niệm trừu tượng như obitan nguyên tử, liên kết cộng hóa trị, cơ chế phản
              ứng hữu cơ hay chuyển dịch cân bằng Le Chatelier được mô phỏng sinh động qua không
              gian 3D và thí nghiệm tương tác.
            </p>
          </div>

          <div className="surface-card p-6 space-y-3">
            <div className="w-10 h-10 shrink-0 rounded-xl bg-accent-soft text-accent-ink flex items-center justify-center">
              <Award className="w-5 h-5 shrink-0" />
            </div>
            <h3 className="font-display text-lg font-semibold text-ink">
              Chuẩn hóa danh pháp quốc tế IUPAC
            </h3>
            <p className="text-sm text-ink-secondary leading-relaxed">
              Toàn bộ bài giảng, bảng tuần hoàn 118 nguyên tố và ngân hàng câu hỏi áp dụng danh
              pháp tiếng Anh hóa học theo Chương trình GDPT 2018 (Sodium, Potassium, Copper, Iron,
              Acetic acid...) kèm phiên âm chuẩn.
            </p>
          </div>
        </div>
      </section>

      {/* 3. Bám sát đề thi Tốt nghiệp THPT 2025 */}
      <section className="surface-card rounded-3xl p-8 space-y-6">
        <div className="space-y-2">
          <h2 className="font-display text-2xl font-bold text-ink tracking-tight">
            Đồng hành cùng kỳ thi Tốt nghiệp THPT từ năm 2025
          </h2>
          <p className="text-ink-secondary text-base leading-relaxed">
            Từ năm 2025, kỳ thi Tốt nghiệp THPT của Bộ Giáo dục và Đào tạo áp dụng cấu trúc đề
            mới gồm 28 câu hỏi chia làm 3 phần. ChemVerse VN bám sát ma trận đánh giá này:
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-5 rounded-xl bg-subtle space-y-2">
            <div className="flex items-center justify-between text-xs font-semibold text-accent-ink">
              <span>Phần I</span>
              <span className="tabular-nums">18 câu</span>
            </div>
            <h3 className="font-semibold text-ink text-sm">Trắc nghiệm nhiều lựa chọn</h3>
            <p className="text-sm text-ink-secondary leading-relaxed">
              Kiểm tra kiến thức cốt lõi, mức độ nhận biết và thông hiểu các chuyên đề Hóa 10, 11,
              12.
            </p>
          </div>

          <div className="p-5 rounded-xl bg-subtle space-y-2">
            <div className="flex items-center justify-between text-xs font-semibold text-copper-ink">
              <span>Phần II</span>
              <span className="tabular-nums">4 câu</span>
            </div>
            <h3 className="font-semibold text-ink text-sm">Trắc nghiệm Đúng / Sai</h3>
            <p className="text-sm text-ink-secondary leading-relaxed">
              Mỗi câu gồm 4 ý (a, b, c, d) tính điểm lũy tiến, yêu cầu phân tích dữ kiện và liên
              hệ thực tiễn.
            </p>
          </div>

          <div className="p-5 rounded-xl bg-subtle space-y-2">
            <div className="flex items-center justify-between text-xs font-semibold text-sodium-ink">
              <span>Phần III</span>
              <span className="tabular-nums">6 câu</span>
            </div>
            <h3 className="font-semibold text-ink text-sm">Trắc nghiệm trả lời ngắn</h3>
            <p className="text-sm text-ink-secondary leading-relaxed">
              Điền kết quả số sau khi vận dụng các định luật bảo toàn khối lượng, mol, electron và
              điện tích.
            </p>
          </div>
        </div>
      </section>

      {/* 4. Đội ngũ & Cam kết chất lượng */}
      <section className="space-y-5">
        <h2 className="font-display text-2xl font-bold text-ink tracking-tight">
          Đội ngũ phát triển và cam kết chất lượng
        </h2>
        <p className="text-base text-ink-secondary leading-relaxed">
          Được xây dựng bởi nhóm kỹ sư công nghệ giáo dục và giáo viên giảng dạy Hóa học THPT,
          ChemVerse VN duy trì miễn phí các công cụ học tập cộng đồng, cập nhật thường xuyên ngân
          hàng câu hỏi theo 3 bộ sách Kết nối tri thức, Chân trời sáng tạo và Cánh diều.
        </p>
        <div className="flex flex-wrap items-center gap-4 pt-2">
          <Link href="/student/learn" className="btn-primary">
            <span>Khám phá lộ trình học</span>
            <ArrowRight className="w-4 h-4 shrink-0" />
          </Link>
          <Link href="/contact" className="btn-secondary">
            <span>Liên hệ với chúng tôi</span>
          </Link>
        </div>
      </section>
    </main>
  );
}
