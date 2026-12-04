import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { captureServerException } from "@/lib/observability";

export const dynamic = "force-dynamic";

/**
 * Healthcheck endpoint cho Docker, Kubernetes, Load Balancer & Uptime Monitoring.
 * Kiểm tra trực tiếp kết nối PostgreSQL bằng truy vấn nhẹ `SELECT 1`.
 */
export async function GET() {
  const startedAt = Date.now();

  try {
    await prisma.$queryRaw`SELECT 1`;
    const dbLatencyMs = Date.now() - startedAt;

    return NextResponse.json(
      {
        status: "ok",
        service: "chemverse-vn",
        version: process.env.npm_package_version || "1.0.0",
        database: {
          status: "connected",
          latencyMs: dbLatencyMs,
        },
        uptimeSeconds: Math.floor(process.uptime()),
        timestamp: new Date().toISOString(),
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate",
        },
      }
    );
  } catch (error) {
    void captureServerException(error, { route: "GET /api/health", check: "database" });
    return NextResponse.json(
      {
        status: "degraded",
        service: "chemverse-vn",
        database: {
          status: "disconnected",
          latencyMs: Date.now() - startedAt,
        },
        uptimeSeconds: Math.floor(process.uptime()),
        timestamp: new Date().toISOString(),
      },
      {
        status: 503,
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate",
        },
      }
    );
  }
}
