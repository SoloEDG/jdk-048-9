import type { Recipe, SlipPlan, StudioDocument } from "@/shared/types";
import { newId } from "./document";

export function defaultSlipPlan(): SlipPlan {
  return {
    settings: {
      nozzleMm: 2.4,
      pourRate: 3.2,
      tiltDeg: 8,
      consistency: "medium",
      refillLimit: 3,
      waitBetweenMin: 6,
    },
    strokes: [
      {
        id: newId(),
        order: 1,
        name: "经线 甲",
        kind: "meridian",
        from: { h: 0.18, theta: -38 },
        to: { h: 0.86, theta: -38 },
        pourScale: 1,
        topAtCrossings: true,
      },
      {
        id: newId(),
        order: 2,
        name: "环带 乙",
        kind: "ring",
        from: { h: 0.52, theta: -110 },
        to: { h: 0.52, theta: 110 },
        pourScale: 0.9,
        topAtCrossings: false,
      },
      {
        id: newId(),
        order: 3,
        name: "斜引 丙",
        kind: "diagonal",
        from: { h: 0.3, theta: 72 },
        to: { h: 0.74, theta: -8 },
        pourScale: 0.8,
        topAtCrossings: true,
      },
    ],
    holes: [
      { id: newId(), name: "气孔 一", h: 0.42, theta: 95, diameterMm: 3, mustStayOpen: true },
      { id: newId(), name: "气孔 二", h: 0.66, theta: 28, diameterMm: 2.4, mustStayOpen: true },
    ],
  };
}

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
    slip: defaultSlipPlan(),
    slipConfirmed: false,
  };
}
export function createDocument(): StudioDocument {
  return { version: 1, recipe: createRecipe(), comparisons: [], works: [] };
}
