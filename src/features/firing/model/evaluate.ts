import type { Recipe, FiringResult } from "@/shared/types";
import { copyRecipe, newId } from "@/shared/document";
import { layeredColor } from "@/features/glaze";
import { simulateSlip } from "@/features/slip";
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

  let slipInfo: FiringResult["slipInfo"];
  if (frozen.slip && frozen.slipConfirmed) {
    const slipSim = simulateSlip(frozen.form, frozen.slip);
    const sealedHoles = slipSim.holeTraces
      .filter((t) => t.sealedAfterOrder !== null)
      .map((t) => frozen.slip!.holes.find((h) => h.id === t.id)?.name ?? "细孔");
    slipInfo = {
      strokeCount: frozen.slip.strokes.length,
      crossingCount: slipSim.crossings.length,
      bondedCount: slipSim.crossings.filter((c) => c.bonded).length,
      sealedHoles,
      confirmed: true,
    };
    const shrinkPct = (risks.shrinkage * 100).toFixed(1);
    observations.push(
      `器壁带 ${frozen.slip.strokes.length} 笔沥浆凸线入窑：施釉覆盖凸顶与沟底，烧后线条随胎收缩约 ${shrinkPct}% 并略塌陷，凸起作为真实器形保留。`,
    );
    if (sealedHoles.length)
      observations.push(`绘线阶段记录的闭合细孔：${sealedHoles.join("、")}。`);
  }
  return {
    id: newId(),
    createdAt: new Date().toISOString(),
    recipe: frozen,
    thermal,
    ...risks,
    color: layeredColor(frozen.layers, frozen.form.clay, risks.maturity),
    observations,
    slipInfo,
  };
}
