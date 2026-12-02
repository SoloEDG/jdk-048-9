import type { FormDraft } from "@/shared/types";
import { clamp } from "@/shared/document";
export function setRadius(
  form: FormDraft,
  id: string,
  radius: number,
): FormDraft {
  return {
    ...form,
    points: form.points.map((point) =>
      point.id === id ? { ...point, radius: clamp(radius, 18, 85) } : point,
    ),
  };
}
export function applySilhouette(
  form: FormDraft,
  kind: "vase" | "bowl" | "cup",
): FormDraft {
  const radii = {
    vase: [35, 53, 57, 29, 32],
    bowl: [25, 38, 56, 70, 77],
    cup: [34, 36, 38, 41, 42],
  };
  return {
    ...form,
    height: kind === "bowl" ? 95 : kind === "cup" ? 125 : 180,
    points: form.points.map((point, i) => ({
      ...point,
      radius: radii[kind][i],
    })),
  };
}
export function updateDimension(
  form: FormDraft,
  key: "height" | "thickness",
  value: number,
): FormDraft {
  return {
    ...form,
    [key]: key === "height" ? clamp(value, 70, 280) : clamp(value, 2, 12),
  };
}
