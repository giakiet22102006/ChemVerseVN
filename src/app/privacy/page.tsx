import React from "react";
import type { Metadata } from "next";
import { ShieldCheck, Lock, Eye, Database, FileText, CheckCircle2 } from "lucide-react";

export const metadata: Metadata = {
  title: "Chính Sách Bảo Mật Thông Tin & Quyền Riêng Tư",
  description:
    "Cam kết bảo vệ dữ liệu người dùng, tính minh bạch trong xử lý thông tin học sinh và giáo viên trên nền tảng ChemVerse VN theo quy định pháp luật Việt Nam.",
  alternates: {
    canonical: "/privacy",
  },
  openGraph: {
    title: "Chính Sách Bảo Mật ChemVerse VN",
    description: "Nguyên tắc bảo vệ dữ liệu học sinh, mã hóa phiên làm việc và bảo mật đề thi tại ChemVerse VN.",
    url: "https://chem-verse-vn.vercel.app/privacy",
    type: "website",
  },
};

export default function PrivacyPage() {
  return (
    <main className="max-w-4xl mx-auto px-4 sm:px-6 py-12 sm:py-16 space-y-12">
      {/* 1. Header Banner */}
      <section className="lab-glass-card rounded-3xl p-8 sm:p-12 text-center flex flex-col items-center gap-4">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-[#00F5D4]/10 text-[#00F5D4] border border-[#00F5D4]/20">
          <ShieldCheck className="w-4 h-4 shrink-0" />
          <span>Cam Kết An Ninh &amp; Riêng Tư</span>
        </div>
        <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-white tracking-tight leading-tight">
          Chính Sách Bảo Mật Thông Tin &amp; Quyền Riêng Tư
        </h1>
        <p className="text-slate-300 text-sm sm:text-base leading-relaxed max-w-2xl mx-auto font-normal">
          ChemVerse VN cam kết tối đa trong việc tôn trọng quyền riêng tư, an toàn dữ liệu và bảo mật học bạ số của mọi học sinh, giáo viên và phụ huynh khi tham gia học tập trên hệ thống.
        </p>
      </section>

      {/* 2. Nguyên Tắc Cốt Lõi */}
      <section className="space-y-6">
        <h2 className="text-2xl font-black text-white tracking-tight">
          1. Thu Thập Dữ Liệu Tối Thiểu Cần Thiết
        </h2>
        <p className="text-slate-300 text-sm leading-relaxed">
          Chúng tôi chỉ thu thập các trường thông tin cơ bản phục vụ cho việc định danh học tập và lưu trữ lịch sử làm bài thi của học sinh:
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
          <div className="bg-slate-900/60 border border-white/10 rounded-2xl p-5 space-y-2">
            <h3 className="font-bold text-white flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#00F5D4] shrink-0" />
              <span>Dữ Liệu Tài Khoản</span>
            </h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              Họ tên hiển thị, địa chỉ email dùng để kích hoạt tài khoản và mật khẩu được băm một chiều bằng thuật toán PBKDF2 / Bcrypt với muối ngẫu nhiên (salt). Mật khẩu gốc hoàn toàn không được lưu trữ.
            </p>
          </div>
          <div className="bg-slate-900/60 border border-white/10 rounded-2xl p-5 space-y-2">
            <h3 className="font-bold text-white flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-purple-400 shrink-0" />
              <span>Lịch Sử Tiến Trình Học Tập</span>
            </h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              Điểm số các bài thi thử 2025, tỷ lệ trả lời đúng câu hỏi trắc nghiệm, thời gian hoàn thành đề và các huy hiệu đạt được nhằm cung cấp biểu đồ năng lực cá nhân hóa cho học sinh.
            </p>
          </div>
        </div>
      </section>

      {/* 3. Cơ Chế Bảo Vệ Phiên & Chống Gian Lận */}
      <section className="space-y-6">
        <h2 className="text-2xl font-black text-white tracking-tight">
          2. Bảo Mật Phiên Đăng Nhập &amp; Chống Gian Lận Đề Thi
        </h2>
        <p className="text-slate-300 text-sm leading-relaxed">
          Nhằm đảm bảo tính công bằng trong các kỳ thi thử trực tuyến và ngăn chặn chiếm quyền tài khoản:
        </p>
        <ul className="space-y-3 text-sm text-slate-300">
          <li className="flex items-start gap-3">
            <Lock className="w-4 h-4 text-[#00F5D4] shrink-0 mt-1" />
            <span>
              <strong>Xác thực JWT Edge với HTTP-Only Cookie:</strong> Token phiên được ký số mã hóa và lưu trữ trong cookie bảo mật có cờ HttpOnly, SameSite=Strict và Secure, ngăn chặn tuyệt đối các cuộc tấn công XSS hoặc CSRF đánh cắp phiên.
            </span>
          </li>
          <li className="flex items-start gap-3">
            <Database className="w-4 h-4 text-purple-400 shrink-0 mt-1" />
            <span>
              <strong>Kiểm soát đăng nhập đồng thời:</strong> Mỗi tài khoản chỉ duy trì một phiên làm bài thi duy nhất. Nếu phát hiện hành vi đăng nhập trên thiết bị lạ trong thời gian diễn ra bài thi, hệ thống sẽ kích hoạt tính năng khóa bảo vệ khẩn cấp.
            </span>
          </li>
        </ul>
      </section>

      {/* 4. Cam Kết Không Bán Dữ Liệu */}
      <section className="space-y-6">
        <h2 className="text-2xl font-black text-white tracking-tight">
          3. Cam Kết Tuyệt Đối Không Thương Mại Hóa Dữ Liệu Học Sinh
        </h2>
        <div className="bg-slate-900/60 border border-white/10 rounded-2xl p-6 space-y-3">
          <h3 className="font-bold text-white">Tuân Thủ Nghị Định 13/2023/NĐ-CP</h3>
          <p className="text-sm text-slate-300 leading-relaxed">
            ChemVerse VN tuân thủ nghiêm ngặt các quy định về bảo vệ dữ liệu cá nhân theo Nghị định số 13/2023/NĐ-CP của Chính phủ Việt Nam. Chúng tôi cam kết:
          </p>
          <ul className="list-disc pl-5 list-outside space-y-1.5 text-xs text-slate-300">
            <li>Không bao giờ bán, cho thuê hoặc chia sẻ dữ liệu liên lạc của học sinh cho bên thứ ba vì mục đích tiếp thị hoặc quảng cáo.</li>
            <li>Học sinh và giáo viên có toàn quyền yêu cầu trích xuất toàn bộ dữ liệu học tập hoặc xóa vĩnh viễn tài khoản khỏi cơ sở dữ liệu bất cứ lúc nào.</li>
            <li>Dữ liệu thi cử của lớp học chỉ hiển thị đối với giáo viên phụ trách phòng thi được cấp quyền hợp lệ.</li>
          </ul>
        </div>
      </section>

      {/* 5. Cập Nhật & Thông Tin Pháp Lý */}
      <section className="border-t border-white/10 pt-8 text-xs text-slate-400 space-y-2">
        <p>Bản cập nhật mới nhất: Ngày 28 tháng 10 năm 2026.</p>
        <p>Mọi thắc mắc về quyền riêng tư, vui lòng gửi email về: <a href="mailto:privacy@chemverse.vn" className="text-[#00F5D4] hover:underline">privacy@chemverse.vn</a>.</p>
      </section>
    </main>
  );
}
