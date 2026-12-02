import type { Recipe, FiringResult } from "@/shared/types";
import { copyRecipe, newId } from "@/shared/document";
import { layeredColor } from "@/features/glaze";
import { thermalHistory } from "../lib/thermal";
import { firingRisks } from "../lib/risks";
export function evaluateRecipe(recipe: Recipe): FiringResult {
  const frozen = copyRecipe(recipe);
  const thermal = thermalHistory(frozen);
  const risks = firingRisks(frozen, thermal);
  const observations = [];
  if (risks.maturity < 0.75)
    observations.push("热功不足，釉面偏干，颜色尚未充分发育。");
  if (risks.cracking > 0.45)
    observations.push("器壁温差与釉胎膨胀差增大，出现明显开裂。");
  else observations.push("釉胎结合较平稳，保留细微自然纹理。");
  if (risks.flow > 0.5)
    observations.push("釉层熔融后向下流动，肩部至腹部留下流釉痕。");
  if (risks.distortion > 0.08)
    observations.push("高温软化使腹部外鼓，器形有轻微变形。");
  return {
    id: newId(),
    createdAt: new Date().toISOString(),
    recipe: frozen,
    thermal,
    ...risks,
    color: layeredColor(frozen.layers, frozen.form.clay, risks.maturity),
    observations,
  };
}
