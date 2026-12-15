"use client";

import React, { useEffect, useRef } from "react";
import * as THREE from "three";
import type { HeroShowcaseItem } from "./hero-molecules";

export interface HeroMoleculeCanvasProps {
  item: HeroShowcaseItem;
  onContextLost?: () => void;
  onReady?: () => void;
  className?: string;
}

interface SceneHandles {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  renderer: THREE.WebGLRenderer;
  pivot: THREE.Group;
  moleculeGroup: THREE.Group | null;
  isLowEnd: boolean;
  setTargetRotation: (pitchX: number, yawY: number) => void;
  triggerPopIn: () => void;
}

/** Tạo texture bóng tiếp xúc mềm bằng Canvas 2D — chi phí GPU bằng 0 so với shadowMap. */
function createContactShadowTexture(): THREE.CanvasTexture | null {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  const grad = ctx.createRadialGradient(128, 128, 6, 128, 128, 124);
  grad.addColorStop(0, "rgba(15, 23, 42, 0.16)");
  grad.addColorStop(0.55, "rgba(15, 23, 42, 0.06)");
  grad.addColorStop(1, "rgba(15, 23, 42, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

/** Dọn sạch toàn bộ geometry và material bên trong một Group để tránh rò rỉ VRAM. */
function disposeGroup(group: THREE.Group): void {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();

  group.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      if (obj.geometry) geometries.add(obj.geometry);
      if (Array.isArray(obj.material)) {
        obj.material.forEach((mat) => materials.add(mat));
      } else if (obj.material) {
        materials.add(obj.material);
      }
    }
  });

  geometries.forEach((geo) => geo.dispose());
  materials.forEach((mat) => mat.dispose());
}

/** Dựng một ống trụ nối giữa hai điểm A và B, hỗ trợ dịch song song cho liên kết đôi / vòng thơm. */
function createBondCylinder(
  a: THREE.Vector3,
  b: THREE.Vector3,
  radius: number,
  radialSegments: number,
  material: THREE.Material,
  offsetVec?: THREE.Vector3,
): THREE.Mesh {
  const dir = new THREE.Vector3().subVectors(b, a);
  const length = dir.length();
  const geo = new THREE.CylinderGeometry(radius, radius, length, radialSegments, 1);
  const mesh = new THREE.Mesh(geo, material);

  const mid = new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5);
  if (offsetVec) mid.add(offsetVec);
  mesh.position.copy(mid);

  const up = new THREE.Vector3(0, 1, 0);
  const normalized = dir.clone().normalize();
  mesh.quaternion.setFromUnitVectors(up, normalized);
  return mesh;
}

/** Dựng cây mesh 3D cho một phân tử trong HERO_SHOWCASE_ITEMS. */
function buildMoleculeGroup(item: HeroShowcaseItem, isLowEnd: boolean): THREE.Group {
  const group = new THREE.Group();
  const sphereSegments = isLowEnd ? 14 : 28;
  const bondSegments = isLowEnd ? 8 : 14;

  // Tái sử dụng material theo mã màu để giảm số lượng shader program / state change
  const atomMaterialCache = new Map<string, THREE.Material>();
  const getAtomMaterial = (colorHex: string): THREE.Material => {
    const cached = atomMaterialCache.get(colorHex);
    if (cached) return cached;

    const color = new THREE.Color(colorHex);
    const mat = isLowEnd
      ? new THREE.MeshStandardMaterial({
          color,
          roughness: 0.28,
          metalness: 0.08,
        })
      : new THREE.MeshPhysicalMaterial({
          color,
          roughness: 0.22,
          metalness: 0.08,
          clearcoat: 0.45,
          clearcoatRoughness: 0.18,
        });
    atomMaterialCache.set(colorHex, mat);
    return mat;
  };

  // 1. Nguyên tử (hình cầu)
  const atomPositions: THREE.Vector3[] = [];
  for (const atom of item.atoms) {
    const pos = new THREE.Vector3(atom.x, atom.y, atom.z);
    atomPositions.push(pos);
    const geo = new THREE.SphereGeometry(atom.radius, sphereSegments, sphereSegments);
    const mesh = new THREE.Mesh(geo, getAtomMaterial(atom.colorHex));
    mesh.position.copy(pos);
    group.add(mesh);
  }

  // 2. Liên kết (cộng hóa trị, vòng thơm 1.5, liên kết ion, phối trí) — tạo lazy để không rò rỉ Material chưa gắn mesh
  let covalentMat: THREE.MeshStandardMaterial | null = null;
  let aromaticAccentMat: THREE.MeshStandardMaterial | null = null;
  let ionicMat: THREE.MeshStandardMaterial | null = null;
  let coordMat: THREE.MeshStandardMaterial | null = null;

  const getCovalentMat = () => {
    if (!covalentMat) {
      covalentMat = new THREE.MeshStandardMaterial({
        color: 0x94a3b8,
        roughness: 0.36,
        metalness: 0.12,
      });
    }
    return covalentMat;
  };
  const getAromaticAccentMat = () => {
    if (!aromaticAccentMat) {
      aromaticAccentMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(item.accentHex),
        roughness: 0.3,
        metalness: 0.1,
        transparent: true,
        opacity: 0.72,
      });
    }
    return aromaticAccentMat;
  };
  const getIonicMat = () => {
    if (!ionicMat) {
      ionicMat = new THREE.MeshStandardMaterial({
        color: 0xcbd5e1,
        roughness: 0.45,
        metalness: 0.05,
        transparent: true,
        opacity: 0.68,
      });
    }
    return ionicMat;
  };
  const getCoordMat = () => {
    if (!coordMat) {
      coordMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(item.accentHex),
        roughness: 0.32,
        metalness: 0.14,
        transparent: true,
        opacity: 0.76,
      });
    }
    return coordMat;
  };

  const worldZ = new THREE.Vector3(0, 0, 1);
  const worldY = new THREE.Vector3(0, 1, 0);

  for (const bond of item.bonds) {
    const a = atomPositions[bond.a];
    const b = atomPositions[bond.b];

    if (bond.order === "ionic") {
      group.add(createBondCylinder(a, b, 0.036, bondSegments, getIonicMat()));
      continue;
    }

    if (bond.order === "coord") {
      group.add(createBondCylinder(a, b, 0.052, bondSegments, getCoordMat()));
      continue;
    }

    if (bond.order === 1.5) {
      const dir = new THREE.Vector3().subVectors(b, a).normalize();
      const perp = new THREE.Vector3().crossVectors(dir, worldZ);
      if (perp.lengthSq() < 0.001) perp.crossVectors(dir, worldY);
      perp.normalize();
      // Dịch nhẹ về phía tâm vòng thơm để hiện rõ hệ liên hợp pi
      const mid = new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5);
      if (perp.dot(mid) > 0) perp.negate();

      group.add(
        createBondCylinder(a, b, 0.068, bondSegments, getCovalentMat(), perp.clone().multiplyScalar(-0.045)),
      );
      group.add(
        createBondCylinder(
          a,
          b,
          0.038,
          bondSegments,
          getAromaticAccentMat(),
          perp.clone().multiplyScalar(0.085),
        ),
      );
      continue;
    }

    if (bond.order === 2) {
      const dir = new THREE.Vector3().subVectors(b, a).normalize();
      const perp = new THREE.Vector3().crossVectors(dir, worldZ);
      if (perp.lengthSq() < 0.001) perp.crossVectors(dir, worldY);
      perp.normalize().multiplyScalar(0.065);
      group.add(createBondCylinder(a, b, 0.052, bondSegments, getCovalentMat(), perp));
      group.add(createBondCylinder(a, b, 0.052, bondSegments, getCovalentMat(), perp.clone().negate()));
      continue;
    }

    group.add(createBondCylinder(a, b, 0.068, bondSegments, getCovalentMat()));
  }

  // 3. Đám mây cặp electron tự do (cho H2O)
  if (item.lonePairs && item.lonePairs.length > 0) {
    const lobeGeo = new THREE.SphereGeometry(0.46, sphereSegments, sphereSegments);
    lobeGeo.scale(0.76, 1.38, 0.76);

    const electronGeo = new THREE.SphereGeometry(0.068, 12, 12);
    const electronMat = new THREE.MeshStandardMaterial({
      color: 0x0284c7,
      roughness: 0.25,
      metalness: 0.1,
    });

    const up = new THREE.Vector3(0, 1, 0);

    for (const lp of item.lonePairs) {
      const origin = new THREE.Vector3(...lp.origin);
      const dir = new THREE.Vector3(...lp.direction).normalize();

      const lobeMat = isLowEnd
        ? new THREE.MeshStandardMaterial({
            color: new THREE.Color(lp.colorHex),
            roughness: 0.25,
            metalness: 0.05,
            transparent: true,
            opacity: 0.3,
            depthWrite: false,
          })
        : new THREE.MeshPhysicalMaterial({
            color: new THREE.Color(lp.colorHex),
            roughness: 0.18,
            metalness: 0.04,
            clearcoat: 0.5,
            transparent: true,
            opacity: 0.32,
            depthWrite: false,
          });

      const lobeMesh = new THREE.Mesh(lobeGeo, lobeMat);
      lobeMesh.position.copy(origin).addScaledVector(dir, 0.72);
      lobeMesh.quaternion.setFromUnitVectors(up, dir);
      group.add(lobeMesh);

      // Cặp 2 chấm electron nằm bên trong thùy orbital
      const side = new THREE.Vector3(1, 0, 0);
      for (const s of [-1, 1]) {
        const dot = new THREE.Mesh(electronGeo, electronMat);
        dot.position
          .copy(origin)
          .addScaledVector(dir, 0.88)
          .addScaledVector(side, s * 0.13);
        group.add(dot);
      }
    }
  }

  return group;
}

/**
 * Sân khấu WebGL Three.js thuần ánh sáng phòng thí nghiệm sáng:
 * - Kéo xoay 360° có quán tính (chuột + cảm ứng)
 * - Tự hạ cấu hình trên mobile/CPU yếu, tắt shadowMap để giữ 60fps
 * - Tự dừng RAF khi cuộn khuất khỏi viewport hoặc chuyển tab
 */
export function HeroMoleculeCanvas({
  item,
  onContextLost,
  onReady,
  className = "",
}: HeroMoleculeCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const handlesRef = useRef<SceneHandles | null>(null);
  const onContextLostRef = useRef(onContextLost);
  const onReadyRef = useRef(onReady);
  const initialItemRef = useRef(item);

  useEffect(() => {
    onContextLostRef.current = onContextLost;
  }, [onContextLost]);

  useEffect(() => {
    onReadyRef.current = onReady;
  }, [onReady]);

  // Khởi tạo WebGLRenderer & Scene đúng 1 lần, giữ nguyên context khi đổi nguyên tố
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const isLowEnd =
      window.innerWidth < 768 ||
      (typeof navigator.hardwareConcurrency === "number" &&
        navigator.hardwareConcurrency <= 4);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      onContextLostRef.current?.();
      return;
    }

    const dpr = isLowEnd ? 1 : Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(dpr);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = false;

    const canvas = renderer.domElement;
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    canvas.style.display = "block";
    canvas.style.touchAction = "none";
    canvas.className = "cursor-grab active:cursor-grabbing";
    container.appendChild(canvas);

    const scene = new THREE.Scene();
    const width = Math.max(container.clientWidth, 1);
    const height = Math.max(container.clientHeight, 1);
    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 100);
    camera.position.set(0, 0.18, 7.1);
    renderer.setSize(width, height, false);

    // Ánh sáng studio nền sáng (key mềm + hemisphere sáng + rim xanh mát + fill ấm)
    const hemiLight = new THREE.HemisphereLight(0xffffff, 0xe2e8f0, 1.35);
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.45);
    keyLight.position.set(4.5, 6.5, 5.5);
    const rimLight = new THREE.DirectionalLight(0x93c5fd, 0.85);
    rimLight.position.set(-5.0, 2.5, -4.5);
    const fillLight = new THREE.DirectionalLight(0xffedd5, 0.55);
    fillLight.position.set(-3.5, -2.5, 3.5);
    scene.add(hemiLight, keyLight, rimLight, fillLight);

    // Đĩa bóng tiếp xúc mềm bằng CanvasTexture (0 chi phí shadowMap)
    const shadowTexture = createContactShadowTexture();
    const shadowGeo = new THREE.PlaneGeometry(4.9, 4.9);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTexture,
      transparent: true,
      depthWrite: false,
    });
    const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = -2.18;
    scene.add(shadowPlane);

    const pivot = new THREE.Group();
    scene.add(pivot);

    // Trạng thái xoay, quán tính, pop-in spring và parallax
    const firstItem = initialItemRef.current;
    let rotX = firstItem.initialRotation[0];
    let rotY = firstItem.initialRotation[1];
    let velX = 0;
    let velY = 0;
    let isDragging = false;
    let lastPointerX = 0;
    let lastPointerY = 0;
    let popElapsed = 0;
    const popDuration = 0.48;
    let parallaxTargetX = 0;
    let parallaxTargetY = 0;
    let parallaxCurrentX = 0;
    let parallaxCurrentY = 0;

    const firstGroup = buildMoleculeGroup(firstItem, isLowEnd);
    pivot.add(firstGroup);
    pivot.rotation.set(rotX, rotY, 0);
    pivot.scale.setScalar(0.72);

    const handles: SceneHandles = {
      scene,
      camera,
      renderer,
      pivot,
      moleculeGroup: firstGroup,
      isLowEnd,
      setTargetRotation: (pitchX: number, yawY: number) => {
        rotX = pitchX;
        rotY = yawY;
        velX = 0;
        velY = 0;
        pivot.rotation.set(rotX, rotY, 0);
      },
      triggerPopIn: () => {
        popElapsed = 0;
        pivot.scale.setScalar(0.72);
      },
    };
    handlesRef.current = handles;

    // Xử lý kéo xoay 360° (mouse + touch)
    const onPointerDown = (e: PointerEvent) => {
      isDragging = true;
      lastPointerX = e.clientX;
      lastPointerY = e.clientY;
      velX = 0;
      velY = 0;
      canvas.setPointerCapture(e.pointerId);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!isDragging) return;
      const dx = e.clientX - lastPointerX;
      const dy = e.clientY - lastPointerY;
      lastPointerX = e.clientX;
      lastPointerY = e.clientY;

      const sensitivity = 0.0085;
      rotY += dx * sensitivity;
      rotX = Math.max(-Math.PI * 0.48, Math.min(Math.PI * 0.48, rotX + dy * sensitivity));
      velY = dx * sensitivity * 1.15;
      velX = dy * sensitivity * 1.15;
    };

    const endDrag = (e: PointerEvent) => {
      if (!isDragging) return;
      isDragging = false;
      if (canvas.hasPointerCapture(e.pointerId)) {
        canvas.releasePointerCapture(e.pointerId);
      }
    };

    canvas.addEventListener("pointerdown", onPointerDown);
    canvas.addEventListener("pointermove", onPointerMove);
    canvas.addEventListener("pointerup", endDrag);
    canvas.addEventListener("pointercancel", endDrag);

    // Parallax nhẹ chỉ kích hoạt trên thiết bị trỏ chính xác (desktop fine pointer)
    const hasFinePointer = window.matchMedia("(pointer: fine)").matches;
    const onWindowPointerMove = (e: PointerEvent) => {
      if (!hasFinePointer || isDragging) return;
      const nx = (e.clientX / Math.max(window.innerWidth, 1)) * 2 - 1;
      const ny = (e.clientY / Math.max(window.innerHeight, 1)) * 2 - 1;
      parallaxTargetX = nx * 0.24;
      parallaxTargetY = -ny * 0.16;
    };
    if (hasFinePointer) {
      window.addEventListener("pointermove", onWindowPointerMove, { passive: true });
    }

    // Mất WebGL context -> báo Stage lùi về SVG
    const handleContextLost = (e: Event) => {
      e.preventDefault();
      stopLoop();
      onContextLostRef.current?.();
    };
    canvas.addEventListener("webglcontextlost", handleContextLost);

    // ResizeObserver co giãn linh hoạt
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(Math.floor(entry.contentRect.width), 1);
        const h = Math.max(Math.floor(entry.contentRect.height), 1);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h, false);
      }
    });
    resizeObserver.observe(container);

    // Quản lý vòng lặp RAF theo IntersectionObserver & visibilitychange
    let rafId: number | null = null;
    let isVisible = true;
    let isPageVisible = !document.hidden;
    let lastTime = performance.now();

    const animate = (now: number) => {
      if (!isVisible || !isPageVisible) {
        rafId = null;
        return;
      }

      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      // Hiệu ứng bật nảy 0.72 -> ~1.04 -> 1.0 khi đổi phân tử
      if (popElapsed < popDuration) {
        popElapsed = Math.min(popElapsed + dt, popDuration);
        const t = popElapsed / popDuration;
        const springScale =
          t >= 1 ? 1 : 1 - Math.exp(-7.5 * t) * Math.cos(Math.PI * 1.65 * t) * 0.28;
        pivot.scale.setScalar(springScale);
      }

      if (!isDragging) {
        rotY += velY + dt * 0.24;
        rotX = Math.max(-Math.PI * 0.48, Math.min(Math.PI * 0.48, rotX + velX));
        const damping = Math.pow(0.91, dt * 60);
        velX *= damping;
        velY *= damping;
      }

      pivot.rotation.set(rotX, rotY, 0);

      // Nội suy parallax cho camera trên desktop
      const lerpFactor = 1 - Math.exp(-6 * dt);
      parallaxCurrentX += (parallaxTargetX - parallaxCurrentX) * lerpFactor;
      parallaxCurrentY += (parallaxTargetY - parallaxCurrentY) * lerpFactor;
      camera.position.x = parallaxCurrentX;
      camera.position.y = 0.18 + parallaxCurrentY;
      camera.lookAt(0, -0.04, 0);

      renderer.render(scene, camera);
      rafId = requestAnimationFrame(animate);
    };

    const startLoop = () => {
      if (rafId !== null || !isVisible || !isPageVisible) return;
      lastTime = performance.now();
      rafId = requestAnimationFrame(animate);
    };

    const stopLoop = () => {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    };

    const intersectionObserver = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? false;
        if (isVisible) startLoop();
        else stopLoop();
      },
      { threshold: 0.05 },
    );
    intersectionObserver.observe(container);

    const onVisibilityChange = () => {
      isPageVisible = !document.hidden;
      if (isPageVisible) startLoop();
      else stopLoop();
    };
    document.addEventListener("visibilitychange", onVisibilityChange);

    renderer.render(scene, camera);
    onReadyRef.current?.();
    startLoop();

    return () => {
      stopLoop();
      intersectionObserver.disconnect();
      resizeObserver.disconnect();
      document.removeEventListener("visibilitychange", onVisibilityChange);
      if (hasFinePointer) {
        window.removeEventListener("pointermove", onWindowPointerMove);
      }
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerup", endDrag);
      canvas.removeEventListener("pointercancel", endDrag);
      canvas.removeEventListener("webglcontextlost", handleContextLost);

      if (handles.moleculeGroup) {
        pivot.remove(handles.moleculeGroup);
        disposeGroup(handles.moleculeGroup);
        handles.moleculeGroup = null;
      }

      shadowGeo.dispose();
      shadowMat.dispose();
      shadowTexture?.dispose();
      renderer.dispose();
      if (canvas.parentNode === container) {
        container.removeChild(canvas);
      }
      handlesRef.current = null;
    };
  }, []);

  // Thay phân tử mượt mà trong cùng WebGL context mỗi khi item đổi
  useEffect(() => {
    const handles = handlesRef.current;
    if (!handles) return;

    if (handles.moleculeGroup) {
      handles.pivot.remove(handles.moleculeGroup);
      disposeGroup(handles.moleculeGroup);
    }

    const nextGroup = buildMoleculeGroup(item, handles.isLowEnd);
    handles.pivot.add(nextGroup);
    handles.moleculeGroup = nextGroup;
    handles.setTargetRotation(item.initialRotation[0], item.initialRotation[1]);
    handles.triggerPopIn();
  }, [item]);

  return (
    <div
      ref={containerRef}
      className={`w-full h-full ${className}`}
      aria-label={`Mô hình 3D tương tác của ${item.moleculeName} (${item.moleculeShort}). Kéo để xoay 360 độ.`}
      role="img"
    />
  );
}
