import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import {
  balanceChemicalEquation,
  balanceRedoxReaction,
  verifyBalancedEquation,
} from "../src/lib/chem-redox";
import {
  ANIONS,
  CATIONS,
  REDOX_SERIES,
  calculateGalvanicCell,
  getSolubility,
  simulateAlphaRule,
} from "../src/lib/chem-data/solubility-electrochem";
import { GEMINI_CANDIDATE_MODELS } from "../src/lib/gemini";
import {
  buildDailyQuestsWithCompletions,
  calculateBattleXp,
  calculateExamSubmitXp,
  computeNextStreak,
  DEFAULT_DAILY_QUESTS,
  DEFAULT_STARTING_XP,
  getElementProgress,
  getPreviousVietnamDateKey,
  getVietnamDateKey,
} from "../src/lib/gamification";

const ROOT = process.cwd();

function readProjectFile(relPath: string): string {
  return fs.readFileSync(path.join(ROOT, relPath), "utf8");
}

function unwrapLatexEquation(latexEq: string): string {
  let s = latexEq.trim();
  if (s.startsWith("$$")) s = s.slice(2);
  if (s.endsWith("$$")) s = s.slice(0, -2);
  s = s.trim();
  if (s.startsWith("\\ce{") && s.endsWith("}")) {
    s = s.slice(4, -1);
  }
  return s
    .replace(/\s+\^/g, "")
    .replace(/\s+v(?=\s*(?:\+|$))/g, "")
    .trim();
}

test("Algebraic Redox Balancer solves Fe3O4 + HNO3 and HNO3/H2SO4 concentration rules", () => {
  // 1. Fe3O4 + HNO3 -> Fe(NO3)3 + NO + H2O => [3, 28, 9, 1, 14]
  const fe3o4 = balanceRedoxReaction("Fe3O4 + HNO3 -> Fe(NO3)3 + NO + H2O");
  assert.equal(fe3o4.isBalanced, true);
  assert.deepEqual(fe3o4.coefficients, [3, 28, 9, 1, 14]);
  assert.equal(verifyBalancedEquation(fe3o4.balancedEquation).isBalanced, true);

  // 2. Cu + HNO3 đặc -> NO2 (NOT NO!)
  const cuConcFull = balanceRedoxReaction("Cu + HNO3(đặc) -> Cu(NO3)2 + NO2 + H2O");
  assert.equal(cuConcFull.isBalanced, true);
  assert.deepEqual(cuConcFull.coefficients, [1, 4, 1, 2, 2]);
  assert.match(cuConcFull.balancedEquation, /NO2/);
  assert.doesNotMatch(cuConcFull.balancedEquation, /\bNO\b(?!2|\d)/);

  const cuConcReactants = balanceRedoxReaction("Cu + HNO3 đặc");
  assert.equal(cuConcReactants.isBalanced, true);
  assert.deepEqual(cuConcReactants.coefficients, [1, 4, 1, 2, 2]);
  assert.match(cuConcReactants.balancedEquation, /NO2/);

  // 3. Cu + HNO3 loãng -> NO [3, 8, 3, 2, 4]
  const cuDiluteReactants = balanceRedoxReaction("Cu + HNO3 loãng");
  assert.equal(cuDiluteReactants.isBalanced, true);
  assert.deepEqual(cuDiluteReactants.coefficients, [3, 8, 3, 2, 4]);
  assert.match(cuDiluteReactants.balancedEquation, /2NO\s*\^/);

  // 4. Fe + H2SO4 đặc nóng -> Fe2(SO4)3 + 3SO2 + 6H2O [2, 6, 1, 3, 6]
  const feH2SO4 = balanceRedoxReaction("Fe + H2SO4 đặc nóng");
  assert.equal(feH2SO4.isBalanced, true);
  assert.deepEqual(feH2SO4.coefficients, [2, 6, 1, 3, 6]);
  assert.match(feH2SO4.balancedEquation, /Fe2\(SO4\)3/);
  assert.match(feH2SO4.balancedEquation, /3SO2/);
});

test("Algebraic Redox Balancer handles ionic charge conservation & complex parentheses", () => {
  const ionic = balanceRedoxReaction("Fe^{2+} + MnO4- + H+ -> Fe^{3+} + Mn^{2+} + H2O");
  assert.equal(ionic.isBalanced, true);
  assert.deepEqual(ionic.coefficients, [5, 1, 8, 5, 1, 4]);
  const check = verifyBalancedEquation(ionic.balancedEquation);
  assert.equal(check.isBalanced, true);
  assert.equal(check.leftCharge, check.rightCharge);

  const sulfate = balanceChemicalEquation(
    "KMnO4 + FeSO4 + H2SO4 -> Fe2(SO4)3 + K2SO4 + MnSO4 + H2O"
  );
  assert.equal(sulfate.ok, true);
  assert.deepEqual(sulfate.coefficients, [2, 10, 8, 5, 1, 2, 8]);
});

test("Redox Balancer never reports false green balanced badge for invalid or incomplete inputs", () => {
  const impossible = balanceRedoxReaction("Cu + HNO3 -> H2O");
  assert.equal(impossible.isBalanced, false);

  const needsInference = balanceRedoxReaction("K2Cr2O7 + HCl");
  assert.equal(needsInference.isBalanced, false);
  assert.equal(needsInference.needsProductInference, true);

  assert.equal(verifyBalancedEquation("Fe + O2 -> Fe2O3").isBalanced, false);
  assert.equal(verifyBalancedEquation("4Fe + 3O2 -> 2Fe2O3").isBalanced, true);
});

test("Solubility data accuracy & Alpha-rule water-first / LCM conservation", () => {
  const getCat = (f: string) => {
    const c = CATIONS.find((x) => x.formula === f);
    assert.ok(c, `Missing cation ${f}`);
    return c;
  };
  const getAni = (f: string) => {
    const a = ANIONS.find((x) => x.formula === f);
    assert.ok(a, `Missing anion ${f}`);
    return a;
  };

  assert.equal(getSolubility(getCat("Mg^{2+}"), getAni("S^{2-}")).status, "B");
  assert.equal(getSolubility(getCat("Al^{3+}"), getAni("SO3^{2-}")).status, "B");
  assert.equal(getSolubility(getCat("Fe^{3+}"), getAni("SO3^{2-}")).status, "B");
  assert.equal(getSolubility(getCat("Cu^{2+}"), getAni("PO4^{3-}")).status, "K");
  assert.equal(getSolubility(getCat("Ba^{2+}"), getAni("SO4^{2-}")).status, "K");

  // Alkali / alkaline-earth metal + aqueous metal cation: must react with H2O first!
  const naCouple = REDOX_SERIES.find((c) => c.id === "Na")!;
  const cuCouple = REDOX_SERIES.find((c) => c.id === "Cu")!;
  const naCu = simulateAlphaRule(naCouple, cuCouple);
  assert.equal(naCu.canReact, true);
  assert.match(naCu.equation, /H2O/);
  assert.match(naCu.equation, /Cu\(OH\)2/);
  assert.doesNotMatch(naCu.equation, /Na\s*\+\s*Cu\^?\{?2\+\}?\s*->\s*Na\+\s*\+\s*Cu/);

  // Non-alkali Alpha-rule reactions must conserve atoms AND charge across all reactive pairs
  const waterReactive = new Set(["K", "Na", "Ca", "Ba"]);
  let checkedPairs = 0;
  for (let i = 0; i < REDOX_SERIES.length; i++) {
    for (let j = i + 1; j < REDOX_SERIES.length; j++) {
      const a = REDOX_SERIES[i];
      const b = REDOX_SERIES[j];
      const lower = a.standardPotential < b.standardPotential ? a : b;
      if (waterReactive.has(lower.id)) continue;

      const sim = simulateAlphaRule(a, b);
      if (!sim.canReact) continue;
      checkedPairs++;

      const plainEq = unwrapLatexEquation(sim.equation);
      const check = verifyBalancedEquation(plainEq);
      assert.equal(
        check.isBalanced,
        true,
        `Unbalanced Alpha-rule equation for ${a.id} + ${b.id}: ${plainEq}`
      );
    }
  }
  assert.ok(checkedPairs > 50, "Expected to verify >50 non-alkali Alpha-rule pairs");

  // Specific iconic equations
  const alCouple = REDOX_SERIES.find((c) => c.id === "Al")!;
  const fe2Couple = REDOX_SERIES.find((c) => c.id === "Fe2")!;
  const fe3Couple = REDOX_SERIES.find((c) => c.id === "Fe3_Fe2")!;
  const h2Couple = REDOX_SERIES.find((c) => c.id === "H2")!;

  assert.match(unwrapLatexEquation(simulateAlphaRule(alCouple, cuCouple).equation), /3Cu\^\{2\+\}\s*\+\s*2Al\s*->\s*2Al\^\{3\+\}\s*\+\s*3Cu/);
  assert.match(unwrapLatexEquation(simulateAlphaRule(fe2Couple, fe3Couple).equation), /2Fe\^\{3\+\}\s*\+\s*Fe\s*->\s*3Fe\^\{2\+\}/);

  // Galvanic inert Pt electrode check
  const znCouple = REDOX_SERIES.find((c) => c.id === "Zn")!;
  const galvFe = calculateGalvanicCell(znCouple, fe3Couple);
  assert.equal(galvFe.isValid, true);
  assert.match(galvFe.cellDiagram, /\|\s*Pt$/);

  const galvH2 = calculateGalvanicCell(h2Couple, cuCouple);
  assert.equal(galvH2.isValid, true);
  assert.match(galvH2.cellDiagram, /^Pt\s*\|/);
});

test("Gemini candidate model list excludes deprecated gemini-2.0-flash models", () => {
  assert.ok(GEMINI_CANDIDATE_MODELS.length > 0);
  assert.ok(GEMINI_CANDIDATE_MODELS.includes("gemini-2.5-flash"));
  for (const model of GEMINI_CANDIDATE_MODELS) {
    assert.doesNotMatch(model, /gemini-2\.0-flash/i);
  }
});

test("DB-first gamification domain helpers enforce 0 XP start, VN dates, streak & XP formulas", () => {
  assert.equal(DEFAULT_STARTING_XP, 0);
  const initialProgress = getElementProgress(DEFAULT_STARTING_XP);
  assert.equal(initialProgress.currentElement.symbol, "H");
  assert.equal(initialProgress.currentElement.z, 1);
  assert.equal(initialProgress.nextElement?.symbol, "He");
  assert.equal(initialProgress.progressPercent, 0);

  // Vietnam timezone (UTC+7): 2026-05-01T18:30:00Z -> 2026-05-02 01:30 VN
  assert.equal(getVietnamDateKey(new Date("2026-05-01T18:30:00Z")), "2026-05-02");
  assert.equal(getVietnamDateKey(new Date("2026-05-01T16:59:59Z")), "2026-05-01");
  assert.equal(getPreviousVietnamDateKey("2026-03-01"), "2026-02-28");
  assert.equal(getPreviousVietnamDateKey("2024-03-01"), "2024-02-29");

  // Streak transitions: first study -> same day -> next day -> gap reset
  const day1 = computeNextStreak(
    { currentStreak: 0, longestStreak: 0, lastStudyDate: null },
    "2026-05-01"
  );
  assert.deepEqual(day1, {
    currentStreak: 1,
    longestStreak: 1,
    lastStudyDate: "2026-05-01",
  });

  const sameDay = computeNextStreak(day1, "2026-05-01");
  assert.deepEqual(sameDay, {
    currentStreak: 1,
    longestStreak: 1,
    lastStudyDate: "2026-05-01",
  });

  const day2 = computeNextStreak(sameDay, "2026-05-02");
  assert.deepEqual(day2, {
    currentStreak: 2,
    longestStreak: 2,
    lastStudyDate: "2026-05-02",
  });

  const afterGap = computeNextStreak(day2, "2026-05-05");
  assert.deepEqual(afterGap, {
    currentStreak: 1,
    longestStreak: 2,
    lastStudyDate: "2026-05-05",
  });

  // Exam submit XP: base 50 + round(score * 10), capped at 150
  assert.equal(calculateExamSubmitXp(0), 50);
  assert.equal(calculateExamSubmitXp(7.5), 125);
  assert.equal(calculateExamSubmitXp(10), 150);
  assert.equal(calculateExamSubmitXp(99), 150);
  assert.equal(calculateExamSubmitXp(-5), 50);
  assert.equal(calculateExamSubmitXp(Number.NaN), 50);

  // ChemBattle XP: clamped 0..20 stats, 10*correct + 5*combo, capped at 120
  assert.equal(calculateBattleXp(0, 0), 0);
  assert.equal(calculateBattleXp(6, 4), 80);
  assert.equal(calculateBattleXp(20, 20), 120);
  assert.equal(calculateBattleXp(999, 999), 120);
  assert.equal(calculateBattleXp(-3, -2), 0);

  // Daily quest completion projection never mutates defaults
  const quests = buildDailyQuestsWithCompletions(["quest-lab", "quest-ai"]);
  assert.equal(quests.length, DEFAULT_DAILY_QUESTS.length);
  assert.equal(quests.find((q) => q.id === "quest-lab")?.completed, true);
  assert.equal(quests.find((q) => q.id === "quest-ai")?.completed, true);
  assert.equal(quests.find((q) => q.id === "quest-3d")?.completed, false);
  assert.equal(DEFAULT_DAILY_QUESTS.every((q) => q.completed === false), true);
});

test("Battle, UI, and API regression invariants", () => {
  const hero = readProjectFile("src/components/home/HeroFeatureSlider.tsx");
  assert.match(hero, /<h2 className="font-display/);
  // Bàn thực hành dùng tablist chuẩn ARIA thay cho carousel: chỉ panel đang chọn được render
  assert.match(hero, /role="tabpanel"/);
  assert.match(hero, /aria-selected=\{selected\}/);
  assert.match(hero, /whitespace-nowrap/);

  const roomApi = readProjectFile("src/app/api/student/chembattle/room/route.ts");
  assert.match(roomApi, /action === "answer"/);
  assert.match(roomApi, /toPublicBattleRoom/);
  assert.match(roomApi, /action === "timeout"/);

  const battlePage = readProjectFile("src/app/student/chembattle/page.tsx");
  assert.match(battlePage, /mulberry32/);
  assert.match(battlePage, /playerHpRef/);
  assert.match(battlePage, /audioCtxRef/);

  const profileApi = readProjectFile("src/app/api/student/profile/route.ts");
  assert.match(profileApi, /\["STUDENT",\s*"TEACHER",\s*"ADMIN"\]/);

  const virtualLab = readProjectFile("src/app/student/virtual-lab/page.tsx");
  assert.match(virtualLab, /reagentMol >= 100/);
  assert.match(virtualLab, /\\ce\{H\+ \+ OH- -> H2O\}/);
  assert.match(virtualLab, /\/api\/student\/gamification\/quest/);
  assert.match(virtualLab, /"quest-lab"/);

  const chains = readProjectFile("src/app/student/reaction-chains/page.tsx");
  assert.match(chains, /maskChainText/);
  assert.match(chains, /shuffleQuizQuestion/);

  const viewer = readProjectFile("src/components/chem/MolecularViewer3D.tsx");
  assert.match(viewer, /\.padStart\(6,\s*"0"\)/);
  assert.match(viewer, /setFromAxisAngle\(new THREE\.Vector3\(1, 0, 0\), Math\.PI\)/);

  const ptable = readProjectFile("src/app/tools/periodic-table/page.tsx");
  assert.match(ptable, /artificial:\s*"Nhân tạo"/);
});
