import type {
  FormDraft,
  SlipConsistency,
  SlipCrossing,
  SlipHoleTrace,
  SlipPlan,
  SlipSample,
  SlipSettings,
  SlipSimulation,
  SlipStroke,
  SurfacePoint,
} from "@/shared/types";
import { radiusAt } from "@/features/form";
import { clamp } from "@/shared/document";

// 材料与工艺常数（简化经验模型，全部集中于此，便于标定） ----------------
const CONSISTENCY: Record<
  SlipConsistency,
  { spread: number; suck: number; hold: number; moisture: number; dryTau: number; label: string }
> = {
  thin: { spread: 1.35, suck: 1.25, hold: 0.78, moisture: 0.95, dryTau: 7, label: "稀薄" },
  medium: { spread: 1.0, suck: 1.0, hold: 1.0, moisture: 0.82, dryTau: 9.5, label: "适中" },
  stiff: { spread: 0.72, suck: 0.7, hold: 1.3, moisture: 0.62, dryTau: 13, label: "稠厚" },
};
const HAND_SPEED_MM_PER_MIN = 22 * 60; // 走壶手速
const POT_CAPACITY_G = 55; // 单壶泥浆容量
const SAMPLES_PER_STROKE = 48;
const PATH_SAMPLES = 300;
const NH = 96;
const NT = 144; // 每 2.5° 一格
const CROSS_TOL_MM = 3.5;
const THREATEN_MARGIN_MM = 1.0;

export const consistencyLabel = (c: SlipConsistency) => CONSISTENCY[c].label;

function angleDelta(a: number, b: number): number {
  let d = a - b;
  while (d > 180) d -= 360;
  while (d < -180) d += 360;
  return d;
}

/** 名义路径采样（器物局部坐标，未含下坠） */
export function nominalPath(stroke: SlipStroke, n = PATH_SAMPLES): SurfacePoint[] {
  const pts: SurfacePoint[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    pts.push({
      h: stroke.from.h + (stroke.to.h - stroke.from.h) * t,
      theta: stroke.from.theta + (stroke.to.theta - stroke.from.theta) * t,
    });
  }
  return pts;
}

export function surfacePoint(form: FormDraft, p: SurfacePoint) {
  const r = radiusAt(form, p.h);
  const th = (p.theta * Math.PI) / 180;
  return vec3(r * Math.sin(th), p.h * form.height, r * Math.cos(th));
}

// 轻量三维向量，避免在纯模型层引入 three 依赖
interface V3 {
  x: number;
  y: number;
  z: number;
}
function vec3(x: number, y: number, z: number): V3 {
  return { x, y, z };
}
function dist3(a: V3, b: V3): number {
  return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
}

export function surfaceDistance(form: FormDraft, a: SurfacePoint, b: SurfacePoint): number {
  return dist3(surfacePoint(form, a), surfacePoint(form, b));
}

export function strokeLengthMm(form: FormDraft, stroke: SlipStroke): number {
  const path = nominalPath(stroke, 120);
  let len = 0;
  for (let i = 1; i < path.length; i++) len += surfaceDistance(form, path[i - 1], path[i]);
  return len;
}

/** 轮廓切线与水平面的夹角（度）：立壁接近 90°，平肩接近 0° */
function slopeAngleDeg(form: FormDraft, h: number): number {
  const dh = 0.004;
  const h0 = clamp(h - dh, 0.001, 0.999);
  const h1 = clamp(h + dh, 0.001, 0.999);
  const dr = radiusAt(form, h1) - radiusAt(form, h0);
  const dy = (h1 - h0) * form.height;
  return (Math.atan2(dy, Math.max(0.001, Math.abs(dr))) * 180) / Math.PI;
}

/** 相对流量：壶嘴口径与倾倒速度共同决定单位路径落浆量 */
function flowFactor(stroke: SlipStroke, settings: SlipSettings): number {
  return (
    (settings.nozzleMm / 2.4) ** 2 *
    (settings.pourRate / 3.2) *
    stroke.pourScale
  );
}

interface Grid {
  moisture: Float32Array;
  owners: Set<number>[][];
}
function makeGrid(): Grid {
  const owners: Set<number>[][] = [];
  for (let i = 0; i < NH; i++) {
    owners.push(Array.from({ length: NT }, () => new Set<number>()));
  }
  return { moisture: new Float32Array(NH * NT), owners };
}
function cellIndex(h: number, theta: number): [number, number] {
  const ih = clamp(Math.round(h * (NH - 1)), 0, NH - 1);
  let it = Math.round(((theta + 180) / 360) * NT) % NT;
  if (it < 0) it += NT;
  return [ih, it];
}
function sampleGrid(grid: Grid, h: number, theta: number): number {
  const [ih, it] = cellIndex(h, theta);
  return grid.moisture[ih * NT + it];
}
function stampGrid(
  grid: Grid,
  h: number,
  theta: number,
  wetMm: number,
  form: FormDraft,
  value: number,
  owner: number,
) {
  const [ih0, it0] = cellIndex(h, theta);
  const r = Math.max(8, radiusAt(form, h));
  const reachH = Math.ceil((wetMm / form.height) * NH * 1.4);
  const reachT = Math.ceil(((wetMm / r) * 180) / Math.PI / 5 * 1.4);
  for (let dh = -reachH; dh <= reachH; dh++) {
    const ih = ih0 + dh;
    if (ih < 0 || ih >= NH) continue;
    for (let dt = -reachT; dt <= reachT; dt++) {
      let it = (it0 + dt) % NT;
      if (it < 0) it += NT;
      const hh = ih / (NH - 1);
      const th = (it / NT) * 360 - 180;
      const d = surfaceDistance(form, { h, theta }, { h: hh, theta: th });
      const w = Math.exp(-(d * d) / (2 * wetMm * wetMm + 0.01));
      const idx = ih * NT + it;
      const next = Math.max(grid.moisture[idx], value * w);
      grid.moisture[idx] = next;
      if (next > 0.14) grid.owners[ih][it].add(owner);
    }
  }
}
function decayGrid(grid: Grid, minutes: number, tau: number) {
  const k = Math.exp(-minutes / tau);
  for (let i = 0; i < grid.moisture.length; i++) grid.moisture[i] *= k;
  if (k < 0.18) {
    for (const row of grid.owners) for (const cell of row) cell.clear();
  }
}

function ownersAt(grid: Grid, h: number, theta: number): number[] {
  const [ih, it] = cellIndex(h, theta);
  return [...grid.owners[ih][it]];
}

/** 单笔在每个采样点上的实际落点、线高与湿边 */
function simulateStroke(
  form: FormDraft,
  plan: SlipPlan,
  stroke: SlipStroke,
  grid: Grid,
): SlipSample[] {
  const c = CONSISTENCY[plan.settings.consistency];
  const q = flowFactor(stroke, plan.settings);
  const beadBase = 1.5 * Math.sqrt(q) * c.hold;
  const wetBase = beadBase * 1.55 * c.spread + 0.55 * c.spread;
  const tilt = (plan.settings.tiltDeg * Math.PI) / 180;
  const samples: SlipSample[] = [];
  const path = nominalPath(stroke, SAMPLES_PER_STROKE);
  for (const p of path) {
    const alpha = (slopeAngleDeg(form, p.h) * Math.PI) / 180;
    const phi = (p.theta * Math.PI) / 180;
    // 器物倾斜后，重力在局部坐标系两个切向上的分量
    const gMer = Math.cos(tilt) * Math.sin(alpha); // 沿器壁向下（低 h 方向）
    const gPhi = -Math.sin(tilt) * Math.sin(phi); // 周向滑移
    const gTan = Math.hypot(gMer, gPhi);
    const sagMm =
      c.spread * (0.35 + 1.05 * gTan) * (0.6 + 0.55 * Math.sqrt(q));
    let dH = 0;
    let dTheta = 0;
    if (gTan > 1e-6) {
      const merPart = (sagMm * gMer) / gTan;
      const phiPart = (sagMm * gPhi) / gTan;
      dH = -(merPart * Math.sin(alpha)) / form.height;
      const r = Math.max(8, radiusAt(form, p.h));
      dTheta = ((phiPart / r) * 180) / Math.PI;
    }
    const actual = {
      h: clamp(p.h + dH, 0.01, 0.99),
      theta: p.theta + dTheta,
    };
    // 先画的湿笔吸走新浆水分：局部越湿，新浆失水越多、线高越矮
    const localM = sampleGrid(grid, actual.h, actual.theta);
    const suction = clamp(1 - 0.72 * c.suck * localM, 0.32, 1);
    const beadMm = beadBase * suction;
    const wetMm = wetBase * (0.72 + 0.28 * suction);
    const bondedTo = ownersAt(grid, actual.h, actual.theta)
      .filter((order) => order < stroke.order)
      .map((order) => plan.strokes.find((s) => s.order === order)?.id ?? "")
      .filter(Boolean);
    samples.push({
      h: p.h,
      theta: p.theta,
      actualH: actual.h,
      actualTheta: actual.theta,
      beadMm,
      wetMm,
      moisture: c.moisture * suction,
      bondedTo,
    });
    stampGrid(grid, actual.h, actual.theta, wetMm, form, c.moisture * suction, stroke.order);
  }
  return samples;
}

interface CrossingGeometry {
  a: SlipStroke;
  b: SlipStroke;
  h: number;
  theta: number;
  distanceMm: number;
}

function findCrossings(form: FormDraft, strokes: SlipStroke[]): CrossingGeometry[] {
  const sorted = [...strokes].sort((a, b) => a.order - b.order);
  const paths = sorted.map((s) => nominalPath(s, 80));
  const out: CrossingGeometry[] = [];
  for (let i = 0; i < sorted.length; i++) {
    for (let j = i + 1; j < sorted.length; j++) {
      // 包围盒预筛：器高或周向范围完全不重叠的两笔不可能交叉
      const ai = sorted[i];
      const bi = sorted[j];
      const hMinA = Math.min(ai.from.h, ai.to.h);
      const hMaxA = Math.max(ai.from.h, ai.to.h);
      const hMinB = Math.min(bi.from.h, bi.to.h);
      const hMaxB = Math.max(bi.from.h, bi.to.h);
      if (hMaxA < hMinB - 0.03 || hMaxB < hMinA - 0.03) continue;
      let best = Infinity;
      let bestA: SurfacePoint = paths[i][0];
      let bestB: SurfacePoint = paths[j][0];
      const pa = paths[i];
      const pb = paths[j];
      for (const x of pa) {
        for (const y of pb) {
          if (Math.abs(x.h - y.h) > 0.05) continue;
          if (Math.abs(angleDelta(x.theta, y.theta)) > 22) continue;
          const d = surfaceDistance(form, x, y);
          if (d < best) {
            best = d;
            bestA = x;
            bestB = y;
          }
        }
      }
      if (best <= CROSS_TOL_MM) {
        out.push({
          a: sorted[i],
          b: sorted[j],
          h: (bestA.h + bestB.h) / 2,
          theta: bestA.theta + angleDelta(bestB.theta, bestA.theta) / 2,
          distanceMm: best,
        });
      }
    }
  }
  return out;
}

function nearestSample(samples: SlipSample[], form: FormDraft, target: SurfacePoint) {
  let best = Infinity;
  let found: SlipSample = samples[0];
  for (const s of samples) {
    const d = surfaceDistance(form, { h: s.actualH, theta: s.actualTheta }, target);
    if (d < best) {
      best = d;
      found = s;
    }
  }
  return { sample: found, distance: best };
}

export function simulateSlip(form: FormDraft, plan: SlipPlan): SlipSimulation {
  const strokes = [...plan.strokes].sort((a, b) => a.order - b.order);
  const c = CONSISTENCY[plan.settings.consistency];
  const grid = makeGrid();
  const samples: Record<string, SlipSample[]> = {};
  const drawMinutes: Record<string, number> = {};
  let clock = 0;
  for (const stroke of strokes) {
    const len = strokeLengthMm(form, stroke);
    const draw = len / HAND_SPEED_MM_PER_MIN;
    drawMinutes[stroke.id] = draw;
    clock += draw;
    samples[stroke.id] = simulateStroke(form, plan, stroke, grid);
    clock += plan.settings.waitBetweenMin;
    decayGrid(grid, plan.settings.waitBetweenMin, c.dryTau);
  }

  // 交叉处：压序、积液、接牢、留孔冲突
  const crossings: SlipCrossing[] = [];
  const crossingGeos = findCrossings(form, strokes);
  for (const g of crossingGeos) {
    const earlier = g.a.order < g.b.order ? g.a : g.b;
    const later = g.a.order < g.b.order ? g.b : g.a;
    const bothWantTop = earlier.topAtCrossings && later.topAtCrossings;
    let requestedTopOrder = later.order;
    if (earlier.topAtCrossings && !later.topAtCrossings) requestedTopOrder = earlier.order;
    if (later.topAtCrossings && !earlier.topAtCrossings) requestedTopOrder = later.order;
    const topOrder = bothWantTop ? later.order : requestedTopOrder;
    const honored = !bothWantTop;
    const sa = nearestSample(samples[earlier.id], form, { h: g.h, theta: g.theta });
    const sb = nearestSample(samples[later.id], form, { h: g.h, theta: g.theta });
    // 先笔在交叉点落笔时的湿度，再按两笔之间的等候次数指数衰减
    const waits = later.order - earlier.order;
    const earlierWetAtArrival =
      sa.sample.moisture *
      Math.exp(-(waits * plan.settings.waitBetweenMin) / c.dryTau);
    const bonded = earlierWetAtArrival >= 0.14;
    const puddleMm =
      sa.sample.beadMm * 0.5 +
      sb.sample.beadMm * 0.9 +
      (bonded ? 0.45 * c.spread : 0.12) +
      (topOrder === later.order ? 0.15 : 0);
    const puddleRadiusMm = (sa.sample.wetMm + sb.sample.wetMm) * 0.62;
    let conflictHoleId: string | null = null;
    for (const hole of plan.holes) {
      if (!hole.mustStayOpen) continue;
      const d = surfaceDistance(form, { h: g.h, theta: g.theta }, { h: hole.h, theta: hole.theta });
      if (d <= puddleRadiusMm + hole.diameterMm / 2) {
        conflictHoleId = hole.id;
        break;
      }
    }
    crossings.push({
      id: `${earlier.id}-${later.id}`,
      aOrder: earlier.order,
      bOrder: later.order,
      h: g.h,
      theta: g.theta,
      requestedTopOrder,
      topOrder,
      honored,
      puddleMm,
      puddleRadiusMm,
      bonded,
      conflictHoleId,
    });
  }

  // 细孔逐笔闭合追踪
  const holeTraces: SlipHoleTrace[] = plan.holes.map((hole) => {
    const statusAfterEach: SlipHoleTrace["statusAfterEach"] = [
      { afterOrder: 0, status: "open", gapMm: Infinity },
    ];
    let sealedAfterOrder: number | null = null;
    let sealedReason: SlipHoleTrace["sealedReason"] = null;
    for (const stroke of strokes) {
      let minGap = Infinity;
      let reason: "bead" | "puddle" = "bead";
      const near = nearestSample(samples[stroke.id], form, {
        h: hole.h,
        theta: hole.theta,
      });
      const gapBead = near.distance - near.sample.wetMm - hole.diameterMm / 2;
      if (gapBead < minGap) {
        minGap = gapBead;
        reason = "bead";
      }
      for (const cx of crossings) {
        if (cx.bOrder > stroke.order) continue;
        const d = surfaceDistance(
          form,
          { h: cx.h, theta: cx.theta },
          { h: hole.h, theta: hole.theta },
        );
        const gapPuddle = d - cx.puddleRadiusMm - hole.diameterMm / 2;
        if (gapPuddle < minGap) {
          minGap = gapPuddle;
          reason = "puddle";
        }
      }
      let status: SlipHoleTrace["statusAfterEach"][number]["status"] = "open";
      if (minGap <= 0) status = "sealed";
      else if (minGap <= THREATEN_MARGIN_MM) status = "threatened";
      if (status === "sealed" && sealedAfterOrder === null) {
        sealedAfterOrder = stroke.order;
        sealedReason = reason;
      }
      statusAfterEach.push({ afterOrder: stroke.order, status, gapMm: minGap });
    }
    return { id: hole.id, statusAfterEach, sealedAfterOrder, sealedReason };
  });

  // 冲突清单
  const conflicts: string[] = [];
  for (const cx of crossings) {
    const name = (order: number) => strokes.find((s) => s.order === order)?.name ?? `第${order}笔`;
    if (!cx.honored)
      conflicts.push(
        `交叉（${name(cx.aOrder)} × ${name(cx.bOrder)}）：两笔都要求压线，实际由后画的 ${name(
          cx.topOrder,
        )} 压在上面，请只保留一笔的压线要求。`,
      );
    if (!cx.bonded)
      conflicts.push(
        `交叉（${name(cx.aOrder)} × ${name(cx.bOrder)}）：前笔已干，两笔未接牢。需在第 ${cx.bOrder} 笔前对交叉点喷水或补一笔料（计入补料次数）。`,
      );
    if (cx.conflictHoleId) {
      const hole = plan.holes.find((h) => h.id === cx.conflictHoleId);
      conflicts.push(
        `接牢与留孔冲突：交叉（${name(cx.aOrder)} × ${name(
          cx.bOrder,
        )}）的积液摊开半径 ${cx.puddleRadiusMm.toFixed(1)} mm，会封住必须留空的「${
          hole?.name ?? "细孔"
        }」。可改细壶嘴、放慢倾倒、把交叉点移离孔边 ${(cx.puddleRadiusMm + 2).toFixed(0)} mm，或接受封孔。`,
      );
    }
  }
  for (const trace of holeTraces) {
    if (trace.sealedAfterOrder !== null) {
      const hole = plan.holes.find((h) => h.id === trace.id);
      const stroke = strokes.find((s) => s.order === trace.sealedAfterOrder);
      const by = trace.sealedReason === "puddle" ? "交叉积液" : "浆线湿边";
      conflicts.push(
        `「${hole?.name ?? "细孔"}」在第 ${trace.sealedAfterOrder} 笔（${
          stroke?.name ?? ""
        }）之后开始闭合，封孔来源为${by}。该孔要求始终留空，当前方案做不到。`,
      );
    }
  }

  // 补料与总工时：线宽随壶嘴口径增长，单位路径用浆量按湿线截面积折算
  let totalMass = 0;
  for (const stroke of strokes) {
    const len = strokeLengthMm(form, stroke);
    totalMass += len * 0.055 * flowFactor(stroke, plan.settings);
  }
  const refillsUsed = Math.max(0, Math.ceil(totalMass / POT_CAPACITY_G) - 1);
  if (refillsUsed > plan.settings.refillLimit)
    conflicts.push(
      `补料次数超限：预计需要 ${refillsUsed} 次补料，上限为 ${plan.settings.refillLimit} 次。可减少笔数、换细壶嘴或降低倾倒速度。`,
    );

  // 可执行走壶与等候过程
  const walkthrough: string[] = [];
  walkthrough.push(
    `器物姿态：绕水平轴倾斜 ${plan.settings.tiltDeg}°，壶嘴口径 ${plan.settings.nozzleMm} mm，倾倒 ${plan.settings.pourRate} g/s，泥浆${c.label}。`,
  );
  strokes.forEach((stroke, idx) => {
    const ss = samples[stroke.id];
    const beadMin = Math.min(...ss.map((s) => s.beadMm)).toFixed(1);
    const beadMax = Math.max(...ss.map((s) => s.beadMm)).toFixed(1);
    const wetMax = Math.max(...ss.map((s) => s.wetMm)).toFixed(1);
    walkthrough.push(
      `第 ${stroke.order} 笔「${stroke.name}」：自器高 ${(stroke.from.h * 100).toFixed(0)}%/${
        stroke.from.theta
      }° 走至 ${(stroke.to.h * 100).toFixed(0)}%/${stroke.to.theta}°，手速保持匀速；预计湿态线高 ${beadMin}–${beadMax} mm，湿边最宽半宽 ${wetMax} mm，用时约 ${drawMinutes[
        stroke.id
      ].toFixed(1)} min。`,
    );
    const threatenedHole = plan.holes.find((hole) => {
      const trace = holeTraces.find((t) => t.id === hole.id);
      const step = trace?.statusAfterEach.find((s) => s.afterOrder === stroke.order);
      return step?.status === "threatened";
    });
    if (idx < strokes.length - 1) {
      if (threatenedHole)
        walkthrough.push(
          `　↳ 停壶等候 ${plan.settings.waitBetweenMin} min 后再延长 ${Math.round(
            plan.settings.waitBetweenMin * 0.8,
          )} min：「${threatenedHole.name}」湿边距孔沿不足 ${THREATEN_MARGIN_MM} mm，需等湿边回缩，下一笔绕行。`,
        );
      else
        walkthrough.push(
          `　↳ 停壶等候 ${plan.settings.waitBetweenMin} min，保持器物姿态不动，让湿边定型、水分被胎体吸走。`,
        );
    }
  });
  walkthrough.push(
    `全程约 ${clock.toFixed(0)} min，预计用浆 ${totalMass.toFixed(0)} g，补料 ${refillsUsed} 次（上限 ${plan.settings.refillLimit}）。确认后凸线并入器形，施釉需同时覆盖凸顶与沟底。`,
  );

  const allBeads = strokes.flatMap((s) => samples[s.id].map((m) => m.beadMm));
  const beadStats = allBeads.length
    ? {
        avg: allBeads.reduce((a, b) => a + b, 0) / allBeads.length,
        min: Math.min(...allBeads),
        max: Math.max(...allBeads),
      }
    : { avg: 0, min: 0, max: 0 };

  return {
    samples,
    crossings,
    holeTraces,
    conflicts,
    walkthrough,
    refillsUsed,
    totalMinutes: clock,
    beadStats,
  };
}

/** 烧后线高：随胎体收缩并略塌陷 */
export function firedBeadMm(wetBeadMm: number, shrinkage: number): number {
  return wetBeadMm * (1 - shrinkage) * 0.82;
}
