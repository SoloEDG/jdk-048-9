import type { FormDraft } from "@/shared/types";
export function radiusAt(form: FormDraft, height: number): number {
  const points = form.points;
  const upper = points.findIndex((point) => point.height >= height);
  if (upper <= 0) return points[0].radius;
  const a = points[upper - 1];
  const b = points[upper];
  const t = (height - a.height) / (b.height - a.height);
  // Cosine interpolation keeps the lathed profile smooth at each station.
  return a.radius + ((b.radius - a.radius) * (1 - Math.cos(t * Math.PI))) / 2;
}
export function formMetrics(form: FormDraft) {
  let volume = 0;
  let capacity = 0;
  const step = form.height / 160;
  for (let i = 0; i < 160; i++) {
    const outer = radiusAt(form, (i + 0.5) / 160);
    const inner =
      i * step < form.thickness ? 0 : Math.max(0, outer - form.thickness);
    volume += Math.PI * (outer * outer - inner * inner) * step;
    capacity += Math.PI * inner * inner * step;
  }
  const density = form.clay === "porcelain" ? 2.35 : 2.1;
  return {
    mass: (volume / 1000) * density,
    capacity: capacity / 1000,
    width: Math.max(...form.points.map((p) => p.radius)) * 2,
  };
}
export function latheProfile(
  form: FormDraft,
  shrinkage = 0,
  distortion = 0,
): [number, number][] {
  const profile: [number, number][] = [[0, 0]];
  const factor = 1 - shrinkage;
  for (let i = 0; i <= 100; i++) {
    const h = i / 100;
    profile.push([
      radiusAt(form, h) * factor * (1 + distortion * Math.sin(h * Math.PI)),
      h * form.height * factor,
    ]);
  }
  for (let i = 100; i >= 0; i--) {
    const h = i / 100;
    profile.push([
      Math.max(0, radiusAt(form, h) - form.thickness) *
        factor *
        (1 + distortion * Math.sin(h * Math.PI)),
      Math.max(form.thickness, h * form.height) * factor,
    ]);
  }
  profile.push([0, form.thickness * factor]);
  return profile;
}
