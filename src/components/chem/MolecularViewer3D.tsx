"use client";

import React, { useEffect, useRef, useState, useMemo } from "react";
import * as THREE from "three";
import {
  CATEGORY_LABELS,
  CATEGORY_FILTER_OPTIONS,
  ELEMENT_COLORS,
  ELEMENT_RADII,
  ELEMENT_PROPERTIES,
  MOLECULES_LIBRARY,
  normalizeViText,
  computeIdealCameraZ,
  buildCustomMoleculeDefinition,
  type DisplayMode,
  type AtomElement,
  type MoleculeCategory,
  type AtomData,
  type BondData,
  type MoleculeDefinition,
} from "./molecular-presets";
import {
  mountMolecularScene,
  disposeGroupMaterials,
  getCachedGeometry,
  addAtomMeshesToGroup,
} from "./molecular-three-scene";
import { useMolecularBuilder } from "./useMolecularBuilder";
import { MolecularTopBar, MolecularCanvasHud } from "./MolecularToolbar";
import { MolecularLibraryPanel } from "./MolecularLibraryPanel";
import { MolecularBuilderPanel } from "./MolecularBuilderPanel";
import { MolecularInfoPanel } from "./MolecularInfoPanel";

export {
  CATEGORY_LABELS,
  CATEGORY_FILTER_OPTIONS,
  ELEMENT_COLORS,
  ELEMENT_RADII,
  ELEMENT_PROPERTIES,
  MOLECULES_LIBRARY,
};
export type {
  DisplayMode,
  AtomElement,
  MoleculeCategory,
  AtomData,
  BondData,
  MoleculeDefinition,
};

function getElementHexColor(el: string): string {
  return `#${(ELEMENT_COLORS[el] ?? 0xffffff).toString(16).padStart(6, "0")}`;
}

interface MolecularViewer3DProps {
  initialMoleculeId?: string;
  className?: string;
}

export function MolecularViewer3D({
  initialMoleculeId = "h2o",
  className = "",
}: MolecularViewer3DProps) {
  const stageWrapperRef = useRef<HTMLDivElement | null>(null);
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [activeTab, setActiveTab] = useState<"library" | "builder">("library");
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

  const builder = useMolecularBuilder({ selectedAtomIndex, setSelectedAtomIndex });

  useEffect(() => {
    autoRotateRef.current = autoRotate;
  }, [autoRotate]);

  useEffect(() => {
    const handleFullscreenChange = () => {
      if (!document.fullscreenElement) setIsFullscreen(false);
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
    const el = stageWrapperRef.current;
    if (!el) return;
    if (!isFullscreen) {
      setIsFullscreen(true);
      if (el.requestFullscreen) {
        try {
          await el.requestFullscreen();
        } catch {
          setIsFullscreen(true);
        }
      }
    } else {
      setIsFullscreen(false);
      if (document.fullscreenElement && document.exitFullscreen) {
        try {
          await document.exitFullscreen();
        } catch {
          setIsFullscreen(false);
        }
      }
    }
  };

  const filteredMolecules = useMemo(() => {
    const q = normalizeViText(searchQuery.trim());
    return MOLECULES_LIBRARY.filter((m) => {
      if (selectedGrade !== "all" && m.grade !== selectedGrade) return false;
      if (selectedCategory !== "all" && m.category !== selectedCategory) return false;
      if (!q) return true;
      return normalizeViText(
        `${m.name} ${m.formula} ${m.iupacName} ${m.description} ${m.id} ${m.applications}`
      ).includes(q);
    });
  }, [searchQuery, selectedGrade, selectedCategory]);

  const currentMolecule: MoleculeDefinition = useMemo(() => {
    if (activeTab === "builder") {
      return buildCustomMoleculeDefinition(builder.builderAtoms, builder.builderBonds);
    }
    return MOLECULES_LIBRARY.find((m) => m.id === selectedMoleculeId) || MOLECULES_LIBRARY[0];
  }, [activeTab, selectedMoleculeId, builder.builderAtoms, builder.builderBonds]);

  const currentAtomsRef = useRef<AtomData[]>(currentMolecule.atoms);
  currentAtomsRef.current = currentMolecule.atoms;

  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const moleculeGroupRef = useRef<THREE.Group | null>(null);
  const geometryCacheRef = useRef<Map<string, THREE.BufferGeometry>>(new Map());
  const isDraggingRef = useRef(false);
  const previousMousePositionRef = useRef({ x: 0, y: 0 });

  // 1. Mount Three.js WebGL Canvas
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;
    const handles = mountMolecularScene(
      container,
      autoRotateRef,
      isDraggingRef,
      geometryCacheRef.current
    );
    cameraRef.current = handles.camera;
    moleculeGroupRef.current = handles.moleculeGroup;
    return () => handles.cleanup();
  }, []);

  // Bounding Sphere Auto-Framing khi chuyển phân tử hoặc đổi Tab
  useEffect(() => {
    const idealZ = computeIdealCameraZ(currentAtomsRef.current);
    baseCameraZRef.current = idealZ;
    if (cameraRef.current) {
      cameraRef.current.position.set(0, 0, idealZ);
      setZoomLevel(1);
    }
    if (moleculeGroupRef.current && activeTab === "library") {
      moleculeGroupRef.current.rotation.set(0, 0, 0);
    }
  }, [currentMolecule.id, activeTab]);

  // 2. Dựng Mô Hình 3D (Shared Geometry Cache & Material Disposal)
  useEffect(() => {
    const group = moleculeGroupRef.current;
    if (!group) return;
    disposeGroupMaterials(group);

    const isSpaceFill = displayMode === "space-fill";
    const isWireframe = displayMode === "wireframe";
    const geoCache = geometryCacheRef.current;

    addAtomMeshesToGroup(group, currentMolecule.atoms, geoCache, isSpaceFill, isWireframe, selectedAtomIndex);

    if (!isSpaceFill) {
      const unitCylinderGeo = getCachedGeometry(
        geoCache,
        "unit-cylinder-16",
        () => new THREE.CylinderGeometry(1, 1, 1, 16)
      );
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
          quaternion.setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI);
        } else if (dot > 0.9999) {
          quaternion.identity();
        } else {
          quaternion.setFromUnitVectors(upAxis, direction);
        }

        const refVec = Math.abs(direction.z) < 0.9 ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(1, 0, 0);
        const perpAxis = new THREE.Vector3().crossVectors(direction, refVec).normalize();

        const createCylinder = (offsetVec: THREE.Vector3) => {
          const cylinderMat = new THREE.MeshStandardMaterial({
            color: bond.order === 1.5 ? 0x60a5fa : 0x94a3b8,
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
          createCylinder(perpAxis.clone().multiplyScalar(0.09));
          createCylinder(perpAxis.clone().multiplyScalar(-0.09));
        } else if (bondCount === 3) {
          createCylinder(new THREE.Vector3(0, 0, 0));
          createCylinder(perpAxis.clone().multiplyScalar(0.14));
          createCylinder(perpAxis.clone().multiplyScalar(-0.14));
        }
      });
    }
  }, [currentMolecule, displayMode, selectedAtomIndex]);

  const rotateFromPoint = (clientX: number, clientY: number) => {
    if (!isDraggingRef.current || !moleculeGroupRef.current) return;
    moleculeGroupRef.current.rotation.y += (clientX - previousMousePositionRef.current.x) * 0.01;
    moleculeGroupRef.current.rotation.x += (clientY - previousMousePositionRef.current.y) * 0.01;
    previousMousePositionRef.current = { x: clientX, y: clientY };
  };

  const handleCanvasClick = (e: React.MouseEvent) => {
    if (!mountRef.current || !cameraRef.current || !moleculeGroupRef.current) return;
    const rect = mountRef.current.getBoundingClientRect();
    const mouse = new THREE.Vector2(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      -((e.clientY - rect.top) / rect.height) * 2 + 1
    );
    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(mouse, cameraRef.current);
    const hit = raycaster
      .intersectObjects(moleculeGroupRef.current.children, true)
      .find((i) => i.object.userData?.atomIndex !== undefined);

    if (hit) {
      const atomIdx = hit.object.userData.atomIndex as number;
      setSelectedAtomIndex(atomIdx);
      if (activeTab === "builder") {
        if (builder.bondFromIndex === null) builder.setBondFromIndex(atomIdx);
        else if (builder.bondFromIndex !== atomIdx) builder.setBondToIndex(atomIdx);
      }
      return;
    }
    setSelectedAtomIndex(null);
  };

  const handleZoom = (delta: number) => {
    if (!cameraRef.current) return;
    const newZ = cameraRef.current.position.z + delta * 0.8;
    if (newZ >= 2.0 && newZ <= 24) {
      cameraRef.current.position.z = newZ;
      setZoomLevel(Number((baseCameraZRef.current / newZ).toFixed(1)));
    }
  };

  const handleResetView = () => {
    moleculeGroupRef.current?.rotation.set(0, 0, 0);
    const idealZ = computeIdealCameraZ(currentMolecule.atoms);
    baseCameraZRef.current = idealZ;
    if (cameraRef.current) {
      cameraRef.current.position.set(0, 0, idealZ);
      setZoomLevel(1);
    }
    setSelectedAtomIndex(null);
  };

  const selectedAtom = selectedAtomIndex !== null ? currentMolecule.atoms[selectedAtomIndex] : null;
  const hasActiveFilter = searchQuery.trim() !== "" || selectedGrade !== "all" || selectedCategory !== "all";

  return (
    <div className={`space-y-4 mb-4 w-full max-w-full overflow-x-hidden ${className}`}>
      <MolecularTopBar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        displayMode={displayMode}
        onDisplayModeChange={setDisplayMode}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <div
          ref={stageWrapperRef}
          className={`${
            isFullscreen
              ? "fixed inset-0 z-50 h-screen w-screen rounded-none"
              : "lg:col-span-7 xl:col-span-8 h-[360px] sm:h-[480px] lg:h-[620px] w-full max-w-full rounded-3xl relative lg:sticky lg:top-28"
          } surface-optical border border-line-strong overflow-hidden select-none`}
        >
          <div
            ref={mountRef}
            onMouseDown={(e) => {
              isDraggingRef.current = true;
              previousMousePositionRef.current = { x: e.clientX, y: e.clientY };
            }}
            onMouseMove={(e) => rotateFromPoint(e.clientX, e.clientY)}
            onMouseUp={() => { isDraggingRef.current = false; }}
            onMouseLeave={() => { isDraggingRef.current = false; }}
            onTouchStart={(e) => {
              if (e.touches.length === 1) {
                isDraggingRef.current = true;
                previousMousePositionRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
              }
            }}
            onTouchMove={(e) => {
              if (e.touches.length === 1) rotateFromPoint(e.touches[0].clientX, e.touches[0].clientY);
            }}
            onTouchEnd={() => { isDraggingRef.current = false; }}
            onClick={handleCanvasClick}
            className="absolute inset-0 h-full w-full cursor-grab active:cursor-grabbing touch-none"
          />
          <MolecularCanvasHud
            activeTab={activeTab}
            currentMolecule={currentMolecule}
            autoRotate={autoRotate}
            onToggleAutoRotate={() => setAutoRotate((prev) => !prev)}
            onResetView={handleResetView}
            onZoom={handleZoom}
            zoomLevel={zoomLevel}
            isFullscreen={isFullscreen}
            onToggleFullscreen={handleToggleFullscreen}
          />
        </div>

        <div className="lg:col-span-5 xl:col-span-4 space-y-4 min-w-0 w-full">
          {activeTab === "library" && (
            <MolecularLibraryPanel
              searchQuery={searchQuery}
              onSearchQueryChange={setSearchQuery}
              selectedGrade={selectedGrade}
              onSelectGrade={setSelectedGrade}
              selectedCategory={selectedCategory}
              onSelectCategory={setSelectedCategory}
              filteredMolecules={filteredMolecules}
              selectedMoleculeId={selectedMoleculeId}
              onSelectMolecule={(id) => {
                setSelectedMoleculeId(id);
                setSelectedAtomIndex(null);
              }}
              hasActiveFilter={hasActiveFilter}
              onResetFilters={() => {
                setSearchQuery("");
                setSelectedGrade("all");
                setSelectedCategory("all");
              }}
            />
          )}

          {activeTab === "builder" && (
            <MolecularBuilderPanel
              builderAtoms={builder.builderAtoms}
              selectedAtomIndex={selectedAtomIndex}
              bondFromIndex={builder.bondFromIndex}
              bondToIndex={builder.bondToIndex}
              bondOrderToAdd={builder.bondOrderToAdd}
              getElementHexColor={getElementHexColor}
              onAddAtom={builder.handleAddAtom}
              onAutoHydrogens={builder.handleAutoHydrogens}
              onDeleteSelectedAtom={builder.handleDeleteSelectedAtom}
              onBondFromChange={builder.setBondFromIndex}
              onBondToChange={builder.setBondToIndex}
              onBondOrderChange={builder.setBondOrderToAdd}
              onCreateBond={builder.handleCreateBond}
              onLoadPreset={builder.handleLoadPreset}
            />
          )}

          <MolecularInfoPanel
            activeTab={activeTab}
            currentMolecule={currentMolecule}
            selectedAtom={selectedAtom}
            builderAtomsCount={builder.builderAtoms.length}
            isAnalyzing={builder.isAnalyzing}
            aiAnalysis={builder.aiAnalysis}
            onAskAiAnalyze={() => void builder.handleAskAiAnalyze(currentMolecule)}
            getElementHexColor={getElementHexColor}
          />
        </div>
      </div>
    </div>
  );
}
