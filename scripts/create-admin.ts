import { PrismaClient, Role, TextbookSeries } from "@prisma/client";
import bcrypt from "bcryptjs";
import {
  getAllowedEmailDomainsLabel,
  isValidGmailAddress,
} from "../src/lib/auth-shared";

const prisma = new PrismaClient();

async function main() {
  const args = process.argv.slice(2);
  const email = (args[0] || process.env.ADMIN_EMAIL || "admin.chemverse@gmail.com")
    .trim()
    .toLowerCase();
  const password = (process.env.ADMIN_PASSWORD || "").trim();
  const fullName = args[1] || process.env.ADMIN_FULL_NAME || "Quản trị viên Hệ thống ChemVerse";

  if (!password || password.length < 8) {
    console.error(
      "Lỗi: Bắt buộc đặt biến môi trường ADMIN_PASSWORD (tối thiểu 8 ký tự) trước khi chạy create-admin."
    );
    process.exit(1);
  }

  if (!isValidGmailAddress(email)) {
    const allowedDomains = getAllowedEmailDomainsLabel();
    console.warn(
      `Cảnh báo: Email "${email}" không nằm trong danh sách tên miền được phép (${allowedDomains}).`
    );
  }

  console.log(`\n[ChemVerse VN] Đang tạo/cập nhật tài khoản Admin...`);
  console.log(`   Email:    ${email}`);
  console.log(`   Mật khẩu: [REDACTED — ${password.length} ký tự]`);
  console.log(`   Họ tên:   ${fullName}`);

  const passwordHash = await bcrypt.hash(password, 10);

  const user = await prisma.user.upsert({
    where: { email },
    update: {
      passwordHash,
      role: Role.ADMIN,
      fullName,
      isEmailVerified: true,
      isLocked: false,
    },
    create: {
      email,
      passwordHash,
      fullName,
      role: Role.ADMIN,
      grade: 12,
      textbookSeries: TextbookSeries.KNTT,
      isEmailVerified: true,
      isLocked: false,
    },
  });

  console.log(`\n✅ Đã tạo/cập nhật thành công tài khoản ADMIN!`);
  console.log(`   ID:      ${user.id}`);
  console.log(`   Email:   ${user.email}`);
  console.log(`   Role:    ${user.role}`);
  console.log(`   URL đăng nhập: http://localhost:3000/auth/login hoặc http://localhost:3000/admin-portal/dashboard\n`);
}

main()
  .catch((e) => {
    console.error("❌ Lỗi tạo tài khoản admin:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
