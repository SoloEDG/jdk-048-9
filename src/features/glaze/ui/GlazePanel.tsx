import { Plus } from "lucide-react";
import type { Recipe } from "@/shared/types";
import { glazeOptions } from "../model/catalog";
import { addLayer } from "../model/operations";
import { LayerStack } from "./LayerStack";
export function GlazePanel({
  recipe,
  onChange,
}: {
  recipe: Recipe;
  onChange: (recipe: Recipe) => void;
}) {
  return (
    <section className="editor-panel">
      <div className="panel-heading">
        <h2>叠出属于你的釉色</h2>
        <p>从下到上，每一层都留下痕迹。</p>
      </div>
      <div className="glaze-palette">
        {glazeOptions.map(([key, material]) => (
          <button
            key={key}
            disabled={recipe.layers.length >= 6}
            onClick={() =>
              onChange({ ...recipe, layers: addLayer(recipe.layers, key) })
            }
          >
            <i style={{ background: material.color }} />
            <strong>{material.name}</strong>
            <small>{material.note}</small>
            <Plus size={14} />
          </button>
        ))}
      </div>
      <div className="subheading">
        <h3>釉层顺序</h3>
        <span>{recipe.layers.length} / 6 层</span>
      </div>
      <LayerStack
        layers={recipe.layers}
        onChange={(layers) => onChange({ ...recipe, layers })}
      />
      {recipe.slipConfirmed && recipe.slip && (
        <p className="note slip-glaze-note">
          已确认 {recipe.slip.strokes.length} 笔沥浆凸线并入器形：施釉需同时覆盖凸顶与沟底，
          沟底易积釉、凸顶易薄釉，叠层时留意厚度差。
        </p>
      )}
      <p className="note">
        预览显示施釉色。最终色泽由釉层、泥胎与实际热程共同形成。
      </p>
    </section>
  );
}
