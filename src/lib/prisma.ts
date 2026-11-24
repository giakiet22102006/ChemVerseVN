import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

/**
 * Chuẩn hóa chuỗi kết nối Neon PgBouncer để tránh lỗi đứt kết nối TCP nhàn rỗi
 * (`Error in PostgreSQL connection: Error { kind: Closed }`) trong serverless/dev.
 */
function buildNormalizedDatabaseUrl(): string | undefined {
  const rawUrl = process.env.DATABASE_URL;
  if (!rawUrl) return undefined;

  try {
    const parsed = new URL(rawUrl);
    const isNeonPooler = parsed.hostname.includes("-pooler");
    if (isNeonPooler) {
      if (!parsed.searchParams.has("pgbouncer")) {
        parsed.searchParams.set("pgbouncer", "true");
      }
      if (!parsed.searchParams.has("connect_timeout")) {
        parsed.searchParams.set("connect_timeout", "15");
      }
      return parsed.toString();
    }
    return rawUrl;
  } catch {
    return rawUrl;
  }
}

const normalizedDatabaseUrl = buildNormalizedDatabaseUrl();

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
    ...(normalizedDatabaseUrl
      ? {
          datasources: {
            db: {
              url: normalizedDatabaseUrl,
            },
          },
        }
      : {}),
  });

// Luôn gán vào globalThis để tái sử dụng kết nối trong môi trường serverless (tránh mở kết nối mới mỗi request)
globalForPrisma.prisma = prisma;
