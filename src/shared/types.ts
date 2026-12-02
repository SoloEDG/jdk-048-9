export interface ProfilePoint {
  id: string;
  height: number;
  radius: number;
}
export interface FormDraft {
  height: number;
  thickness: number;
  points: ProfilePoint[];
  clay: "stoneware" | "porcelain";
}
export interface GlazeLayer {
  id: string;
  material: "celadon" | "iron" | "cobalt" | "ash" | "clear";
  thickness: number;
}
export interface KilnSegment {
  id: string;
  minutes: number;
  target: number;
}
export interface Recipe {
  name: string;
  form: FormDraft;
  layers: GlazeLayer[];
  segments: KilnSegment[];
}
export interface ThermalSample {
  minute: number;
  chamber: number;
  core: number;
  dose: number;
}
export interface FiringResult {
  id: string;
  createdAt: string;
  recipe: Recipe;
  color: string;
  shrinkage: number;
  cracking: number;
  flow: number;
  maturity: number;
  distortion: number;
  thermal: ThermalSample[];
  observations: string[];
}
export interface Comparison {
  id: string;
  recipe: Recipe;
  result: FiringResult;
}
export interface StudioDocument {
  version: 1;
  recipe: Recipe;
  comparisons: Comparison[];
  works: FiringResult[];
}
export type WorkspaceTab = "form" | "glaze" | "kiln" | "firing" | "gallery";
