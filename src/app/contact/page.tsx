import React from "react";
import type { Metadata } from "next";
import { Mail, Phone, MapPin, Clock, MessageSquare } from "lucide-react";
import { ContactForm } from "./ContactForm";

export const metadata: Metadata = {
  title: "Liên Hệ & Hỗ Trợ Kỹ Thuật",
  description:
    "Thông tin liên hệ chính thức của ChemVerse VN. Hỗ trợ giải đáp thắc mắc về tài khoản, đề thi, chuyên đề Hóa học GDPT 2018 và hợp tác trường học.",
  alternates: {
    canonical: "/contact",
  },
  openGraph: {
    title: "Liên Hệ Đội Ngũ ChemVerse VN",
    description: "Kênh hỗ trợ chính thức qua Hotline, Email và Văn phòng làm việc ChemVerse VN.",
    url: "https://chem-verse-vn.vercel.app/contact",
    type: "website",
  },
};

export default function ContactPage() {
  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-6 py-12 sm:py-16 space-y-12">
      {/* 1. Header Banner */}
      <section className="lab-glass-card rounded-3xl p-8 sm:p-12 text-center flex flex-col items-center gap-4">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-[#00F5D4]/10 text-[#00F5D4] border border-[#00F5D4]/20 mb-1">
          <MessageSquare className="w-4 h-4 shrink-0" />
          <span>Kênh Tiếp Nhận Ý Kiến &amp; Hỗ Trợ</span>
        </div>
        <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-white tracking-tight leading-tight">
          Liên Hệ Đội Ngũ ChemVerse VN
        </h1>
        <p className="text-slate-300 text-sm sm:text-base leading-relaxed max-w-2xl mx-auto font-normal">
          Bạn cần giải đáp về câu hỏi trắc nghiệm, phản hồi lỗi đề thi hoặc mong muốn hợp tác tích hợp nền tảng vào trường học? Đội ngũ ChemVerse VN luôn sẵn sàng lắng nghe và phản hồi trong vòng 24 giờ làm việc.
        </p>
      </section>

      {/* 2. Grid Thông Tin Trực Tiếp & Form Gửi Ý Kiến */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        {/* Cột trái: Thông tin liên hệ chính thức */}
        <div className="lg:col-span-5 bg-slate-900/60 border border-white/10 rounded-3xl p-6 sm:p-8 h-full flex flex-col gap-6 min-w-0">
          <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight">
            Thông Tin Trụ Sở &amp; Hỗ Trợ Khách Hàng
          </h2>

          <div className="flex-1 flex flex-col justify-between gap-4 text-sm">
            <div className="bg-slate-950/60 border border-white/10 rounded-2xl p-5 flex items-start gap-4">
              <div className="w-10 h-10 rounded-xl bg-[#00F5D4]/15 border border-[#00F5D4]/30 flex items-center justify-center text-[#00F5D4] shrink-0">
                <MapPin className="w-5 h-5 shrink-0" />
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="font-bold text-white text-base">Địa Chỉ Trụ Sở Chính</h3>
                <p className="text-slate-300 text-xs sm:text-sm mt-1.5 leading-relaxed">
                  Tòa nhà ChemVerse Tech, Số 1 Đại Cồ Việt, Phường Bách Khoa, Quận Hai Bà Trưng, Thành phố Hà Nội, Việt Nam.
                </p>
                <span className="text-[11px] text-slate-400 font-mono mt-1.5 block">Mã bưu chính: 100000</span>
              </div>
            </div>

            <div className="bg-slate-950/60 border border-white/10 rounded-2xl p-5 flex items-start gap-4">
              <div className="w-10 h-10 rounded-xl bg-purple-500/15 border border-purple-500/30 flex items-center justify-center text-purple-400 shrink-0">
                <Mail className="w-5 h-5 shrink-0" />
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="font-bold text-white text-base">Hộp Thư Điện Tử</h3>
                <div className="mt-1.5 space-y-1.5">
                  <p className="text-slate-300 text-xs sm:text-sm">
                    Hỗ trợ kỹ thuật: <a href="mailto:support@chemverse.vn" className="text-[#00F5D4] hover:underline break-all">support@chemverse.vn</a>
                  </p>
                  <p className="text-slate-300 text-xs sm:text-sm">
                    Ban biên tập đề: <a href="mailto:academic@chemverse.vn" className="text-[#00F5D4] hover:underline break-all">academic@chemverse.vn</a>
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-slate-950/60 border border-white/10 rounded-2xl p-5 flex items-start gap-4">
              <div className="w-10 h-10 rounded-xl bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center text-cyan-400 shrink-0">
                <Phone className="w-5 h-5 shrink-0" />
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="font-bold text-white text-base">Đường Dây Nóng (Hotline)</h3>
                <p className="text-slate-300 text-xs sm:text-sm mt-1.5 font-mono">
                  +84-24-3869-2025
                </p>
                <p className="text-xs text-slate-400 mt-1.5">
                  Phục vụ các ngày trong tuần từ Thứ Hai đến Thứ Bảy.
                </p>
              </div>
            </div>

            <div className="bg-slate-950/60 border border-white/10 rounded-2xl p-5 flex items-start gap-4">
              <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0">
                <Clock className="w-5 h-5 shrink-0" />
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="font-bold text-white text-base">Thời Gian Hoạt Động</h3>
                <p className="text-slate-300 text-xs sm:text-sm mt-1.5">
                  08:00 – 21:00 (GMT+7, Thứ 2 – Thứ 7)
                </p>
                <p className="text-xs text-slate-400 mt-1.5">
                  Hệ thống đề thi online và Gia sư AI Socratic phục vụ 24/7 không gián đoạn.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Cột phải: Biểu mẫu gửi thư */}
        <div className="lg:col-span-7 bg-slate-900/60 border border-white/10 rounded-3xl p-6 sm:p-8 h-full flex flex-col gap-6 min-w-0">
          <div className="space-y-2">
            <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight">
              Gửi Tin Nhắn Trực Tiếp Cho Ban Quản Trị
            </h2>
            <p className="text-xs sm:text-sm text-slate-300">
              Điền thông tin bên dưới để gửi phản hồi, yêu cầu đóng góp đề thi hoặc báo cáo hiện tượng bất thường trong bài giảng.
            </p>
          </div>

          <div className="flex-1 flex flex-col">
            <ContactForm />
          </div>
        </div>
      </div>
    </main>
  );
}
