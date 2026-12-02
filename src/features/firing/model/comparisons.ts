import type { StudioDocument, Recipe } from "@/shared/types";
import { copyRecipe, newId } from "@/shared/document";
import { evaluateRecipe } from "./evaluate";
export function pinComparison(document: StudioDocument): StudioDocument {
  if (document.comparisons.length >= 3) return document;
  const recipe = copyRecipe(document.recipe);
  return {
    ...document,
    comparisons: [
      ...document.comparisons,
      { id: newId(), recipe, result: evaluateRecipe(recipe) },
    ],
  };
}
export function loadComparison(
  document: StudioDocument,
  recipe: Recipe,
): StudioDocument {
  return { ...document, recipe: copyRecipe(recipe) };
}
export function dropComparison(
  document: StudioDocument,
  id: string,
): StudioDocument {
  return {
    ...document,
    comparisons: document.comparisons.filter((item) => item.id !== id),
  };
}
