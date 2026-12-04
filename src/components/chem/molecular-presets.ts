import moleculesDataJson from "@/data/molecules-thpt-2025.json";

export type DisplayMode = "ball-stick" | "space-fill" | "wireframe";

export type AtomElement =
  | "H"
  | "C"
  | "O"
  | "N"
  | "Cl"
  | "S"
  | "Cu"
  | "P"
  | "Br"
  | "Na"
  | "K"
  | "Ca"
  | "Ag";

export type BuilderElement = "C" | "H" | "O" | "N" | "Cl" | "S";

export type MoleculeCategory =
  | "vsepr"
  | "organic"
  | "biochem"
  | "complex"
  | "hydrocarbon"
  | "alcohol-phenol"
  | "carbonyl-acid"
  | "ester-lipid"
  | "carbohydrate"
  | "amine-amino-peptide"
  | "polymer";

export interface AtomData {
  element: AtomElement;
  name: string;
  x: number;
  y: number;
  z: number;
  electronegativity: number;
  charge: string;
  atomicNumber: number;
  valence: number;
}

export interface BondData {
  atomA: number;
  atomB: number;
  order: 1 | 2 | 3 | 1.5;
}

export interface MoleculeDefinition {
  id: string;
  name: string;
  formula: string;
  iupacName: string;
  grade: 10 | 11 | 12;
  category: MoleculeCategory;
  geometry: string;
  bondAngle: string;
  polarity: string;
  description: string;
  applications: string;
  atoms: AtomData[];
  bonds: BondData[];
}

export const CATEGORY_LABELS: Record<string, string> = {
  all: "Tất cả chuyên đề",
  vsepr: "Hình học VSEPR & Vô cơ",
  hydrocarbon: "Hydrocarbon",
  "alcohol-phenol": "Alcohol - Phenol - Halogen",
  "carbonyl-acid": "Aldehyde - Ketone - Carboxylic Acid",
  "ester-lipid": "Ester - Lipid",
  carbohydrate: "Carbohydrate",
  "amine-amino-peptide": "Amine - Amino Acid - Peptide",
  polymer: "Polymer & Vật liệu",
  organic: "Hữu cơ cơ bản",
  biochem: "Hóa sinh",
  complex: "Phức chất",
};

export const CATEGORY_FILTER_OPTIONS: { value: string; label: string }[] = [
  { value: "all", label: "Tất cả chuyên đề" },
  { value: "vsepr", label: "Hình học VSEPR & Vô cơ" },
  { value: "hydrocarbon", label: "Hydrocarbon" },
  { value: "alcohol-phenol", label: "Alcohol - Phenol - Halogen" },
  { value: "carbonyl-acid", label: "Aldehyde - Ketone - Carboxylic Acid" },
  { value: "ester-lipid", label: "Ester - Lipid" },
  { value: "carbohydrate", label: "Carbohydrate" },
  { value: "amine-amino-peptide", label: "Amine - Amino Acid - Peptide" },
  { value: "polymer", label: "Polymer & Vật liệu" },
];

export const ELEMENT_COLORS: Record<string, number> = {
  H: 0xffffff, // Trắng (CPK standard)
  C: 0x334155, // Đen / Xám than chì
  O: 0xef4444, // Đỏ
  N: 0x3b82f6, // Xanh dương
  Cl: 0x22c55e, // Xanh lá cây
  S: 0xeab308, // Vàng
  Cu: 0x06b6d4, // Đồng / Xanh cyan
  P: 0xf97316, // Cam
  Br: 0xd97706, // Nâu cam
  Na: 0xa855f7, // Tím kim loại kiềm
  K: 0x8b5cf6, // Tím đậm kim loại kiềm
  Ca: 0x10b981, // Xanh lục kim loại kiềm thổ
  Ag: 0xcbd5e1, // Bạc ánh kim
};

export const ELEMENT_RADII: Record<string, { ball: number; space: number }> = {
  H: { ball: 0.32, space: 0.75 },
  C: { ball: 0.52, space: 1.15 },
  O: { ball: 0.48, space: 1.05 },
  N: { ball: 0.5, space: 1.1 },
  Cl: { ball: 0.58, space: 1.25 },
  S: { ball: 0.56, space: 1.2 },
  Cu: { ball: 0.62, space: 1.35 },
  P: { ball: 0.54, space: 1.18 },
  Br: { ball: 0.6, space: 1.3 },
  Na: { ball: 0.6, space: 1.3 },
  K: { ball: 0.64, space: 1.38 },
  Ca: { ball: 0.62, space: 1.35 },
  Ag: { ball: 0.64, space: 1.4 },
};

export const ELEMENT_PROPERTIES: Record<
  string,
  { name: string; atomicNumber: number; valence: number; electronegativity: number; mass: number }
> = {
  H: { name: "Hydrogen", atomicNumber: 1, valence: 1, electronegativity: 2.2, mass: 1 },
  C: { name: "Carbon", atomicNumber: 6, valence: 4, electronegativity: 2.55, mass: 12 },
  O: { name: "Oxygen", atomicNumber: 8, valence: 2, electronegativity: 3.44, mass: 16 },
  N: { name: "Nitrogen", atomicNumber: 7, valence: 3, electronegativity: 3.04, mass: 14 },
  Cl: { name: "Chlorine", atomicNumber: 17, valence: 1, electronegativity: 3.16, mass: 35.5 },
  S: { name: "Sulfur", atomicNumber: 16, valence: 2, electronegativity: 2.58, mass: 32 },
  Br: { name: "Bromine", atomicNumber: 35, valence: 1, electronegativity: 2.96, mass: 80 },
  Cu: { name: "Copper", atomicNumber: 29, valence: 2, electronegativity: 1.9, mass: 64 },
  P: { name: "Phosphorus", atomicNumber: 15, valence: 3, electronegativity: 2.19, mass: 31 },
  Na: { name: "Sodium", atomicNumber: 11, valence: 1, electronegativity: 0.93, mass: 23 },
  K: { name: "Potassium", atomicNumber: 19, valence: 1, electronegativity: 0.82, mass: 39 },
  Ca: { name: "Calcium", atomicNumber: 20, valence: 2, electronegativity: 1.0, mass: 40 },
  Ag: { name: "Silver", atomicNumber: 47, valence: 1, electronegativity: 1.93, mass: 108 },
};

export const FALLBACK_MOLECULES: MoleculeDefinition[] = [
  {
    id: "h2o",
    name: "Nước",
    formula: "H2O",
    iupacName: "Oxidane (Dihydrogen monoxide)",
    grade: 10,
    category: "vsepr",
    geometry: "Gấp khúc (Bent - AX2E2)",
    bondAngle: "104.5° (Do 2 cặp e tự do của O đẩy mạnh)",
    polarity: "Phân cực mạnh (μ = 1.85 D)",
    description:
      "Phân tử nước có dạng gấp khúc góc 104.5° do nguyên tử Oxygen ở trạng thái lai hóa sp3 có 2 cặp electron không liên kết đẩy hẹp góc tứ diện (109.5° -> 104.5°).",
    applications:
      "Dung môi phân cực phổ biến nhất, tạo liên kết hydrogen quyết định nhiệt độ sôi cao bất thường.",
    atoms: [
      { element: "O", name: "Oxygen", x: 0, y: 0, z: 0, electronegativity: 3.44, charge: "δ-", atomicNumber: 8, valence: 2 },
      { element: "H", name: "Hydrogen 1", x: 0.76, y: 0.59, z: 0, electronegativity: 2.2, charge: "δ+", atomicNumber: 1, valence: 1 },
      { element: "H", name: "Hydrogen 2", x: -0.76, y: 0.59, z: 0, electronegativity: 2.2, charge: "δ+", atomicNumber: 1, valence: 1 },
    ],
    bonds: [
      { atomA: 0, atomB: 1, order: 1 },
      { atomA: 0, atomB: 2, order: 1 },
    ],
  },
];

// Decoupled THPT 2025 Molecule Library with safe fallback for backward compatibility
export const MOLECULES_LIBRARY: MoleculeDefinition[] =
  Array.isArray(moleculesDataJson) && moleculesDataJson.length > 0
    ? (moleculesDataJson as unknown as MoleculeDefinition[])
    : FALLBACK_MOLECULES;

export const INITIAL_BUILDER_ATOMS: AtomData[] = [
  { element: "C", name: "C1", x: -0.7, y: 0, z: 0, electronegativity: 2.55, charge: "0", atomicNumber: 6, valence: 4 },
  { element: "C", name: "C2", x: 0.7, y: 0, z: 0, electronegativity: 2.55, charge: "0", atomicNumber: 6, valence: 4 },
];

export const INITIAL_BUILDER_BONDS: BondData[] = [{ atomA: 0, atomB: 1, order: 1 }];

export function formatMoleculeFormulaTex(rawFormula: string): string {
  if (!rawFormula || rawFormula === "Trống") return rawFormula;
  const noteMatch = rawFormula.match(
    /^(.+?)\s+(\([^)]*[àáảãạăằắẳẵặâầấẩẫậèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵđ][^)]*\))$/i
  );
  const normalizeCore = (s: string) => s.replace(/≡/g, "#").replace(/\)n\b/g, ")_n");
  if (noteMatch) {
    return `$\\ce{${normalizeCore(noteMatch[1])}}$ ${noteMatch[2]}`;
  }
  return `$\\ce{${normalizeCore(rawFormula)}}$`;
}

export function normalizeViText(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d");
}

export function computeIdealCameraZ(atoms: AtomData[]): number {
  if (!atoms || atoms.length === 0) return 7;
  let maxRadius = 0;
  for (let i = 0; i < atoms.length; i++) {
    const a = atoms[i];
    const dist = Math.sqrt(a.x * a.x + a.y * a.y + a.z * a.z);
    if (dist > maxRadius) maxRadius = dist;
  }
  return Number(Math.max(5.5, Math.min(18, maxRadius * 2.6 + 3.5)).toFixed(2));
}

export function buildCustomMoleculeDefinition(
  builderAtoms: AtomData[],
  builderBonds: BondData[]
): MoleculeDefinition {
  const counts: Record<string, number> = {};
  let molarMass = 0;
  builderAtoms.forEach((a) => {
    counts[a.element] = (counts[a.element] || 0) + 1;
    molarMass += ELEMENT_PROPERTIES[a.element]?.mass || 1;
  });

  let formulaStr = "";
  if (counts["C"]) formulaStr += `C${counts["C"] > 1 ? counts["C"] : ""}`;
  if (counts["H"]) formulaStr += `H${counts["H"] > 1 ? counts["H"] : ""}`;
  Object.keys(counts)
    .sort()
    .forEach((el) => {
      if (el !== "C" && el !== "H") {
        formulaStr += `${el}${counts[el] > 1 ? counts[el] : ""}`;
      }
    });
  if (!formulaStr) formulaStr = "Trống";

  return {
    id: "custom-builder",
    name: `Phân tử Tự Tạo (${formulaStr})`,
    formula: formulaStr,
    iupacName: `Khối lượng mol M ≈ ${molarMass} g/mol`,
    grade: 12,
    category: "organic",
    geometry: "Hình học không gian do học sinh thiết kế tự do",
    bondAngle: "Tự do trong không gian 3D",
    polarity: "Tùy thuộc sự phân bố điện tích các nguyên tử",
    description: `Cấu trúc gồm ${builderAtoms.length} nguyên tử và ${builderBonds.length} liên kết hóa học do học sinh tự lắp ghép.`,
    applications: "Rèn luyện quy tắc bát tử Octet, tư duy hóa trị và hình học không gian phân tử.",
    atoms: builderAtoms,
    bonds: builderBonds,
  };
}

export function createNextBuilderAtom(
  el: BuilderElement,
  builderAtoms: AtomData[],
  selectedAtomIndex: number | null
): AtomData {
  const props = ELEMENT_PROPERTIES[el];
  const newIdx = builderAtoms.length;
  let posX = 0;
  let posY = 0;
  let posZ = 0;

  if (selectedAtomIndex !== null && builderAtoms[selectedAtomIndex]) {
    const parent = builderAtoms[selectedAtomIndex];
    const angle = Math.random() * Math.PI * 2;
    const dist = 1.35;
    posX = Number((parent.x + Math.cos(angle) * dist).toFixed(2));
    posY = Number((parent.y + Math.sin(angle) * dist).toFixed(2));
    posZ = Number((parent.z + (Math.random() - 0.5) * 0.8).toFixed(2));
  } else if (builderAtoms.length > 0) {
    const last = builderAtoms[builderAtoms.length - 1];
    posX = Number((last.x + 1.35).toFixed(2));
    posY = Number((last.y + (Math.random() - 0.5) * 0.5).toFixed(2));
    posZ = Number((last.z + (Math.random() - 0.5) * 0.5).toFixed(2));
  }

  return {
    element: el,
    name: `${el}${newIdx + 1}`,
    x: posX,
    y: posY,
    z: posZ,
    electronegativity: props.electronegativity,
    charge: "0",
    atomicNumber: props.atomicNumber,
    valence: props.valence,
  };
}

export function computeAutoHydrogens(
  builderAtoms: AtomData[],
  builderBonds: BondData[]
): { atoms: AtomData[]; bonds: BondData[] } {
  const newAtoms = [...builderAtoms];
  const newBonds = [...builderBonds];

  builderAtoms.forEach((atom, idx) => {
    if (atom.element === "H") return;
    const standardValence = ELEMENT_PROPERTIES[atom.element]?.valence || 1;

    let currentBondsCount = 0;
    builderBonds.forEach((b) => {
      if (b.atomA === idx || b.atomB === idx) {
        currentBondsCount += b.order;
      }
    });

    const missing = standardValence - currentBondsCount;
    if (missing > 0) {
      for (let m = 0; m < missing; m++) {
        const hIdx = newAtoms.length;
        const phi = (m / missing) * Math.PI * 2;
        newAtoms.push({
          element: "H",
          name: `H (của ${atom.name})`,
          x: Number((atom.x + Math.cos(phi) * 1.05).toFixed(2)),
          y: Number((atom.y + Math.sin(phi) * 1.05).toFixed(2)),
          z: Number((atom.z + (m % 2 === 0 ? 0.6 : -0.6)).toFixed(2)),
          electronegativity: 2.2,
          charge: "0",
          atomicNumber: 1,
          valence: 1,
        });
        newBonds.push({ atomA: idx, atomB: hIdx, order: 1 });
      }
    }
  });

  return { atoms: newAtoms, bonds: newBonds };
}
