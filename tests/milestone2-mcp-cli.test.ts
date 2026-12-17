import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { executeTool, MCP_RESOURCES, MCP_TOOLS } from "../src/lib/mcp-shared";
import { runChemVerseCli } from "../src/lib/cli-runner";
import { CATIONS, ANIONS } from "../src/lib/chem-data/solubility-electrochem";

describe("Milestone 2 — MCP Tools, SSOT CLI & Truthful Docs Sync", () => {
  describe("1. MCP check_solubility (154-pair SSOT & Normalization)", () => {
    it("resolves Na+ Cl- as soluble (T) via getSolubility", () => {
      const res = executeTool("check_solubility", { cation: "Na+", anion: "Cl-" }) as Record<string, unknown>;
      assert.equal(res.status, "T");
      assert.ok(String(res.formula).includes("NaCl"));
    });

    it("resolves Ba2+ SO3^{2-} as insoluble (K) with net ionic equation", () => {
      const res = executeTool("check_solubility", { cation: "Ba2+", anion: "SO3^{2-}" }) as Record<string, unknown>;
      assert.equal(res.status, "K");
      assert.ok(String(res.formula).includes("BaSO3"));
      assert.ok(typeof res.netIonicEquation === "string" && res.netIonicEquation.length > 0);
    });

    it("resolves Ba2+ SO42- with flexible charge notation as insoluble (K)", () => {
      const res = executeTool("check_solubility", { cation: "ba 2+", anion: "so42-" }) as Record<string, unknown>;
      assert.equal(res.status, "K");
      assert.equal(res.cation, "Ba^{2+}");
      assert.equal(res.anion, "SO4^{2-}");
      assert.ok(String(res.formula).includes("BaSO4"));
      assert.ok(typeof res.netIonicEquation === "string" && res.netIonicEquation.includes("BaSO4"));
    });

    it("returns UNKNOWN_COMBINATION for Ag+ ClO3- instead of falsely matching Cl-", () => {
      const res = executeTool("check_solubility", { cation: "Ag+", anion: "ClO3-" }) as Record<string, unknown>;
      assert.equal(res.status, "UNKNOWN_COMBINATION");
    });

    it("covers all 14x11 = 154 cation-anion pairs without UNKNOWN_COMBINATION", () => {
      const validStatuses = new Set(["T", "K", "I", "B"]);
      let count = 0;
      for (const cation of CATIONS) {
        for (const anion of ANIONS) {
          const res = executeTool("check_solubility", {
            cation: cation.formula,
            anion: anion.formula,
          }) as Record<string, unknown>;
          assert.ok(
            validStatuses.has(String(res.status)),
            `Expected valid status for ${cation.formula} + ${anion.formula}, got ${String(res.status)}`
          );
          count++;
        }
      }
      assert.equal(count, 154);
    });
  });

  describe("2. MCP balance_redox_reaction (Real Mathematical Solver)", () => {
    it("balances full equation Cu + HNO3 -> Cu(NO3)2 + NO + H2O with verification", () => {
      const res = executeTool("balance_redox_reaction", {
        reactants: "Cu + HNO3 -> Cu(NO3)2 + NO + H2O",
      }) as Record<string, unknown>;

      assert.equal(res.isBalanced, true);
      assert.ok(String(res.balancedEquation).includes("3Cu"));
      assert.ok(String(res.balancedEquation).includes("8HNO3"));
      assert.ok(String(res.balancedEquation).includes("3Cu(NO3)2"));
      assert.ok(String(res.balancedEquation).includes("2NO"));
      assert.ok(String(res.balancedEquation).includes("4H2O"));
      assert.ok(typeof res.reducingAgent === "string" && res.reducingAgent.length > 0);
      assert.ok(typeof res.oxidizingAgent === "string" && res.oxidizingAgent.length > 0);
      assert.ok(res.halfReactions && typeof res.halfReactions === "object");

      const verification = res.verification as Record<string, unknown>;
      assert.equal(verification.isBalanced, true);
      assert.equal(verification.leftCharge, verification.rightCharge);
    });

    it("combines separate reactants and products arguments", () => {
      const res = executeTool("balance_redox_reaction", {
        reactants: "Fe + HCl",
        products: "FeCl2 + H2",
      }) as Record<string, unknown>;

      assert.equal(res.isBalanced, true);
      assert.ok(String(res.balancedEquation).includes("2HCl"));
      const verification = res.verification as Record<string, unknown>;
      assert.equal(verification.isBalanced, true);
    });

    it("marks unknown reactants-only input as needsProductInference", () => {
      const res = executeTool("balance_redox_reaction", {
        reactants: "CrI3 + Cl2 + KOH",
      }) as Record<string, unknown>;

      assert.equal(res.isBalanced, false);
      assert.equal(res.needsProductInference, true);
    });
  });

  describe("3. SSOT CLI Runner (runChemVerseCli)", () => {
    it("looks up elements across all 118 elements by symbol and atomic number", () => {
      const bySymbol = runChemVerseCli(["element", "Au"]);
      assert.equal(bySymbol.exitCode, 0);
      assert.ok(bySymbol.stdout.includes("Au"));
      assert.ok(bySymbol.stdout.includes("79"));
      assert.ok(bySymbol.stdout.includes("Gold"));

      const byNumber = runChemVerseCli(["element", "79"]);
      assert.equal(byNumber.exitCode, 0);
      assert.ok(byNumber.stdout.includes("Au"));
      assert.ok(byNumber.stdout.includes("Gold"));
    });

    it("checks solubility accurately without .includes() false positives", () => {
      const agClo3 = runChemVerseCli(["solubility", "Ag+", "ClO3-"]);
      assert.equal(agClo3.exitCode, 0);
      assert.ok(agClo3.stdout.includes("Soluble"));
      assert.ok(!agClo3.stdout.includes("Insoluble"));

      const caHco3 = runChemVerseCli(["solubility", "Ca2+", "HCO3-"]);
      assert.equal(caHco3.exitCode, 0);
      assert.ok(caHco3.stdout.includes("Soluble"));
      assert.ok(!caHco3.stdout.includes("Insoluble"));

      const baSo4 = runChemVerseCli(["solubility", "Ba2+", "SO42-"]);
      assert.equal(baSo4.exitCode, 0);
      assert.ok(baSo4.stdout.includes("Insoluble"));
      assert.ok(baSo4.stdout.includes("BaSO4"));

      const agBr = runChemVerseCli(["solubility", "Ag+", "Br-"]);
      assert.equal(agBr.exitCode, 0);
      assert.ok(agBr.stdout.includes("Insoluble"));
      assert.ok(agBr.stdout.includes("AgBr"));

      const cuS = runChemVerseCli(["solubility", "Cu2+", "S2-"]);
      assert.equal(cuS.exitCode, 0);
      assert.ok(cuS.stdout.includes("Insoluble"));
      assert.ok(cuS.stdout.includes("CuS"));
    });

    it("distinguishes Fe2+ vs Fe3+ hydroxides", () => {
      const fe2 = runChemVerseCli(["solubility", "Fe2+", "OH-"]);
      const fe3 = runChemVerseCli(["solubility", "Fe3+", "OH-"]);
      assert.equal(fe2.exitCode, 0);
      assert.equal(fe3.exitCode, 0);
      assert.ok(fe2.stdout.includes("Fe(OH)2"));
      assert.ok(fe3.stdout.includes("Fe(OH)3"));
    });

    it("balances redox equations via CLI", () => {
      const res = runChemVerseCli(["redox", "Cu + HNO3 -> Cu(NO3)2 + NO + H2O"]);
      assert.equal(res.exitCode, 0);
      assert.ok(res.stdout.includes("3Cu"));
      assert.ok(res.stdout.includes("8HNO3"));
      assert.ok(res.stdout.includes("Verified:          YES"));
    });

    it("prints all 4 MCP tools and all 4/4 MCP resources", () => {
      const res = runChemVerseCli(["mcp"]);
      assert.equal(res.exitCode, 0);
      for (const tool of MCP_TOOLS) {
        assert.ok(res.stdout.includes(tool.name), `Missing MCP tool ${tool.name}`);
      }
      for (const resource of MCP_RESOURCES) {
        assert.ok(res.stdout.includes(resource.uri), `Missing MCP resource ${resource.uri}`);
      }
    });

    it("shows truthful local usage on --help and returns exitCode 1 on invalid inputs", () => {
      const help = runChemVerseCli(["--help"]);
      assert.equal(help.exitCode, 0);
      assert.ok(help.stdout.includes("npm run cli --"));
      assert.ok(help.stdout.includes("node bin/chemverse.js"));
      assert.ok(!help.stdout.includes("npx chemverse-vn"));

      assert.equal(runChemVerseCli(["element"]).exitCode, 1);
      assert.equal(runChemVerseCli(["element", "Unobtainium999"]).exitCode, 1);
      assert.equal(runChemVerseCli(["solubility", "Ag+"]).exitCode, 1);
      assert.equal(runChemVerseCli(["solubility", "Xx+", "Yy-"]).exitCode, 1);
      assert.equal(runChemVerseCli(["redox"]).exitCode, 1);
      assert.equal(runChemVerseCli(["redox", "InvalidOnly"]).exitCode, 1);
      assert.equal(runChemVerseCli(["unknown-command"]).exitCode, 1);
    });
  });

  describe("4. Truthful Docs Sync (No Fake npx chemverse-vn Claims)", () => {
    it("removes fake npx/global install instructions across all owned docs", () => {
      const files = [
        "README.md",
        "public/llms.txt",
        "public/llms-full.txt",
        "public/openapi.json",
        "src/lib/middleware-docs.ts",
        "docs/SPECIFICATIONS.md",
        "docs/DECISIONS.md",
        "docs/REVIEWER_GUIDE.md",
      ];

      for (const rel of files) {
        const content = fs.readFileSync(path.join(process.cwd(), rel), "utf-8");
        assert.ok(
          !content.includes("npx chemverse-vn"),
          `${rel} must not contain fake 'npx chemverse-vn'`
        );
        assert.ok(
          !content.includes("npm install -g chemverse-vn"),
          `${rel} must not contain fake 'npm install -g chemverse-vn'`
        );
      }
    });
  });
});
