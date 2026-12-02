import type { GlazeLayer } from "@/shared/types";
export interface GlazeMaterial {
  name: string;
  color: string;
  melt: number;
  fluidity: number;
  expansion: number;
  note: string;
}
export const glazeCatalog: Record<GlazeLayer["material"], GlazeMaterial> = {
  celadon: {
    name: "雨青",
    color: "#789b85",
    melt: 1190,
    fluidity: 0.55,
    expansion: 0.48,
    note: "温润青绿，厚施加深",
  },
  iron: {
    name: "赤铁",
    color: "#9e5637",
    melt: 1160,
    fluidity: 0.4,
    expansion: 0.6,
    note: "铁质暖褐，薄处透胎",
  },
  cobalt: {
    name: "靛蓝",
    color: "#35576c",
    melt: 1180,
    fluidity: 0.6,
    expansion: 0.7,
    note: "深邃钴蓝，覆盖力强",
  },
  ash: {
    name: "草木灰",
    color: "#b5b48d",
    melt: 1140,
    fluidity: 0.9,
    expansion: 0.58,
    note: "灰绿流动，易积釉",
  },
  clear: {
    name: "透明",
    color: "#eee8d4",
    melt: 1150,
    fluidity: 0.45,
    expansion: 0.42,
    note: "通透罩层，保留底色",
  },
};
export const glazeOptions = Object.entries(glazeCatalog) as [
  GlazeLayer["material"],
  GlazeMaterial,
][];
