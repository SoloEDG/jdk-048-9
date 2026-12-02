import type { KilnSegment } from "@/shared/types";
export function curvePoints(segments: KilnSegment[]) {
  let minute = 0;
  return [
    { minute: 0, temperature: 25 },
    ...segments.map((segment) => {
      minute += segment.minutes;
      return { minute, temperature: segment.target };
    }),
  ];
}
export function temperatureAt(segments: KilnSegment[], minute: number): number {
  const points = curvePoints(segments);
  for (let i = 1; i < points.length; i++) {
    if (minute <= points[i].minute) {
      const a = points[i - 1];
      const b = points[i];
      return (
        a.temperature +
        (b.temperature - a.temperature) *
          Math.max(0, (minute - a.minute) / (b.minute - a.minute))
      );
    }
  }
  return points.at(-1)?.temperature ?? 25;
}
export function curveSummary(segments: KilnSegment[]) {
  const points = curvePoints(segments);
  return {
    minutes: points.at(-1)?.minute ?? 0,
    peak: Math.max(...points.map((point) => point.temperature)),
    maxRamp: Math.max(
      0,
      ...segments.map(
        (segment, i) =>
          ((segment.target - points[i].temperature) / segment.minutes) * 60,
      ),
    ),
  };
}
