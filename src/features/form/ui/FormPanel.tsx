import type { Recipe } from "@/shared/types";
import { ProfileEditor } from "./ProfileEditor";
import {
  applySilhouette,
  setRadius,
  updateDimension,
} from "../model/operations";
import { formMetrics } from "../lib/geometry";
export function FormPanel({
  recipe,
  onChange,
}: {
  recipe: Recipe;
  onChange: (recipe: Recipe) => void;
}) {
  const form = recipe.form;
  const metrics = formMetrics(form);
  const change = (next: typeof form) => onChange({ ...recipe, form: next });
  return (
    <section className="editor-panel">
      <div className="panel-heading">
        <h2>从一个轮廓开始</h2>
        <p>塑出泥的比例，再交给火。</p>
      </div>
      <div className="segmented">
        {(["vase", "bowl", "cup"] as const).map((kind, i) => (
          <button
            key={kind}
            onClick={() => change(applySilhouette(form, kind))}
          >
            {["花器", "浅碗", "直杯"][i]}
          </button>
        ))}
      </div>
      <ProfileEditor
        form={form}
        onRadius={(id, radius) => change(setRadius(form, id, radius))}
      />
      <label className="field">
        器高 <output>{form.height} mm</output>
        <input
          aria-label="器高"
          type="range"
          min="70"
          max="280"
          value={form.height}
          onChange={(e) =>
            change(updateDimension(form, "height", Number(e.target.value)))
          }
        />
      </label>
      <label className="field">
        器壁厚度 <output>{form.thickness} mm</output>
        <input
          aria-label="器壁厚度"
          type="range"
          min="2"
          max="12"
          step="0.5"
          value={form.thickness}
          onChange={(e) =>
            change(updateDimension(form, "thickness", Number(e.target.value)))
          }
        />
      </label>
      <label className="field">
        泥料
        <select
          aria-label="泥料"
          value={form.clay}
          onChange={(e) =>
            change({ ...form, clay: e.target.value as typeof form.clay })
          }
        >
          <option value="stoneware">砂质陶土 · 沉静温润</option>
          <option value="porcelain">高白瓷土 · 细腻轻透</option>
        </select>
      </label>
      <div className="metric-pair">
        <span>
          预计泥重<strong>{Math.round(metrics.mass)} g</strong>
        </span>
        <span>
          内部容量<strong>{Math.round(metrics.capacity)} ml</strong>
        </span>
      </div>
    </section>
  );
}
