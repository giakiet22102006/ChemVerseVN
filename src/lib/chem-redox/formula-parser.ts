import { AlgebraicBalanceResult, ParsedSpecies } from "./types";
import { solveStoichiometryNullspace, verifyConservation } from "./fraction-matrix";

const KNOWN_ELEMENTS = new Set([
  "H", "He", "Li", "Be", "B", "C", "N", "O", "F", "Ne",
  "Na", "Mg", "Al", "Si", "P", "S", "Cl", "Ar", "K", "Ca",
  "Sc", "Ti", "V", "Cr", "Mn", "Fe", "Co", "Ni", "Cu", "Zn",
  "Ga", "Ge", "As", "Se", "Br", "Kr", "Rb", "Sr", "Y", "Zr",
  "Nb", "Mo", "Tc", "Ru", "Rh", "Pd", "Ag", "Cd", "In", "Sn",
  "Sb", "Te", "I", "Xe", "Cs", "Ba", "La", "Ce", "Pr", "Nd",
  "Pm", "Sm", "Eu", "Gd", "Tb", "Dy", "Ho", "Er", "Tm", "Yb",
  "Lu", "Hf", "Ta", "W", "Re", "Os", "Ir", "Pt", "Au", "Hg",
  "Tl", "Pb", "Bi", "Po", "At", "Rn", "Fr", "Ra", "Ac", "Th",
  "Pa", "U", "Np", "Pu", "Am", "Cm", "Bk", "Cf", "Es", "Fm",
  "Md", "No", "Lr", "Rf", "Db", "Sg", "Bh", "Hs", "Mt", "Ds",
  "Rg", "Cn", "Nh", "Fl", "Mc", "Lv", "Ts", "Og",
]);

const KNOWN_GAS_FORMULAS = new Set([
  "H2", "O2", "N2", "Cl2", "F2", "NO", "NO2", "N2O", "SO2",
  "H2S", "NH3", "CO", "CO2", "CH4", "C2H4", "C2H2", "HCl",
]);

const POLYATOMIC_CHARGES: Array<{ suffix: string; charge: number }> = [
  { suffix: "Cr2O7", charge: -2 },
  { suffix: "CrO4", charge: -2 },
  { suffix: "MnO4", charge: -1 },
  { suffix: "SO4", charge: -2 },
  { suffix: "SO3", charge: -2 },
  { suffix: "S2O3", charge: -2 },
  { suffix: "CO3", charge: -2 },
  { suffix: "HCO3", charge: -1 },
  { suffix: "HSO4", charge: -1 },
  { suffix: "HSO3", charge: -1 },
  { suffix: "PO4", charge: -3 },
  { suffix: "HPO4", charge: -2 },
  { suffix: "H2PO4", charge: -1 },
  { suffix: "NO3", charge: -1 },
  { suffix: "NO2", charge: -1 },
  { suffix: "ClO4", charge: -1 },
  { suffix: "ClO3", charge: -1 },
  { suffix: "ClO2", charge: -1 },
  { suffix: "ClO", charge: -1 },
  { suffix: "NH4", charge: 1 },
  { suffix: "OH", charge: -1 },
  { suffix: "CN", charge: -1 },
  { suffix: "CH3COO", charge: -1 },
];

export function normalizeUnicodeChem(input: string): string {
  const subMap: Record<string, string> = {
    "₀": "0", "₁": "1", "₂": "2", "₃": "3", "₄": "4",
    "₅": "5", "₆": "6", "₇": "7", "₈": "8", "₉": "9",
  };
  const supMap: Record<string, string> = {
    "⁰": "0", "¹": "1", "²": "2", "³": "3", "⁴": "4",
    "⁵": "5", "⁶": "6", "⁷": "7", "⁸": "8", "⁹": "9",
    "⁺": "+", "⁻": "-",
  };

  let s = input.trim();
  if (s.startsWith("\\ce{") && s.endsWith("}")) {
    s = s.slice(4, -1).trim();
  }
  s = s.replace(/\\ce\{([^}]*)\}/g, "$1");
  s = s.replace(/[₀-₉]/g, (ch) => subMap[ch] ?? ch);
  s = s.replace(/[⁰-⁹⁺⁻]+/g, (seq) => {
    const ascii = seq.split("").map((c) => supMap[c] ?? c).join("");
    return `^{${ascii}}`;
  });

  s = s
    .replace(/\\longrightarrow|\\xrightarrow(?:\[[^\]]*\])?(?:\{[^}]*\})?|\\rightarrow|\\to|⟶|→|=>|=/g, "->")
    .replace(/\\uparrow|↑/g, " ^")
    .replace(/\\downarrow|↓/g, " v");

  return s.replace(/\s+/g, " ").trim();
}

function stripConditionHints(token: string): {
  cleaned: string;
  isGasHint: boolean;
  isPrecipitateHint: boolean;
} {
  let t = token.trim();
  let isGasHint = false;
  let isPrecipitateHint = false;

  if (!/\^\{[^}]*\}$/.test(t) && /\s*\^$/.test(t)) {
    isGasHint = true;
    t = t.replace(/\s*\^$/, "").trim();
  }
  if (/\s+v$/.test(t)) {
    isPrecipitateHint = true;
    t = t.replace(/\s+v$/, "").trim();
  }

  const hintPattern =
    /\(\s*(?:đặc(?:\s*,?\s*nóng|\s*,?\s*nguội)?|dac(?:\s*,?\s*nong|\s*,?\s*nguoi)?|loãng|loang|rất\s*loãng|rat\s*loang|nóng|nong|nguội|nguoi|dư|du|t°|t\^\\circ|aq|s|l|g|r|k|dd|hơi|hoi)\s*\)/gi;
  t = t.replace(hintPattern, "").trim();

  t = t
    .replace(/\s+(?:đặc(?:\s*,?\s*nóng|\s*,?\s*nguội)?|loãng|rất\s*loãng|nóng|nguội|dư)$/i, "")
    .trim();

  return { cleaned: t, isGasHint, isPrecipitateHint };
}

export function splitSideIntoSpecies(side: string): string[] {
  const result: string[] = [];
  let current = "";
  let braceDepth = 0;

  for (let i = 0; i < side.length; i++) {
    const ch = side[i];
    if (ch === "{") {
      braceDepth++;
      current += ch;
      continue;
    }
    if (ch === "}") {
      braceDepth = Math.max(0, braceDepth - 1);
      current += ch;
      continue;
    }

    if (ch === "+" && braceDepth === 0) {
      const prevChar = i > 0 ? side[i - 1] : "";
      const rest = side.slice(i + 1);
      const nextChar = rest.length > 0 ? rest[0] : "";

      const isPrecededBySpace = /\s/.test(prevChar);
      const isAfterCaret = prevChar === "^";
      const isFollowedByFormulaStart =
        /^[A-Z(\[]/.test(rest) || /^\d+\s*[A-Z(\[]/.test(rest);
      const isTrailingOrSpacedAfter =
        nextChar === "" || /\s/.test(nextChar) || nextChar === ",";

      if (isPrecededBySpace || (!isAfterCaret && isFollowedByFormulaStart && !isTrailingOrSpacedAfter)) {
        const trimmed = current.trim();
        if (trimmed) result.push(trimmed);
        current = "";
        continue;
      }
    }

    current += ch;
  }

  const last = current.trim();
  if (last) result.push(last);
  return result;
}

function readDigits(str: string, startIndex: number): { value: number; nextIndex: number } {
  let i = startIndex;
  let numStr = "";
  while (i < str.length && /\d/.test(str[i])) {
    numStr += str[i];
    i++;
  }
  return { value: numStr ? parseInt(numStr, 10) : 1, nextIndex: i };
}

function parseFormulaSegment(formula: string): Record<string, number> | null {
  if (!formula || !/^[A-Za-z0-9()\[\]]+$/.test(formula)) return null;

  const stack: Array<Record<string, number>> = [{}];
  let i = 0;

  while (i < formula.length) {
    const ch = formula[i];
    if (ch === "(" || ch === "[") {
      stack.push({});
      i++;
      continue;
    }
    if (ch === ")" || ch === "]") {
      if (stack.length <= 1) return null;
      const { value: mult, nextIndex } = readDigits(formula, i + 1);
      i = nextIndex;
      const group = stack.pop()!;
      const parent = stack[stack.length - 1];
      for (const [el, cnt] of Object.entries(group)) {
        parent[el] = (parent[el] ?? 0) + cnt * mult;
      }
      continue;
    }
    if (/[A-Z]/.test(ch)) {
      let sym = ch;
      i++;
      while (i < formula.length && /[a-z]/.test(formula[i])) {
        sym += formula[i];
        i++;
      }
      if (!KNOWN_ELEMENTS.has(sym)) return null;
      const { value: cnt, nextIndex } = readDigits(formula, i);
      i = nextIndex;
      const top = stack[stack.length - 1];
      top[sym] = (top[sym] ?? 0) + cnt;
      continue;
    }
    return null;
  }

  if (stack.length !== 1) return null;
  const totalAtoms = Object.values(stack[0]).reduce((acc, v) => acc + v, 0);
  return totalAtoms > 0 ? stack[0] : null;
}

function parseChargeString(rawCharge: string): number | null {
  const c = rawCharge.trim();
  if (!c) return null;
  if (c === "+") return 1;
  if (c === "-") return -1;
  const m1 = c.match(/^(\d+)([+-])$/);
  if (m1) return (m1[2] === "+" ? 1 : -1) * parseInt(m1[1], 10);
  const m2 = c.match(/^([+-])(\d+)$/);
  if (m2) return (m2[1] === "+" ? 1 : -1) * parseInt(m2[2], 10);
  return null;
}

function extractSpeciesChargeAndFormula(token: string): {
  formulaPart: string;
  displayFormula: string;
  charge: number;
} | null {
  const braceChargeMatch = token.match(/\^\{([+-]?\d*[+-]?)\}$/);
  if (braceChargeMatch) {
    const parsedCharge = parseChargeString(braceChargeMatch[1]);
    if (parsedCharge === null) return null;
    return {
      formulaPart: token.slice(0, braceChargeMatch.index).trim(),
      displayFormula: token,
      charge: parsedCharge,
    };
  }

  const caretMatch = token.match(/\^(\d*[+-]|[+-]\d*)$/);
  if (caretMatch) {
    const parsedCharge = parseChargeString(caretMatch[1]);
    if (parsedCharge === null) return null;
    const formulaPart = token.slice(0, caretMatch.index).trim();
    const mag = Math.abs(parsedCharge);
    const sign = parsedCharge > 0 ? "+" : "-";
    return {
      formulaPart,
      displayFormula: mag === 1 ? `${formulaPart}${sign}` : `${formulaPart}^{${mag}${sign}}`,
      charge: parsedCharge,
    };
  }

  if (!/[+-]$/.test(token)) {
    return { formulaPart: token, displayFormula: token, charge: 0 };
  }

  const signChar = token.slice(-1);
  const sign = signChar === "+" ? 1 : -1;
  const body = token.slice(0, -1).trim();

  const polyExact = POLYATOMIC_CHARGES.find((p) => p.suffix === body && Math.sign(p.charge) === sign);
  if (polyExact && Math.abs(polyExact.charge) === 1) {
    return { formulaPart: body, displayFormula: token, charge: polyExact.charge };
  }

  const polyWithMag = POLYATOMIC_CHARGES.find(
    (p) =>
      Math.abs(p.charge) > 1 &&
      Math.sign(p.charge) === sign &&
      body === `${p.suffix}${Math.abs(p.charge)}`
  );
  if (polyWithMag) {
    return {
      formulaPart: polyWithMag.suffix,
      displayFormula: `${polyWithMag.suffix}^{${Math.abs(polyWithMag.charge)}${signChar}}`,
      charge: polyWithMag.charge,
    };
  }

  const singleElMag = body.match(/^([A-Z][a-z]?)([2-9])$/);
  if (singleElMag && KNOWN_ELEMENTS.has(singleElMag[1])) {
    return {
      formulaPart: singleElMag[1],
      displayFormula: `${singleElMag[1]}^{${singleElMag[2]}${signChar}}`,
      charge: sign * parseInt(singleElMag[2], 10),
    };
  }

  return { formulaPart: body, displayFormula: token, charge: sign };
}

export function parseChemicalSpecies(rawToken: string): ParsedSpecies | null {
  const { cleaned, isGasHint, isPrecipitateHint } = stripConditionHints(rawToken);
  if (!cleaned) return null;

  const token = cleaned.replace(/^\d+\s*(?=[A-Z(\[])/, "").trim();
  if (!token) return null;

  const extracted = extractSpeciesChargeAndFormula(token);
  if (!extracted) return null;
  const { formulaPart, displayFormula, charge } = extracted;

  const segments = formulaPart.split(/[.·*]/);
  const totalAtoms: Record<string, number> = {};

  for (const seg of segments) {
    const trimmedSeg = seg.trim();
    const multMatch = trimmedSeg.match(/^(\d+)([A-Z(\[].*)$/);
    const segMult = multMatch ? parseInt(multMatch[1], 10) : 1;
    const segFormula = multMatch ? multMatch[2] : trimmedSeg;

    const segAtoms = parseFormulaSegment(segFormula);
    if (!segAtoms) return null;

    for (const [el, cnt] of Object.entries(segAtoms)) {
      totalAtoms[el] = (totalAtoms[el] ?? 0) + cnt * segMult;
    }
  }

  return {
    raw: rawToken,
    formula: formulaPart,
    displayFormula,
    atoms: totalAtoms,
    charge,
    isGasHint: isGasHint || (charge === 0 && KNOWN_GAS_FORMULAS.has(formulaPart)),
    isPrecipitateHint,
  };
}

function formatSpeciesWithCoeff(sp: ParsedSpecies, coeff: number, isProduct: boolean): string {
  const prefix = coeff > 1 ? String(coeff) : "";
  const suffix =
    isProduct && sp.isGasHint ? " ^" : isProduct && sp.isPrecipitateHint ? " v" : "";
  return `${prefix}${sp.displayFormula}${suffix}`;
}

export function balanceChemicalEquation(rawEquation: string): AlgebraicBalanceResult {
  const emptyResult: AlgebraicBalanceResult = {
    ok: false,
    reactants: [],
    products: [],
    coefficients: [],
    balancedEquation: "",
    leftAtoms: {},
    rightAtoms: {},
    leftCharge: 0,
    rightCharge: 0,
  };

  const normalized = normalizeUnicodeChem(rawEquation);
  const sides = normalized.split("->");
  if (sides.length !== 2) {
    return { ...emptyResult, reason: "Phương trình cần chứa mũi tên phân tách vế trái và vế phải (->)." };
  }

  const leftTokens = splitSideIntoSpecies(sides[0]);
  const rightTokens = splitSideIntoSpecies(sides[1]);
  if (leftTokens.length === 0 || rightTokens.length === 0) {
    return { ...emptyResult, reason: "Thiếu chất tham gia hoặc sản phẩm ở một vế." };
  }

  const reactants: ParsedSpecies[] = [];
  const products: ParsedSpecies[] = [];

  for (const tok of leftTokens) {
    const parsed = parseChemicalSpecies(tok);
    if (!parsed) return { ...emptyResult, reason: `Không thể phân tích công thức hóa học "${tok}".` };
    reactants.push(parsed);
  }
  for (const tok of rightTokens) {
    const parsed = parseChemicalSpecies(tok);
    if (!parsed) return { ...emptyResult, reason: `Không thể phân tích công thức hóa học "${tok}".` };
    products.push(parsed);
  }

  const coeffs = solveStoichiometryNullspace(reactants, products);
  if (!coeffs) {
    return {
      ...emptyResult,
      reactants,
      products,
      reason: "Không tồn tại bộ hệ số nguyên dương duy nhất thỏa mãn bảo toàn nguyên tố và điện tích.",
    };
  }

  const verification = verifyConservation(reactants, products, coeffs);
  if (!verification.ok) {
    return {
      ...emptyResult,
      reactants,
      products,
      coefficients: coeffs,
      ...verification,
      reason: "Số nguyên tử hoặc tổng điện tích hai vế chưa bảo toàn.",
    };
  }

  const leftStr = reactants.map((sp, i) => formatSpeciesWithCoeff(sp, coeffs[i], false)).join(" + ");
  const rightStr = products
    .map((sp, i) => formatSpeciesWithCoeff(sp, coeffs[reactants.length + i], true))
    .join(" + ");

  return {
    ok: true,
    reactants,
    products,
    coefficients: coeffs,
    balancedEquation: `\\ce{${leftStr} -> ${rightStr}}`,
    leftAtoms: verification.leftAtoms,
    rightAtoms: verification.rightAtoms,
    leftCharge: verification.leftCharge,
    rightCharge: verification.rightCharge,
  };
}

export function verifyBalancedEquation(equationStr: string): {
  isBalanced: boolean;
  leftAtoms: Record<string, number>;
  rightAtoms: Record<string, number>;
  leftCharge: number;
  rightCharge: number;
} {
  const empty = { isBalanced: false, leftAtoms: {}, rightAtoms: {}, leftCharge: 0, rightCharge: 0 };
  const normalized = normalizeUnicodeChem(equationStr);
  const sides = normalized.split("->");
  if (sides.length !== 2) return empty;

  const leftTokens = splitSideIntoSpecies(sides[0]);
  const rightTokens = splitSideIntoSpecies(sides[1]);
  if (leftTokens.length === 0 || rightTokens.length === 0) return empty;

  const extractLeadingCoeff = (tok: string): { coeff: number; species: ParsedSpecies | null } => {
    const trimmed = tok.trim();
    const m = trimmed.match(/^(\d+)\s*(?=[A-Z(\[])/);
    return { coeff: m ? parseInt(m[1], 10) : 1, species: parseChemicalSpecies(trimmed) };
  };

  const reactants: ParsedSpecies[] = [];
  const products: ParsedSpecies[] = [];
  const coeffs: number[] = [];

  for (const tok of leftTokens) {
    const { coeff, species } = extractLeadingCoeff(tok);
    if (!species) return empty;
    reactants.push(species);
    coeffs.push(coeff);
  }
  for (const tok of rightTokens) {
    const { coeff, species } = extractLeadingCoeff(tok);
    if (!species) return empty;
    products.push(species);
    coeffs.push(coeff);
  }

  const res = verifyConservation(reactants, products, coeffs);
  return {
    isBalanced: res.ok,
    leftAtoms: res.leftAtoms,
    rightAtoms: res.rightAtoms,
    leftCharge: res.leftCharge,
    rightCharge: res.rightCharge,
  };
}
