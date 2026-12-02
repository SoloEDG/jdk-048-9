export { SlipPanel } from "./ui/SlipPanel";
export { SlipStage } from "./ui/SlipStage";
export { UnwrapMap } from "./ui/UnwrapMap";
export { SlipReport } from "./ui/SlipReport";
export { simulateSlip, strokeLengthMm, consistencyLabel, firedBeadMm } from "./lib/physics";
export {
  buildBeadPaths,
  buildPuddles,
  buildHoles,
  normalAt,
  variableTube,
  STROKE_COLORS,
} from "./lib/sceneParts";
export type { BeadPath, PuddleMarker, HoleMarker, V3 } from "./lib/sceneParts";
