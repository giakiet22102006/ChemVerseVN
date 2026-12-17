#!/usr/bin/env node
/* eslint-disable @typescript-eslint/no-require-imports */

/**
 * ChemVerse VN Local CLI Wrapper (SSOT)
 * Thin Node entrypoint that delegates all chemistry lookups and calculations
 * to `src/lib/cli-runner.ts` via `tsx/cjs/api` so there is zero data drift.
 *
 * Usage:
 *   npm run cli -- <command> [arguments]
 *   node bin/chemverse.js <command> [arguments]
 */

const path = require("node:path");

let unregister;
try {
  const tsxApi = require("tsx/cjs/api");
  unregister = tsxApi.register();
} catch {
  process.stderr.write(
    "Error: Unable to load 'tsx/cjs/api'. Please run `npm install` in the repository root first.\n"
  );
  process.exit(1);
}

try {
  const runnerPath = path.resolve(__dirname, "../src/lib/cli-runner.ts");
  const { runChemVerseCli } = require(runnerPath);
  const result = runChemVerseCli(process.argv.slice(2));

  if (result.stdout) {
    process.stdout.write(result.stdout);
  }
  if (result.stderr) {
    process.stderr.write(result.stderr);
  }
  process.exitCode = typeof result.exitCode === "number" ? result.exitCode : 0;
} finally {
  if (typeof unregister === "function") {
    unregister();
  }
}
