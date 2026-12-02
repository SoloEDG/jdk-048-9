import type {
  FormDraft,
  SlipHole,
  SlipPlan,
  SlipSimulation,
  SurfacePoint,
} from "@/shared/types";
import * as THREE from "three";
import { radiusAt } from "@/features/form";
import { clamp } from "@/shared/document";
import { firedBeadMm, nominalPath } from "./physics";

export interface V3 {
  x: number;
  y: number;
  z: number;
}

function vec(form: FormDraft, p: SurfacePoint, lift = 0): V3 {
  const r = radiusAt(form, p.h) + lift;
  const th = (p.theta * Math.PI) / 180;
  return { x: r * Math.sin(th), y: p.h * form.height, z: r * Math.cos(th) };
}

/** 曲面外法线 */
export function normalAt(form: FormDraft, h: number, thetaDeg: number): V3 {
  const dh = 0.002;
  const r0 = radiusAt(form, clamp(h - dh, 0.001, 0.999));
  const r1 = radiusAt(form, clamp(h + dh, 0.001, 0.999));
  const dr = (r1 - r0) / (2 * dh);
  const th = (thetaDeg * Math.PI) / 180;
  // 母线向量 (dr, H, 0) 旋转到 theta；外法线与其在 r-h 平面内正交
  const nr = form.height;
  const nh = -dr;
  const len = Math.hypot(nr, nh);
  return {
    x: (nr / len) * Math.sin(th),
    y: nh / len,
    z: (nr / len) * Math.cos(th),
  };
}

export const STROKE_COLORS = [
  "#9e5637",
  "#7a5a38",
  "#b07a4d",
  "#8a4a3a",
  "#6f5b42",
  "#a36a4f",
  "#7d5133",
  "#94604a",
];

/** 沿路径变化半径的管材，用于表现粗细不一的凸线 */
export function variableTube(
  points: THREE.Vector3[],
  radii: number[],
  radialSegments = 9,
): THREE.BufferGeometry {
  const tubularSegments = Math.max(8, points.length - 1);
  const curve = new THREE.CatmullRomCurve3(points);
  const frenet = curve.computeFrenetFrames(tubularSegments, false);
  const positions: number[] = [];
  const normals: number[] = [];
  const indices: number[] = [];
  for (let i = 0; i <= tubularSegments; i++) {
    const u = i / tubularSegments;
    const p = curve.getPointAt(u);
    const radiusIndex = Math.min(
      radii.length - 1,
      Math.round(u * (radii.length - 1)),
    );
    const radius = Math.max(0.35, radii[radiusIndex]);
    const normal = frenet.normals[i];
    const binormal = frenet.binormals[i];
    for (let j = 0; j <= radialSegments; j++) {
      const v = (j / radialSegments) * Math.PI * 2;
      const sin = Math.sin(v);
      const cos = -Math.cos(v);
      const nx = cos * normal.x + sin * binormal.x;
      const ny = cos * normal.y + sin * binormal.y;
      const nz = cos * normal.z + sin * binormal.z;
      normals.push(nx, ny, nz);
      positions.push(p.x + radius * nx, p.y + radius * ny, p.z + radius * nz);
    }
  }
  const ring = radialSegments + 1;
  for (let i = 1; i <= tubularSegments; i++) {
    for (let j = 1; j <= radialSegments; j++) {
      const a = ring * (i - 1) + (j - 1);
      const b = ring * i + (j - 1);
      const c = ring * i + j;
      const d = ring * (i - 1) + j;
      indices.push(a, b, d, b, c, d);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(positions, 3),
  );
  geometry.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
  geometry.setIndex(indices);
  return geometry;
}

export interface BeadPath {
  strokeId: string;
  order: number;
  name: string;
  color: string;
  nominal: V3[];
  actual: V3[];
  beadRadius: number[];
  wetRadius: number[];
}

export interface PuddleMarker {
  position: V3;
  normal: V3;
  radius: number;
  height: number;
  conflict: boolean;
  topOrder: number;
}

export interface HoleMarker {
  hole: SlipHole;
  position: V3;
  normal: V3;
  radiusMm: number;
  status: "open" | "threatened" | "sealed";
  sealedAfterOrder: number | null;
}

export function buildBeadPaths(
  form: FormDraft,
  plan: SlipPlan,
  sim: SlipSimulation,
  shrinkage = 0,
): BeadPath[] {
  const factor = 1 - shrinkage;
  return [...plan.strokes]
    .sort((a, b) => a.order - b.order)
    .map((stroke, i) => {
      const rows = sim.samples[stroke.id] ?? [];
      const actual = rows.map((s) => {
        const bead = firedBeadMm(s.beadMm, shrinkage);
        const n = normalAt(form, s.actualH, s.actualTheta);
        const base = vec(form, { h: s.actualH, theta: s.actualTheta });
        return {
          x: (base.x + n.x * bead * 0.35) * factor,
          y: (base.y + n.y * bead * 0.35) * factor,
          z: (base.z + n.z * bead * 0.35) * factor,
        };
      });
      const nominal = nominalPath(stroke, rows.length || 24).map((p) =>
        vec(form, p),
      );
      return {
        strokeId: stroke.id,
        order: stroke.order,
        name: stroke.name,
        color: STROKE_COLORS[i % STROKE_COLORS.length],
        nominal,
        actual,
        beadRadius: rows.map((s) => firedBeadMm(s.beadMm, shrinkage) * 0.5),
        wetRadius: rows.map((s) => s.wetMm * factor),
      };
    });
}

export function buildPuddles(
  form: FormDraft,
  sim: SlipSimulation,
  shrinkage = 0,
): PuddleMarker[] {
  const factor = 1 - shrinkage;
  return sim.crossings.map((cx) => {
    const n = normalAt(form, cx.h, cx.theta);
    const base = vec(form, { h: cx.h, theta: cx.theta });
    return {
      position: {
        x: (base.x + n.x * 0.6) * factor,
        y: (base.y + n.y * 0.6) * factor,
        z: (base.z + n.z * 0.6) * factor,
      },
      normal: n,
      radius: cx.puddleRadiusMm * factor,
      height: firedBeadMm(cx.puddleMm, shrinkage),
      conflict: cx.conflictHoleId !== null,
      topOrder: cx.topOrder,
    };
  });
}

export function buildHoles(
  form: FormDraft,
  plan: SlipPlan,
  sim: SlipSimulation,
  /** 只看前 N 笔之后的状态；缺省看全部完成后 */
  afterOrder?: number,
  shrinkage = 0,
): HoleMarker[] {
  const factor = 1 - shrinkage;
  return plan.holes.map((hole) => {
    const trace = sim.holeTraces.find((t) => t.id === hole.id);
    const step = trace?.statusAfterEach
      .filter((s) => afterOrder === undefined || s.afterOrder <= afterOrder)
      .at(-1);
    const n = normalAt(form, hole.h, hole.theta);
    const base = vec(form, { h: hole.h, theta: hole.theta });
    return {
      hole,
      position: {
        x: (base.x + n.x * 0.4) * factor,
        y: (base.y + n.y * 0.4) * factor,
        z: (base.z + n.z * 0.4) * factor,
      },
      normal: n,
      radiusMm: (hole.diameterMm / 2) * factor,
      status: step?.status ?? "open",
      sealedAfterOrder: trace?.sealedAfterOrder ?? null,
    };
  });
}
