/**
 * CHEMVERSE VN — BỘ CÂN BẰNG PHƯƠNG TRÌNH OXI HÓA - KHỬ & PHẢN ỨNG HÓA HỌC ĐẠI SỐ
 * Sử dụng đại số tuyến tính chính xác trên trường số hữu tỉ (Rational RREF Nullspace)
 * kết hợp suy luận số oxi hóa và quy tắc phản ứng HNO3 / H2SO4 chuẩn GDPT 2018.
 */

export interface RedoxStepSolution {
  originalEquation: string;
  balancedEquation: string;
  netIonicEquation: string;
  reducingAgent: string;
  oxidizingAgent: string;
  oxidationStates: Array<{
    element: string;
    from: string;
    to: string;
    type: "oxi hóa" | "khử";
  }>;
  halfReactions: {
    oxidation: string;
    reduction: string;
    multiplierOx: number;
    multiplierRed: number;
    lcmElectrons: number;
  };
  conservationNotes: string[];
  isBalanced: boolean;
  needsProductInference?: boolean;
  warning?: string;
  coefficients?: number[];
}

export interface ParsedSpecies {
  raw: string;
  formula: string;
  displayFormula: string;
  atoms: Record<string, number>;
  charge: number;
  isGasHint: boolean;
  isPrecipitateHint: boolean;
}

export interface AlgebraicBalanceResult {
  ok: boolean;
  reactants: ParsedSpecies[];
  products: ParsedSpecies[];
  coefficients: number[];
  balancedEquation: string;
  leftAtoms: Record<string, number>;
  rightAtoms: Record<string, number>;
  leftCharge: number;
  rightCharge: number;
  reason?: string;
}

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

// --- Exact BigInt Fraction arithmetic ---

interface Fraction {
  num: bigint;
  den: bigint;
}

function absBig(a: bigint): bigint {
  return a < 0n ? -a : a;
}

function gcdBig(a: bigint, b: bigint): bigint {
  let x = absBig(a);
  let y = absBig(b);
  while (y !== 0n) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x === 0n ? 1n : x;
}

function lcmBig(a: bigint, b: bigint): bigint {
  if (a === 0n || b === 0n) return 0n;
  return (absBig(a) / gcdBig(a, b)) * absBig(b);
}

function frac(num: bigint, den = 1n): Fraction {
  if (den === 0n) throw new Error("Division by zero");
  if (num === 0n) return { num: 0n, den: 1n };
  const sign = den < 0n ? -1n : 1n;
  const n = num * sign;
  const d = absBig(den);
  const g = gcdBig(n, d);
  return { num: n / g, den: d / g };
}

function addFrac(a: Fraction, b: Fraction): Fraction {
  return frac(a.num * b.den + b.num * a.den, a.den * b.den);
}

function subFrac(a: Fraction, b: Fraction): Fraction {
  return frac(a.num * b.den - b.num * a.den, a.den * b.den);
}

function mulFrac(a: Fraction, b: Fraction): Fraction {
  return frac(a.num * b.num, a.den * b.den);
}

function divFrac(a: Fraction, b: Fraction): Fraction {
  return frac(a.num * b.den, a.den * b.num);
}

// --- Input normalization & splitting ---

function normalizeUnicodeChem(input: string): string {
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
  // Unwrap \ce{...} if entire string is wrapped
  if (s.startsWith("\\ce{") && s.endsWith("}")) {
    s = s.slice(4, -1).trim();
  }
  s = s.replace(/\\ce\{([^}]*)\}/g, "$1");

  // Convert Unicode subscripts
  s = s.replace(/[₀-₉]/g, (ch) => subMap[ch] ?? ch);
  // Convert Unicode superscript runs into ^{...}
  s = s.replace(/[⁰-⁹⁺⁻]+/g, (seq) => {
    const ascii = seq
      .split("")
      .map((c) => supMap[c] ?? c)
      .join("");
    return `^{${ascii}}`;
  });

  // Normalize arrows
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

  // Strip trailing standalone gas/precipitate markers
  if (/(?:\s+|^)\^$/.test(t) || /\^$/.test(t) && !/\^\s*$/.test(t.slice(0, -1))) {
    // Only if not `^{...}` and standalone `^` at end (e.g. `NO ^` or `NO^`)
    if (!/\^\{[^}]*\}$/.test(t) && /\s*\^$/.test(t)) {
      isGasHint = true;
      t = t.replace(/\s*\^$/, "").trim();
    }
  }
  if (/\s+v$/.test(t)) {
    isPrecipitateHint = true;
    t = t.replace(/\s+v$/, "").trim();
  }

  // Strip parenthesized Vietnamese concentration / state hints without touching chemical groups like (SO4) or (OH)
  const hintPattern =
    /\(\s*(?:đặc(?:\s*,?\s*nóng|\s*,?\s*nguội)?|dac(?:\s*,?\s*nong|\s*,?\s*nguoi)?|loãng|loang|rất\s*loãng|rat\s*loang|nóng|nong|nguội|nguoi|dư|du|t°|t\^\\circ|aq|s|l|g|r|k|dd|hơi|hoi)\s*\)/gi;
  t = t.replace(hintPattern, "").trim();

  // Also strip bare trailing Vietnamese words like `đặc`, `loãng`, `đặc nóng` after a formula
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
      i++;
      let multStr = "";
      while (i < formula.length && /\d/.test(formula[i])) {
        multStr += formula[i];
        i++;
      }
      const mult = multStr ? parseInt(multStr, 10) : 1;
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
      if (!KNOWN_ELEMENTS.has(sym)) {
        return null;
      }
      let cntStr = "";
      while (i < formula.length && /\d/.test(formula[i])) {
        cntStr += formula[i];
        i++;
      }
      const cnt = cntStr ? parseInt(cntStr, 10) : 1;
      const top = stack[stack.length - 1];
      top[sym] = (top[sym] ?? 0) + cnt;
      continue;
    }

    // Unexpected character (e.g. lowercase or stray digit)
    return null;
  }

  if (stack.length !== 1) return null;
  const totalAtoms = Object.values(stack[0]).reduce((acc, v) => acc + v, 0);
  if (totalAtoms === 0) return null;
  return stack[0];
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

export function parseChemicalSpecies(rawToken: string): ParsedSpecies | null {
  const { cleaned, isGasHint, isPrecipitateHint } = stripConditionHints(rawToken);
  if (!cleaned) return null;

  // Strip optional leading stoichiometry coefficient (e.g., "3Fe3O4" -> "Fe3O4")
  const token = cleaned.replace(/^\d+\s*(?=[A-Z(\[])/, "").trim();
  if (!token) return null;

  let charge = 0;
  let formulaPart = token;
  let displayFormula = token;

  // 1. Explicit braces charge: Fe^{2+}, SO4^{2-}, NO3^{-}
  const braceChargeMatch = token.match(/\^\{([+-]?\d*[+-]?)\}$/);
  if (braceChargeMatch) {
    const parsedCharge = parseChargeString(braceChargeMatch[1]);
    if (parsedCharge === null) return null;
    charge = parsedCharge;
    formulaPart = token.slice(0, braceChargeMatch.index).trim();
  } else {
    // 2. Caret without braces: Fe^2+, SO4^2-, H^+, Cl^-
    const caretMatch = token.match(/\^(\d*[+-]|[+-]\d*)$/);
    if (caretMatch) {
      const parsedCharge = parseChargeString(caretMatch[1]);
      if (parsedCharge === null) return null;
      charge = parsedCharge;
      formulaPart = token.slice(0, caretMatch.index).trim();
      const mag = Math.abs(charge);
      const sign = charge > 0 ? "+" : "-";
      displayFormula = mag === 1 ? `${formulaPart}${sign}` : `${formulaPart}^{${mag}${sign}}`;
    } else if (/[+-]$/.test(token)) {
      // 3. Bare trailing + / - without caret (disambiguate polyatomics like NO3-, MnO4-, NH4+ vs Fe2+, SO42-)
      const signChar = token.slice(-1);
      const sign = signChar === "+" ? 1 : -1;
      const body = token.slice(0, -1).trim();

      const polyExact = POLYATOMIC_CHARGES.find((p) => p.suffix === body && Math.sign(p.charge) === sign);
      if (polyExact && Math.abs(polyExact.charge) === 1) {
        formulaPart = body;
        charge = polyExact.charge;
      } else {
        // Check polyatomic followed by magnitude digit, e.g., SO42-, Cr2O72-, PO43-
        const polyWithMag = POLYATOMIC_CHARGES.find(
          (p) =>
            Math.abs(p.charge) > 1 &&
            Math.sign(p.charge) === sign &&
            body === `${p.suffix}${Math.abs(p.charge)}`
        );
        if (polyWithMag) {
          formulaPart = polyWithMag.suffix;
          charge = polyWithMag.charge;
          displayFormula = `${formulaPart}^{${Math.abs(charge)}${signChar}}`;
        } else {
          // Check single element + magnitude digit, e.g. Fe2+, Fe3+, Cu2+, Al3+, S2-
          const singleElMag = body.match(/^([A-Z][a-z]?)([2-9])$/);
          if (singleElMag && KNOWN_ELEMENTS.has(singleElMag[1])) {
            formulaPart = singleElMag[1];
            charge = sign * parseInt(singleElMag[2], 10);
            displayFormula = `${formulaPart}^{${singleElMag[2]}${signChar}}`;
          } else {
            // Default ±1 charge (H+, OH-, Cl-, Br-, K+, Na+, Ag+, NO3-, MnO4-, NH4+)
            formulaPart = body;
            charge = sign;
          }
        }
      }
    }
  }

  // Handle hydrate dot notation: e.g. CuSO4.5H2O or CuSO4·5H2O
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

// --- Linear Algebra Rational Nullspace Solver ---

function solveStoichiometryNullspace(
  reactants: ParsedSpecies[],
  products: ParsedSpecies[]
): number[] | null {
  const numReactants = reactants.length;
  const numSpecies = numReactants + products.length;
  if (numReactants === 0 || products.length === 0) return null;

  const elementsSet = new Set<string>();
  let hasCharge = false;
  for (const sp of [...reactants, ...products]) {
    for (const el of Object.keys(sp.atoms)) elementsSet.add(el);
    if (sp.charge !== 0) hasCharge = true;
  }

  const elements = Array.from(elementsSet);
  const rows: Fraction[][] = [];

  for (const el of elements) {
    const row: Fraction[] = [];
    for (const r of reactants) row.push(frac(BigInt(r.atoms[el] ?? 0)));
    for (const p of products) row.push(frac(BigInt(-(p.atoms[el] ?? 0))));
    rows.push(row);
  }

  if (hasCharge) {
    const chargeRow: Fraction[] = [];
    for (const r of reactants) chargeRow.push(frac(BigInt(r.charge)));
    for (const p of products) chargeRow.push(frac(BigInt(-p.charge)));
    rows.push(chargeRow);
  }

  // Gauss-Jordan RREF
  const numRows = rows.length;
  const numCols = numSpecies;
  const pivotCols: number[] = [];
  let pivotRow = 0;

  for (let col = 0; col < numCols && pivotRow < numRows; col++) {
    let bestRow = -1;
    for (let r = pivotRow; r < numRows; r++) {
      if (rows[r][col].num !== 0n) {
        bestRow = r;
        break;
      }
    }
    if (bestRow === -1) continue;

    if (bestRow !== pivotRow) {
      [rows[pivotRow], rows[bestRow]] = [rows[bestRow], rows[pivotRow]];
    }

    const pivotVal = rows[pivotRow][col];
    for (let c = col; c < numCols; c++) {
      rows[pivotRow][c] = divFrac(rows[pivotRow][c], pivotVal);
    }

    for (let r = 0; r < numRows; r++) {
      if (r === pivotRow || rows[r][col].num === 0n) continue;
      const factor = rows[r][col];
      for (let c = col; c < numCols; c++) {
        rows[r][c] = subFrac(rows[r][c], mulFrac(factor, rows[pivotRow][c]));
      }
    }

    pivotCols.push(col);
    pivotRow++;
  }

  const pivotSet = new Set(pivotCols);
  const freeCols: number[] = [];
  for (let c = 0; c < numCols; c++) {
    if (!pivotSet.has(c)) freeCols.push(c);
  }

  // Unique reaction stoichiometry requires nullity === 1
  if (freeCols.length !== 1) {
    return null;
  }

  const freeCol = freeCols[0];
  const vec: Fraction[] = Array.from({ length: numCols }, () => frac(0n));
  vec[freeCol] = frac(1n);

  for (let i = 0; i < pivotCols.length; i++) {
    const pCol = pivotCols[i];
    vec[pCol] = frac(-rows[i][freeCol].num, rows[i][freeCol].den);
  }

  // Scale to minimal coprime positive integers
  let denLcm = 1n;
  for (const v of vec) {
    denLcm = lcmBig(denLcm, v.den);
  }

  let intVec = vec.map((v) => (v.num * denLcm) / v.den);
  if (intVec.every((n) => n < 0n)) {
    intVec = intVec.map((n) => -n);
  }

  if (intVec.some((n) => n <= 0n)) {
    return null;
  }

  let numGcd = 0n;
  for (const n of intVec) {
    numGcd = numGcd === 0n ? absBig(n) : gcdBig(numGcd, n);
  }
  if (numGcd > 1n) {
    intVec = intVec.map((n) => n / numGcd);
  }

  return intVec.map((n) => Number(n));
}

function verifyConservation(
  reactants: ParsedSpecies[],
  products: ParsedSpecies[],
  coeffs: number[]
): {
  ok: boolean;
  leftAtoms: Record<string, number>;
  rightAtoms: Record<string, number>;
  leftCharge: number;
  rightCharge: number;
} {
  const leftAtoms: Record<string, number> = {};
  const rightAtoms: Record<string, number> = {};
  let leftCharge = 0;
  let rightCharge = 0;

  reactants.forEach((sp, idx) => {
    const c = coeffs[idx];
    for (const [el, cnt] of Object.entries(sp.atoms)) {
      leftAtoms[el] = (leftAtoms[el] ?? 0) + c * cnt;
    }
    leftCharge += c * sp.charge;
  });

  products.forEach((sp, idx) => {
    const c = coeffs[reactants.length + idx];
    for (const [el, cnt] of Object.entries(sp.atoms)) {
      rightAtoms[el] = (rightAtoms[el] ?? 0) + c * cnt;
    }
    rightCharge += c * sp.charge;
  });

  if (coeffs.some((c) => !Number.isInteger(c) || c <= 0)) {
    return { ok: false, leftAtoms, rightAtoms, leftCharge, rightCharge };
  }

  const allElements = new Set([...Object.keys(leftAtoms), ...Object.keys(rightAtoms)]);
  for (const el of allElements) {
    if ((leftAtoms[el] ?? 0) !== (rightAtoms[el] ?? 0)) {
      return { ok: false, leftAtoms, rightAtoms, leftCharge, rightCharge };
    }
  }

  if (leftCharge !== rightCharge) {
    return { ok: false, leftAtoms, rightAtoms, leftCharge, rightCharge };
  }

  return { ok: true, leftAtoms, rightAtoms, leftCharge, rightCharge };
}

function formatSpeciesWithCoeff(sp: ParsedSpecies, coeff: number, isProduct: boolean): string {
  const prefix = coeff > 1 ? String(coeff) : "";
  const suffix =
    isProduct && sp.isGasHint
      ? " ^"
      : isProduct && sp.isPrecipitateHint
      ? " v"
      : "";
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
    if (!parsed) {
      return { ...emptyResult, reason: `Không thể phân tích công thức hóa học "${tok}".` };
    }
    reactants.push(parsed);
  }

  for (const tok of rightTokens) {
    const parsed = parseChemicalSpecies(tok);
    if (!parsed) {
      return { ...emptyResult, reason: `Không thể phân tích công thức hóa học "${tok}".` };
    }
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

  const leftStr = reactants
    .map((sp, i) => formatSpeciesWithCoeff(sp, coeffs[i], false))
    .join(" + ");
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
  const normalized = normalizeUnicodeChem(equationStr);
  const sides = normalized.split("->");
  if (sides.length !== 2) {
    return { isBalanced: false, leftAtoms: {}, rightAtoms: {}, leftCharge: 0, rightCharge: 0 };
  }

  const leftTokens = splitSideIntoSpecies(sides[0]);
  const rightTokens = splitSideIntoSpecies(sides[1]);
  if (leftTokens.length === 0 || rightTokens.length === 0) {
    return { isBalanced: false, leftAtoms: {}, rightAtoms: {}, leftCharge: 0, rightCharge: 0 };
  }

  const extractLeadingCoeff = (tok: string): { coeff: number; species: ParsedSpecies | null } => {
    const trimmed = tok.trim();
    const m = trimmed.match(/^(\d+)\s*(?=[A-Z(\[])/);
    const coeff = m ? parseInt(m[1], 10) : 1;
    const species = parseChemicalSpecies(trimmed);
    return { coeff, species };
  };

  const reactants: ParsedSpecies[] = [];
  const products: ParsedSpecies[] = [];
  const coeffs: number[] = [];

  for (const tok of leftTokens) {
    const { coeff, species } = extractLeadingCoeff(tok);
    if (!species) return { isBalanced: false, leftAtoms: {}, rightAtoms: {}, leftCharge: 0, rightCharge: 0 };
    reactants.push(species);
    coeffs.push(coeff);
  }
  for (const tok of rightTokens) {
    const { coeff, species } = extractLeadingCoeff(tok);
    if (!species) return { isBalanced: false, leftAtoms: {}, rightAtoms: {}, leftCharge: 0, rightCharge: 0 };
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

// --- Oxidation State Inference & Metadata ---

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

  // Exact known cases
  if (sp.formula === "H2O2" || sp.formula === "Na2O2") {
    return sp.formula === "H2O2" ? { H: 1, O: -1 } : { Na: 1, O: -1 };
  }
  if (sp.formula === "FeS2") return { Fe: 2, S: -1 };
  if (sp.formula === "NH4NO3") return { N: 1, H: 1, O: -2 }; // avg N = +1 (-3 and +5)
  if (sp.formula === "Fe3O4") return { Fe: 8 / 3, O: -2 };

  const states: Record<string, number> = {};
  for (const grp of KNOWN_ION_GROUPS) {
    if (sp.formula.includes(grp.formula)) {
      Object.assign(states, grp.states);
    }
  }

  for (const el of elems) {
    if (states[el] !== undefined) continue;
    if (FIXED_OX_STATES[el] !== undefined) {
      states[el] = FIXED_OX_STATES[el];
    } else if (el === "O") {
      states[el] = -2;
    } else if (el === "H") {
      states[el] = 1;
    }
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
  if (Number.isInteger(val)) {
    return val > 0 ? `+${val}` : String(val);
  }
  // Common fractional oxidation state like +8/3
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
  return Math.round((Math.abs(a * b)) / gcdNum(a, b));
}

function buildDynamicStepSolution(
  originalRaw: string,
  bal: AlgebraicBalanceResult,
  extraNotes: string[] = []
): RedoxStepSolution {
  const leftStatesByEl = new Map<string, number[]>();
  const rightStatesByEl = new Map<string, number[]>();

  bal.reactants.forEach((sp) => {
    const st = inferSpeciesOxidationStates(sp);
    for (const [el, val] of Object.entries(st)) {
      const list = leftStatesByEl.get(el) ?? [];
      list.push(val);
      leftStatesByEl.set(el, list);
    }
  });

  bal.products.forEach((sp) => {
    const st = inferSpeciesOxidationStates(sp);
    for (const [el, val] of Object.entries(st)) {
      const list = rightStatesByEl.get(el) ?? [];
      list.push(val);
      rightStatesByEl.set(el, list);
    }
  });

  const oxidationStates: RedoxStepSolution["oxidationStates"] = [];
  let oxItem: { el: string; from: number; to: number } | null = null;
  let redItem: { el: string; from: number; to: number } | null = null;

  for (const [el, lList] of leftStatesByEl.entries()) {
    const rList = rightStatesByEl.get(el) ?? [];
    for (const lv of lList) {
      const changed = rList.find((rv) => Math.abs(rv - lv) > 1e-5);
      if (changed !== undefined) {
        const type = changed > lv ? "oxi hóa" : "khử";
        oxidationStates.push({
          element: el,
          from: formatOxState(lv),
          to: formatOxState(changed),
          type,
        });
        if (type === "oxi hóa" && !oxItem) oxItem = { el, from: lv, to: changed };
        if (type === "khử" && !redItem) redItem = { el, from: lv, to: changed };
        break;
      }
    }
  }

  const reducingSpecies = oxItem
    ? bal.reactants.find((sp) => sp.atoms[oxItem!.el] !== undefined)
    : undefined;
  const oxidizingSpecies = redItem
    ? bal.reactants.find((sp) => sp.atoms[redItem!.el] !== undefined)
    : undefined;

  let oxText = "\\text{Cân bằng đại số bảo toàn nguyên tố và điện tích}";
  let redText = "\\text{Không có sự thay đổi số oxi hóa (phản ứng trao đổi)}";
  let multOx = 1;
  let multRed = 1;
  let lcmE = 1;

  if (oxItem && redItem) {
    const deltaOx = Math.max(1, Math.round(Math.abs(oxItem.to - oxItem.from) * (reducingSpecies?.atoms[oxItem.el] ?? 1)));
    const deltaRed = Math.max(1, Math.round(Math.abs(redItem.from - redItem.to)));
    lcmE = lcmNum(deltaOx, deltaRed);
    multOx = Math.max(1, Math.round(lcmE / deltaOx));
    multRed = Math.max(1, Math.round(lcmE / deltaRed));

    const oxCount = reducingSpecies?.atoms[oxItem.el] ?? 1;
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

// --- Known famous redox presets (all mathematically verified) ---

export const FAMOUS_REDOX_REACTIONS: Record<string, RedoxStepSolution> = {
  "fe3o4 + hno3": {
    originalEquation: "\\ce{Fe3O4 + HNO3 -> Fe(NO3)3 + NO ^ + H2O}",
    balancedEquation: "\\ce{3Fe3O4 + 28HNO3 -> 9Fe(NO3)3 + NO ^ + 14H2O}",
    netIonicEquation: "\\ce{3Fe3O4 + 28H+ + NO3- -> 9Fe^{3+} + NO ^ + 14H2O}",
    reducingAgent: "\\ce{Fe3O4} (Chất khử, vì có 1 nguyên tử Fe^{+2} nhường electron)",
    oxidizingAgent: "\\ce{HNO3} (Chất oxi hóa, N^{+5} nhận electron)",
    oxidationStates: [
      { element: "Fe", from: "+8/3", to: "+3", type: "oxi hóa" },
      { element: "N", from: "+5", to: "+2 (trong NO)", type: "khử" },
    ],
    halfReactions: {
      oxidation: "\\ce{3Fe^{+8/3} -> 3Fe^{+3} + 1e} \\quad (\\text{hay } \\ce{Fe3O4 -> 3Fe^{3+} + 1e})",
      reduction: "\\ce{N^{+5} + 3e -> N^{+2}} \\quad (\\ce{NO})",
      multiplierOx: 3,
      multiplierRed: 1,
      lcmElectrons: 3,
    },
    conservationNotes: [
      "Bội chung nhỏ nhất giữa 1e (Fe3O4 nhường) và 3e (N nhận) là 3. Nhân hệ số 3 vào Fe3O4 và hệ số 1 vào NO.",
      "Bảo toàn nguyên tố Fe: 3 Fe3O4 cho 9 Fe(NO3)3.",
      "Bảo toàn nguyên tố Nitrogen: Tổng N ở vế phải = 9 * 3 (trong Fe(NO3)3) + 1 (trong NO) = 28 HNO3.",
      "Bảo toàn Hydrogen: 28 H tạo 14 H2O. Kiểm tra Oxygen: 3*4 + 28*3 = 96 = 9*9 + 1 + 14.",
    ],
    isBalanced: true,
    coefficients: [3, 28, 9, 1, 14],
  },
  "kmno4 + hcl": {
    originalEquation: "\\ce{KMnO4 + HCl -> KCl + MnCl2 + Cl2 ^ + H2O}",
    balancedEquation: "\\ce{2KMnO4 + 16HCl -> 2KCl + 2MnCl2 + 5Cl2 ^ + 8H2O}",
    netIonicEquation: "\\ce{2MnO4- + 16H+ + 10Cl- -> 2Mn^{2+} + 5Cl2 ^ + 8H2O}",
    reducingAgent: "\\ce{HCl} (Chất khử, Cl^{-1} nhường 2e tạo Cl2)",
    oxidizingAgent: "\\ce{KMnO4} (Chất oxi hóa mạnh trong môi trường acid, Mn^{+7} nhận 5e)",
    oxidationStates: [
      { element: "Mn", from: "+7", to: "+2", type: "khử" },
      { element: "Cl", from: "-1", to: "0 (trong Cl2)", type: "oxi hóa" },
    ],
    halfReactions: {
      oxidation: "\\ce{2Cl^{-1} -> Cl2^0 + 2e}",
      reduction: "\\ce{Mn^{+7} + 5e -> Mn^{+2}}",
      multiplierOx: 5,
      multiplierRed: 2,
      lcmElectrons: 10,
    },
    conservationNotes: [
      "BCNN giữa 2e và 5e là 10. Nhân hệ số 2 vào KMnO4 và hệ số 5 vào Cl2.",
      "Bảo toàn nguyên tố K: 2 KMnO4 tạo 2 KCl. Bảo toàn Mn: 2 KMnO4 tạo 2 MnCl2.",
      "Bảo toàn nguyên tố Cl: Tổng Cl vế phải = 2 (KCl) + 2*2 (MnCl2) + 5*2 (Cl2) = 16 HCl.",
      "Bảo toàn Hydrogen: 16 HCl sinh ra 8 H2O. Oxygen tự cân bằng: 2*4 = 8 O.",
    ],
    isBalanced: true,
    coefficients: [2, 16, 2, 2, 5, 8],
  },
  "cu + hno3 dac": {
    originalEquation: "\\ce{Cu + HNO3(đặc) -> Cu(NO3)2 + NO2 ^ + H2O}",
    balancedEquation: "\\ce{Cu + 4HNO3 -> Cu(NO3)2 + 2NO2 ^ + 2H2O}",
    netIonicEquation: "\\ce{Cu + 4H+ + 2NO3- -> Cu^{2+} + 2NO2 ^ + 2H2O}",
    reducingAgent: "\\ce{Cu} (Kim loại khử, Cu^0 nhường 2e)",
    oxidizingAgent: "\\ce{HNO3} đặc (N^{+5} nhận 1e tạo khí nâu đỏ NO2)",
    oxidationStates: [
      { element: "Cu", from: "0", to: "+2", type: "oxi hóa" },
      { element: "N", from: "+5", to: "+4 (trong NO2)", type: "khử" },
    ],
    halfReactions: {
      oxidation: "\\ce{Cu^0 -> Cu^{+2} + 2e}",
      reduction: "\\ce{N^{+5} + 1e -> N^{+4}} \\quad (\\ce{NO2})",
      multiplierOx: 1,
      multiplierRed: 2,
      lcmElectrons: 2,
    },
    conservationNotes: [
      "Với HNO3 đặc, sản phẩm khử chủ yếu là khí NO2 màu nâu đỏ (N từ +5 xuống +4), không phải NO.",
      "BCNN giữa 2e và 1e là 2. Nhân 1 vào Cu và nhân 2 vào NO2.",
      "Bảo toàn N: 1*2 (trong Cu(NO3)2) + 2 (trong NO2) = 4 HNO3. Bảo toàn H: 4 HNO3 -> 2 H2O.",
    ],
    isBalanced: true,
    coefficients: [1, 4, 1, 2, 2],
  },
  "cu + hno3": {
    originalEquation: "\\ce{Cu + HNO3(loãng) -> Cu(NO3)2 + NO ^ + H2O}",
    balancedEquation: "\\ce{3Cu + 8HNO3 -> 3Cu(NO3)2 + 2NO ^ + 4H2O}",
    netIonicEquation: "\\ce{3Cu + 8H+ + 2NO3- -> 3Cu^{2+} + 2NO ^ + 4H2O}",
    reducingAgent: "\\ce{Cu} (Kim loại khử, Cu^0 nhường 2e)",
    oxidizingAgent: "\\ce{HNO3} loãng (Chất oxi hóa, N^{+5} nhận 3e tạo khí NO)",
    oxidationStates: [
      { element: "Cu", from: "0", to: "+2", type: "oxi hóa" },
      { element: "N", from: "+5", to: "+2 (trong NO)", type: "khử" },
    ],
    halfReactions: {
      oxidation: "\\ce{Cu^0 -> Cu^{+2} + 2e}",
      reduction: "\\ce{N^{+5} + 3e -> N^{+2}} \\quad (\\ce{NO})",
      multiplierOx: 3,
      multiplierRed: 2,
      lcmElectrons: 6,
    },
    conservationNotes: [
      "Với HNO3 loãng, sản phẩm khử của N^{+5} thường là khí NO không màu (hóa nâu ngoài không khí).",
      "BCNN giữa 2e và 3e là 6. Nhân 3 vào Cu và nhân 2 vào NO.",
      "Bảo toàn Cu: 3 Cu tạo 3 Cu(NO3)2. Bảo toàn N: 3*2 + 2 = 8 HNO3 -> 4 H2O.",
    ],
    isBalanced: true,
    coefficients: [3, 8, 3, 2, 4],
  },
  "fe + h2so4 dac nong": {
    originalEquation: "\\ce{Fe + H2SO4(đặc, nóng) -> Fe2(SO4)3 + SO2 ^ + H2O}",
    balancedEquation: "\\ce{2Fe + 6H2SO4 -> Fe2(SO4)3 + 3SO2 ^ + 6H2O}",
    netIonicEquation: "\\ce{2Fe + 6H2SO4(đặc, nóng) -> Fe2(SO4)3 + 3SO2 ^ + 6H2O}",
    reducingAgent: "\\ce{Fe} (Fe^0 bị oxi hóa lên mức cao nhất Fe^{+3})",
    oxidizingAgent: "\\ce{H2SO4} đặc, nóng (S^{+6} nhận 2e tạo khí SO2 mùi hắc)",
    oxidationStates: [
      { element: "Fe", from: "0", to: "+3", type: "oxi hóa" },
      { element: "S", from: "+6", to: "+4 (trong SO2)", type: "khử" },
    ],
    halfReactions: {
      oxidation: "\\ce{Fe^0 -> Fe^{+3} + 3e}",
      reduction: "\\ce{S^{+6} + 2e -> S^{+4}} \\quad (\\ce{SO2})",
      multiplierOx: 2,
      multiplierRed: 3,
      lcmElectrons: 6,
    },
    conservationNotes: [
      "Lưu ý: Fe bị thụ động hóa trong H2SO4 đặc, nguội; chỉ phản ứng mạnh khi đun nóng để lên Fe^{+3}.",
      "BCNN giữa 3e và 2e là 6. Nhân 2 vào Fe (1 Fe2(SO4)3) và nhân 3 vào SO2.",
      "Bảo toàn S: 3 (trong Fe2(SO4)3) + 3 (trong SO2) = 6 H2SO4 -> 6 H2O.",
    ],
    isBalanced: true,
    coefficients: [2, 6, 1, 3, 6],
  },
  "al + hno3": {
    originalEquation: "\\ce{Al + HNO3(rất loãng) -> Al(NO3)3 + NH4NO3 + H2O}",
    balancedEquation: "\\ce{8Al + 30HNO3 -> 8Al(NO3)3 + 3NH4NO3 + 9H2O}",
    netIonicEquation: "\\ce{8Al + 30H+ + 3NO3- -> 8Al^{3+} + 3NH4^+ + 9H2O}",
    reducingAgent: "\\ce{Al} (Aluminium khử mạnh, Al^0 nhường 3e)",
    oxidizingAgent: "\\ce{HNO3} (N^{+5} bị khử sâu xuống N^{-3} trong NH4NO3)",
    oxidationStates: [
      { element: "Al", from: "0", to: "+3", type: "oxi hóa" },
      { element: "N", from: "+5", to: "-3 (trong NH4+)", type: "khử" },
    ],
    halfReactions: {
      oxidation: "\\ce{Al^0 -> Al^{+3} + 3e}",
      reduction: "\\ce{N^{+5} + 8e -> N^{-3}} \\quad (\\ce{NH4^+})",
      multiplierOx: 8,
      multiplierRed: 3,
      lcmElectrons: 24,
    },
    conservationNotes: [
      "BCNN giữa 3e và 8e là 24. Nhân 8 vào Al và nhân 3 vào NH4NO3.",
      "Bảo toàn Al: 8 Al tạo 8 Al(NO3)3.",
      "Bảo toàn N: 8*3 (Al(NO3)3) + 3*2 (NH4NO3) = 24 + 6 = 30 HNO3.",
      "Bảo toàn H: 30 H ở vế trái trừ 3*4 = 12 H (trong NH4+) còn 18 H -> 9 H2O.",
    ],
    isBalanced: true,
    coefficients: [8, 30, 8, 3, 9],
  },
  "feso4 + kmno4 + h2so4": {
    originalEquation: "\\ce{FeSO4 + KMnO4 + H2SO4 -> Fe2(SO4)3 + MnSO4 + K2SO4 + H2O}",
    balancedEquation: "\\ce{10FeSO4 + 2KMnO4 + 8H2SO4 -> 5Fe2(SO4)3 + 2MnSO4 + K2SO4 + 8H2O}",
    netIonicEquation: "\\ce{5Fe^{2+} + MnO4- + 8H+ -> 5Fe^{3+} + Mn^{2+} + 4H2O}",
    reducingAgent: "\\ce{FeSO4} (Fe^{+2} nhường 1e thành Fe^{+3})",
    oxidizingAgent: "\\ce{KMnO4} (Mn^{+7} nhận 5e thành Mn^{+2})",
    oxidationStates: [
      { element: "Fe", from: "+2", to: "+3", type: "oxi hóa" },
      { element: "Mn", from: "+7", to: "+2", type: "khử" },
    ],
    halfReactions: {
      oxidation: "\\ce{2Fe^{+2} -> 2Fe^{+3} + 2e}",
      reduction: "\\ce{Mn^{+7} + 5e -> Mn^{+2}}",
      multiplierOx: 5,
      multiplierRed: 2,
      lcmElectrons: 10,
    },
    conservationNotes: [
      "Nhân 5 vào Fe2(SO4)3 (10 FeSO4) và nhân 2 vào KMnO4 (2 MnSO4).",
      "Bảo toàn K: 2 KMnO4 tạo 1 K2SO4.",
      "Bảo toàn gốc SO4: Vế phải có 5*3 (Fe2(SO4)3) + 2 (MnSO4) + 1 (K2SO4) = 18 gốc SO4. Trừ 10 gốc ở FeSO4 còn 8 H2SO4.",
      "Bảo toàn H: 8 H2SO4 tạo 8 H2O.",
    ],
    isBalanced: true,
    coefficients: [10, 2, 8, 5, 2, 1, 8],
  },
};

// --- Reactants-only deterministic rule prediction ---

function hasConcentratedHint(lowerInput: string): boolean {
  return /đặc|(?:^|[^a-z])dac(?=$|[^a-z])|concentrated|\bconc\b/i.test(lowerInput);
}

function hasHotHint(lowerInput: string): boolean {
  return /nóng|(?:^|[^a-z])nong(?=$|[^a-z])|nhiệt|t°/i.test(lowerInput);
}

function predictKnownSkeletonFromReactants(rawInput: string): {
  skeleton: string;
  presetKey?: keyof typeof FAMOUS_REDOX_REACTIONS;
} | null {
  const normalized = normalizeUnicodeChem(rawInput);
  if (normalized.includes("->")) return null;

  const lower = rawInput.toLowerCase();
  const isConcentrated = hasConcentratedHint(lower);
  const isHot = hasHotHint(lower);
  const isCold = /nguội|(?:^|[^a-z])nguoi(?=$|[^a-z])/i.test(lower);
  const isVeryDilute = /rất\s*loãng|rat\s*loang/i.test(lower);

  const tokens = splitSideIntoSpecies(normalized)
    .map((t) => parseChemicalSpecies(t)?.formula)
    .filter(Boolean) as string[];

  if (tokens.length === 0) return null;
  const set = new Set(tokens);

  if (set.size === 2 && set.has("Cu") && set.has("HNO3")) {
    return isConcentrated
      ? { skeleton: "Cu + HNO3 -> Cu(NO3)2 + NO2 + H2O", presetKey: "cu + hno3 dac" }
      : { skeleton: "Cu + HNO3 -> Cu(NO3)2 + NO + H2O", presetKey: "cu + hno3" };
  }

  if (set.size === 2 && set.has("Fe") && set.has("H2SO4")) {
    if (isConcentrated && isCold) {
      return null;
    }
    if (isConcentrated && isHot) {
      return { skeleton: "Fe + H2SO4 -> Fe2(SO4)3 + SO2 + H2O", presetKey: "fe + h2so4 dac nong" };
    }
    if (isConcentrated) {
      return { skeleton: "Fe + H2SO4 -> Fe2(SO4)3 + SO2 + H2O", presetKey: "fe + h2so4 dac nong" };
    }
    return { skeleton: "Fe + H2SO4 -> FeSO4 + H2" };
  }

  if (set.size === 2 && set.has("Fe3O4") && set.has("HNO3")) {
    return isConcentrated
      ? { skeleton: "Fe3O4 + HNO3 -> Fe(NO3)3 + NO2 + H2O" }
      : { skeleton: "Fe3O4 + HNO3 -> Fe(NO3)3 + NO + H2O", presetKey: "fe3o4 + hno3" };
  }

  if (set.size === 2 && set.has("FeO") && set.has("HNO3")) {
    return isConcentrated
      ? { skeleton: "FeO + HNO3 -> Fe(NO3)3 + NO2 + H2O" }
      : { skeleton: "FeO + HNO3 -> Fe(NO3)3 + NO + H2O" };
  }

  if (set.size === 2 && set.has("Fe") && set.has("HNO3")) {
    return isConcentrated
      ? { skeleton: "Fe + HNO3 -> Fe(NO3)3 + NO2 + H2O" }
      : { skeleton: "Fe + HNO3 -> Fe(NO3)3 + NO + H2O" };
  }

  if (set.size === 2 && set.has("Ag") && set.has("HNO3")) {
    return isConcentrated
      ? { skeleton: "Ag + HNO3 -> AgNO3 + NO2 + H2O" }
      : { skeleton: "Ag + HNO3 -> AgNO3 + NO + H2O" };
  }

  if (set.size === 2 && set.has("Zn") && set.has("HNO3")) {
    return isConcentrated
      ? { skeleton: "Zn + HNO3 -> Zn(NO3)2 + NO2 + H2O" }
      : isVeryDilute
      ? { skeleton: "Zn + HNO3 -> Zn(NO3)2 + NH4NO3 + H2O" }
      : { skeleton: "Zn + HNO3 -> Zn(NO3)2 + NO + H2O" };
  }

  if (set.size === 2 && set.has("Al") && set.has("HNO3")) {
    if (isConcentrated) return { skeleton: "Al + HNO3 -> Al(NO3)3 + NO2 + H2O" };
    if (isVeryDilute) return { skeleton: "Al + HNO3 -> Al(NO3)3 + NH4NO3 + H2O", presetKey: "al + hno3" };
    return { skeleton: "Al + HNO3 -> Al(NO3)3 + NO + H2O" };
  }

  if (set.size === 2 && set.has("Cu") && set.has("H2SO4") && isConcentrated) {
    return { skeleton: "Cu + H2SO4 -> CuSO4 + SO2 + H2O" };
  }

  if (set.size === 2 && set.has("KMnO4") && set.has("HCl")) {
    return { skeleton: "KMnO4 + HCl -> KCl + MnCl2 + Cl2 + H2O", presetKey: "kmno4 + hcl" };
  }

  if (set.size === 3 && set.has("FeSO4") && set.has("KMnO4") && set.has("H2SO4")) {
    return {
      skeleton: "FeSO4 + KMnO4 + H2SO4 -> Fe2(SO4)3 + MnSO4 + K2SO4 + H2O",
      presetKey: "feso4 + kmno4 + h2so4",
    };
  }

  if (set.size === 2 && set.has("C") && set.has("HNO3")) {
    return { skeleton: "C + HNO3 -> CO2 + NO2 + H2O" };
  }

  if (set.size === 2 && set.has("S") && set.has("HNO3")) {
    return { skeleton: "S + HNO3 -> H2SO4 + NO2 + H2O" };
  }

  if (set.size === 2 && set.has("P") && set.has("HNO3")) {
    return { skeleton: "P + HNO3 -> H3PO4 + NO2 + H2O" };
  }

  if (set.size === 2 && set.has("FeS2") && set.has("O2")) {
    return { skeleton: "FeS2 + O2 -> Fe2O3 + SO2" };
  }

  return null;
}

function matchFamousPresetIfExactEquation(bal: AlgebraicBalanceResult, rawInput: string): RedoxStepSolution | null {
  const rSet = new Set(bal.reactants.map((s) => s.formula));
  const pSet = new Set(bal.products.map((s) => s.formula));
  const lower = rawInput.toLowerCase();

  if (rSet.size === 2 && rSet.has("Fe3O4") && rSet.has("HNO3") && pSet.has("NO") && !pSet.has("NO2")) {
    return FAMOUS_REDOX_REACTIONS["fe3o4 + hno3"];
  }
  if (rSet.size === 2 && rSet.has("KMnO4") && rSet.has("HCl") && pSet.has("Cl2")) {
    return FAMOUS_REDOX_REACTIONS["kmno4 + hcl"];
  }
  if (rSet.size === 2 && rSet.has("Cu") && rSet.has("HNO3")) {
    if (pSet.has("NO2")) return FAMOUS_REDOX_REACTIONS["cu + hno3 dac"];
    if (pSet.has("NO") && !hasConcentratedHint(lower)) return FAMOUS_REDOX_REACTIONS["cu + hno3"];
  }
  if (rSet.size === 2 && rSet.has("Fe") && rSet.has("H2SO4") && pSet.has("Fe2(SO4)3") && pSet.has("SO2")) {
    return FAMOUS_REDOX_REACTIONS["fe + h2so4 dac nong"];
  }
  if (rSet.size === 2 && rSet.has("Al") && rSet.has("HNO3") && pSet.has("NH4NO3")) {
    return FAMOUS_REDOX_REACTIONS["al + hno3"];
  }
  if (
    rSet.size === 3 &&
    rSet.has("FeSO4") &&
    rSet.has("KMnO4") &&
    rSet.has("H2SO4") &&
    pSet.has("Fe2(SO4)3")
  ) {
    return FAMOUS_REDOX_REACTIONS["feso4 + kmno4 + h2so4"];
  }
  return null;
}

export function balanceRedoxReaction(rawInput: string): RedoxStepSolution {
  const trimmed = rawInput.trim();
  const normalized = normalizeUnicodeChem(trimmed);

  // Case 1: Full equation with "->" (or "→", "=")
  if (normalized.includes("->")) {
    const sides = normalized.split("->");
    const rightHasUnknown = sides.length !== 2 || !sides[1].trim() || sides[1].includes("?");
    if (rightHasUnknown) {
      return {
        originalEquation: `\\ce{${trimmed}}`,
        balancedEquation: trimmed,
        netIonicEquation: "",
        reducingAgent: "Chưa xác định (thiếu sản phẩm vế phải)",
        oxidizingAgent: "Chưa xác định (thiếu sản phẩm vế phải)",
        oxidationStates: [],
        halfReactions: {
          oxidation: "\\text{Chưa đủ dữ kiện vế phải}",
          reduction: "\\text{Cần dự đoán sản phẩm trước khi cân bằng}",
          multiplierOx: 1,
          multiplierRed: 1,
          lcmElectrons: 1,
        },
        conservationNotes: [
          "Phương trình chưa có sản phẩm hoàn chỉnh ở vế phải.",
        ],
        isBalanced: false,
        needsProductInference: true,
        warning: "Vế phải phương trình còn thiếu hoặc chứa dấu '?'. Cần dự đoán sản phẩm trước khi cân bằng toán học.",
      };
    }

    const bal = balanceChemicalEquation(trimmed);
    if (bal.ok) {
      const exactPreset = matchFamousPresetIfExactEquation(bal, trimmed);
      if (exactPreset) {
        // Double check the preset itself passes atom conservation
        const verified = verifyBalancedEquation(exactPreset.balancedEquation);
        if (verified.isBalanced) {
          return { ...exactPreset, isBalanced: true };
        }
      }
      return buildDynamicStepSolution(trimmed, bal);
    }

    return {
      originalEquation: `\\ce{${trimmed}}`,
      balancedEquation: trimmed,
      netIonicEquation: "",
      reducingAgent: "Không thể xác định do phương trình chưa hợp lệ",
      oxidizingAgent: "Không thể xác định do phương trình chưa hợp lệ",
      oxidationStates: [],
      halfReactions: {
        oxidation: "\\text{Không tìm thấy nghiệm cân bằng nguyên dương}",
        reduction: "\\text{Kiểm tra lại các chất ở hai vế}",
        multiplierOx: 1,
        multiplierRed: 1,
        lcmElectrons: 1,
      },
      conservationNotes: [
        bal.reason || "Phương trình không thể cân bằng theo định luật bảo toàn nguyên tố và điện tích.",
      ],
      isBalanced: false,
      warning: bal.reason || "Không thể cân bằng phương trình đã nhập — số nguyên tử hoặc điện tích hai vế không khớp.",
    };
  }

  // Case 2: Reactants-only input -> try deterministic HNO3/H2SO4/classic rules first, then balance algebraically
  const predicted = predictKnownSkeletonFromReactants(trimmed);
  if (predicted) {
    const bal = balanceChemicalEquation(predicted.skeleton);
    if (bal.ok) {
      if (predicted.presetKey && FAMOUS_REDOX_REACTIONS[predicted.presetKey]) {
        return { ...FAMOUS_REDOX_REACTIONS[predicted.presetKey], isBalanced: true };
      }
      return buildDynamicStepSolution(predicted.skeleton, bal, [
        `Đã tự động dự đoán sản phẩm theo điều kiện phản ứng: ${predicted.skeleton}.`,
      ]);
    }
  }

  // Case 3: Unknown reactants-only equation -> mark needsProductInference for AI Tutor route to call Gemini
  return {
    originalEquation: `\\ce{${trimmed}}`,
    balancedEquation: trimmed,
    netIonicEquation: "",
    reducingAgent: "Đang chờ dự đoán sản phẩm phản ứng",
    oxidizingAgent: "Đang chờ dự đoán sản phẩm phản ứng",
    oxidationStates: [],
    halfReactions: {
      oxidation: "\\text{Chưa có sản phẩm ở vế phải (->)}",
      reduction: "\\text{Hãy nhập đầy đủ vế phải hoặc dùng AI dự đoán sản phẩm}",
      multiplierOx: 1,
      multiplierRed: 1,
      lcmElectrons: 1,
    },
    conservationNotes: [
      "Bạn mới nhập chất tham gia (chưa có mũi tên -> và sản phẩm).",
      "Hệ thống chỉ xác nhận cân bằng hoàn chỉnh khi cả hai vế đều thỏa mãn bảo toàn nguyên tố và điện tích.",
    ],
    isBalanced: false,
    needsProductInference: true,
    warning: "Chưa đủ sản phẩm để cân bằng toán học. Vui lòng nhập đầy đủ vế phải (VD: A + B -> C + D) hoặc bật AI dự đoán sản phẩm.",
  };
}
