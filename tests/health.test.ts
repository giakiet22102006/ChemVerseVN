import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";

test("Healthcheck route & middleware public exposure", async (t) => {
  const rootDir = process.cwd();

  await t.test("exposes /api/health as a public API route in middleware", () => {
    const middlewareSource = readFileSync(
      path.join(rootDir, "src/middleware.ts"),
      "utf8"
    );
    assert.match(
      middlewareSource,
      /["']\/api\/health["']/,
      "/api/health must be listed in PUBLIC_API_PREFIXES"
    );
  });

  await t.test("health route exports force-dynamic GET handler checking PostgreSQL", () => {
    const healthSource = readFileSync(
      path.join(rootDir, "src/app/api/health/route.ts"),
      "utf8"
    );
    assert.match(healthSource, /export const dynamic = ["']force-dynamic["']/);
    assert.match(healthSource, /export async function GET/);
    assert.match(healthSource, /SELECT 1/);
    assert.match(healthSource, /status:\s*503/);
  });
});
