import type { KilnSegment } from "@/shared/types";
import { clamp, newId } from "@/shared/document";
export function updateSegment(
  segments: KilnSegment[],
  id: string,
  key: "minutes" | "target",
  value: number,
) {
  return segments.map((segment) =>
    segment.id === id
      ? {
          ...segment,
          [key]:
            key === "minutes" ? clamp(value, 5, 480) : clamp(value, 25, 1350),
        }
      : segment,
  );
}
export function addSegment(segments: KilnSegment[]): KilnSegment[] {
  if (segments.length >= 10) return segments;
  return [
    ...segments,
    { id: newId(), minutes: 30, target: segments.at(-1)?.target ?? 25 },
  ];
}
export function kilnPreset(
  kind: "balanced" | "fast" | "gentle",
): KilnSegment[] {
  const times =
    kind === "fast"
      ? [30, 60, 60, 10, 65]
      : kind === "gentle"
        ? [120, 220, 170, 35, 280]
        : [90, 150, 120, 25, 180];
  return [200, 900, 1240, 1240, 25].map((target, i) => ({
    id: newId(),
    target,
    minutes: times[i],
  }));
}
