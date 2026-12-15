import React from "react";
import type { Metadata } from "next";
import { Lock, Database, CheckCircle2 } from "lucide-react";

export const metadata: Metadata = {
  title: "Chính sách bảo mật thông tin & Quyền riêng tư",
  description:
    "Cam kết bảo vệ dữ liệu người dùng, tính minh bạch trong xử lý thông tin học sinh và giáo viên trên nền tảng ChemVerse VN theo quy định pháp luật Việt Nam.",
  alternates: {
    canonical: "/privacy",
  },
  openGraph: {
    title: "Chính sách bảo mật ChemVerse VN",
    description:
      "Nguyên tắc bảo vệ dữ liệu học sinh, mã hóa phiên làm việc và bảo mật đề thi tại ChemVerse VN.",
    url: "https://chem-verse-vn.vercel.app/privacy",
    type: "website",
  },
};

export default function PrivacyPage() {
  return (
    <main className="max-w-4xl mx-auto px-4 sm:px-6 py-12 sm:py-16 space-y-12">
      {/* 1. Header */}
      <section className="surface-card rounded-3xl p-8 sm:p-12 space-y-4">
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-ink tracking-tight leading-tight">
          Chính sách bảo mật thông tin và quyền riêng tư
        </h1>
        <p className="text-ink-secondary text-base leading-relaxed max-w-2xl">
          ChemVerse VN tôn trọng quyền riêng tư, an toàn dữ liệu và bảo mật quá trình học tập của
          học sinh, giáo viên và phụ huynh khi sử dụng hệ thống.
        </p>
      </section>

      {/* 2. Thu thập dữ liệu tối thiểu */}
      <section className="space-y-5">
        <h2 className="font-display text-2xl font-bold text-ink tracking-tight">
          1. Thu thập dữ liệu tối thiểu cần thiết
        </h2>
        <p className="text-ink-secondary text-base leading-relaxed">
          Chúng tôi chỉ thu thập các thông tin cơ bản phục vụ định danh học tập và lưu trữ lịch
          sử làm bài thi của học sinh:
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="surface-card p-6 space-y-2.5">
            <h3 className="font-semibold text-ink text-base flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-accent shrink-0" />
              <span>Dữ liệu tài khoản</span>
            </h3>
            <p className="text-sm text-ink-secondary leading-relaxed">
              Họ tên hiển thị, địa chỉ email dùng để kích hoạt tài khoản và mật khẩu được băm một
              chiều bằng thuật toán PBKDF2 / Bcrypt với muối ngẫu nhiên (salt). Mật khẩu gốc không
              được lưu trữ.
            </p>
          </div>
          <div className="surface-card p-6 space-y-2.5">
            <h3 className="font-semibold text-ink text-base flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-copper-ink shrink-0" />
              <span>Lịch sử tiến trình học tập</span>
            </h3>
            <p className="text-sm text-ink-secondary leading-relaxed">
              Điểm số các bài thi thử 2025, tỷ lệ trả lời đúng câu hỏi trắc nghiệm, thời gian hoàn
              thành đề và các huy hiệu đạt được để xây dựng biểu đồ năng lực cá nhân.
            </p>
          </div>
        </div>
      </section>

      {/* 3. Bảo vệ phiên & Chống gian lận */}
      <section className="space-y-5">
        <h2 className="font-display text-2xl font-bold text-ink tracking-tight">
          2. Bảo mật phiên đăng nhập và chống gian lận đề thi
        </h2>
        <p className="text-ink-secondary text-base leading-relaxed">
          Nhằm đảm bảo công bằng trong các kỳ thi thử trực tuyến và ngăn chặn chiếm quyền tài
          khoản:
        </p>
        <ul className="space-y-3 text-sm text-ink-secondary leading-relaxed">
          <li className="surface-card p-5 flex items-start gap-3.5">
            <Lock className="w-4 h-4 text-accent shrink-0 mt-1" />
            <span>
              <strong className="text-ink font-semibold">
                Xác thực JWT Edge với HTTP-Only Cookie:
              </strong>{" "}
              Token phiên được ký số và lưu trữ trong cookie bảo mật có cờ HttpOnly,
              SameSite=Strict và Secure, ngăn chặn đánh cắp phiên qua XSS hoặc CSRF.
            </span>
          </li>
          <li className="surface-card p-5 flex items-start gap-3.5">
            <Database className="w-4 h-4 text-copper-ink shrink-0 mt-1" />
            <span>
              <strong className="text-ink font-semibold">Kiểm soát đăng nhập đồng thời:</strong>{" "}
              Mỗi tài khoản chỉ duy trì một phiên làm bài thi duy nhất. Khi phát hiện đăng nhập
              trên thiết bị mới, hệ thống tự động thu hồi phiên cũ và ghi nhật ký bảo mật.
            </span>
          </li>
        </ul>
      </section>

      {/* 4. Cam kết không thương mại hóa dữ liệu */}
      <section className="space-y-5">
        <h2 className="font-display text-2xl font-bold text-ink tracking-tight">
          3. Cam kết không thương mại hóa dữ liệu học sinh
        </h2>
        <div className="surface-card p-6 sm:p-8 space-y-3">
          <h3 className="font-semibold text-ink text-base">
            Tuân thủ Nghị định 13/2023/NĐ-CP
          </h3>
          <p className="text-sm text-ink-secondary leading-relaxed">
            ChemVerse VN tuân thủ các quy định về bảo vệ dữ liệu cá nhân theo Nghị định số
            13/2023/NĐ-CP của Chính phủ Việt Nam. Chúng tôi cam kết:
          </p>
          <ul className="list-disc pl-5 list-outside space-y-2 text-sm text-ink-secondary leading-relaxed">
            <li>
              Không bán, cho thuê hoặc chia sẻ dữ liệu liên lạc của học sinh cho bên thứ ba phục
              vụ tiếp thị hoặc quảng cáo.
            </li>
            <li>
              Học sinh và giáo viên có quyền yêu cầu trích xuất toàn bộ dữ liệu học tập hoặc xóa
              vĩnh viễn tài khoản khỏi cơ sở dữ liệu bất cứ lúc nào.
            </li>
            <li>
              Dữ liệu thi cử của lớp học chỉ hiển thị đối với giáo viên phụ trách lớp được cấp
              quyền hợp lệ.
            </li>
          </ul>
        </div>
      </section>

      {/* 5. Cập nhật & Thông tin pháp lý */}
      <section className="border-t border-line pt-6 text-sm text-ink-muted space-y-1.5">
        <p className="tabular-nums">Bản cập nhật mới nhất: Ngày 28 tháng 10 năm 2026.</p>
        <p>
          Mọi thắc mắc về quyền riêng tư, vui lòng gửi email về:{" "}
          <a
            href="mailto:privacy@chemverse.vn"
            className="text-accent hover:text-accent-hover hover:underline font-medium"
          >
            privacy@chemverse.vn
          </a>
          .
        </p>
      </section>
    </main>
  );
}
