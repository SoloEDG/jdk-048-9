import type { FiringResult } from "@/shared/types";
export function workDate(work: FiringResult): string {
  return new Date(work.createdAt).toLocaleString("zh-CN", {
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}
export function workTraits(work: FiringResult): string[] {
  const traits = [work.recipe.form.clay === "porcelain" ? "高白瓷" : "砂质陶"];
  if (work.slipInfo?.confirmed)
    traits.push(
      `沥浆凸线${work.slipInfo.strokeCount}笔${
        work.slipInfo.sealedHoles.length ? "·含闭合孔" : ""
      }`,
    );
  if (work.cracking > 0.45) traits.push("开裂");
  if (work.flow > 0.5) traits.push("流釉");
  if (work.maturity < 0.75) traits.push("欠火");
  if (traits.length === 1) traits.push("釉色温润");
  return traits;
}
