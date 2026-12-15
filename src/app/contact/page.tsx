import React from "react";
import type { Metadata } from "next";
import { Mail, Phone, MapPin, Clock } from "lucide-react";
import { ContactForm } from "./ContactForm";

export const metadata: Metadata = {
  title: "Liên hệ & Hỗ trợ kỹ thuật",
  description:
    "Thông tin liên hệ chính thức của ChemVerse VN. Hỗ trợ giải đáp thắc mắc về tài khoản, đề thi, chuyên đề Hóa học GDPT 2018 và hợp tác trường học.",
  alternates: {
    canonical: "/contact",
  },
  openGraph: {
    title: "Liên hệ đội ngũ ChemVerse VN",
    description:
      "Kênh hỗ trợ chính thức qua Hotline, Email và Văn phòng làm việc ChemVerse VN.",
    url: "https://chem-verse-vn.vercel.app/contact",
    type: "website",
  },
};

export default function ContactPage() {
  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-6 py-12 sm:py-16 space-y-10">
      {/* 1. Header */}
      <section className="surface-card rounded-3xl p-8 sm:p-12 space-y-4">
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-ink tracking-tight leading-tight">
          Liên hệ đội ngũ ChemVerse VN
        </h1>
        <p className="text-ink-secondary text-base leading-relaxed max-w-2xl">
          Bạn cần giải đáp về câu hỏi trắc nghiệm, phản hồi lỗi đề thi hoặc trao đổi hợp tác triển
          khai cho trường học? Đội ngũ ChemVerse VN tiếp nhận và phản hồi trong vòng 24 giờ làm
          việc.
        </p>
      </section>

      {/* 2. Thông tin trực tiếp & Biểu mẫu */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        {/* Cột trái: Thông tin liên hệ */}
        <div className="lg:col-span-5 surface-card rounded-3xl p-6 sm:p-8 flex flex-col gap-6 min-w-0">
          <h2 className="font-display text-xl font-bold text-ink tracking-tight">
            Thông tin trụ sở và hỗ trợ
          </h2>

          <div className="flex-1 flex flex-col justify-between gap-4">
            <div className="bg-subtle rounded-2xl p-4 flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-accent-soft text-accent-ink flex items-center justify-center shrink-0">
                <MapPin className="w-5 h-5 shrink-0" />
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="font-semibold text-ink text-sm">Địa chỉ trụ sở chính</h3>
                <p className="text-ink-secondary text-sm mt-1 leading-relaxed">
                  Tòa nhà ChemVerse Tech, Số 1 Đại Cồ Việt, Phường Bách Khoa, Quận Hai Bà Trưng,
                  Thành phố Hà Nội, Việt Nam.
                </p>
                <span className="text-xs text-ink-muted tabular-nums mt-1 block">
                  Mã bưu chính: 100000
                </span>
              </div>
            </div>

            <div className="bg-subtle rounded-2xl p-4 flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-copper-soft text-copper-ink flex items-center justify-center shrink-0">
                <Mail className="w-5 h-5 shrink-0" />
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="font-semibold text-ink text-sm">Hộp thư điện tử</h3>
                <div className="mt-1 space-y-1 text-sm text-ink-secondary">
                  <p>
                    Hỗ trợ kỹ thuật:{" "}
                    <a
                      href="mailto:support@chemverse.vn"
                      className="text-accent hover:text-accent-hover hover:underline break-all font-medium"
                    >
                      support@chemverse.vn
                    </a>
                  </p>
                  <p>
                    Ban biên tập đề:{" "}
                    <a
                      href="mailto:academic@chemverse.vn"
                      className="text-accent hover:text-accent-hover hover:underline break-all font-medium"
                    >
                      academic@chemverse.vn
                    </a>
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-subtle rounded-2xl p-4 flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-success-soft text-success-ink flex items-center justify-center shrink-0">
                <Phone className="w-5 h-5 shrink-0" />
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="font-semibold text-ink text-sm">Đường dây nóng (Hotline)</h3>
                <p className="text-ink font-medium text-sm mt-1 tabular-nums">+84-24-3869-2025</p>
                <p className="text-xs text-ink-muted mt-1">
                  Phục vụ từ Thứ Hai đến Thứ Bảy hàng tuần.
                </p>
              </div>
            </div>

            <div className="bg-subtle rounded-2xl p-4 flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-warning-soft text-warning-ink flex items-center justify-center shrink-0">
                <Clock className="w-5 h-5 shrink-0" />
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="font-semibold text-ink text-sm">Thời gian hoạt động</h3>
                <p className="text-ink-secondary text-sm mt-1 tabular-nums">
                  08:00 – 21:00 (GMT+7, Thứ 2 – Thứ 7)
                </p>
                <p className="text-xs text-ink-muted mt-1">
                  Hệ thống đề thi trực tuyến và trợ lý AI Socratic hoạt động liên tục 24/7.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Cột phải: Biểu mẫu gửi tin nhắn */}
        <div className="lg:col-span-7 surface-card rounded-3xl p-6 sm:p-8 flex flex-col gap-6 min-w-0">
          <div className="space-y-1.5">
            <h2 className="font-display text-xl font-bold text-ink tracking-tight">
              Gửi tin nhắn cho ban quản trị
            </h2>
            <p className="text-sm text-ink-secondary">
              Điền thông tin bên dưới để gửi phản hồi, đóng góp đề thi hoặc báo cáo lỗi trong bài
              giảng.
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
