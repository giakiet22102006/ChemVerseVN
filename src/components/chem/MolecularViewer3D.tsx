"use client";

import React, { useEffect, useRef, useState, useMemo } from "react";
import * as THREE from "three";
import {
  RotateCcw,
  Sparkles,
  Maximize2,
  ZoomIn,
  ZoomOut,
  Eye,
  Layers,
  Compass,
  Info,
  Play,
  Pause,
  Award,
  BookOpen,
  Plus,
  Trash2,
  Link as LinkIcon,
  Wand2,
  Bot,
  Hammer,
  HelpCircle,
  CheckCircle2,
  AlertTriangle,
} from "lucide-react";

export type DisplayMode = "ball-stick" | "space-fill" | "wireframe";

export interface AtomData {
  element: "H" | "C" | "O" | "N" | "Cl" | "S" | "Cu" | "P" | "Br";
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
  category: "vsepr" | "organic" | "biochem" | "complex";
  geometry: string;
  bondAngle: string;
  polarity: string;
  description: string;
  applications: string;
  atoms: AtomData[];
  bonds: BondData[];
}

export const ELEMENT_COLORS: Record<string, number> = {
  H: 0xffffff, // Trắng
  C: 0x334155, // Đen / Xám than chì
  O: 0xef4444, // Đỏ
  N: 0x3b82f6, // Xanh dương
  Cl: 0x22c55e, // Xanh lá cây
  S: 0xeab308, // Vàng
  Cu: 0x06b6d4, // Đồng / Xanh cyan
  P: 0xf97316, // Cam
  Br: 0xd97706, // Nâu cam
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
};

// 10 Phân tử chuẩn
export const MOLECULES_LIBRARY: MoleculeDefinition[] = [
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
    description: "Phân tử nước có dạng gấp khúc góc 104.5° do nguyên tử Oxygen ở trạng thái lai hóa sp3 có 2 cặp electron không liên kết đẩy hẹp góc tứ diện (109.5° -> 104.5°).",
    applications: "Dung môi phân cực phổ biến nhất, tạo liên kết hydrogen quyết định nhiệt độ sôi cao bất thường.",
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
  {
    id: "nh3",
    name: "Amoniac",
    formula: "NH3",
    iupacName: "Azane (Ammonia)",
    grade: 10,
    category: "vsepr",
    geometry: "Chóp tam giác (Trigonal Pyramidal - AX3E)",
    bondAngle: "107° (1 cặp e tự do trên N đẩy 3 liên kết N-H)",
    polarity: "Phân cực mạnh (μ = 1.47 D)",
    description: "Nguyên tử Nitrogen ở trạng thái lai hóa sp3, đỉnh chóp là cặp electron tự do mang điện tích âm, đáy là tam giác 3 nguyên tử H.",
    applications: "Sản xuất phân đạm đạm urea, axit nitric HNO3, dung dịch bazơ yếu.",
    atoms: [
      { element: "N", name: "Nitrogen", x: 0, y: 0.2, z: 0, electronegativity: 3.04, charge: "δ-", atomicNumber: 7, valence: 3 },
      { element: "H", name: "Hydrogen 1", x: 0.94, y: -0.25, z: 0, electronegativity: 2.2, charge: "δ+", atomicNumber: 1, valence: 1 },
      { element: "H", name: "Hydrogen 2", x: -0.47, y: -0.25, z: 0.81, electronegativity: 2.2, charge: "δ+", atomicNumber: 1, valence: 1 },
      { element: "H", name: "Hydrogen 3", x: -0.47, y: -0.25, z: -0.81, electronegativity: 2.2, charge: "δ+", atomicNumber: 1, valence: 1 },
    ],
    bonds: [
      { atomA: 0, atomB: 1, order: 1 },
      { atomA: 0, atomB: 2, order: 1 },
      { atomA: 0, atomB: 3, order: 1 },
    ],
  },
  {
    id: "ch4",
    name: "Methane",
    formula: "CH4",
    iupacName: "Methane",
    grade: 11,
    category: "vsepr",
    geometry: "Tứ diện đều (Tetrahedral - AX4)",
    bondAngle: "109.5° (Góc chuẩn tứ diện lai hóa sp3)",
    polarity: "Không cực (μ = 0 D do đối xứng tuyệt đối)",
    description: "Cấu trúc tứ diện hoàn hảo, nguyên tử Carbon trung tâm lai hóa sp3 tạo 4 liên kết cộng hóa trị sigma đồng nhất với 4 nguyên tử Hydrogen.",
    applications: "Thành phần chính của khí thiên nhiên và khí Biogas, nhiên liệu đốt sạch.",
    atoms: [
      { element: "C", name: "Carbon (sp3)", x: 0, y: 0, z: 0, electronegativity: 2.55, charge: "0", atomicNumber: 6, valence: 4 },
      { element: "H", name: "Hydrogen 1", x: 0.63, y: 0.63, z: 0.63, electronegativity: 2.2, charge: "0", atomicNumber: 1, valence: 1 },
      { element: "H", name: "Hydrogen 2", x: -0.63, y: -0.63, z: 0.63, electronegativity: 2.2, charge: "0", atomicNumber: 1, valence: 1 },
      { element: "H", name: "Hydrogen 3", x: -0.63, y: 0.63, z: -0.63, electronegativity: 2.2, charge: "0", atomicNumber: 1, valence: 1 },
      { element: "H", name: "Hydrogen 4", x: 0.63, y: -0.63, z: -0.63, electronegativity: 2.2, charge: "0", atomicNumber: 1, valence: 1 },
    ],
    bonds: [
      { atomA: 0, atomB: 1, order: 1 },
      { atomA: 0, atomB: 2, order: 1 },
      { atomA: 0, atomB: 3, order: 1 },
      { atomA: 0, atomB: 4, order: 1 },
    ],
  },
  {
    id: "co2",
    name: "Khí Carbonic",
    formula: "CO2",
    iupacName: "Carbon dioxide",
    grade: 10,
    category: "vsepr",
    geometry: "Đường thẳng (Linear - AX2)",
    bondAngle: "180° (Lai hóa sp ở Carbon trung tâm)",
    polarity: "Không cực (2 liên kết C=O phân cực nhưng triệt tiêu nhau)",
    description: "Carbon ở trạng thái lai hóa sp tạo 2 liên kết đôi gồm 2 liên kết sigma thẳng hàng và 2 liên kết pi vuông góc nhau.",
    applications: "Khí nhà kính, quang hợp thực vật, làm đá khô làm mát.",
    atoms: [
      { element: "C", name: "Carbon (sp)", x: 0, y: 0, z: 0, electronegativity: 2.55, charge: "δ+", atomicNumber: 6, valence: 4 },
      { element: "O", name: "Oxygen 1", x: -1.25, y: 0, z: 0, electronegativity: 3.44, charge: "δ-", atomicNumber: 8, valence: 2 },
      { element: "O", name: "Oxygen 2", x: 1.25, y: 0, z: 0, electronegativity: 3.44, charge: "δ-", atomicNumber: 8, valence: 2 },
    ],
    bonds: [
      { atomA: 0, atomB: 1, order: 2 },
      { atomA: 0, atomB: 2, order: 2 },
    ],
  },
  {
    id: "c2h4",
    name: "Ethylene",
    formula: "C2H4",
    iupacName: "Ethene",
    grade: 11,
    category: "organic",
    geometry: "Đồng phẳng (Planar - AX3 quanh mỗi C)",
    bondAngle: "120° (Lai hóa sp2 ở cả 2 nguyên tử Carbon)",
    polarity: "Không cực",
    description: "Cả 6 nguyên tử nằm trên cùng một mặt phẳng. Liên kết đôi C=C gồm 1 liên kết sigma bền và 1 liên kết pi kém bền dễ bị phá vỡ.",
    applications: "Khí làm chín trái cây, nguyên liệu tổng hợp nhựa Polyethylene (PE).",
    atoms: [
      { element: "C", name: "Carbon 1 (sp2)", x: -0.67, y: 0, z: 0, electronegativity: 2.55, charge: "0", atomicNumber: 6, valence: 4 },
      { element: "C", name: "Carbon 2 (sp2)", x: 0.67, y: 0, z: 0, electronegativity: 2.55, charge: "0", atomicNumber: 6, valence: 4 },
      { element: "H", name: "Hydrogen 1", x: -1.24, y: 0.93, z: 0, electronegativity: 2.2, charge: "0", atomicNumber: 1, valence: 1 },
      { element: "H", name: "Hydrogen 2", x: -1.24, y: -0.93, z: 0, electronegativity: 2.2, charge: "0", atomicNumber: 1, valence: 1 },
      { element: "H", name: "Hydrogen 3", x: 1.24, y: 0.93, z: 0, electronegativity: 2.2, charge: "0", atomicNumber: 1, valence: 1 },
      { element: "H", name: "Hydrogen 4", x: 1.24, y: -0.93, z: 0, electronegativity: 2.2, charge: "0", atomicNumber: 1, valence: 1 },
    ],
    bonds: [
      { atomA: 0, atomB: 1, order: 2 },
      { atomA: 0, atomB: 2, order: 1 },
      { atomA: 0, atomB: 3, order: 1 },
      { atomA: 1, atomB: 4, order: 1 },
      { atomA: 1, atomB: 5, order: 1 },
    ],
  },
  {
    id: "c6h6",
    name: "Benzene",
    formula: "C6H6",
    iupacName: "Benzene",
    grade: 11,
    category: "organic",
    geometry: "Lục giác đều phẳng (Planar Hexagonal)",
    bondAngle: "120° (Lai hóa sp2 với hệ liên hợp 6e pi thơm)",
    polarity: "Không cực",
    description: "Vòng lục giác đều phẳng gồm 6 Carbon lai hóa sp2, hệ 6 electron pi giải tỏa đều quanh toàn bộ chu vi vòng, tạo độ thơm bền vững.",
    applications: "Dung môi công nghiệp, tổng hợp phẩm nhuộm, dược phẩm và polymer.",
    atoms: [
      { element: "C", name: "C1", x: 1.4, y: 0, z: 0, electronegativity: 2.55, charge: "0", atomicNumber: 6, valence: 4 },
      { element: "C", name: "C2", x: 0.7, y: 1.21, z: 0, electronegativity: 2.55, charge: "0", atomicNumber: 6, valence: 4 },
      { element: "C", name: "C3", x: -0.7, y: 1.21, z: 0, electronegativity: 2.55, charge: "0", atomicNumber: 6, valence: 4 },
      { element: "C", name: "C4", x: -1.4, y: 0, z: 0, electronegativity: 2.55, charge: "0", atomicNumber: 6, valence: 4 },
      { element: "C", name: "C5", x: -0.7, y: -1.21, z: 0, electronegativity: 2.55, charge: "0", atomicNumber: 6, valence: 4 },
      { element: "C", name: "C6", x: 0.7, y: -1.21, z: 0, electronegativity: 2.55, charge: "0", atomicNumber: 6, valence: 4 },
      { element: "H", name: "H1", x: 2.48, y: 0, z: 0, electronegativity: 2.2, charge: "0", atomicNumber: 1, valence: 1 },
      { element: "H", name: "H2", x: 1.24, y: 2.15, z: 0, electronegativity: 2.2, charge: "0", atomicNumber: 1, valence: 1 },
      { element: "H", name: "H3", x: -1.24, y: 2.15, z: 0, electronegativity: 2.2, charge: "0", atomicNumber: 1, valence: 1 },
      { element: "H", name: "H4", x: -2.48, y: 0, z: 0, electronegativity: 2.2, charge: "0", atomicNumber: 1, valence: 1 },
      { element: "H", name: "H5", x: -1.24, y: -2.15, z: 0, electronegativity: 2.2, charge: "0", atomicNumber: 1, valence: 1 },
      { element: "H", name: "H6", x: 1.24, y: -2.15, z: 0, electronegativity: 2.2, charge: "0", atomicNumber: 1, valence: 1 },
    ],
    bonds: [
      { atomA: 0, atomB: 1, order: 1.5 },
      { atomA: 1, atomB: 2, order: 1.5 },
      { atomA: 2, atomB: 3, order: 1.5 },
      { atomA: 3, atomB: 4, order: 1.5 },
      { atomA: 4, atomB: 5, order: 1.5 },
      { atomA: 5, atomB: 0, order: 1.5 },
      { atomA: 0, atomB: 6, order: 1 },
      { atomA: 1, atomB: 7, order: 1 },
      { atomA: 2, atomB: 8, order: 1 },
      { atomA: 3, atomB: 9, order: 1 },
      { atomA: 4, atomB: 10, order: 1 },
      { atomA: 5, atomB: 11, order: 1 },
    ],
  },
  {
    id: "c2h5oh",
    name: "Ethanol",
    formula: "C2H5OH",
    iupacName: "Ethanol",
    grade: 11,
    category: "organic",
    geometry: "Mạch hở uốn khúc (Tetrahedral C + Bent O)",
    bondAngle: "109.5° quanh C, 104.5° quanh nhóm -OH",
    polarity: "Phân cực ở nhóm hydroxyl -OH",
    description: "Cồn thực phẩm 70° diệt khuẩn. Nhóm -OH tạo liên kết hydrogen mạnh liên phân tử với nước, tan vô hạn trong nước.",
    applications: "Cồn y tế sát trùng, đồ uống có cồn, nhiên liệu sinh học Xăng E5.",
    atoms: [
      { element: "C", name: "C1 (Methyl)", x: -1.2, y: -0.2, z: 0, electronegativity: 2.55, charge: "0", atomicNumber: 6, valence: 4 },
      { element: "C", name: "C2 (Methylene)", x: 0.15, y: 0.45, z: 0, electronegativity: 2.55, charge: "0", atomicNumber: 6, valence: 4 },
      { element: "O", name: "Oxygen (Hydroxyl)", x: 1.25, y: -0.4, z: 0, electronegativity: 3.44, charge: "δ-", atomicNumber: 8, valence: 2 },
      { element: "H", name: "H (Hydroxyl)", x: 2.1, y: 0.05, z: 0, electronegativity: 2.2, charge: "δ+", atomicNumber: 1, valence: 1 },
      { element: "H", name: "H1 (C1)", x: -1.3, y: -0.85, z: 0.88, electronegativity: 2.2, charge: "0", atomicNumber: 1, valence: 1 },
      { element: "H", name: "H2 (C1)", x: -1.3, y: -0.85, z: -0.88, electronegativity: 2.2, charge: "0", atomicNumber: 1, valence: 1 },
      { element: "H", name: "H3 (C1)", x: -1.98, y: 0.55, z: 0, electronegativity: 2.2, charge: "0", atomicNumber: 1, valence: 1 },
      { element: "H", name: "H4 (C2)", x: 0.25, y: 1.1, z: 0.88, electronegativity: 2.2, charge: "0", atomicNumber: 1, valence: 1 },
      { element: "H", name: "H5 (C2)", x: 0.25, y: 1.1, z: -0.88, electronegativity: 2.2, charge: "0", atomicNumber: 1, valence: 1 },
    ],
    bonds: [
      { atomA: 0, atomB: 1, order: 1 },
      { atomA: 1, atomB: 2, order: 1 },
      { atomA: 2, atomB: 3, order: 1 },
      { atomA: 0, atomB: 4, order: 1 },
      { atomA: 0, atomB: 5, order: 1 },
      { atomA: 0, atomB: 6, order: 1 },
      { atomA: 1, atomB: 7, order: 1 },
      { atomA: 1, atomB: 8, order: 1 },
    ],
  },
  {
    id: "ch3cooh",
    name: "Axit Acetic",
    formula: "CH3COOH",
    iupacName: "Ethanoic acid",
    grade: 11,
    category: "organic",
    geometry: "Phẳng ở nhóm Carboxyl -COOH, Tứ diện ở gốc -CH3",
    bondAngle: "120° quanh C(carbonyl), 109.5° ở -CH3",
    polarity: "Phân cực mạnh (Tạo dimer liên kết hydro kép)",
    description: "Giấm ăn lên men từ rượu. Nhóm carbonyl C=O hút electron làm liên kết O-H phân cực mạnh, phân ly ion H+ tạo tính acid.",
    applications: "Gia vị giấm ăn, sản xuất tơ axetat, este hóa tạo hương liệu.",
    atoms: [
      { element: "C", name: "C1 (Methyl)", x: -1.2, y: -0.2, z: 0, electronegativity: 2.55, charge: "0", atomicNumber: 6, valence: 4 },
      { element: "C", name: "C2 (Carbonyl)", x: 0.25, y: 0.25, z: 0, electronegativity: 2.55, charge: "δ+", atomicNumber: 6, valence: 4 },
      { element: "O", name: "O1 (Carbonyl =O)", x: 0.65, y: 1.4, z: 0, electronegativity: 3.44, charge: "δ-", atomicNumber: 8, valence: 2 },
      { element: "O", name: "O2 (Hydroxyl -OH)", x: 1.15, y: -0.8, z: 0, electronegativity: 3.44, charge: "δ-", atomicNumber: 8, valence: 2 },
      { element: "H", name: "H (Acid)", x: 2.05, y: -0.5, z: 0, electronegativity: 2.2, charge: "δ+", atomicNumber: 1, valence: 1 },
      { element: "H", name: "H1", x: -1.3, y: -0.85, z: 0.88, electronegativity: 2.2, charge: "0", atomicNumber: 1, valence: 1 },
      { element: "H", name: "H2", x: -1.3, y: -0.85, z: -0.88, electronegativity: 2.2, charge: "0", atomicNumber: 1, valence: 1 },
      { element: "H", name: "H3", x: -1.85, y: 0.65, z: 0, electronegativity: 2.2, charge: "0", atomicNumber: 1, valence: 1 },
    ],
    bonds: [
      { atomA: 0, atomB: 1, order: 1 },
      { atomA: 1, atomB: 2, order: 2 },
      { atomA: 1, atomB: 3, order: 1 },
      { atomA: 3, atomB: 4, order: 1 },
      { atomA: 0, atomB: 5, order: 1 },
      { atomA: 0, atomB: 6, order: 1 },
      { atomA: 0, atomB: 7, order: 1 },
    ],
  },
];

interface MolecularViewer3DProps {
  initialMoleculeId?: string;
  className?: string;
}

export function MolecularViewer3D({
  initialMoleculeId = "h2o",
  className = "",
}: MolecularViewer3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);

  // Tab mode: Thư viện chuẩn vs Xưởng Tự Lắp Ghép
  const [activeTab, setActiveTab] = useState<"library" | "builder">("library");

  // Library State
  const [selectedMoleculeId, setSelectedMoleculeId] = useState<string>(initialMoleculeId);
  const [displayMode, setDisplayMode] = useState<DisplayMode>("ball-stick");
  const [autoRotate, setAutoRotate] = useState<boolean>(true);
  const [selectedAtomIndex, setSelectedAtomIndex] = useState<number | null>(null);
  const [zoomLevel, setZoomLevel] = useState<number>(1);

  // BUILDER STUDIO STATE
  const [builderAtoms, setBuilderAtoms] = useState<AtomData[]>([
    { element: "C", name: "C1", x: -0.7, y: 0, z: 0, electronegativity: 2.55, charge: "0", atomicNumber: 6, valence: 4 },
    { element: "C", name: "C2", x: 0.7, y: 0, z: 0, electronegativity: 2.55, charge: "0", atomicNumber: 6, valence: 4 },
  ]);
  const [builderBonds, setBuilderBonds] = useState<BondData[]>([
    { atomA: 0, atomB: 1, order: 1 },
  ]);
  const [selectedElementToAdd, setSelectedElementToAdd] = useState<"C" | "H" | "O" | "N" | "Cl" | "S">("H");
  const [bondFromIndex, setBondFromIndex] = useState<number | null>(0);
  const [bondToIndex, setBondToIndex] = useState<number | null>(1);
  const [bondOrderToAdd, setBondOrderToAdd] = useState<1 | 2 | 3>(1);
  const [aiAnalysis, setAiAnalysis] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  // Active molecule based on Tab
  const currentMolecule: MoleculeDefinition = useMemo(() => {
    if (activeTab === "builder") {
      // Calculate formula
      const counts: Record<string, number> = {};
      let molarMass = 0;
      builderAtoms.forEach((a) => {
        counts[a.element] = (counts[a.element] || 0) + 1;
        molarMass += ELEMENT_PROPERTIES[a.element]?.mass || 1;
      });

      let formulaStr = "";
      if (counts["C"]) formulaStr += `C${counts["C"] > 1 ? counts["C"] : ""}`;
      if (counts["H"]) formulaStr += `H${counts["H"] > 1 ? counts["H"] : ""}`;
      Object.keys(counts).sort().forEach((el) => {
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

    return (
      MOLECULES_LIBRARY.find((m) => m.id === selectedMoleculeId) ||
      MOLECULES_LIBRARY[0]
    );
  }, [activeTab, selectedMoleculeId, builderAtoms, builderBonds]);

  // Three.js Scene References
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const moleculeGroupRef = useRef<THREE.Group | null>(null);
  const animFrameIdRef = useRef<number | null>(null);

  // Mouse drag rotation state
  const isDraggingRef = useRef(false);
  const previousMousePositionRef = useRef({ x: 0, y: 0 });

  // 1. Khởi tạo Three.js WebGL Canvas
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth;
    const height = container.clientHeight;

    // Scene
    const scene = new THREE.Scene();
    sceneRef.current = scene;

    // Camera
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
    camera.position.set(0, 0, 7);
    cameraRef.current = camera;

    // Renderer
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    rendererRef.current = renderer;

    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    // Ánh sáng đa chiều cho phân tử 3D
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.9);
    scene.add(ambientLight);

    const dirLight1 = new THREE.DirectionalLight(0x00f5d4, 1.8);
    dirLight1.position.set(5, 8, 7);
    scene.add(dirLight1);

    const dirLight2 = new THREE.DirectionalLight(0xff2a85, 1.2);
    dirLight2.position.set(-6, -4, -5);
    scene.add(dirLight2);

    const pointLight = new THREE.PointLight(0xffffff, 1.5, 30);
    pointLight.position.set(0, 0, 8);
    scene.add(pointLight);

    // Group chứa toàn bộ phân tử
    const moleculeGroup = new THREE.Group();
    scene.add(moleculeGroup);
    moleculeGroupRef.current = moleculeGroup;

    // Animation Loop
    const animate = () => {
      animFrameIdRef.current = requestAnimationFrame(animate);

      if (moleculeGroupRef.current && autoRotate && !isDraggingRef.current) {
        moleculeGroupRef.current.rotation.y += 0.008;
      }

      renderer.render(scene, camera);
    };
    animate();

    // Resize Handler
    const handleResize = () => {
      if (!container || !renderer || !camera) return;
      const newW = container.clientWidth;
      const newH = container.clientHeight;
      camera.aspect = newW / newH;
      camera.updateProjectionMatrix();
      renderer.setSize(newW, newH);
    };
    window.addEventListener("resize", handleResize);

    return () => {
      window.removeEventListener("resize", handleResize);
      if (animFrameIdRef.current) cancelAnimationFrame(animFrameIdRef.current);
      renderer.dispose();
      container.innerHTML = "";
    };
  }, []);

  // 2. Dựng Mô Hình 3D (Rebuild Three.js Meshes)
  useEffect(() => {
    const group = moleculeGroupRef.current;
    if (!group) return;

    // Xóa sạch các mesh cũ
    while (group.children.length > 0) {
      const child = group.children[0] as THREE.Mesh;
      if (child.geometry) child.geometry.dispose();
      group.remove(child);
    }

    const isSpaceFill = displayMode === "space-fill";
    const isWireframe = displayMode === "wireframe";

    // A. Tạo Quả Cầu Nguyên Tử (Atoms)
    currentMolecule.atoms.forEach((atom, idx) => {
      const radii = ELEMENT_RADII[atom.element] || { ball: 0.5, space: 1.0 };
      const radius = isSpaceFill ? radii.space : isWireframe ? radii.ball * 0.4 : radii.ball;

      const sphereGeo = new THREE.SphereGeometry(radius, 32, 32);
      const color = ELEMENT_COLORS[atom.element] || 0xffffff;
      const isSelected = selectedAtomIndex === idx;

      const sphereMat = new THREE.MeshStandardMaterial({
        color: isSelected ? 0x00f5d4 : color,
        metalness: 0.25,
        roughness: 0.15,
        wireframe: isWireframe,
        emissive: isSelected ? 0x00f5d4 : 0x000000,
        emissiveIntensity: isSelected ? 0.4 : 0,
      });

      const sphere = new THREE.Mesh(sphereGeo, sphereMat);
      sphere.position.set(atom.x, atom.y, atom.z);
      sphere.userData = { atomIndex: idx, atomData: atom };
      group.add(sphere);

      // Thêm vòng hào quang nếu nguyên tử được bấm chọn
      if (isSelected) {
        const ringGeo = new THREE.RingGeometry(radius + 0.1, radius + 0.18, 32);
        const ringMat = new THREE.MeshBasicMaterial({
          color: 0x00f5d4,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.8,
        });
        const ring = new THREE.Mesh(ringGeo, ringMat);
        ring.position.set(atom.x, atom.y, atom.z);
        group.add(ring);
      }
    });

    // B. Tạo Thanh Liên Kết Hóa Học (Bonds)
    if (!isSpaceFill) {
      currentMolecule.bonds.forEach((bond) => {
        const atomA = currentMolecule.atoms[bond.atomA];
        const atomB = currentMolecule.atoms[bond.atomB];
        if (!atomA || !atomB) return;

        const posA = new THREE.Vector3(atomA.x, atomA.y, atomA.z);
        const posB = new THREE.Vector3(atomB.x, atomB.y, atomB.z);

        const distance = posA.distanceTo(posB);
        const center = new THREE.Vector3().addVectors(posA, posB).multiplyScalar(0.5);

        const bondCount = Math.floor(bond.order);
        const bondRadius = isWireframe ? 0.03 : 0.08;

        const createCylinder = (offsetVec: THREE.Vector3) => {
          const cylinderGeo = new THREE.CylinderGeometry(bondRadius, bondRadius, distance, 16);
          const cylinderMat = new THREE.MeshStandardMaterial({
            color: bond.order === 1.5 ? 0x8b5cf6 : 0x94a3b8,
            metalness: 0.3,
            roughness: 0.3,
            wireframe: isWireframe,
          });

          const cylinder = new THREE.Mesh(cylinderGeo, cylinderMat);
          cylinder.position.copy(center).add(offsetVec);

          // Xoay hình trụ hướng theo vector A -> B
          const direction = new THREE.Vector3().subVectors(posB, posA).normalize();
          const arrowAxis = new THREE.Vector3(0, 1, 0);
          const quaternion = new THREE.Quaternion().setFromUnitVectors(arrowAxis, direction);
          cylinder.setRotationFromQuaternion(quaternion);

          group.add(cylinder);
        };

        if (bondCount === 1 || bond.order === 1.5) {
          createCylinder(new THREE.Vector3(0, 0, 0));
        } else if (bondCount === 2) {
          // Liên kết đôi: 2 thanh song song
          createCylinder(new THREE.Vector3(0.08, 0.08, 0));
          createCylinder(new THREE.Vector3(-0.08, -0.08, 0));
        } else if (bondCount === 3) {
          // Liên kết ba: 3 thanh song song
          createCylinder(new THREE.Vector3(0, 0, 0));
          createCylinder(new THREE.Vector3(0.12, 0.12, 0));
          createCylinder(new THREE.Vector3(-0.12, -0.12, 0));
        }
      });
    }
  }, [currentMolecule, displayMode, selectedAtomIndex]);

  // 3. Tương Tác Chuột & Touch: Xoay Phân Tử 360°
  const handleMouseDown = (e: React.MouseEvent) => {
    isDraggingRef.current = true;
    previousMousePositionRef.current = { x: e.clientX, y: e.clientY };
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDraggingRef.current || !moleculeGroupRef.current) return;
    const deltaX = e.clientX - previousMousePositionRef.current.x;
    const deltaY = e.clientY - previousMousePositionRef.current.y;

    moleculeGroupRef.current.rotation.y += deltaX * 0.01;
    moleculeGroupRef.current.rotation.x += deltaY * 0.01;

    previousMousePositionRef.current = { x: e.clientX, y: e.clientY };
  };

  const handleMouseUp = () => {
    isDraggingRef.current = false;
  };

  // Click vào màn hình 3D để soi nguyên tử (Raycaster)
  const handleCanvasClick = (e: React.MouseEvent) => {
    if (!mountRef.current || !cameraRef.current || !moleculeGroupRef.current) return;
    const rect = mountRef.current.getBoundingClientRect();
    const mouse = new THREE.Vector2(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      -((e.clientY - rect.top) / rect.height) * 2 + 1
    );

    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(mouse, cameraRef.current);

    const intersects = raycaster.intersectObjects(moleculeGroupRef.current.children, true);
    if (intersects.length > 0) {
      const hit = intersects.find((i) => i.object.userData?.atomIndex !== undefined);
      if (hit) {
        const atomIdx = hit.object.userData.atomIndex;
        setSelectedAtomIndex(atomIdx);
        if (activeTab === "builder") {
          if (bondFromIndex === null) {
            setBondFromIndex(atomIdx);
          } else if (bondFromIndex !== atomIdx) {
            setBondToIndex(atomIdx);
          }
        }
        return;
      }
    }
    setSelectedAtomIndex(null);
  };

  // Zoom In / Zoom Out
  const handleZoom = (delta: number) => {
    if (!cameraRef.current) return;
    const newZ = cameraRef.current.position.z + delta * 0.8;
    if (newZ >= 2.5 && newZ <= 15) {
      cameraRef.current.position.z = newZ;
      setZoomLevel(Number((7 / newZ).toFixed(1)));
    }
  };

  // Đặt lại góc nhìn
  const handleResetView = () => {
    if (moleculeGroupRef.current) {
      moleculeGroupRef.current.rotation.set(0, 0, 0);
    }
    if (cameraRef.current) {
      cameraRef.current.position.set(0, 0, 7);
      setZoomLevel(1);
    }
    setSelectedAtomIndex(null);
  };

  // BUILDER METHODS
  // 1. Thêm nguyên tử mới
  const handleAddAtom = (el: "C" | "H" | "O" | "N" | "Cl" | "S") => {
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

    const newAtom: AtomData = {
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

    setBuilderAtoms((prev) => [...prev, newAtom]);

    // Nếu đang chọn 1 nguyên tử cha, tự động nối liên kết luôn!
    if (selectedAtomIndex !== null) {
      setBuilderBonds((prev) => [...prev, { atomA: selectedAtomIndex, atomB: newIdx, order: 1 }]);
    }
    setSelectedAtomIndex(newIdx);
  };

  // 2. Tạo liên kết giữa 2 nguyên tử
  const handleCreateBond = () => {
    if (bondFromIndex === null || bondToIndex === null || bondFromIndex === bondToIndex) return;
    if (!builderAtoms[bondFromIndex] || !builderAtoms[bondToIndex]) return;

    setBuilderBonds((prev) => {
      // Nếu liên kết đã tồn tại giữa 2 nguyên tử, cập nhật order
      const exists = prev.findIndex(
        (b) =>
          (b.atomA === bondFromIndex && b.atomB === bondToIndex) ||
          (b.atomA === bondToIndex && b.atomB === bondFromIndex)
      );
      if (exists >= 0) {
        const copy = [...prev];
        copy[exists] = { ...copy[exists], order: bondOrderToAdd };
        return copy;
      }
      return [...prev, { atomA: bondFromIndex, atomB: bondToIndex, order: bondOrderToAdd }];
    });
  };

  // 3. Xóa nguyên tử được chọn
  const handleDeleteSelectedAtom = () => {
    if (selectedAtomIndex === null) return;
    const targetIdx = selectedAtomIndex;

    // Lọc bỏ atom
    const nextAtoms = builderAtoms.filter((_, idx) => idx !== targetIdx);

    // Lọc bỏ và dịch lại chỉ số liên kết
    const nextBonds = builderBonds
      .filter((b) => b.atomA !== targetIdx && b.atomB !== targetIdx)
      .map((b) => ({
        ...b,
        atomA: b.atomA > targetIdx ? b.atomA - 1 : b.atomA,
        atomB: b.atomB > targetIdx ? b.atomB - 1 : b.atomB,
      }));

    setBuilderAtoms(nextAtoms);
    setBuilderBonds(nextBonds);
    setSelectedAtomIndex(null);
    setBondFromIndex(null);
    setBondToIndex(null);
  };

  // 4. Tự động bão hòa Hydrogen (Auto-Add Hydrogens)
  const handleAutoHydrogens = () => {
    const newAtoms = [...builderAtoms];
    const newBonds = [...builderBonds];

    builderAtoms.forEach((atom, idx) => {
      if (atom.element === "H") return;
      const standardValence = ELEMENT_PROPERTIES[atom.element]?.valence || 1;

      // Tính tổng số liên kết hiện tại của nguyên tử này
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
          const hAtom: AtomData = {
            element: "H",
            name: `H (của ${atom.name})`,
            x: Number((atom.x + Math.cos(phi) * 1.05).toFixed(2)),
            y: Number((atom.y + Math.sin(phi) * 1.05).toFixed(2)),
            z: Number((atom.z + (m % 2 === 0 ? 0.6 : -0.6)).toFixed(2)),
            electronegativity: 2.2,
            charge: "0",
            atomicNumber: 1,
            valence: 1,
          };
          newAtoms.push(hAtom);
          newBonds.push({ atomA: idx, atomB: hIdx, order: 1 });
        }
      }
    });

    setBuilderAtoms(newAtoms);
    setBuilderBonds(newBonds);
  };

  // 5. Nạp cấu trúc mẫu
  const handleLoadPreset = (type: "methane" | "ethanol" | "water" | "clear") => {
    if (type === "clear") {
      setBuilderAtoms([]);
      setBuilderBonds([]);
      setSelectedAtomIndex(null);
      return;
    }
    if (type === "water") {
      const h2o = MOLECULES_LIBRARY.find((m) => m.id === "h2o")!;
      setBuilderAtoms([...h2o.atoms]);
      setBuilderBonds([...h2o.bonds]);
    } else if (type === "methane") {
      const ch4 = MOLECULES_LIBRARY.find((m) => m.id === "ch4")!;
      setBuilderAtoms([...ch4.atoms]);
      setBuilderBonds([...ch4.bonds]);
    } else if (type === "ethanol") {
      const c2h5oh = MOLECULES_LIBRARY.find((m) => m.id === "c2h5oh")!;
      setBuilderAtoms([...c2h5oh.atoms]);
      setBuilderBonds([...c2h5oh.bonds]);
    }
    setSelectedAtomIndex(null);
  };

  // 6. Nhờ AI phân tích phân tử vừa lắp
  const handleAskAiAnalyze = async () => {
    setIsAnalyzing(true);
    setAiAnalysis(null);
    try {
      const formula = currentMolecule.formula;
      const res = await fetch("/api/student/ai-tutor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "chat",
          message: `Học sinh vừa lắp ráp phân tử 3D có công thức: "${formula}", gồm ${builderAtoms.length} nguyên tử và ${builderBonds.length} liên kết. Hãy định danh danh pháp IUPAC nếu có, phân loại hợp chất (hydrocarbon, alcohol, acid...) và chỉ ra 2 tính chất hóa học nổi bật trong chương trình THPT.`,
        }),
      });
      const json = await res.json();
      setAiAnalysis(json.replyText || "Không nhận được phản hồi từ AI.");
    } catch {
      setAiAnalysis("Lỗi kết nối khi nhờ AI phân tích phân tử.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const selectedAtom =
    selectedAtomIndex !== null ? currentMolecule.atoms[selectedAtomIndex] : null;

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Tab Switcher: Thư Viện Chuẩn vs Xưởng Tự Lắp Ghép */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-2 bg-slate-900/90 rounded-2xl border border-slate-800">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab("library")}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
              activeTab === "library"
                ? "bg-[#00F5D4] text-slate-950 font-black shadow-lg shadow-[#00F5D4]/20"
                : "text-slate-400 hover:text-white hover:bg-slate-800/60"
            }`}
          >
            <BookOpen className="w-4 h-4" />
            <span>Thư Viện 10 Phân Tử Trọng Điểm</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("builder")}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
              activeTab === "builder"
                ? "bg-gradient-to-r from-amber-500 to-rose-500 text-slate-950 font-black shadow-lg shadow-amber-500/20"
                : "text-slate-400 hover:text-white hover:bg-slate-800/60"
            }`}
          >
            <Hammer className="w-4 h-4" />
            <span>Xưởng Tự Lắp Ghép 3D (Molecular Builder)</span>
          </button>
        </div>

        {/* Chế độ hiển thị 3D */}
        <div className="flex items-center gap-1.5 bg-slate-950 p-1 rounded-xl border border-slate-800 text-xs">
          <button
            type="button"
            onClick={() => setDisplayMode("ball-stick")}
            className={`px-3 py-1.5 rounded-lg font-semibold transition cursor-pointer flex items-center gap-1.5 ${
              displayMode === "ball-stick"
                ? "bg-slate-800 text-[#00F5D4] shadow-sm font-bold"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <span>Quả Cầu &amp; Que</span>
          </button>
          <button
            type="button"
            onClick={() => setDisplayMode("space-fill")}
            className={`px-3 py-1.5 rounded-lg font-semibold transition cursor-pointer flex items-center gap-1.5 ${
              displayMode === "space-fill"
                ? "bg-slate-800 text-[#00F5D4] shadow-sm font-bold"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <span>Mô Hình Đặc (Van der Waals)</span>
          </button>
          <button
            type="button"
            onClick={() => setDisplayMode("wireframe")}
            className={`px-3 py-1.5 rounded-lg font-semibold transition cursor-pointer flex items-center gap-1.5 ${
              displayMode === "wireframe"
                ? "bg-slate-800 text-[#00F5D4] shadow-sm font-bold"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <span>Khung Lưới</span>
          </button>
        </div>
      </div>

      {/* DẢI NÚT CHỌN PHÂN TỬ (CHẾ ĐỘ THƯ VIỆN) */}
      {activeTab === "library" && (
        <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-thin">
          {MOLECULES_LIBRARY.map((m) => {
            const active = selectedMoleculeId === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  setSelectedMoleculeId(m.id);
                  setSelectedAtomIndex(null);
                }}
                className={`px-3.5 py-2 rounded-2xl whitespace-nowrap text-xs font-bold transition flex items-center gap-2 cursor-pointer border ${
                  active
                    ? "bg-[#00F5D4]/15 border-[#00F5D4] text-[#00F5D4] shadow-lg shadow-[#00F5D4]/15"
                    : "bg-slate-900/80 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700"
                }`}
              >
                <span>{m.name}</span>
                <span className="font-mono text-[10px] px-1.5 py-0.5 rounded-md bg-slate-800 text-slate-300">
                  {m.formula}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* DẢI CÔNG CỤ XƯỞNG LẮP GHÉP (CHẾ ĐỘ BUILDER) */}
      {activeTab === "builder" && (
        <div className="p-4 rounded-2xl bg-slate-900/90 border border-amber-500/30 space-y-3 shadow-xl">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800">
            {/* 1. Chọn nguyên tử để thêm */}
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs text-amber-300 font-bold flex items-center gap-1.5">
                <Plus className="w-3.5 h-3.5" /> Thêm nguyên tử:
              </span>
              {(["C", "H", "O", "N", "Cl", "S"] as const).map((el) => {
                const colorHex = `#${ELEMENT_COLORS[el]?.toString(16)}`;
                return (
                  <button
                    key={el}
                    type="button"
                    onClick={() => handleAddAtom(el)}
                    className="px-3 py-1.5 rounded-xl border text-xs font-black transition flex items-center gap-1.5 cursor-pointer hover:scale-105 shadow-sm"
                    style={{
                      backgroundColor: `${colorHex}20`,
                      borderColor: colorHex,
                      color: el === "H" ? "#e2e8f0" : colorHex,
                    }}
                  >
                    <span>+{el}</span>
                    <span className="text-[10px] opacity-75">({ELEMENT_PROPERTIES[el].name})</span>
                  </button>
                );
              })}
            </div>

            {/* Quick Actions */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleAutoHydrogens}
                className="px-3 py-1.5 rounded-xl bg-teal-500/20 hover:bg-teal-500/30 border border-teal-500/50 text-teal-300 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-sm"
                title="Tự động gắn thêm Hydrogen vào các vị trí hóa trị chưa bão hòa"
              >
                <Wand2 className="w-3.5 h-3.5" />
                <span>Bão Hòa Hydro Tự Động</span>
              </button>
              <button
                type="button"
                onClick={handleDeleteSelectedAtom}
                disabled={selectedAtomIndex === null}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                  selectedAtomIndex !== null
                    ? "bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500 text-rose-300 cursor-pointer"
                    : "bg-slate-800/40 text-slate-600 border border-slate-800 cursor-not-allowed"
                }`}
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Xóa Nguyên Tử Đang Chọn</span>
              </button>
            </div>
          </div>

          {/* 2. Thanh tạo liên kết & Mẫu nhanh */}
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-slate-400 font-bold flex items-center gap-1">
                <LinkIcon className="w-3.5 h-3.5 text-indigo-400" /> Nối liên kết:
              </span>
              <select
                value={bondFromIndex !== null ? bondFromIndex : ""}
                onChange={(e) => setBondFromIndex(Number(e.target.value))}
                className="bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1 text-white text-xs outline-none"
              >
                {builderAtoms.map((a, i) => (
                  <option key={i} value={i}>
                    {a.name} ({a.element})
                  </option>
                ))}
              </select>
              <span className="text-slate-500">với</span>
              <select
                value={bondToIndex !== null ? bondToIndex : ""}
                onChange={(e) => setBondToIndex(Number(e.target.value))}
                className="bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1 text-white text-xs outline-none"
              >
                {builderAtoms.map((a, i) => (
                  <option key={i} value={i}>
                    {a.name} ({a.element})
                  </option>
                ))}
              </select>
              <select
                value={bondOrderToAdd}
                onChange={(e) => setBondOrderToAdd(Number(e.target.value) as 1 | 2 | 3)}
                className="bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1 text-white text-xs outline-none"
              >
                <option value={1}>Liên kết đơn (-)</option>
                <option value={2}>Liên kết đôi (=)</option>
                <option value={3}>Liên kết ba (≡)</option>
              </select>
              <button
                type="button"
                onClick={handleCreateBond}
                className="px-3 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold transition cursor-pointer"
              >
                Nối
              </button>
            </div>

            {/* Presets */}
            <div className="flex items-center gap-1.5">
              <span className="text-slate-500">Mẫu:</span>
              <button
                type="button"
                onClick={() => handleLoadPreset("methane")}
                className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] transition"
              >
                CH4
              </button>
              <button
                type="button"
                onClick={() => handleLoadPreset("ethanol")}
                className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] transition"
              >
                C2H5OH
              </button>
              <button
                type="button"
                onClick={() => handleLoadPreset("water")}
                className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] transition"
              >
                H2O
              </button>
              <button
                type="button"
                onClick={() => handleLoadPreset("clear")}
                className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-rose-950/40 text-rose-400 text-[11px] transition"
              >
                Xóa Hết
              </button>
            </div>
          </div>
        </div>
      )}

      {/* KHUNG MAIN 3D & THÔNG SỐ */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Khung Trưng Bày WebGL 3D Realtime */}
        <div
          ref={mountRef}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onClick={handleCanvasClick}
          className="lg:col-span-8 h-[520px] sm:h-[600px] rounded-3xl bg-gradient-to-b from-slate-950 via-slate-900 to-[#0B132B] border border-slate-800 relative overflow-hidden shadow-2xl cursor-grab active:cursor-grabbing select-none"
        >
          {/* Header Info Overlay góc trên trái */}
          <div className="absolute top-4 left-4 z-10 space-y-1 bg-slate-950/80 backdrop-blur-md p-3.5 rounded-2xl border border-slate-800/80 shadow-xl pointer-events-none max-w-xs">
            <div className="text-[10px] font-mono uppercase tracking-wider text-[#00F5D4] font-bold">
              {activeTab === "builder" ? "🛠️ XƯỞNG LẮP GHÉP TỰ DO" : `LỚP ${currentMolecule.grade} • ${currentMolecule.category.toUpperCase()}`}
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-white flex items-center gap-2">
              <span>{currentMolecule.name}</span>
            </h2>
            <div className="text-xs font-mono text-slate-300 font-semibold">
              {currentMolecule.formula} • {currentMolecule.iupacName}
            </div>
          </div>

          {/* Thanh công cụ nhanh góc dưới trái */}
          <div className="absolute bottom-4 left-4 flex items-center gap-1.5 bg-slate-900/90 backdrop-blur-md p-1.5 rounded-2xl border border-slate-800 shadow-xl">
            <button
              type="button"
              onClick={() => setAutoRotate((prev) => !prev)}
              className={`p-2 rounded-xl transition cursor-pointer ${
                autoRotate
                  ? "bg-[#00F5D4]/20 text-[#00F5D4] border border-[#00F5D4]/40"
                  : "text-slate-400 hover:text-white"
              }`}
              title={autoRotate ? "Tạm dừng tự xoay" : "Bật tự xoay 360°"}
            >
              {autoRotate ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={handleResetView}
              className="p-2 rounded-xl text-slate-400 hover:text-white transition cursor-pointer"
              title="Đặt lại góc nhìn ban đầu"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => handleZoom(-1)}
              className="p-2 rounded-xl text-slate-400 hover:text-white transition cursor-pointer"
              title="Phóng to"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => handleZoom(1)}
              className="p-2 rounded-xl text-slate-400 hover:text-white transition cursor-pointer"
              title="Thu nhỏ"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
          </div>

          {/* Chú giải góc dưới phải */}
          <div className="absolute bottom-4 right-4 pointer-events-none text-[10px] font-mono text-slate-400 bg-slate-950/80 px-2.5 py-1 rounded-xl border border-slate-800/80">
            🖱️ Kéo chuột xoay 360° • Click chọn nguyên tử
          </div>
        </div>

        {/* Cột phải: Bảng Thông Số Hóa Học & Chi Tiết Nguyên Tử Được Chọn */}
        <div className="lg:col-span-4 space-y-4">
          {/* Card Thông Số Phân Tử */}
          <div className="p-5 rounded-3xl bg-slate-900/80 border border-slate-800 space-y-3">
            <h3 className="text-sm font-bold text-white flex items-center justify-between">
              <span className="flex items-center gap-2">
                <Info className="w-4 h-4 text-[#00F5D4]" />
                Đặc Điểm Cấu Trúc
              </span>
              {activeTab === "builder" && (
                <button
                  type="button"
                  onClick={handleAskAiAnalyze}
                  disabled={isAnalyzing || builderAtoms.length === 0}
                  className="px-2.5 py-1 rounded-xl bg-purple-500/20 hover:bg-purple-500/30 border border-purple-500/40 text-purple-300 text-[11px] font-bold flex items-center gap-1 transition cursor-pointer"
                >
                  <Bot className="w-3.5 h-3.5" />
                  <span>{isAnalyzing ? "Đang hỏi AI..." : "Hỏi AI Định Danh"}</span>
                </button>
              )}
            </h3>

            <div className="space-y-2 text-xs font-mono">
              <div className="flex items-center justify-between p-2 rounded-xl bg-slate-950/70 border border-slate-800/70">
                <span className="text-slate-400">Hình học VSEPR:</span>
                <strong className="text-[#00F5D4] text-right truncate max-w-[180px]">
                  {currentMolecule.geometry}
                </strong>
              </div>

              <div className="flex items-center justify-between p-2 rounded-xl bg-slate-950/70 border border-slate-800/70">
                <span className="text-slate-400">Số nguyên tử / Liên kết:</span>
                <strong className="text-slate-200">
                  {currentMolecule.atoms.length} nguyên tử • {currentMolecule.bonds.length} liên kết
                </strong>
              </div>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed pt-1">
              {currentMolecule.description}
            </p>

            {/* AI Analysis response in Builder mode */}
            {aiAnalysis && (
              <div className="p-3.5 rounded-2xl bg-purple-950/40 border border-purple-500/40 text-xs text-purple-200 space-y-1.5 animate-in fade-in">
                <div className="font-bold text-purple-300 flex items-center gap-1.5">
                  <Bot className="w-4 h-4" />
                  <span>Nhận định từ Gia Sư AI:</span>
                </div>
                <div className="whitespace-pre-line text-[11px] leading-relaxed">
                  {aiAnalysis}
                </div>
              </div>
            )}

            <div className="p-3 rounded-2xl bg-cyan-950/30 border border-cyan-500/30 text-[11px] text-cyan-200 leading-relaxed">
              💡 <strong>Ứng dụng &amp; Thi THPT: </strong>
              {currentMolecule.applications}
            </div>
          </div>

          {/* Card Soi Nguyên Tử Được Click Chọn (Atom Inspector) */}
          <div className="p-5 rounded-3xl bg-slate-900/80 border border-slate-800 space-y-3">
            <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center justify-between">
              <span>Kính Soi Nguyên Tử (Atom Inspector)</span>
              {selectedAtom && (
                <span className="text-[10px] text-[#00F5D4] font-mono">
                  Z = {selectedAtom.atomicNumber}
                </span>
              )}
            </h4>

            {selectedAtom ? (
              <div className="space-y-2.5 animate-in fade-in duration-200">
                <div className="flex items-center gap-3 p-3 rounded-2xl bg-slate-950 border border-[#00F5D4]/40">
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center font-black text-lg shadow-lg"
                    style={{
                      backgroundColor: `#${ELEMENT_COLORS[selectedAtom.element]?.toString(16)}25`,
                      color: `#${ELEMENT_COLORS[selectedAtom.element]?.toString(16)}`,
                      border: `1.5px solid #${ELEMENT_COLORS[selectedAtom.element]?.toString(16)}`,
                    }}
                  >
                    {selectedAtom.element}
                  </div>
                  <div>
                    <h5 className="text-sm font-bold text-white">{selectedAtom.name}</h5>
                    <span className="text-[10px] text-slate-400 font-mono">
                      Hóa trị {selectedAtom.valence} • Tọa độ ({selectedAtom.x}, {selectedAtom.y}, {selectedAtom.z})
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs font-mono">
                  <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-center">
                    <span className="text-[10px] text-slate-400 block">Độ âm điện Pauling</span>
                    <strong className="text-[#00F5D4] text-sm font-black">
                      {selectedAtom.electronegativity}
                    </strong>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-center">
                    <span className="text-[10px] text-slate-400 block">Điện tích hình thức</span>
                    <strong className="text-amber-300 text-sm font-black">
                      {selectedAtom.charge}
                    </strong>
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-6 rounded-2xl bg-slate-950/60 border border-dashed border-slate-800 text-center text-xs text-slate-500 space-y-1">
                <p>Bấm trực tiếp vào bất kỳ quả cầu nguyên tử nào trên màn hình 3D để soi độ âm điện và tọa độ liên kết.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
