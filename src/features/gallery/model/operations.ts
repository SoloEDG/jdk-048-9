import type { StudioDocument, FiringResult } from "@/shared/types";
import { copyRecipe } from "@/shared/document";
export function collectWork(
  document: StudioDocument,
  result: FiringResult,
): StudioDocument {
  if (document.works.some((work) => work.id === result.id)) return document;
  return {
    ...document,
    works: [structuredClone(result), ...document.works].slice(0, 24),
  };
}
export function removeWork(
  document: StudioDocument,
  id: string,
): StudioDocument {
  return {
    ...document,
    works: document.works.filter((work) => work.id !== id),
  };
}
export function reuseWork(
  document: StudioDocument,
  work: FiringResult,
): StudioDocument {
  return { ...document, recipe: copyRecipe(work.recipe) };
}
