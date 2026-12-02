import type {
  SlipConsistency,
  SlipHole,
  SlipPlan,
  SlipSettings,
  SlipStroke,
  SurfacePoint,
} from "@/shared/types";
import { clamp, newId } from "@/shared/document";

export const MAX_STROKES = 8;
export const MAX_HOLES = 6;

function renumber(strokes: SlipStroke[]): SlipStroke[] {
  // 按调用方给出的数组顺序重编号；不能先按 order 排序，否则相邻交换会被还原
  return strokes.map((stroke, i) => ({ ...stroke, order: i + 1 }));
}

export function updateSettings(
  plan: SlipPlan,
  patch: Partial<SlipSettings>,
): SlipPlan {
  return { ...plan, settings: { ...plan.settings, ...patch } };
}

const strokeTemplates: Record<
  SlipStroke["kind"],
  { from: SurfacePoint; to: SurfacePoint }
> = {
  meridian: { from: { h: 0.2, theta: -60 }, to: { h: 0.84, theta: -60 } },
  ring: { from: { h: 0.46, theta: -120 }, to: { h: 0.46, theta: 120 } },
  diagonal: { from: { h: 0.3, theta: 90 }, to: { h: 0.72, theta: 0 } },
};

export function addStroke(plan: SlipPlan, kind: SlipStroke["kind"]): SlipPlan {
  if (plan.strokes.length >= MAX_STROKES) return plan;
  const count = plan.strokes.length;
  const template = strokeTemplates[kind];
  const jitter = (count % 4) * 14 - 21;
  const stroke: SlipStroke = {
    id: newId(),
    order: count + 1,
    name: `${kind === "meridian" ? "经线" : kind === "ring" ? "环带" : "斜引"} ${
      ["甲", "乙", "丙", "丁", "戊", "己", "庚", "辛"][count]
    }`,
    kind,
    from: { ...template.from, theta: template.from.theta + jitter },
    to: { ...template.to, theta: template.to.theta + jitter },
    pourScale: 1,
    topAtCrossings: count % 2 === 0,
  };
  return { ...plan, strokes: [...plan.strokes, stroke] };
}

export function removeStroke(plan: SlipPlan, id: string): SlipPlan {
  const remaining = plan.strokes
    .filter((s) => s.id !== id)
    .sort((a, b) => a.order - b.order);
  return { ...plan, strokes: renumber(remaining) };
}

export function moveStroke(plan: SlipPlan, id: string, delta: number): SlipPlan {
  const sorted = [...plan.strokes].sort((a, b) => a.order - b.order);
  const index = sorted.findIndex((s) => s.id === id);
  const target = index + delta;
  if (index < 0 || target < 0 || target >= sorted.length) return plan;
  [sorted[index], sorted[target]] = [sorted[target], sorted[index]];
  return { ...plan, strokes: renumber(sorted) };
}

export function patchStroke(
  plan: SlipPlan,
  id: string,
  patch: Partial<Omit<SlipStroke, "id" | "order">>,
): SlipPlan {
  return {
    ...plan,
    strokes: plan.strokes.map((s) => (s.id === id ? { ...s, ...patch } : s)),
  };
}

export function updateStrokePoint(
  plan: SlipPlan,
  id: string,
  end: "from" | "to",
  patch: Partial<SurfacePoint>,
): SlipPlan {
  return {
    ...plan,
    strokes: plan.strokes.map((s) =>
      s.id === id
        ? { ...s, [end]: { ...s[end], ...patch } }
        : s,
    ),
  };
}

export function addHole(plan: SlipPlan): SlipPlan {
  if (plan.holes.length >= MAX_HOLES) return plan;
  const n = plan.holes.length;
  const hole: SlipHole = {
    id: newId(),
    name: `气孔 ${["一", "二", "三", "四", "五", "六"][n]}`,
    h: clamp(0.35 + n * 0.11, 0.1, 0.9),
    theta: -40 + n * 36,
    diameterMm: 2.6,
    mustStayOpen: true,
  };
  return { ...plan, holes: [...plan.holes, hole] };
}

export function updateHole(
  plan: SlipPlan,
  id: string,
  patch: Partial<Omit<SlipHole, "id">>,
): SlipPlan {
  return {
    ...plan,
    holes: plan.holes.map((hole) =>
      hole.id === id ? { ...hole, ...patch } : hole,
    ),
  };
}

export function removeHole(plan: SlipPlan, id: string): SlipPlan {
  return { ...plan, holes: plan.holes.filter((h) => h.id !== id) };
}

export const consistencyOptions: { id: SlipConsistency; label: string; hint: string }[] = [
  { id: "thin", label: "稀薄", hint: "摊得宽、吸水快" },
  { id: "medium", label: "适中", hint: "线高与湿边均衡" },
  { id: "stiff", label: "稠厚", hint: "凸线立得住、干得慢" },
];
