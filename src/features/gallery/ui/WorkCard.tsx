import { Trash2, ArrowUpRight } from "lucide-react";
import type { FiringResult } from "@/shared/types";
import { VesselScene } from "@/features/form";
import { simulateSlip } from "@/features/slip";
import { workDate, workTraits } from "../lib/labels";
export function WorkCard({
  work,
  onReuse,
  onRemove,
}: {
  work: FiringResult;
  onReuse: () => void;
  onRemove: () => void;
}) {
  const slipPlan =
    work.recipe.slipConfirmed && work.recipe.slip
      ? work.recipe.slip
      : undefined;
  const slipSim = slipPlan ? simulateSlip(work.recipe.form, slipPlan) : undefined;
  return (
    <article className="work-card">
      <div className="work-image">
        <VesselScene
          compact
          form={work.recipe.form}
          color={work.color}
          shrinkage={work.shrinkage}
          distortion={work.distortion}
          cracking={work.cracking}
          flow={work.flow}
          slipPlan={slipPlan}
          slipSim={slipSim}
        />
      </div>
      <div className="work-body">
        <span className="eyebrow">{workDate(work)}</span>
        <h3>{work.recipe.name}</h3>
        <p>{workTraits(work).join(" · ")}</p>
        <details>
          <summary>烧成手记</summary>
          <p>
            {work.recipe.form.thickness} mm 器壁 · {work.recipe.layers.length}{" "}
            层釉 · 烧缩 {(work.shrinkage * 100).toFixed(1)}%
          </p>
          {work.slipInfo?.confirmed && (
            <p>
              沥浆凸线 {work.slipInfo.strokeCount} 笔，交叉{" "}
              {work.slipInfo.bondedCount}/{work.slipInfo.crossingCount} 接牢
              {work.slipInfo.sealedHoles.length
                ? `；闭合细孔：${work.slipInfo.sealedHoles.join("、")}`
                : "；细孔全部留空"}
            </p>
          )}
          {work.observations.map((note) => (
            <p key={note}>{note}</p>
          ))}
        </details>
        <footer>
          <button className="text-button" onClick={onReuse}>
            以此再做一件
            <ArrowUpRight size={14} />
          </button>
          <button
            className="icon"
            aria-label={`移除作品${work.recipe.name}`}
            onClick={onRemove}
          >
            <Trash2 size={15} />
          </button>
        </footer>
      </div>
    </article>
  );
}
