import { after } from "next/server";

/**
 * Schedules non-blocking background work using Next.js `after()` so Vercel
 * Fluid Compute / Serverless Lambdas do not freeze before async cleanup finishes.
 * Falls back safely to fire-and-forget outside Next.js request scope (e.g. node:test).
 */
export function scheduleBackgroundTask(task: () => Promise<unknown>): void {
  const safeRun = async () => {
    try {
      await task();
    } catch {
      // Caller handles contextual error logging inside task
    }
  };
  try {
    after(safeRun);
  } catch {
    // Safe fallback outside Next.js request scope (node:test / CLI scripts)
    void safeRun();
  }
}
