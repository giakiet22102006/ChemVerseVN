import type { MutableRefObject } from "react";
import * as THREE from "three";
import { ELEMENT_COLORS, ELEMENT_RADII, type AtomData } from "./molecular-presets";

export interface MolecularSceneHandles {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  renderer: THREE.WebGLRenderer;
  moleculeGroup: THREE.Group;
  cleanup: () => void;
}

export function getCachedGeometry(
  geoCache: Map<string, THREE.BufferGeometry>,
  key: string,
  factory: () => THREE.BufferGeometry
): THREE.BufferGeometry {
  let geo = geoCache.get(key);
  if (!geo) {
    geo = factory();
    geoCache.set(key, geo);
  }
  return geo;
}

export function addAtomMeshesToGroup(
  group: THREE.Group,
  atoms: AtomData[],
  geoCache: Map<string, THREE.BufferGeometry>,
  isSpaceFill: boolean,
  isWireframe: boolean,
  selectedAtomIndex: number | null
): void {
  const sphereSegments = atoms.length > 30 ? 16 : 24;
  atoms.forEach((atom, idx) => {
    const radii = ELEMENT_RADII[atom.element] || { ball: 0.5, space: 1.0 };
    const radius = isSpaceFill ? radii.space : isWireframe ? radii.ball * 0.4 : radii.ball;
    const sphereGeo = getCachedGeometry(
      geoCache,
      `sphere-${radius.toFixed(3)}-${sphereSegments}`,
      () => new THREE.SphereGeometry(radius, sphereSegments, sphereSegments)
    );
    const isSelected = selectedAtomIndex === idx;
    const sphereMat = new THREE.MeshStandardMaterial({
      color: isSelected ? 0x00f5d4 : ELEMENT_COLORS[atom.element] || 0xffffff,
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

    if (isSelected) {
      const ringGeo = getCachedGeometry(
        geoCache,
        `ring-${(radius + 0.1).toFixed(3)}-${(radius + 0.18).toFixed(3)}`,
        () => new THREE.RingGeometry(radius + 0.1, radius + 0.18, 24)
      );
      const ring = new THREE.Mesh(
        ringGeo,
        new THREE.MeshBasicMaterial({ color: 0x00f5d4, side: THREE.DoubleSide, transparent: true, opacity: 0.8 })
      );
      ring.position.set(atom.x, atom.y, atom.z);
      group.add(ring);
    }
  });
}

export function disposeGroupMaterials(group: THREE.Group): void {
  while (group.children.length > 0) {
    const child = group.children[0] as THREE.Mesh;
    if (Array.isArray(child.material)) child.material.forEach((m) => m.dispose());
    else child.material?.dispose();
    group.remove(child);
  }
}

export function mountMolecularScene(
  container: HTMLDivElement,
  autoRotateRef: MutableRefObject<boolean>,
  isDraggingRef: MutableRefObject<boolean>,
  geometryCache: Map<string, THREE.BufferGeometry>
): MolecularSceneHandles {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(
    45,
    container.clientWidth / Math.max(1, container.clientHeight),
    0.1,
    1000
  );
  camera.position.set(0, 0, 7);

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setSize(container.clientWidth, container.clientHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;

  const canvas = renderer.domElement;
  canvas.style.display = "block";
  canvas.style.width = "100%";
  canvas.style.height = "100%";
  container.appendChild(canvas);

  scene.add(new THREE.AmbientLight(0xffffff, 0.9));
  const dirLight1 = new THREE.DirectionalLight(0x00f5d4, 1.8);
  dirLight1.position.set(5, 8, 7);
  scene.add(dirLight1);

  const dirLight2 = new THREE.DirectionalLight(0xff2a85, 1.2);
  dirLight2.position.set(-6, -4, -5);
  scene.add(dirLight2);

  const pointLight = new THREE.PointLight(0xffffff, 1.5, 30);
  pointLight.position.set(0, 0, 8);
  scene.add(pointLight);

  const moleculeGroup = new THREE.Group();
  scene.add(moleculeGroup);

  let animFrameId: number | null = null;
  const animate = () => {
    if (document.hidden) {
      animFrameId = null;
      return;
    }
    animFrameId = requestAnimationFrame(animate);
    if (autoRotateRef.current && !isDraggingRef.current) {
      moleculeGroup.rotation.y += 0.008;
    }
    renderer.render(scene, camera);
  };
  const startAnimation = () => {
    if (animFrameId === null && !document.hidden) {
      animate();
    }
  };
  const stopAnimation = () => {
    if (animFrameId !== null) {
      cancelAnimationFrame(animFrameId);
      animFrameId = null;
    }
  };
  const handleVisibilityChange = () => {
    if (document.hidden) stopAnimation();
    else startAnimation();
  };
  document.addEventListener("visibilitychange", handleVisibilityChange);
  startAnimation();

  const handleResize = () => {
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

  const cleanup = () => {
    window.removeEventListener("resize", handleResize);
    document.removeEventListener("visibilitychange", handleVisibilityChange);
    resizeObserver?.disconnect();
    stopAnimation();
    moleculeGroup.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (Array.isArray(mesh.material)) mesh.material.forEach((m) => m.dispose());
      else mesh.material?.dispose();
    });
    geometryCache.forEach((geo) => geo.dispose());
    geometryCache.clear();
    renderer.dispose();
    if (canvas.parentNode === container) {
      container.removeChild(canvas);
    }
  };

  return { scene, camera, renderer, moleculeGroup, cleanup };
}
