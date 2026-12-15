import React, { useId } from "react";
import type { HeroBondOrder, HeroShowcaseItem } from "./hero-molecules";

interface HeroMoleculeFallbackSvgProps {
  item: HeroShowcaseItem;
  className?: string;
}

interface ProjectedPoint {
  sx: number;
  sy: number;
  z: number;
  scale: number;
}

type RenderPrimitive =
  | {
      kind: "bond";
      depth: number;
      x1: number;
      y1: number;
      x2: number;
      y2: number;
      order: HeroBondOrder;
      accentHex: string;
    }
  | {
      kind: "lobe";
      depth: number;
      cx: number;
      cy: number;
      rx: number;
      ry: number;
      angleDeg: number;
      colorHex: string;
      e1x: number;
      e1y: number;
      e2x: number;
      e2y: number;
    }
  | {
      kind: "atom";
      depth: number;
      cx: number;
      cy: number;
      r: number;
      colorHex: string;
      element: string;
      showLabel: boolean;
    };

function project3D(
  x: number,
  y: number,
  z: number,
  pitchX: number,
  yawY: number,
): ProjectedPoint {
  // Xoay quanh trục Y (yaw), sau đó quanh trục X (pitch)
  const cosY = Math.cos(yawY);
  const sinY = Math.sin(yawY);
  const x1 = x * cosY + z * sinY;
  const z1 = -x * sinY + z * cosY;

  const cosX = Math.cos(pitchX);
  const sinX = Math.sin(pitchX);
  const y2 = y * cosX - z1 * sinX;
  const z2 = y * sinX + z1 * cosX;

  const cameraZ = 7.2;
  const perspective = cameraZ / (cameraZ - z2);
  const unitScale = 76;

  return {
    sx: 200 + x1 * unitScale * perspective,
    sy: 158 - y2 * unitScale * perspective,
    z: z2,
    scale: perspective,
  };
}

function isLightHex(hex: string): boolean {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return 0.299 * r + 0.587 * g + 0.114 * b > 190;
}

/**
 * Bản chiếu SVG 2D tĩnh dùng thuật toán painter's Z-sort:
 * hiển thị ngay ở SSR (CLS = 0), làm fallback cho prefers-reduced-motion và thiết bị không hỗ trợ WebGL.
 */
export function HeroMoleculeFallbackSvg({
  item,
  className = "",
}: HeroMoleculeFallbackSvgProps) {
  const uid = useId().replace(/:/g, "");
  const [pitchX, yawY] = item.initialRotation;

  const projectedAtoms = item.atoms.map((atom) => ({
    atom,
    p: project3D(atom.x, atom.y, atom.z, pitchX, yawY),
  }));

  const uniqueColors = Array.from(new Set(item.atoms.map((a) => a.colorHex)));
  const colorToGradId = new Map<string, string>(
    uniqueColors.map((hex, i) => [hex, `${uid}-sphere-${i}`]),
  );

  const primitives: RenderPrimitive[] = [];
  const denseComplex = item.atoms.length > 14;

  for (const bond of item.bonds) {
    const pa = projectedAtoms[bond.a].p;
    const pb = projectedAtoms[bond.b].p;
    primitives.push({
      kind: "bond",
      depth: (pa.z + pb.z) * 0.5 - 0.02,
      x1: pa.sx,
      y1: pa.sy,
      x2: pb.sx,
      y2: pb.sy,
      order: bond.order,
      accentHex: item.accentHex,
    });
  }

  if (item.lonePairs) {
    for (const lp of item.lonePairs) {
      const [ox, oy, oz] = lp.origin;
      const [dx, dy, dz] = lp.direction;
      const pOrigin = project3D(ox, oy, oz, pitchX, yawY);
      const pTip = project3D(ox + dx * 0.92, oy + dy * 0.92, oz + dz * 0.92, pitchX, yawY);
      const vx = pTip.sx - pOrigin.sx;
      const vy = pTip.sy - pOrigin.sy;
      const angleDeg = (Math.atan2(vy, vx) * 180) / Math.PI;
      const cx = (pOrigin.sx + pTip.sx) * 0.52 + pOrigin.sx * 0.48 - pOrigin.sx * 0.48 + (pOrigin.sx + pTip.sx) * 0.02;
      const midX = pOrigin.sx + vx * 0.58;
      const midY = pOrigin.sy + vy * 0.58;
      const len = Math.max(18, Math.hypot(vx, vy));
      const perpX = -vy / len;
      const perpY = vx / len;

      primitives.push({
        kind: "lobe",
        depth: pTip.z - 0.05,
        cx: Number.isFinite(midX) ? midX : cx,
        cy: midY,
        rx: len * 0.52,
        ry: Math.max(15, 22 * pTip.scale),
        angleDeg,
        colorHex: lp.colorHex,
        e1x: midX + perpX * 6,
        e1y: midY + perpY * 6,
        e2x: midX - perpX * 6,
        e2y: midY - perpY * 6,
      });
    }
  }

  for (const { atom, p } of projectedAtoms) {
    primitives.push({
      kind: "atom",
      depth: p.z,
      cx: p.sx,
      cy: p.sy,
      r: atom.radius * 72 * p.scale,
      colorHex: atom.colorHex,
      element: atom.element,
      showLabel: !(denseComplex && atom.element === "H"),
    });
  }

  // Painter's algorithm: vẽ từ xa (z nhỏ) tới gần (z lớn)
  primitives.sort((a, b) => a.depth - b.depth);

  return (
    <svg
      viewBox="0 0 400 320"
      className={`w-full h-full select-none ${className}`}
      role="img"
      aria-label={`Mô hình phân tử ${item.moleculeName} (${item.moleculeShort})`}
    >
      <defs>
        <radialGradient id={`${uid}-shadow`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#0F172A" stopOpacity="0.14" />
          <stop offset="65%" stopColor="#0F172A" stopOpacity="0.05" />
          <stop offset="100%" stopColor="#0F172A" stopOpacity="0" />
        </radialGradient>

        {uniqueColors.map((hex) => {
          const id = colorToGradId.get(hex)!;
          const light = isLightHex(hex);
          return (
            <radialGradient key={id} id={id} cx="35%" cy="30%" r="68%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity={light ? "1" : "0.92"} />
              <stop offset="32%" stopColor={hex} stopOpacity="1" />
              <stop
                offset="100%"
                stopColor={light ? "#CBD5E1" : hex}
                stopOpacity="1"
              />
            </radialGradient>
          );
        })}
      </defs>

      {/* Bóng tiếp xúc mềm trên mặt bàn lab sáng */}
      <ellipse cx="200" cy="284" rx="116" ry="18" fill={`url(#${uid}-shadow)`} />

      {primitives.map((prim, idx) => {
        if (prim.kind === "bond") {
          const dx = prim.x2 - prim.x1;
          const dy = prim.y2 - prim.y1;
          const len = Math.hypot(dx, dy) || 1;
          const nx = (-dy / len) * 3.8;
          const ny = (dx / len) * 3.8;

          if (prim.order === "ionic") {
            return (
              <line
                key={`b-${idx}`}
                x1={prim.x1}
                y1={prim.y1}
                x2={prim.x2}
                y2={prim.y2}
                stroke="#94A3B8"
                strokeWidth="2.4"
                strokeDasharray="5 4"
                strokeLinecap="round"
                opacity="0.78"
              />
            );
          }

          if (prim.order === 1.5) {
            return (
              <g key={`b-${idx}`}>
                <line
                  x1={prim.x1 + nx * 0.7}
                  y1={prim.y1 + ny * 0.7}
                  x2={prim.x2 + nx * 0.7}
                  y2={prim.y2 + ny * 0.7}
                  stroke="#64748B"
                  strokeWidth="4.6"
                  strokeLinecap="round"
                />
                <line
                  x1={prim.x1 - nx * 0.85}
                  y1={prim.y1 - ny * 0.85}
                  x2={prim.x2 - nx * 0.85}
                  y2={prim.y2 - ny * 0.85}
                  stroke={prim.accentHex}
                  strokeWidth="2.4"
                  strokeDasharray="4 4"
                  strokeLinecap="round"
                  opacity="0.75"
                />
              </g>
            );
          }

          if (prim.order === 2) {
            return (
              <g key={`b-${idx}`}>
                <line
                  x1={prim.x1 + nx}
                  y1={prim.y1 + ny}
                  x2={prim.x2 + nx}
                  y2={prim.y2 + ny}
                  stroke="#64748B"
                  strokeWidth="3.8"
                  strokeLinecap="round"
                />
                <line
                  x1={prim.x1 - nx}
                  y1={prim.y1 - ny}
                  x2={prim.x2 - nx}
                  y2={prim.y2 - ny}
                  stroke="#64748B"
                  strokeWidth="3.8"
                  strokeLinecap="round"
                />
              </g>
            );
          }

          if (prim.order === "coord") {
            return (
              <line
                key={`b-${idx}`}
                x1={prim.x1}
                y1={prim.y1}
                x2={prim.x2}
                y2={prim.y2}
                stroke={prim.accentHex}
                strokeWidth="3.8"
                strokeLinecap="round"
                opacity="0.72"
              />
            );
          }

          return (
            <line
              key={`b-${idx}`}
              x1={prim.x1}
              y1={prim.y1}
              x2={prim.x2}
              y2={prim.y2}
              stroke="#94A3B8"
              strokeWidth="4.6"
              strokeLinecap="round"
            />
          );
        }

        if (prim.kind === "lobe") {
          return (
            <g key={`l-${idx}`}>
              <ellipse
                cx={prim.cx}
                cy={prim.cy}
                rx={prim.rx}
                ry={prim.ry}
                transform={`rotate(${prim.angleDeg.toFixed(1)} ${prim.cx.toFixed(1)} ${prim.cy.toFixed(1)})`}
                fill={prim.colorHex}
                fillOpacity="0.22"
                stroke={prim.colorHex}
                strokeOpacity="0.52"
                strokeWidth="1.4"
              />
              <circle cx={prim.e1x} cy={prim.e1y} r="3" fill="#0284C7" opacity="0.85" />
              <circle cx={prim.e2x} cy={prim.e2y} r="3" fill="#0284C7" opacity="0.85" />
            </g>
          );
        }

        const light = isLightHex(prim.colorHex);
        const gradId = colorToGradId.get(prim.colorHex)!;
        return (
          <g key={`a-${idx}`}>
            <circle
              cx={prim.cx}
              cy={prim.cy}
              r={prim.r}
              fill={`url(#${gradId})`}
              stroke={light ? "#94A3B8" : "#0F172A"}
              strokeOpacity={light ? "0.65" : "0.14"}
              strokeWidth={light ? "1.2" : "1"}
            />
            {prim.showLabel && prim.r >= 10 && (
              <text
                x={prim.cx}
                y={prim.cy + (prim.r > 18 ? 4.5 : 3.5)}
                textAnchor="middle"
                fontSize={prim.r > 22 ? 13 : prim.r > 15 ? 11 : 9}
                fontWeight="700"
                fill={light ? "#0F172A" : "#FFFFFF"}
              >
                {prim.element}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}
