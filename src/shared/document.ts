import type { Recipe } from "./types";
export function copyRecipe(recipe: Recipe): Recipe {
  return structuredClone(recipe);
}
export function newId(): string {
  return crypto.randomUUID();
}
export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, Number.isFinite(value) ? value : min));
}
