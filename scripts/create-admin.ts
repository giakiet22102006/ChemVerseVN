import { PrismaClient, Role, TextbookSeries } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const args = process.argv.slice(2);
  const email = (args[0] || "admin.chemverse@gmail.com").trim().toLowerCase();
  const password = args[1] || "ChemVerse@2025";
  const fullName = args[2] || "Quản trị viên Hệ thống ChemVerse";

  if (!email.endsWith("@gmail.com")) {
    console.warn(`⚠️ CẢNH BÁO: Email "${email}" không có đuôi @gmail.com. Hệ thống ChemVerse VN hiện chỉ hỗ trợ đăng nhập bằng tài khoản Gmail.`);
  }

  console.log(`\n🔑 [ChemVerse VN] Đang tạo/cập nhật tài khoản Admin...`);
  console.log(`   Email:    ${email}`);
  console.log(`   Mật khẩu: ${password}`);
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
