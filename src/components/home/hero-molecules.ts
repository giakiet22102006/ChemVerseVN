export interface FormulaToken {
  text: string;
  sub?: boolean;
  sup?: boolean;
}

export interface HeroAtom {
  element: string;
  x: number;
  y: number;
  z: number;
  colorHex: string;
  radius: number;
}

export type HeroBondOrder = 1 | 1.5 | 2 | "ionic" | "coord";

export interface HeroBond {
  a: number;
  b: number;
  order: HeroBondOrder;
}

export interface HeroLonePair {
  origin: [number, number, number];
  direction: [number, number, number];
  colorHex: string;
}

export interface HeroShowcaseItem {
  id: string;
  z: number;
  symbol: string;
  name: string;
  mass: string;
  bgClass: string;
  lipShadowClass: string;
  accentHex: string;
  moleculeName: string;
  moleculeShort: string;
  formulaTokens: readonly FormulaToken[];
  gradeLabel: string;
  geometryHint: string;
  /** Góc xoay mặc định [pitchX, yawY] (radian) để dáng phân tử đẹp ngay từ khung đầu. */
  initialRotation: [number, number];
  atoms: readonly HeroAtom[];
  bonds: readonly HeroBond[];
  lonePairs?: readonly HeroLonePair[];
}

/* ---------- Bộ dựng hình học chuẩn hóa cho 5 phân tử ---------- */

function buildBenzene(): { atoms: HeroAtom[]; bonds: HeroBond[] } {
  const atoms: HeroAtom[] = [];
  const bonds: HeroBond[] = [];
  const rC = 1.24;
  const rH = 2.08;

  for (let i = 0; i < 6; i++) {
    const angle = (i * Math.PI) / 3;
    atoms.push({
      element: "C",
      x: +(rC * Math.cos(angle)).toFixed(4),
      y: +(rC * Math.sin(angle)).toFixed(4),
      z: 0,
      colorHex: "#334155",
      radius: 0.34,
    });
  }
  for (let i = 0; i < 6; i++) {
    const angle = (i * Math.PI) / 3;
    atoms.push({
      element: "H",
      x: +(rH * Math.cos(angle)).toFixed(4),
      y: +(rH * Math.sin(angle)).toFixed(4),
      z: 0,
      colorHex: "#F8FAFC",
      radius: 0.21,
    });
  }
  for (let i = 0; i < 6; i++) {
    bonds.push({ a: i, b: (i + 1) % 6, order: 1.5 });
    bonds.push({ a: i, b: i + 6, order: 1 });
  }
  return { atoms, bonds };
}

function buildNaClLattice(): { atoms: HeroAtom[]; bonds: HeroBond[] } {
  const atoms: HeroAtom[] = [];
  const bonds: HeroBond[] = [];
  const half = 0.85;
  const coords = [-half, half];

  for (let ix = 0; ix < 2; ix++) {
    for (let iy = 0; iy < 2; iy++) {
      for (let iz = 0; iz < 2; iz++) {
        const isNa = (ix + iy + iz) % 2 === 0;
        atoms.push({
          element: isNa ? "Na" : "Cl",
          x: coords[ix],
          y: coords[iy],
          z: coords[iz],
          colorHex: isNa ? "#F97316" : "#16A34A",
          radius: isNa ? 0.34 : 0.42,
        });
      }
    }
  }

  // 12 cạnh nối giữa hai đỉnh kề nhau (luôn là cặp Na+ — Cl-)
  for (let i = 0; i < atoms.length; i++) {
    for (let j = i + 1; j < atoms.length; j++) {
      const dx = Math.abs(atoms[i].x - atoms[j].x);
      const dy = Math.abs(atoms[i].y - atoms[j].y);
      const dz = Math.abs(atoms[i].z - atoms[j].z);
      const diffAxes = (dx > 0.1 ? 1 : 0) + (dy > 0.1 ? 1 : 0) + (dz > 0.1 ? 1 : 0);
      if (diffAxes === 1) {
        bonds.push({ a: i, b: j, order: "ionic" });
      }
    }
  }
  return { atoms, bonds };
}

function buildCuComplex(): { atoms: HeroAtom[]; bonds: HeroBond[] } {
  const atoms: HeroAtom[] = [
    { element: "Cu", x: 0, y: 0, z: 0, colorHex: "#0D9488", radius: 0.43 },
  ];
  const bonds: HeroBond[] = [];
  const distN = 1.65;
  const nhLen = 0.58;
  // Góc mở của 3 H quanh trục Cu->N để giữ dạng chóp tứ diện của NH3
  const cosTilt = 0.38;
  const sinTilt = Math.sqrt(1 - cosTilt * cosTilt);

  const dirs: Array<[number, number, number]> = [
    [1, 0, 0],
    [-1, 0, 0],
    [0, 0, 1],
    [0, 0, -1],
  ];

  dirs.forEach(([dx, dy, dz], dirIdx) => {
    const nIdx = atoms.length;
    const nx = dx * distN;
    const ny = dy * distN;
    const nz = dz * distN;
    atoms.push({
      element: "N",
      x: +nx.toFixed(4),
      y: +ny.toFixed(4),
      z: +nz.toFixed(4),
      colorHex: "#2563EB",
      radius: 0.3,
    });
    bonds.push({ a: 0, b: nIdx, order: "coord" });

    // Hai vector trực giao u, v vuông góc với trục phối trí
    const ux = 0;
    const uy = 1;
    const uz = 0;
    const vx = -dz;
    const vy = 0;
    const vz = dx;

    for (let k = 0; k < 3; k++) {
      const phi = (k * 2 * Math.PI) / 3 + (dirIdx % 2 === 0 ? 0 : Math.PI / 3);
      const c = Math.cos(phi);
      const s = Math.sin(phi);
      const hx = nx + nhLen * (dx * cosTilt + (ux * c + vx * s) * sinTilt);
      const hy = ny + nhLen * (dy * cosTilt + (uy * c + vy * s) * sinTilt);
      const hz = nz + nhLen * (dz * cosTilt + (uz * c + vz * s) * sinTilt);
      const hIdx = atoms.length;
      atoms.push({
        element: "H",
        x: +hx.toFixed(4),
        y: +hy.toFixed(4),
        z: +hz.toFixed(4),
        colorHex: "#F8FAFC",
        radius: 0.17,
      });
      bonds.push({ a: nIdx, b: hIdx, order: 1 });
    }
  });

  return { atoms, bonds };
}

function buildWater(): {
  atoms: HeroAtom[];
  bonds: HeroBond[];
  lonePairs: HeroLonePair[];
} {
  const halfAngle = (104.5 * Math.PI) / 360;
  const bondLen = 1.38;
  const oY = 0.24;
  const hx = bondLen * Math.sin(halfAngle);
  const hy = oY - bondLen * Math.cos(halfAngle);

  const atoms: HeroAtom[] = [
    { element: "O", x: 0, y: oY, z: 0, colorHex: "#E11D48", radius: 0.46 },
    { element: "H", x: +(-hx).toFixed(4), y: +hy.toFixed(4), z: 0, colorHex: "#F8FAFC", radius: 0.29 },
    { element: "H", x: +hx.toFixed(4), y: +hy.toFixed(4), z: 0, colorHex: "#F8FAFC", radius: 0.29 },
  ];

  const bonds: HeroBond[] = [
    { a: 0, b: 1, order: 1 },
    { a: 0, b: 2, order: 1 },
  ];

  // Hai cặp electron tự do hướng đối diện trong mặt phẳng YZ (tứ diện ~109.5°)
  const lpHalf = (109.5 * Math.PI) / 360;
  const ly = +Math.cos(lpHalf).toFixed(4);
  const lz = +Math.sin(lpHalf).toFixed(4);

  const lonePairs: HeroLonePair[] = [
    { origin: [0, oY, 0], direction: [0, ly, lz], colorHex: "#38BDF8" },
    { origin: [0, oY, 0], direction: [0, ly, -lz], colorHex: "#38BDF8" },
  ];

  return { atoms, bonds, lonePairs };
}

function buildFeOctahedral(): { atoms: HeroAtom[]; bonds: HeroBond[] } {
  const atoms: HeroAtom[] = [
    { element: "Fe", x: 0, y: 0, z: 0, colorHex: "#D97706", radius: 0.4 },
  ];
  const bonds: HeroBond[] = [];
  const distO = 1.44;
  const ohLen = 0.56;
  const halfAngle = (104.5 * Math.PI) / 360;
  const cosH = Math.cos(halfAngle);
  const sinH = Math.sin(halfAngle);

  const ligands: Array<{
    axis: [number, number, number];
    spread: [number, number, number];
  }> = [
    { axis: [1, 0, 0], spread: [0, 1, 0] },
    { axis: [-1, 0, 0], spread: [0, 0, 1] },
    { axis: [0, 1, 0], spread: [1, 0, 0] },
    { axis: [0, -1, 0], spread: [0, 0, 1] },
    { axis: [0, 0, 1], spread: [0, 1, 0] },
    { axis: [0, 0, -1], spread: [1, 0, 0] },
  ];

  for (const { axis, spread } of ligands) {
    const oIdx = atoms.length;
    const ox = axis[0] * distO;
    const oy = axis[1] * distO;
    const oz = axis[2] * distO;
    atoms.push({
      element: "O",
      x: +ox.toFixed(4),
      y: +oy.toFixed(4),
      z: +oz.toFixed(4),
      colorHex: "#E11D48",
      radius: 0.27,
    });
    bonds.push({ a: 0, b: oIdx, order: "coord" });

    for (const sign of [-1, 1]) {
      const hIdx = atoms.length;
      atoms.push({
        element: "H",
        x: +(ox + ohLen * (axis[0] * cosH + sign * spread[0] * sinH)).toFixed(4),
        y: +(oy + ohLen * (axis[1] * cosH + sign * spread[1] * sinH)).toFixed(4),
        z: +(oz + ohLen * (axis[2] * cosH + sign * spread[2] * sinH)).toFixed(4),
        colorHex: "#F8FAFC",
        radius: 0.16,
      });
      bonds.push({ a: oIdx, b: hIdx, order: 1 });
    }
  }

  return { atoms, bonds };
}

const benzene = buildBenzene();
const nacl = buildNaClLattice();
const cuComplex = buildCuComplex();
const water = buildWater();
const feComplex = buildFeOctahedral();

/** 5 nguyên tố kinh điển trong Hóa THPT đồng bộ giữa ô [6 C] trên tiêu đề Hero và sân khấu phân tử 3D. */
export const HERO_SHOWCASE_ITEMS: readonly HeroShowcaseItem[] = [
  {
    id: "benzene",
    z: 6,
    symbol: "C",
    name: "Carbon",
    mass: "12.01",
    bgClass: "bg-accent",
    lipShadowClass:
      "shadow-[0_3px_0_0_var(--color-accent-lip)] active:shadow-[0_1px_0_0_var(--color-accent-lip)]",
    accentHex: "#2563EB",
    moleculeName: "Benzen",
    moleculeShort: "Benzen · C₆H₆",
    formulaTokens: [
      { text: "C" },
      { text: "6", sub: true },
      { text: "H" },
      { text: "6", sub: true },
    ],
    gradeLabel: "Lớp 11 · Hydrocarbon thơm",
    geometryHint: "Góc 120° · Vòng thơm phẳng",
    initialRotation: [0.34, -0.38],
    atoms: benzene.atoms,
    bonds: benzene.bonds,
  },
  {
    id: "nacl",
    z: 11,
    symbol: "Na",
    name: "Sodium",
    mass: "22.99",
    bgClass: "bg-sodium",
    lipShadowClass:
      "shadow-[0_3px_0_0_var(--color-sodium-ink)] active:shadow-[0_1px_0_0_var(--color-sodium-ink)]",
    accentHex: "#F97316",
    moleculeName: "Tinh thể Muối ăn",
    moleculeShort: "Muối ăn · NaCl",
    formulaTokens: [{ text: "NaCl" }],
    gradeLabel: "Lớp 10 · Liên kết ion",
    geometryHint: "Mạng lập phương 2×2×2",
    initialRotation: [0.42, 0.62],
    atoms: nacl.atoms,
    bonds: nacl.bonds,
  },
  {
    id: "cu-complex",
    z: 29,
    symbol: "Cu",
    name: "Copper",
    mass: "63.55",
    bgClass: "bg-copper",
    lipShadowClass:
      "shadow-[0_3px_0_0_var(--color-copper-ink)] active:shadow-[0_1px_0_0_var(--color-copper-ink)]",
    accentHex: "#0D9488",
    moleculeName: "Phức chất Đồng(II)",
    moleculeShort: "Phức [Cu(NH₃)₄]²⁺",
    formulaTokens: [
      { text: "[Cu(NH" },
      { text: "3", sub: true },
      { text: ")" },
      { text: "4", sub: true },
      { text: "]" },
      { text: "2+", sup: true },
    ],
    gradeLabel: "Lớp 12 · Phức chất",
    geometryHint: "Vuông phẳng · 90°",
    initialRotation: [0.56, 0.44],
    atoms: cuComplex.atoms,
    bonds: cuComplex.bonds,
  },
  {
    id: "water",
    z: 8,
    symbol: "O",
    name: "Oxygen",
    mass: "16.00",
    bgClass: "bg-phenol",
    lipShadowClass:
      "shadow-[0_3px_0_0_var(--color-phenol-ink)] active:shadow-[0_1px_0_0_var(--color-phenol-ink)]",
    accentHex: "#E11D48",
    moleculeName: "Phân tử Nước",
    moleculeShort: "Nước · H₂O",
    formulaTokens: [
      { text: "H" },
      { text: "2", sub: true },
      { text: "O" },
    ],
    gradeLabel: "Lớp 10 · Hình học VSEPR",
    geometryHint: "Gấp khúc 104,5° · 2 cặp e tự do",
    initialRotation: [0.22, -0.46],
    atoms: water.atoms,
    bonds: water.bonds,
    lonePairs: water.lonePairs,
  },
  {
    id: "fe-complex",
    z: 26,
    symbol: "Fe",
    name: "Iron",
    mass: "55.85",
    bgClass: "bg-warning",
    lipShadowClass:
      "shadow-[0_3px_0_0_var(--color-warning-ink)] active:shadow-[0_1px_0_0_var(--color-warning-ink)]",
    accentHex: "#D97706",
    moleculeName: "Phức chất Bát diện Sắt",
    moleculeShort: "Phức [Fe(H₂O)₆]³⁺",
    formulaTokens: [
      { text: "[Fe(H" },
      { text: "2", sub: true },
      { text: "O)" },
      { text: "6", sub: true },
      { text: "]" },
      { text: "3+", sup: true },
    ],
    gradeLabel: "Lớp 12 · Kim loại chuyển tiếp",
    geometryHint: "Bát diện đều · 90°",
    initialRotation: [0.36, 0.56],
    atoms: feComplex.atoms,
    bonds: feComplex.bonds,
  },
] as const;
