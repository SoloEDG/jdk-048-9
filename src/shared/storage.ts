import type { StudioDocument } from "./types";
import { createDocument, defaultSlipPlan } from "./defaults";
const storageKey = "kiln-studio-jdk-048-v1";
export function loadDocument(): StudioDocument {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return createDocument();
    const value = JSON.parse(raw) as StudioDocument;
    if (
      value.version !== 1 ||
      !Array.isArray(value.recipe?.form?.points) ||
      !Array.isArray(value.recipe.layers) ||
      !Array.isArray(value.recipe.segments) ||
      !Array.isArray(value.works) ||
      !Array.isArray(value.comparisons)
    )
      return createDocument();
    // 旧存档没有沥浆方案时补齐，保证模块始终可用。
    if (!value.recipe.slip) {
      value.recipe.slip = defaultSlipPlan();
      value.recipe.slipConfirmed = false;
    }
    return value;
  } catch {
    return createDocument();
  }
}
export function saveDocument(document: StudioDocument): string | null {
  try {
    localStorage.setItem(storageKey, JSON.stringify(document));
    return null;
  } catch {
    return "本地空间不足，本次修改尚未保存。可移除不需要的作品后重试。";
  }
}
