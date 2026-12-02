import { Plus, X } from "lucide-react";
import type { Recipe } from "@/shared/types";
import { curveSummary } from "../lib/curve";
import { updateSegment, addSegment, kilnPreset } from "../model/operations";
import { CurveChart } from "./CurveChart";
export function KilnPanel({
  recipe,
  onChange,
}: {
  recipe: Recipe;
  onChange: (recipe: Recipe) => void;
}) {
  const summary = curveSummary(recipe.segments);
  return (
    <section className="editor-panel">
      <div className="panel-heading">
        <h2>让时间与温度对话</h2>
        <p>升温、保温、冷却，火也有节奏。</p>
      </div>
      <div className="segmented">
        {(["balanced", "gentle", "fast"] as const).map((kind, i) => (
          <button
            key={kind}
            onClick={() => onChange({ ...recipe, segments: kilnPreset(kind) })}
          >
            {["均衡烧", "缓慢烧", "快速烧"][i]}
          </button>
        ))}
      </div>
      <CurveChart segments={recipe.segments} />
      <div className="curve-legend">
        <span className="rust-dot" />
        窑内目标温度
      </div>
      <div className="segment-table">
        <div className="segment-head">
          <span>阶段</span>
          <span>用时 / min</span>
          <span>终温 / °C</span>
          <span />
        </div>
        {recipe.segments.map((segment, i) => (
          <div className="segment-row" key={segment.id}>
            <span>{String(i + 1).padStart(2, "0")}</span>
            <input
              aria-label={`阶段${i + 1}用时`}
              type="number"
              min="5"
              max="480"
              value={segment.minutes}
              onChange={(e) =>
                onChange({
                  ...recipe,
                  segments: updateSegment(
                    recipe.segments,
                    segment.id,
                    "minutes",
                    Number(e.target.value),
                  ),
                })
              }
            />
            <input
              aria-label={`阶段${i + 1}终温`}
              type="number"
              min="25"
              max="1350"
              value={segment.target}
              onChange={(e) =>
                onChange({
                  ...recipe,
                  segments: updateSegment(
                    recipe.segments,
                    segment.id,
                    "target",
                    Number(e.target.value),
                  ),
                })
              }
            />
            <button
              className="icon"
              aria-label={`移除阶段${i + 1}`}
              disabled={recipe.segments.length <= 1}
              onClick={() =>
                onChange({
                  ...recipe,
                  segments: recipe.segments.filter((s) => s.id !== segment.id),
                })
              }
            >
              <X size={14} />
            </button>
          </div>
        ))}
      </div>
      <button
        className="text-button"
        disabled={recipe.segments.length >= 10}
        onClick={() =>
          onChange({ ...recipe, segments: addSegment(recipe.segments) })
        }
      >
        <Plus size={15} />
        添加阶段
      </button>
      <div className="metric-pair">
        <span>
          总时长<strong>{(summary.minutes / 60).toFixed(1)} h</strong>
        </span>
        <span>
          最高温度<strong>{summary.peak} °C</strong>
        </span>
      </div>
    </section>
  );
}
