import { AlgebraicBalanceResult, ParsedSpecies, RedoxStepSolution } from "./types";
import { normalizeUnicodeChem, parseChemicalSpecies, splitSideIntoSpecies } from "./formula-parser";
import { FAMOUS_REDOX_REACTIONS, hasConcentratedHint } from "./presets";

const FIXED_OX_STATES: Record<string, number> = {
  F: -1,
  Li: 1, Na: 1, K: 1, Rb: 1, Cs: 1,
  Be: 2, Mg: 2, Ca: 2, Sr: 2, Ba: 2,
  Al: 3, Zn: 2, Ag: 1,
};

const KNOWN_ION_GROUPS: Array<{ formula: string; states: Record<string, number> }> = [
  { formula: "NO3", states: { N: 5, O: -2 } },
  { formula: "SO4", states: { S: 6, O: -2 } },
  { formula: "CO3", states: { C: 4, O: -2 } },
  { formula: "PO4", states: { P: 5, O: -2 } },
  { formula: "NH4", states: { N: -3, H: 1 } },
  { formula: "OH", states: { O: -2, H: 1 } },
  { formula: "ClO3", states: { Cl: 5, O: -2 } },
  { formula: "ClO4", states: { Cl: 7, O: -2 } },
  { formula: "MnO4", states: { Mn: 7, O: -2 } },
  { formula: "Cr2O7", states: { Cr: 6, O: -2 } },
];

function inferSpeciesOxidationStates(sp: ParsedSpecies): Record<string, number> {
  const elems = Object.keys(sp.atoms);
  if (elems.length === 1) {
    const el = elems[0];
    return { [el]: sp.charge / sp.atoms[el] };
  }

  if (sp.formula === "H2O2") return { H: 1, O: -1 };
  if (sp.formula === "Na2O2") return { Na: 1, O: -1 };
  if (sp.formula === "FeS2") return { Fe: 2, S: -1 };
  if (sp.formula === "NH4NO3") return { N: 1, H: 1, O: -2 };
  if (sp.formula === "Fe3O4") return { Fe: 8 / 3, O: -2 };

  const states: Record<string, number> = {};
  for (const grp of KNOWN_ION_GROUPS) {
    if (sp.formula.includes(grp.formula)) Object.assign(states, grp.states);
  }

  for (const el of elems) {
    if (states[el] !== undefined) continue;
    if (FIXED_OX_STATES[el] !== undefined) states[el] = FIXED_OX_STATES[el];
    else if (el === "O") states[el] = -2;
    else if (el === "H") states[el] = 1;
  }

  const unknowns = elems.filter((el) => states[el] === undefined);
  if (unknowns.length === 1) {
    const unk = unknowns[0];
    let knownSum = 0;
    for (const el of elems) {
      if (el !== unk) knownSum += (states[el] ?? 0) * sp.atoms[el];
    }
    states[unk] = (sp.charge - knownSum) / sp.atoms[unk];
  }

  return states;
}

function formatOxState(val: number): string {
  if (Number.isInteger(val)) return val > 0 ? `+${val}` : String(val);
  const thirds = Math.round(val * 3);
  if (Math.abs(val - thirds / 3) < 1e-6) {
    return thirds > 0 ? `+${thirds}/3` : `${thirds}/3`;
  }
  return val > 0 ? `+${val.toFixed(2)}` : val.toFixed(2);
}

function gcdNum(a: number, b: number): number {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y !== 0) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x || 1;
}

function lcmNum(a: number, b: number): number {
  return Math.round(Math.abs(a * b) / gcdNum(a, b));
}

function collectStatesByElement(speciesList: ParsedSpecies[]): Map<string, number[]> {
  const map = new Map<string, number[]>();
  for (const sp of speciesList) {
    for (const [el, val] of Object.entries(inferSpeciesOxidationStates(sp))) {
      const list = map.get(el) ?? [];
      list.push(val);
      map.set(el, list);
    }
  }
  return map;
}

function findOxidationChanges(
  leftStates: Map<string, number[]>,
  rightStates: Map<string, number[]>
): {
  oxidationStates: RedoxStepSolution["oxidationStates"];
  oxItem: { el: string; from: number; to: number } | null;
  redItem: { el: string; from: number; to: number } | null;
} {
  const oxidationStates: RedoxStepSolution["oxidationStates"] = [];
  let oxItem: { el: string; from: number; to: number } | null = null;
  let redItem: { el: string; from: number; to: number } | null = null;

  for (const [el, lList] of leftStates.entries()) {
    const rList = rightStates.get(el) ?? [];
    for (const lv of lList) {
      const changed = rList.find((rv) => Math.abs(rv - lv) > 1e-5);
      if (changed !== undefined) {
        const type = changed > lv ? "oxi hóa" : "khử";
        oxidationStates.push({ element: el, from: formatOxState(lv), to: formatOxState(changed), type });
        if (type === "oxi hóa" && !oxItem) oxItem = { el, from: lv, to: changed };
        if (type === "khử" && !redItem) redItem = { el, from: lv, to: changed };
        break;
      }
    }
  }

  return { oxidationStates, oxItem, redItem };
}

export function buildDynamicStepSolution(
  originalRaw: string,
  bal: AlgebraicBalanceResult,
  extraNotes: string[] = []
): RedoxStepSolution {
  const leftStates = collectStatesByElement(bal.reactants);
  const rightStates = collectStatesByElement(bal.products);
  const { oxidationStates, oxItem, redItem } = findOxidationChanges(leftStates, rightStates);

  const reducingSpecies = oxItem
    ? bal.reactants.find((sp) => sp.atoms[oxItem.el] !== undefined)
    : undefined;
  const oxidizingSpecies = redItem
    ? bal.reactants.find((sp) => sp.atoms[redItem.el] !== undefined)
    : undefined;

  let oxText = "\\text{Cân bằng đại số bảo toàn nguyên tố và điện tích}";
  let redText = "\\text{Không có sự thay đổi số oxi hóa (phản ứng trao đổi)}";
  let multOx = 1;
  let multRed = 1;
  let lcmE = 1;

  if (oxItem && redItem) {
    const oxCount = reducingSpecies?.atoms[oxItem.el] ?? 1;
    const deltaOx = Math.max(1, Math.round(Math.abs(oxItem.to - oxItem.from) * oxCount));
    const deltaRed = Math.max(1, Math.round(Math.abs(redItem.from - redItem.to)));
    lcmE = lcmNum(deltaOx, deltaRed);
    multOx = Math.max(1, Math.round(lcmE / deltaOx));
    multRed = Math.max(1, Math.round(lcmE / deltaRed));

    const oxPrefix = oxCount > 1 ? String(oxCount) : "";
    oxText = `\\ce{${oxPrefix}${oxItem.el}^{${formatOxState(oxItem.from)}} -> ${oxPrefix}${oxItem.el}^{${formatOxState(oxItem.to)}} + ${deltaOx}e}`;
    redText = `\\ce{${redItem.el}^{${formatOxState(redItem.from)}} + ${deltaRed}e -> ${redItem.el}^{${formatOxState(redItem.to)}}}`;
  }

  const atomCheckParts = Object.entries(bal.leftAtoms).map(
    ([el, cnt]) => `${el}: ${cnt}=${bal.rightAtoms[el] ?? 0}`
  );

  return {
    originalEquation: `\\ce{${originalRaw.trim()}}`,
    balancedEquation: bal.balancedEquation,
    netIonicEquation: bal.balancedEquation,
    reducingAgent: reducingSpecies
      ? `\\ce{${reducingSpecies.displayFormula}} (Chất khử, ${oxItem?.el ?? ""} tăng số oxi hóa)`
      : "Phản ứng không có chất khử riêng biệt",
    oxidizingAgent: oxidizingSpecies
      ? `\\ce{${oxidizingSpecies.displayFormula}} (Chất oxi hóa, ${redItem?.el ?? ""} giảm số oxi hóa)`
      : "Phản ứng không có chất oxi hóa riêng biệt",
    oxidationStates:
      oxidationStates.length > 0
        ? oxidationStates
        : [{ element: "Tổng quát", from: "Không đổi", to: "Không đổi", type: "oxi hóa" }],
    halfReactions: {
      oxidation: oxText,
      reduction: redText,
      multiplierOx: multOx,
      multiplierRed: multRed,
      lcmElectrons: lcmE,
    },
    conservationNotes: [
      ...extraNotes,
      `Kiểm tra bảo toàn nguyên tố hai vế: ${atomCheckParts.join(" | ")}.`,
      `Tổng điện tích vế trái (${bal.leftCharge}) = vế phải (${bal.rightCharge}).`,
    ],
    isBalanced: true,
    coefficients: bal.coefficients,
  };
}

export interface PredictedSkeleton {
  skeleton: string;
  presetKey?: keyof typeof FAMOUS_REDOX_REACTIONS;
}

interface ReactionConditionFlags {
  isConcentrated: boolean;
  isCold: boolean;
  isVeryDilute: boolean;
}

function predictHno3Reaction(
  otherSpecies: string,
  flags: ReactionConditionFlags
): PredictedSkeleton | null {
  const { isConcentrated, isVeryDilute } = flags;
  switch (otherSpecies) {
    case "Cu":
      return isConcentrated
        ? { skeleton: "Cu + HNO3 -> Cu(NO3)2 + NO2 + H2O", presetKey: "cu + hno3 dac" }
        : { skeleton: "Cu + HNO3 -> Cu(NO3)2 + NO + H2O", presetKey: "cu + hno3" };
    case "Fe3O4":
      return isConcentrated
        ? { skeleton: "Fe3O4 + HNO3 -> Fe(NO3)3 + NO2 + H2O" }
        : { skeleton: "Fe3O4 + HNO3 -> Fe(NO3)3 + NO + H2O", presetKey: "fe3o4 + hno3" };
    case "FeO":
      return { skeleton: `FeO + HNO3 -> Fe(NO3)3 + ${isConcentrated ? "NO2" : "NO"} + H2O` };
    case "Fe":
      return { skeleton: `Fe + HNO3 -> Fe(NO3)3 + ${isConcentrated ? "NO2" : "NO"} + H2O` };
    case "Ag":
      return { skeleton: `Ag + HNO3 -> AgNO3 + ${isConcentrated ? "NO2" : "NO"} + H2O` };
    case "Zn":
      if (isConcentrated) return { skeleton: "Zn + HNO3 -> Zn(NO3)2 + NO2 + H2O" };
      if (isVeryDilute) return { skeleton: "Zn + HNO3 -> Zn(NO3)2 + NH4NO3 + H2O" };
      return { skeleton: "Zn + HNO3 -> Zn(NO3)2 + NO + H2O" };
    case "Al":
      if (isConcentrated) return { skeleton: "Al + HNO3 -> Al(NO3)3 + NO2 + H2O" };
      if (isVeryDilute) return { skeleton: "Al + HNO3 -> Al(NO3)3 + NH4NO3 + H2O", presetKey: "al + hno3" };
      return { skeleton: "Al + HNO3 -> Al(NO3)3 + NO + H2O" };
    case "C":
      return { skeleton: "C + HNO3 -> CO2 + NO2 + H2O" };
    case "S":
      return { skeleton: "S + HNO3 -> H2SO4 + NO2 + H2O" };
    case "P":
      return { skeleton: "P + HNO3 -> H3PO4 + NO2 + H2O" };
    default:
      return null;
  }
}

export function predictKnownSkeletonFromReactants(rawInput: string): PredictedSkeleton | null {
  const normalized = normalizeUnicodeChem(rawInput);
  if (normalized.includes("->")) return null;

  const lower = rawInput.toLowerCase();
  const flags: ReactionConditionFlags = {
    isConcentrated: hasConcentratedHint(lower),
    isCold: /nguội|(?:^|[^a-z])nguoi(?=$|[^a-z])/i.test(lower),
    isVeryDilute: /rất\s*loãng|rat\s*loang/i.test(lower),
  };

  const tokens = splitSideIntoSpecies(normalized)
    .map((t) => parseChemicalSpecies(t)?.formula)
    .filter(Boolean) as string[];
  if (tokens.length === 0) return null;

  const set = new Set(tokens);

  if (set.size === 3 && set.has("FeSO4") && set.has("KMnO4") && set.has("H2SO4")) {
    return {
      skeleton: "FeSO4 + KMnO4 + H2SO4 -> Fe2(SO4)3 + MnSO4 + K2SO4 + H2O",
      presetKey: "feso4 + kmno4 + h2so4",
    };
  }
  if (set.size !== 2) return null;

  if (set.has("HNO3")) {
    const other = tokens.find((t) => t !== "HNO3") ?? "";
    return predictHno3Reaction(other, flags);
  }
  if (set.has("Fe") && set.has("H2SO4")) {
    if (flags.isConcentrated && flags.isCold) return null;
    if (flags.isConcentrated) {
      return { skeleton: "Fe + H2SO4 -> Fe2(SO4)3 + SO2 + H2O", presetKey: "fe + h2so4 dac nong" };
    }
    return { skeleton: "Fe + H2SO4 -> FeSO4 + H2" };
  }
  if (set.has("Cu") && set.has("H2SO4") && flags.isConcentrated) {
    return { skeleton: "Cu + H2SO4 -> CuSO4 + SO2 + H2O" };
  }
  if (set.has("KMnO4") && set.has("HCl")) {
    return { skeleton: "KMnO4 + HCl -> KCl + MnCl2 + Cl2 + H2O", presetKey: "kmno4 + hcl" };
  }
  if (set.has("FeS2") && set.has("O2")) {
    return { skeleton: "FeS2 + O2 -> Fe2O3 + SO2" };
  }

  return null;
}
