import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

// Luôn gán vào globalThis để tái sử dụng kết nối trong môi trường serverless (tránh mở kết nối mới mỗi request)
globalForPrisma.prisma = prisma;
