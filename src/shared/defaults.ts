import type { Recipe, StudioDocument } from "./types";
export function createRecipe(): Recipe {
  return {
    name: "雨后 · 青釉瓶",
    form: {
      height: 180,
      thickness: 5,
      clay: "stoneware",
      points: [
        { id: "foot", height: 0, radius: 35 },
        { id: "belly", height: 0.25, radius: 53 },
        { id: "shoulder", height: 0.57, radius: 57 },
        { id: "neck", height: 0.82, radius: 29 },
        { id: "lip", height: 1, radius: 32 },
      ],
    },
    layers: [
      { id: "base-celadon", material: "celadon", thickness: 0.65 },
      { id: "top-clear", material: "clear", thickness: 0.25 },
    ],
    segments: [
      { id: "dry", minutes: 90, target: 200 },
      { id: "bisque", minutes: 150, target: 900 },
      { id: "mature", minutes: 120, target: 1240 },
      { id: "hold", minutes: 25, target: 1240 },
      { id: "cool", minutes: 180, target: 25 },
    ],
  };
}
export function createDocument(): StudioDocument {
  return { version: 1, recipe: createRecipe(), comparisons: [], works: [] };
}
