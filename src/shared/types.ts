export interface ProfilePoint {
  id: string;
  height: number;
  radius: number;
}
export interface FormDraft {
  height: number;
  thickness: number;
  points: ProfilePoint[];
  clay: "stoneware" | "porcelain";
}
export interface GlazeLayer {
  id: string;
  material: "celadon" | "iron" | "cobalt" | "ash" | "clear";
  thickness: number;
}
export interface KilnSegment {
  id: string;
  minutes: number;
  target: number;
}
export interface Recipe {
  name: string;
  form: FormDraft;
  layers: GlazeLayer[];
  segments: KilnSegment[];
  slip?: SlipPlan;
  slipConfirmed?: boolean;
}

// 沥浆绘线台 -------------------------------------------------------------
export type SlipConsistency = "thin" | "medium" | "stiff";

export interface SlipSettings {
  /** 细嘴壶壶嘴口径，mm */
  nozzleMm: number;
  /** 倾倒速度，g/s */
  pourRate: number;
  /** 器物姿态：绕水平轴倾斜角，度 */
  tiltDeg: number;
  /** 泥浆稠度 */
  consistency: SlipConsistency;
  /** 补料次数上限 */
  refillLimit: number;
  /** 默认每笔之间的等候时间，分钟 */
  waitBetweenMin: number;
}

export interface SurfacePoint {
  /** 归一化器高 0..1 */
  h: number;
  /** 周向角，度 */
  theta: number;
}

export interface SlipStroke {
  id: string;
  order: number;
  name: string;
  kind: "meridian" | "ring" | "diagonal";
  from: SurfacePoint;
  to: SurfacePoint;
  /** 单笔流量系数，相对全局倾倒速度 */
  pourScale: number;
  /** 用户指定：交叉处此笔是否压在上面 */
  topAtCrossings: boolean;
}

export interface SlipHole {
  id: string;
  name: string;
  h: number;
  theta: number;
  /** 孔径，mm */
  diameterMm: number;
  /** 必须留空 */
  mustStayOpen: boolean;
}

export interface SlipPlan {
  settings: SlipSettings;
  strokes: SlipStroke[];
  holes: SlipHole[];
}

export interface SlipSample {
  h: number;
  theta: number;
  actualH: number;
  actualTheta: number;
  /** 凸线线高，mm（湿态） */
  beadMm: number;
  /** 湿边半宽，mm */
  wetMm: number;
  /** 落笔瞬间局部含水率 0..1 */
  moisture: number;
  /** 在此点接牢的已画笔 id */
  bondedTo: string[];
}

export type HoleStatus = "open" | "threatened" | "sealed";

export interface SlipHoleTrace {
  id: string;
  statusAfterEach: { afterOrder: number; status: HoleStatus; gapMm: number }[];
  /** 在哪一笔之后开始闭合，null 表示始终留空 */
  sealedAfterOrder: number | null;
  sealedReason: "bead" | "puddle" | null;
}

export interface SlipCrossing {
  id: string;
  aOrder: number;
  bOrder: number;
  h: number;
  theta: number;
  /** 用户要求压在上面的笔序 */
  requestedTopOrder: number;
  /** 实际压在上面的笔序 */
  topOrder: number;
  /** 用户指定是否被满足 */
  honored: boolean;
  /** 交叉处积液隆起高度，mm */
  puddleMm: number;
  /** 积液摊开半径，mm */
  puddleRadiusMm: number;
  /** 两笔是否真正接牢 */
  bonded: boolean;
  /** 若积液会封住某个必须留空的细孔，记录孔 id */
  conflictHoleId: string | null;
}

export interface SlipSimulation {
  samples: Record<string, SlipSample[]>;
  crossings: SlipCrossing[];
  holeTraces: SlipHoleTrace[];
  /** 可执行性冲突（接牢与留孔不可兼得等） */
  conflicts: string[];
  /** 建议的走壶与等候步骤 */
  walkthrough: string[];
  refillsUsed: number;
  totalMinutes: number;
  beadStats: { avg: number; min: number; max: number };
}
export interface ThermalSample {
  minute: number;
  chamber: number;
  core: number;
  dose: number;
}
export interface FiringResult {
  id: string;
  createdAt: string;
  recipe: Recipe;
  color: string;
  shrinkage: number;
  cracking: number;
  flow: number;
  maturity: number;
  distortion: number;
  thermal: ThermalSample[];
  observations: string[];
  slipInfo?: {
    strokeCount: number;
    crossingCount: number;
    bondedCount: number;
    sealedHoles: string[];
    confirmed: boolean;
  };
}
export interface Comparison {
  id: string;
  recipe: Recipe;
  result: FiringResult;
}
export interface StudioDocument {
  version: 1;
  recipe: Recipe;
  comparisons: Comparison[];
  works: FiringResult[];
}
export type WorkspaceTab = "form" | "slip" | "glaze" | "kiln" | "firing" | "gallery";
