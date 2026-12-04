import { ParsedSpecies } from "./types";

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

function subFrac(a: Fraction, b: Fraction): Fraction {
  return frac(a.num * b.den - b.num * a.den, a.den * b.den);
}

function mulFrac(a: Fraction, b: Fraction): Fraction {
  return frac(a.num * b.num, a.den * b.den);
}

function divFrac(a: Fraction, b: Fraction): Fraction {
  return frac(a.num * b.den, a.den * b.num);
}

function buildConservationMatrix(
  reactants: ParsedSpecies[],
  products: ParsedSpecies[]
): Fraction[][] {
  const elementsSet = new Set<string>();
  let hasCharge = false;
  for (const sp of [...reactants, ...products]) {
    for (const el of Object.keys(sp.atoms)) elementsSet.add(el);
    if (sp.charge !== 0) hasCharge = true;
  }

  const rows: Fraction[][] = [];
  for (const el of elementsSet) {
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

  return rows;
}

function gaussJordanRref(rows: Fraction[][], numCols: number): number[] {
  const numRows = rows.length;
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

  return pivotCols;
}

function scaleNullspaceToPositiveInts(vec: Fraction[]): number[] | null {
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

export function solveStoichiometryNullspace(
  reactants: ParsedSpecies[],
  products: ParsedSpecies[]
): number[] | null {
  const numSpecies = reactants.length + products.length;
  if (reactants.length === 0 || products.length === 0) return null;

  const rows = buildConservationMatrix(reactants, products);
  const pivotCols = gaussJordanRref(rows, numSpecies);

  const pivotSet = new Set(pivotCols);
  const freeCols: number[] = [];
  for (let c = 0; c < numSpecies; c++) {
    if (!pivotSet.has(c)) freeCols.push(c);
  }

  // Unique reaction stoichiometry requires nullity === 1
  if (freeCols.length !== 1) return null;

  const freeCol = freeCols[0];
  const vec: Fraction[] = Array.from({ length: numSpecies }, () => frac(0n));
  vec[freeCol] = frac(1n);

  for (let i = 0; i < pivotCols.length; i++) {
    vec[pivotCols[i]] = frac(-rows[i][freeCol].num, rows[i][freeCol].den);
  }

  return scaleNullspaceToPositiveInts(vec);
}

export function verifyConservation(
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
