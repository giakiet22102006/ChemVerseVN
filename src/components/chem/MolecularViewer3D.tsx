"use client";

import React, { useEffect, useRef, useState, useMemo } from "react";
import Link from "next/link";
import * as THREE from "three";
import {
  RotateCcw,
  Sparkles,
  Maximize2,
  Minimize2,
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
  Search,
  X,
  Filter,
} from "lucide-react";
import moleculesDataJson from "@/data/molecules-thpt-2025.json";
import { ChemFormula } from "@/components/chem/ChemFormula";

function formatMoleculeFormulaTex(rawFormula: string): string {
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

const FALLBACK_MOLECULES: MoleculeDefinition[] = [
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

/**
 * Helper chuẩn hóa tiếng Việt không dấu phục vụ Smart Search O(N)
 */
function normalizeViText(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d");
}

/**
 * Tính khoảng cách Z tối ưu của Camera dựa trên Bounding Sphere của tập nguyên tử.
 * Phân tử nhỏ (H2O, r ~ 1.0 Å) giữ Z ~ 6.1 để nhìn rõ; phân tử lớn (Saccharose, Triformin, r ~ 5-6 Å)
 * tự động lùi camera ra tới Z ~ 16-18 để không bị tràn khung hình 3D.
 */
function computeIdealCameraZ(atoms: AtomData[]): number {
  if (!atoms || atoms.length === 0) return 7;
  let maxRadius = 0;
  for (let i = 0; i < atoms.length; i++) {
    const a = atoms[i];
    const dist = Math.sqrt(a.x * a.x + a.y * a.y + a.z * a.z);
    if (dist > maxRadius) maxRadius = dist;
  }
  return Number(Math.max(5.5, Math.min(18, maxRadius * 2.6 + 3.5)).toFixed(2));
}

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

  // Library State & Smart Search / Filter State
  const [selectedMoleculeId, setSelectedMoleculeId] = useState<string>(initialMoleculeId);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [selectedGrade, setSelectedGrade] = useState<"all" | 10 | 11 | 12>("all");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");

  const [displayMode, setDisplayMode] = useState<DisplayMode>("ball-stick");
  const [autoRotate, setAutoRotate] = useState<boolean>(true);
  const autoRotateRef = useRef<boolean>(true);
  const [selectedAtomIndex, setSelectedAtomIndex] = useState<number | null>(null);
  const [zoomLevel, setZoomLevel] = useState<number>(1);
  const baseCameraZRef = useRef<number>(7);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);

  useEffect(() => {
    autoRotateRef.current = autoRotate;
  }, [autoRotate]);

  // Đồng bộ trạng thái Fullscreen khi bấm ESC hoặc thoát trình chiếu native
  useEffect(() => {
    const handleFullscreenChange = () => {
      if (!document.fullscreenElement) {
        setIsFullscreen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isFullscreen && !document.fullscreenElement) {
        setIsFullscreen(false);
      }
    };
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isFullscreen]);

  const handleToggleFullscreen = async () => {
    const el = mountRef.current;
    if (!el) return;

    if (!isFullscreen) {
      setIsFullscreen(true);
      if (el.requestFullscreen) {
        try {
          await el.requestFullscreen();
        } catch {
          // Fallback sang CSS fixed fullscreen nếu trình duyệt/iframe chặn native fullscreen
        }
      }
    } else {
      setIsFullscreen(false);
      if (document.fullscreenElement && document.exitFullscreen) {
        try {
          await document.exitFullscreen();
        } catch {
          // Bỏ qua nếu đã thoát
        }
      }
    }
  };

  // BUILDER STUDIO STATE (100% Preserved)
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

  // Lọc danh sách phân tử thông minh theo từ khóa (không dấu), khối lớp và chuyên đề
  const filteredMolecules = useMemo(() => {
    const q = normalizeViText(searchQuery.trim());
    return MOLECULES_LIBRARY.filter((m) => {
      if (selectedGrade !== "all" && m.grade !== selectedGrade) return false;
      if (selectedCategory !== "all" && m.category !== selectedCategory) return false;
      if (!q) return true;
      const haystack = normalizeViText(
        `${m.name} ${m.formula} ${m.iupacName} ${m.description} ${m.id} ${m.applications}`
      );
      return haystack.includes(q);
    });
  }, [searchQuery, selectedGrade, selectedCategory]);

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

    return (
      MOLECULES_LIBRARY.find((m) => m.id === selectedMoleculeId) ||
      MOLECULES_LIBRARY[0]
    );
  }, [activeTab, selectedMoleculeId, builderAtoms, builderBonds]);

  // Three.js Scene References & Shared Geometry Pool (60 FPS Mobile Optimization)
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const moleculeGroupRef = useRef<THREE.Group | null>(null);
  const animFrameIdRef = useRef<number | null>(null);
  const geometryCacheRef = useRef<Map<string, THREE.BufferGeometry>>(new Map());

  // Mouse & Touch drag rotation state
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

      if (moleculeGroupRef.current && autoRotateRef.current && !isDraggingRef.current) {
        moleculeGroupRef.current.rotation.y += 0.008;
      }

      renderer.render(scene, camera);
    };
    animate();

    // Resize Handler (lắng nghe cả window resize lẫn ResizeObserver khi bật/tắt Fullscreen)
    const handleResize = () => {
      if (!container || !renderer || !camera) return;
      const newW = container.clientWidth;
      const newH = container.clientHeight;
      if (newW === 0 || newH === 0) return;
      camera.aspect = newW / newH;
      camera.updateProjectionMatrix();
      renderer.setSize(newW, newH);
    };
    window.addEventListener("resize", handleResize);
    const resizeObserver =
      typeof ResizeObserver !== "undefined" ? new ResizeObserver(handleResize) : null;
    resizeObserver?.observe(container);

    const geoCache = geometryCacheRef.current;

    return () => {
      window.removeEventListener("resize", handleResize);
      resizeObserver?.disconnect();
      if (animFrameIdRef.current) cancelAnimationFrame(animFrameIdRef.current);

      // Giải phóng toàn bộ Material của các Mesh hiện hành tránh rò rỉ VRAM (WebGL Memory Leak)
      if (moleculeGroupRef.current) {
        moleculeGroupRef.current.traverse((obj) => {
          const mesh = obj as THREE.Mesh;
          if (mesh.material) {
            if (Array.isArray(mesh.material)) {
              mesh.material.forEach((m) => m.dispose());
            } else {
              mesh.material.dispose();
            }
          }
        });
      }

      // Giải phóng toàn bộ BufferGeometry trong Shared Geometry Cache khi unmount
      geoCache.forEach((geo) => geo.dispose());
      geoCache.clear();

      renderer.dispose();
      container.innerHTML = "";
    };
  }, []);

  // Tự động căn khung hình Camera (Bounding Sphere Auto-Framing) khi chuyển phân tử hoặc đổi Tab
  useEffect(() => {
    const idealZ = computeIdealCameraZ(currentMolecule.atoms);
    baseCameraZRef.current = idealZ;
    if (cameraRef.current) {
      cameraRef.current.position.set(0, 0, idealZ);
      setZoomLevel(1);
    }
    if (moleculeGroupRef.current && activeTab === "library") {
      moleculeGroupRef.current.rotation.set(0, 0, 0);
    }
  }, [currentMolecule.id, activeTab]);

  // 2. Dựng Mô Hình 3D (Rebuild Three.js Meshes với Shared Geometry Cache & Material Disposal)
  useEffect(() => {
    const group = moleculeGroupRef.current;
    if (!group) return;

    // Xóa sạch các mesh cũ và giải phóng Material trên GPU (Geometry được giữ trong Cache để tái sử dụng)
    while (group.children.length > 0) {
      const child = group.children[0] as THREE.Mesh;
      if (child.material) {
        if (Array.isArray(child.material)) {
          child.material.forEach((m) => m.dispose());
        } else {
          child.material.dispose();
        }
      }
      group.remove(child);
    }

    const isSpaceFill = displayMode === "space-fill";
    const isWireframe = displayMode === "wireframe";
    const geoCache = geometryCacheRef.current;

    // Adaptive LOD: giảm số phân đoạn cầu xuống 16 cho các đại phân tử (> 30 nguyên tử) để giữ 60 FPS trên di động
    const sphereSegments = currentMolecule.atoms.length > 30 ? 16 : 24;

    const getCachedSphereGeometry = (radius: number, segments: number) => {
      const key = `sphere-${radius.toFixed(3)}-${segments}`;
      let geo = geoCache.get(key);
      if (!geo) {
        geo = new THREE.SphereGeometry(radius, segments, segments);
        geoCache.set(key, geo);
      }
      return geo;
    };

    const getCachedRingGeometry = (innerR: number, outerR: number) => {
      const key = `ring-${innerR.toFixed(3)}-${outerR.toFixed(3)}`;
      let geo = geoCache.get(key);
      if (!geo) {
        geo = new THREE.RingGeometry(innerR, outerR, 24);
        geoCache.set(key, geo);
      }
      return geo;
    };

    const getCachedUnitCylinderGeometry = () => {
      const key = "unit-cylinder-16";
      let geo = geoCache.get(key);
      if (!geo) {
        // Hình trụ đơn vị chiều cao = 1, bán kính = 1; dùng mesh.scale(r, distance, r) cho mọi liên kết
        geo = new THREE.CylinderGeometry(1, 1, 1, 16);
        geoCache.set(key, geo);
      }
      return geo;
    };

    // A. Tạo Quả Cầu Nguyên Tử (Atoms)
    currentMolecule.atoms.forEach((atom, idx) => {
      const radii = ELEMENT_RADII[atom.element] || { ball: 0.5, space: 1.0 };
      const radius = isSpaceFill ? radii.space : isWireframe ? radii.ball * 0.4 : radii.ball;

      const sphereGeo = getCachedSphereGeometry(radius, sphereSegments);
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
        const ringGeo = getCachedRingGeometry(radius + 0.1, radius + 0.18);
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
      const unitCylinderGeo = getCachedUnitCylinderGeometry();
      const upAxis = new THREE.Vector3(0, 1, 0);

      currentMolecule.bonds.forEach((bond) => {
        const atomA = currentMolecule.atoms[bond.atomA];
        const atomB = currentMolecule.atoms[bond.atomB];
        if (!atomA || !atomB) return;

        const posA = new THREE.Vector3(atomA.x, atomA.y, atomA.z);
        const posB = new THREE.Vector3(atomB.x, atomB.y, atomB.z);

        const distance = posA.distanceTo(posB);
        if (distance <= 0.0001) return;
        const center = new THREE.Vector3().addVectors(posA, posB).multiplyScalar(0.5);

        const bondCount = Math.floor(bond.order);
        const bondRadius = isWireframe ? 0.03 : 0.08;

        const direction = new THREE.Vector3().subVectors(posB, posA).normalize();
        const quaternion = new THREE.Quaternion();
        const dot = upAxis.dot(direction);
        if (dot < -0.9999) {
          // Handle exact/near antiparallel (0, -1, 0) cleanly without degenerate cross axis
          quaternion.setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI);
        } else if (dot > 0.9999) {
          quaternion.identity();
        } else {
          quaternion.setFromUnitVectors(upAxis, direction);
        }

        // Compute an orthogonal offset vector perpendicular to the bond axis
        const refVec = Math.abs(direction.z) < 0.9 ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(1, 0, 0);
        const perpAxis = new THREE.Vector3().crossVectors(direction, refVec).normalize();

        const createCylinder = (offsetVec: THREE.Vector3) => {
          const cylinderMat = new THREE.MeshStandardMaterial({
            color: bond.order === 1.5 ? 0x8b5cf6 : 0x94a3b8,
            metalness: 0.3,
            roughness: 0.3,
            wireframe: isWireframe,
          });

          const cylinder = new THREE.Mesh(unitCylinderGeo, cylinderMat);
          cylinder.position.copy(center).add(offsetVec);
          cylinder.setRotationFromQuaternion(quaternion);
          cylinder.scale.set(bondRadius, distance, bondRadius);

          group.add(cylinder);
        };

        if (bondCount === 1 || bond.order === 1.5) {
          createCylinder(new THREE.Vector3(0, 0, 0));
        } else if (bondCount === 2) {
          // Liên kết đôi: 2 thanh song song vuông góc với trục liên kết
          createCylinder(perpAxis.clone().multiplyScalar(0.09));
          createCylinder(perpAxis.clone().multiplyScalar(-0.09));
        } else if (bondCount === 3) {
          // Liên kết ba: 3 thanh song song vuông góc với trục liên kết
          createCylinder(new THREE.Vector3(0, 0, 0));
          createCylinder(perpAxis.clone().multiplyScalar(0.14));
          createCylinder(perpAxis.clone().multiplyScalar(-0.14));
        }
      });
    }
  }, [currentMolecule, displayMode, selectedAtomIndex]);

  // 3. Tương Tác Chuột & Touch Mobile: Xoay Phân Tử 360°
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

  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 1) {
      isDraggingRef.current = true;
      previousMousePositionRef.current = {
        x: e.touches[0].clientX,
        y: e.touches[0].clientY,
      };
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!isDraggingRef.current || !moleculeGroupRef.current || e.touches.length !== 1) return;
    const touch = e.touches[0];
    const deltaX = touch.clientX - previousMousePositionRef.current.x;
    const deltaY = touch.clientY - previousMousePositionRef.current.y;

    moleculeGroupRef.current.rotation.y += deltaX * 0.01;
    moleculeGroupRef.current.rotation.x += deltaY * 0.01;

    previousMousePositionRef.current = { x: touch.clientX, y: touch.clientY };
  };

  const handleTouchEnd = () => {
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

  // Zoom In / Zoom Out (Hỗ trợ dải rộng từ 2.0 đến 24 cho cả phân tử nhỏ và polime/lipit lớn)
  const handleZoom = (delta: number) => {
    if (!cameraRef.current) return;
    const newZ = cameraRef.current.position.z + delta * 0.8;
    if (newZ >= 2.0 && newZ <= 24) {
      cameraRef.current.position.z = newZ;
      setZoomLevel(Number((baseCameraZRef.current / newZ).toFixed(1)));
    }
  };

  // Đặt lại góc nhìn chuẩn theo kích thước phân tử
  const handleResetView = () => {
    if (moleculeGroupRef.current) {
      moleculeGroupRef.current.rotation.set(0, 0, 0);
    }
    const idealZ = computeIdealCameraZ(currentMolecule.atoms);
    baseCameraZRef.current = idealZ;
    if (cameraRef.current) {
      cameraRef.current.position.set(0, 0, idealZ);
      setZoomLevel(1);
    }
    setSelectedAtomIndex(null);
  };

  const handleResetFilters = () => {
    setSearchQuery("");
    setSelectedGrade("all");
    setSelectedCategory("all");
  };

  // BUILDER METHODS (100% Preserved)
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
      const h2o = MOLECULES_LIBRARY.find((m) => m.id === "h2o") || FALLBACK_MOLECULES[0];
      setBuilderAtoms([...h2o.atoms]);
      setBuilderBonds([...h2o.bonds]);
    } else if (type === "methane") {
      const ch4 = MOLECULES_LIBRARY.find((m) => m.id === "ch4") || MOLECULES_LIBRARY[0];
      setBuilderAtoms([...ch4.atoms]);
      setBuilderBonds([...ch4.bonds]);
    } else if (type === "ethanol") {
      const c2h5oh = MOLECULES_LIBRARY.find((m) => m.id === "c2h5oh") || MOLECULES_LIBRARY[0];
      setBuilderAtoms([...c2h5oh.atoms]);
      setBuilderBonds([...c2h5oh.bonds]);
    }
    setSelectedAtomIndex(null);
  };

  // 6. Nhờ AI phân tích phân tử vừa lắp (kèm timeout & xử lý khách vãng lai 401)
  const handleAskAiAnalyze = async () => {
    setIsAnalyzing(true);
    setAiAnalysis(null);
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000);

    try {
      const res = await fetch("/api/student/ai-tutor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          mode: "chat",
          message: "Hãy định danh phân tử 3D em vừa lắp và nêu 2 tính chất hóa học nổi bật.",
          pageContext: {
            route: "/student/molecular-3d",
            entityType: "molecular-3d",
            entityId: currentMolecule.id,
            title: currentMolecule.name,
            clientSnapshot: {
              formula: currentMolecule.formula,
              atomCount: builderAtoms.length,
              bondCount: builderBonds.length,
            },
          },
        }),
      });

      if (res.status === 401) {
        setAiAnalysis("__AUTH_REQUIRED__");
        return;
      }

      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setAiAnalysis(
          json.detail || json.error || "Gia sư AI đang bận, vui lòng thử lại sau ít giây."
        );
        return;
      }

      setAiAnalysis(json.replyText || "Không nhận được phản hồi từ AI.");
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        setAiAnalysis("Yêu cầu quá thời gian chờ (15s). Vui lòng kiểm tra mạng và thử lại.");
      } else {
        setAiAnalysis("Lỗi kết nối khi nhờ AI phân tích phân tử.");
      }
    } finally {
      clearTimeout(timeoutId);
      setIsAnalyzing(false);
    }
  };

  const selectedAtom =
    selectedAtomIndex !== null ? currentMolecule.atoms[selectedAtomIndex] : null;

  const hasActiveFilter =
    searchQuery.trim() !== "" || selectedGrade !== "all" || selectedCategory !== "all";

  return (
    <div className={`space-y-4 mb-4 w-full max-w-full overflow-x-hidden ${className}`}>
      {/* Tab Switcher: Thư Viện Chuẩn vs Xưởng Tự Lắp Ghép + Chế độ hiển thị */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 p-2 bg-slate-900/90 rounded-2xl border border-slate-800">
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={() => setActiveTab("library")}
            className={`px-3 sm:px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
              activeTab === "library"
                ? "bg-[#00F5D4] text-slate-950 font-black shadow-lg shadow-[#00F5D4]/20"
                : "text-slate-400 hover:text-white hover:bg-slate-800/60"
            }`}
          >
            <BookOpen className="w-4 h-4 shrink-0" />
            <span>Thư Viện ({MOLECULES_LIBRARY.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("builder")}
            className={`px-3 sm:px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
              activeTab === "builder"
                ? "bg-gradient-to-r from-amber-500 to-rose-500 text-slate-950 font-black shadow-lg shadow-amber-500/20"
                : "text-slate-400 hover:text-white hover:bg-slate-800/60"
            }`}
          >
            <Hammer className="w-4 h-4 shrink-0" />
            <span>Xưởng Lắp Ghép 3D</span>
          </button>
        </div>

        {/* Chế độ hiển thị 3D */}
        <div className="flex flex-wrap items-center gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800 text-[11px] sm:text-xs">
          <button
            type="button"
            onClick={() => setDisplayMode("ball-stick")}
            className={`px-2.5 sm:px-3 py-1.5 rounded-lg font-semibold transition cursor-pointer ${
              displayMode === "ball-stick"
                ? "bg-slate-800 text-[#00F5D4] shadow-sm font-bold"
                : "text-slate-400 hover:text-white"
            }`}
          >
            Quả Cầu &amp; Que
          </button>
          <button
            type="button"
            onClick={() => setDisplayMode("space-fill")}
            className={`px-2.5 sm:px-3 py-1.5 rounded-lg font-semibold transition cursor-pointer ${
              displayMode === "space-fill"
                ? "bg-slate-800 text-[#00F5D4] shadow-sm font-bold"
                : "text-slate-400 hover:text-white"
            }`}
          >
            Mô Hình Đặc
          </button>
          <button
            type="button"
            onClick={() => setDisplayMode("wireframe")}
            className={`px-2.5 sm:px-3 py-1.5 rounded-lg font-semibold transition cursor-pointer ${
              displayMode === "wireframe"
                ? "bg-slate-800 text-[#00F5D4] shadow-sm font-bold"
                : "text-slate-400 hover:text-white"
            }`}
          >
            Khung Lưới
          </button>
        </div>
      </div>

      {/* SPLIT LAYOUT: CANVAS 3D NỔI BẬT NGAY ABOVE-THE-FOLD + SIDEBAR ĐIỀU KHIỂN */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Cột trái/chính: Khung Trưng Bày WebGL 3D Realtime */}
        <div
          ref={mountRef}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          onClick={handleCanvasClick}
          className={`${
            isFullscreen
              ? "fixed inset-0 z-50 h-screen w-screen rounded-none"
              : "lg:col-span-7 xl:col-span-8 h-[360px] sm:h-[480px] lg:h-[620px] w-full max-w-full rounded-3xl relative lg:sticky lg:top-28"
          } bg-gradient-to-b from-slate-950 via-slate-900 to-[#0B132B] border border-slate-800 overflow-hidden shadow-2xl cursor-grab active:cursor-grabbing select-none touch-none`}
        >
          {/* Header Info Overlay góc trên trái */}
          <div className="absolute top-3 left-3 sm:top-4 sm:left-4 z-10 space-y-0.5 sm:space-y-1 bg-slate-950/80 backdrop-blur-md p-2.5 sm:p-3.5 rounded-2xl border border-slate-800/80 shadow-xl pointer-events-none max-w-[calc(100%-1.5rem)] sm:max-w-sm">
            <div className="text-[10px] font-mono uppercase tracking-wider text-[#00F5D4] font-bold truncate">
              {activeTab === "builder"
                ? "🛠️ XƯỞNG LẮP GHÉP TỰ DO"
                : `LỚP ${currentMolecule.grade} • ${
                    CATEGORY_LABELS[currentMolecule.category] || currentMolecule.category.toUpperCase()
                  }`}
            </div>
            <h2 className="text-lg sm:text-2xl font-black text-white flex items-center gap-2 min-w-0">
              <span className="truncate">{currentMolecule.name}</span>
            </h2>
            <div className="text-[11px] sm:text-xs font-mono text-slate-300 font-semibold truncate flex items-center gap-1.5">
              {currentMolecule.formula === "Trống" ? (
                <span>Trống</span>
              ) : (
                <ChemFormula content={formatMoleculeFormulaTex(currentMolecule.formula)} />
              )}
              <span>•</span>
              <span className="truncate">{currentMolecule.iupacName}</span>
            </div>
          </div>

          {/* Thanh công cụ nhanh góc dưới trái */}
          <div className="absolute bottom-3 left-3 sm:bottom-4 sm:left-4 flex items-center gap-1 sm:gap-1.5 bg-slate-900/90 backdrop-blur-md p-1 sm:p-1.5 rounded-2xl border border-slate-800 shadow-xl">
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
            <span className="px-2 text-[10px] font-mono text-slate-400 hidden sm:inline">
              {zoomLevel}x
            </span>
            <div className="w-px h-4 bg-slate-800 mx-0.5" />
            <button
              type="button"
              onClick={handleToggleFullscreen}
              className={`p-2 rounded-xl transition cursor-pointer ${
                isFullscreen
                  ? "bg-[#00F5D4]/20 text-[#00F5D4] border border-[#00F5D4]/40"
                  : "text-slate-400 hover:text-white"
              }`}
              title={isFullscreen ? "Thu nhỏ (ESC)" : "Toàn màn hình (Trình chiếu lớp học)"}
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>
          </div>

          {/* Chú giải góc dưới phải (ẩn trên mobile nhỏ để tránh đè nút) */}
          <div className="hidden sm:block absolute bottom-4 right-4 pointer-events-none text-[10px] font-mono text-slate-400 bg-slate-950/80 px-2.5 py-1 rounded-xl border border-slate-800/80">
            🖱️ Kéo chuột xoay 360° • Click chọn nguyên tử
          </div>
        </div>

        {/* Cột phải: Sidebar Chọn Chất / Xưởng Lắp Ghép + Thông Số Hóa Học */}
        <div className="lg:col-span-5 xl:col-span-4 space-y-4 min-w-0 w-full">
          {/* PANEL 1A: BỘ LỌC & CHỌN PHÂN TỬ (THƯ VIỆN) */}
          {activeTab === "library" && (
            <div className="p-3.5 rounded-2xl bg-slate-900/85 border border-slate-800 space-y-3 shadow-lg">
              {/* Smart Search Input */}
              <div className="relative w-full min-w-0">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Tìm tên chất, công thức (VD: C6H12O6, alanin...)"
                  className="w-full pl-9 pr-8 py-2 rounded-xl bg-slate-950 border border-slate-800 focus:border-[#00F5D4] text-xs text-white placeholder:text-slate-500 outline-none transition"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white p-0.5 rounded-md cursor-pointer"
                    title="Xóa từ khóa"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Grade Filter Pills + Category */}
              <div className="flex flex-wrap items-center gap-1.5">
                <div className="flex flex-wrap items-center gap-1.5 bg-slate-950 p-1 rounded-xl border border-slate-800 text-[11px] min-h-[36px]">
                  {(
                    [
                      { value: "all", label: "Tất cả" },
                      { value: 10, label: "Lớp 10" },
                      { value: 11, label: "Lớp 11" },
                      { value: 12, label: "Lớp 12" },
                    ] as const
                  ).map((g) => (
                    <button
                      key={String(g.value)}
                      type="button"
                      onClick={() => setSelectedGrade(g.value)}
                      className={`px-2.5 py-1 rounded-lg font-bold transition cursor-pointer whitespace-nowrap shrink-0 ${
                        selectedGrade === g.value
                          ? "bg-[#00F5D4]/20 text-[#00F5D4] border border-[#00F5D4]/40"
                          : "border border-transparent text-slate-400 hover:text-white"
                      }`}
                    >
                      {g.label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-1.5 h-9 min-h-[36px] bg-slate-950 px-2.5 rounded-xl border border-slate-800 text-[11px] flex-1 min-w-[140px]">
                  <Filter className="w-3.5 h-3.5 text-[#00F5D4] shrink-0" />
                  <select
                    value={selectedCategory}
                    onChange={(e) => setSelectedCategory(e.target.value)}
                    className="h-full bg-slate-950 text-slate-200 font-semibold text-[11px] outline-none cursor-pointer w-full min-w-0"
                  >
                    {CATEGORY_FILTER_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
                <span>
                  Hiển thị <strong className="text-[#00F5D4]">{filteredMolecules.length}</strong> /{" "}
                  {MOLECULES_LIBRARY.length} hợp chất
                </span>
                {hasActiveFilter && (
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="px-2 py-0.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-300 text-[11px] font-bold transition cursor-pointer"
                  >
                    Xóa lọc
                  </button>
                )}
              </div>

              {/* Molecule Selector List */}
              {filteredMolecules.length > 0 ? (
                <div className="flex flex-wrap items-center gap-1.5 max-h-48 overflow-y-auto overflow-x-hidden pr-1 pb-1 scrollbar-thin">
                  {filteredMolecules.map((m) => {
                    const active = selectedMoleculeId === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => {
                          setSelectedMoleculeId(m.id);
                          setSelectedAtomIndex(null);
                        }}
                        className={`min-h-[38px] inline-flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer border max-w-full ${
                          active
                            ? "bg-[#00F5D4]/15 border-[#00F5D4] text-[#00F5D4] shadow-md shadow-[#00F5D4]/15"
                            : "bg-slate-950/90 border-slate-800 text-slate-300 hover:text-white hover:border-slate-700"
                        }`}
                      >
                        <span className="truncate">{m.name}</span>
                        <span className="font-mono text-[10px] px-1.5 py-0.5 rounded-md bg-slate-800 text-slate-300 shrink-0 inline-flex items-center">
                          <ChemFormula content={formatMoleculeFormulaTex(m.formula)} />
                        </span>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="flex flex-col sm:flex-row items-center justify-between gap-2 p-3 rounded-xl bg-slate-950/80 border border-dashed border-slate-800 text-xs text-slate-400">
                  <span>Không tìm thấy phân tử khớp bộ lọc.</span>
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="px-3 py-1.5 rounded-lg bg-[#00F5D4]/20 border border-[#00F5D4]/40 text-[#00F5D4] font-bold transition cursor-pointer whitespace-nowrap"
                  >
                    Xóa bộ lọc
                  </button>
                </div>
              )}
            </div>
          )}

          {/* PANEL 1B: DẢI CÔNG CỤ XƯỞNG LẮP GHÉP (BUILDER) */}
          {activeTab === "builder" && (
            <div className="p-3.5 rounded-2xl bg-slate-900/90 border border-amber-500/30 space-y-3 shadow-xl">
              <div className="space-y-2 pb-2.5 border-b border-slate-800">
                <span className="text-xs text-amber-300 font-bold flex items-center gap-1.5">
                  <Plus className="w-3.5 h-3.5 shrink-0" /> Thêm nguyên tử:
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  {(["C", "H", "O", "N", "Cl", "S"] as const).map((el) => {
                    const colorHex = `#${(ELEMENT_COLORS[el] ?? 0xffffff).toString(16).padStart(6, "0")}`;
                    const isCarbon = el === "C";
                    return (
                      <button
                        key={el}
                        type="button"
                        onClick={() => handleAddAtom(el)}
                        className={`px-2.5 py-1.5 rounded-xl border text-xs font-black transition flex items-center gap-1 cursor-pointer hover:scale-105 shadow-sm ${
                          isCarbon
                            ? "bg-slate-800 border-slate-600 text-slate-100 hover:border-cyan-400"
                            : ""
                        }`}
                        style={
                          isCarbon
                            ? undefined
                            : {
                                backgroundColor: `${colorHex}20`,
                                borderColor: colorHex,
                                color: el === "H" ? "#e2e8f0" : colorHex,
                              }
                        }
                      >
                        <span>+{el}</span>
                        <span className="text-[10px] opacity-80">({ELEMENT_PROPERTIES[el].name})</span>
                      </button>
                    );
                  })}
                </div>
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  <button
                    type="button"
                    onClick={handleAutoHydrogens}
                    className="px-2.5 py-1.5 rounded-xl bg-teal-500/20 hover:bg-teal-500/30 border border-teal-500/50 text-teal-300 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-sm"
                    title="Tự động gắn thêm Hydrogen vào các vị trí hóa trị chưa bão hòa"
                  >
                    <Wand2 className="w-3.5 h-3.5 shrink-0" />
                    <span>Bão Hòa Hydrogen</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDeleteSelectedAtom}
                    disabled={selectedAtomIndex === null}
                    className={`px-2.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                      selectedAtomIndex !== null
                        ? "bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500 text-rose-300 cursor-pointer"
                        : "bg-slate-800/40 text-slate-600 border border-slate-800 cursor-not-allowed"
                    }`}
                  >
                    <Trash2 className="w-3.5 h-3.5 shrink-0" />
                    <span>Xóa Nguyên Tử</span>
                  </button>
                </div>
              </div>

              {/* Thanh tạo liên kết & Mẫu nhanh */}
              <div className="space-y-2 text-xs">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-slate-400 font-bold flex items-center gap-1 w-full">
                    <LinkIcon className="w-3.5 h-3.5 text-indigo-400 shrink-0" /> Nối liên kết:
                  </span>
                  <select
                    value={bondFromIndex !== null ? bondFromIndex : ""}
                    onChange={(e) => setBondFromIndex(Number(e.target.value))}
                    className="h-8 bg-slate-950 border border-slate-700 rounded-lg px-2 text-white text-xs outline-none min-w-0 flex-1"
                  >
                    {builderAtoms.map((a, i) => (
                      <option key={i} value={i}>
                        {a.name} ({a.element})
                      </option>
                    ))}
                  </select>
                  <span className="text-slate-500 shrink-0">với</span>
                  <select
                    value={bondToIndex !== null ? bondToIndex : ""}
                    onChange={(e) => setBondToIndex(Number(e.target.value))}
                    className="h-8 bg-slate-950 border border-slate-700 rounded-lg px-2 text-white text-xs outline-none min-w-0 flex-1"
                  >
                    {builderAtoms.map((a, i) => (
                      <option key={i} value={i}>
                        {a.name} ({a.element})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <select
                    value={bondOrderToAdd}
                    onChange={(e) => setBondOrderToAdd(Number(e.target.value) as 1 | 2 | 3)}
                    className="h-8 bg-slate-950 border border-slate-700 rounded-lg px-2 text-white text-xs outline-none min-w-0 flex-1"
                  >
                    <option value={1}>Liên kết đơn (-)</option>
                    <option value={2}>Liên kết đôi (=)</option>
                    <option value={3}>Liên kết ba (≡)</option>
                  </select>
                  <button
                    type="button"
                    onClick={handleCreateBond}
                    className="h-8 px-3 rounded-lg bg-indigo-600 hover:bg-indigo-700 border border-indigo-500 text-white font-bold transition cursor-pointer inline-flex items-center justify-center shrink-0 whitespace-nowrap"
                  >
                    Nối
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  <span className="text-slate-500">Mẫu:</span>
                  <button
                    type="button"
                    onClick={() => handleLoadPreset("methane")}
                    className="px-2.5 py-1 rounded-lg bg-slate-800 border border-slate-600 text-slate-100 hover:border-cyan-400 text-[11px] transition cursor-pointer"
                  >
                    <ChemFormula content="\ce{CH4}" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleLoadPreset("ethanol")}
                    className="px-2.5 py-1 rounded-lg bg-slate-800 border border-slate-600 text-slate-100 hover:border-cyan-400 text-[11px] transition cursor-pointer"
                  >
                    <ChemFormula content="\ce{C2H5OH}" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleLoadPreset("water")}
                    className="px-2.5 py-1 rounded-lg bg-slate-800 border border-slate-600 text-slate-100 hover:border-cyan-400 text-[11px] transition cursor-pointer"
                  >
                    <ChemFormula content="\ce{H2O}" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleLoadPreset("clear")}
                    className="px-2.5 py-1 rounded-lg bg-slate-800 border border-slate-700 hover:border-rose-500/50 hover:bg-rose-950/40 text-rose-400 text-[11px] transition cursor-pointer"
                  >
                    Xóa Hết
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Card Thông Số Phân Tử */}
          <div className="p-4 sm:p-5 rounded-3xl bg-slate-900/80 border border-slate-800 space-y-3">
            <h3 className="text-sm font-bold text-white flex flex-wrap items-center justify-between gap-2">
              <span className="flex items-center gap-2">
                <Info className="w-4 h-4 text-[#00F5D4] shrink-0" />
                Đặc Điểm Cấu Trúc
              </span>
              {activeTab === "builder" && (
                <button
                  type="button"
                  onClick={handleAskAiAnalyze}
                  disabled={isAnalyzing || builderAtoms.length === 0}
                  className="px-2.5 py-1 rounded-xl bg-purple-500/20 hover:bg-purple-500/30 border border-purple-500/40 text-purple-300 text-[11px] font-bold flex items-center gap-1 transition cursor-pointer disabled:opacity-60 whitespace-nowrap"
                >
                  <Bot className="w-3.5 h-3.5 shrink-0" />
                  <span>{isAnalyzing ? "Đang hỏi AI..." : "Hỏi AI Định Danh"}</span>
                </button>
              )}
            </h3>

            <div className="space-y-2 text-xs font-mono">
              <div className="flex items-start justify-between gap-3 p-2.5 rounded-xl bg-slate-950/70 border border-slate-800/70">
                <span className="text-slate-400 shrink-0">Hình học VSEPR:</span>
                <strong className="text-[#00F5D4] text-right break-words whitespace-normal leading-relaxed">
                  {currentMolecule.geometry}
                </strong>
              </div>

              <div className="flex items-start justify-between gap-3 p-2.5 rounded-xl bg-slate-950/70 border border-slate-800/70">
                <span className="text-slate-400 shrink-0">Góc liên kết:</span>
                <strong className="text-amber-300 text-right break-words whitespace-normal leading-relaxed">
                  {currentMolecule.bondAngle}
                </strong>
              </div>

              <div className="flex items-start justify-between gap-3 p-2.5 rounded-xl bg-slate-950/70 border border-slate-800/70">
                <span className="text-slate-400 shrink-0">Độ phân cực:</span>
                <strong className="text-cyan-300 text-right break-words whitespace-normal leading-relaxed">
                  {currentMolecule.polarity}
                </strong>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-950/70 border border-slate-800/70">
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
            {aiAnalysis === "__AUTH_REQUIRED__" ? (
              <div className="p-3.5 rounded-2xl bg-amber-950/40 border border-amber-500/40 text-xs text-amber-200 space-y-2 animate-in fade-in">
                <div className="font-bold text-amber-300 flex items-center gap-1.5">
                  <Bot className="w-4 h-4" />
                  <span>Tính năng dành cho thành viên</span>
                </div>
                <p className="text-[11px] leading-relaxed">
                  Khách vãng lai có thể lắp ghép 3D tự do. Để dùng Gia sư AI định danh phân tử, bạn hãy đăng nhập miễn phí nhé!
                </p>
                <Link
                  href="/auth/login?callbackUrl=/student/molecular-3d"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#00F5D4] text-slate-950 font-bold text-[11px] transition hover:bg-[#1efadb]"
                >
                  Đăng nhập ngay
                </Link>
              </div>
            ) : (
              aiAnalysis && (
                <div className="p-3.5 rounded-2xl bg-purple-950/40 border border-purple-500/40 text-xs text-purple-200 space-y-1.5 animate-in fade-in">
                  <div className="font-bold text-purple-300 flex items-center gap-1.5">
                    <Bot className="w-4 h-4" />
                    <span>Nhận định từ Gia Sư AI:</span>
                  </div>
                  <div className="text-[11px] leading-relaxed">
                    <ChemFormula content={aiAnalysis} />
                  </div>
                </div>
              )
            )}

            <div className="p-3 rounded-2xl bg-cyan-950/30 border border-cyan-500/30 text-[11px] text-cyan-200 leading-relaxed">
              💡 <strong>Ứng dụng &amp; Thi THPT: </strong>
              {currentMolecule.applications}
            </div>
          </div>

          {/* Card Soi Nguyên Tử Được Click Chọn (Atom Inspector) */}
          <div className="p-4 sm:p-5 rounded-3xl bg-slate-900/80 border border-slate-800 space-y-3">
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
                    className="w-10 h-10 rounded-xl flex items-center justify-center font-black text-lg shadow-lg shrink-0"
                    style={{
                      backgroundColor: `#${(ELEMENT_COLORS[selectedAtom.element] || 0xffffff).toString(16).padStart(6, "0")}25`,
                      color: `#${(ELEMENT_COLORS[selectedAtom.element] || 0xffffff).toString(16).padStart(6, "0")}`,
                      border: `1.5px solid #${(ELEMENT_COLORS[selectedAtom.element] || 0xffffff).toString(16).padStart(6, "0")}`,
                    }}
                  >
                    {selectedAtom.element}
                  </div>
                  <div className="min-w-0">
                    <h5 className="text-sm font-bold text-white truncate">{selectedAtom.name}</h5>
                    <span className="text-[10px] text-slate-400 font-mono block truncate">
                      Hóa trị {selectedAtom.valence} • ({selectedAtom.x}, {selectedAtom.y}, {selectedAtom.z})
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
              <div className="p-5 rounded-2xl bg-slate-950/60 border border-dashed border-slate-800 text-center text-xs text-slate-500">
                <p>Bấm trực tiếp vào bất kỳ quả cầu nguyên tử nào trên màn hình 3D để soi độ âm điện và tọa độ liên kết.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
