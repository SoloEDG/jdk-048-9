import { X, Plus } from "lucide-react";
import type { StudioDocument, Recipe } from "@/shared/types";
export function ComparisonTray({
  document,
  onPin,
  onLoad,
  onDrop,
}: {
  document: StudioDocument;
  onPin: () => void;
  onLoad: (recipe: Recipe) => void;
  onDrop: (id: string) => void;
}) {
  return (
    <section className="comparison-tray">
      <div className="subheading">
        <h3>入窑前 · 方案比较</h3>
        <button
          className="text-button"
          disabled={document.comparisons.length >= 3}
          onClick={onPin}
        >
          <Plus size={14} />
          留一份方案
        </button>
      </div>
      {!document.comparisons.length && (
        <p className="note">
          留住当前方案，再调整器壁、釉层或温度，比较预测差异。
        </p>
      )}
      <div className="comparison-grid">
        {document.comparisons.map((item, i) => (
          <article key={item.id} className="comparison-card">
            <header>
              <span>方案 {String.fromCharCode(65 + i)}</span>
              <button
                className="icon"
                aria-label={`移除方案${String.fromCharCode(65 + i)}`}
                onClick={() => onDrop(item.id)}
              >
                <X size={13} />
              </button>
            </header>
            <i
              className="color-chip"
              style={{ background: item.result.color }}
            />
            <strong>{item.recipe.name}</strong>
            <div>
              <span>{item.recipe.form.thickness} mm 器壁</span>
              <span>{item.recipe.layers.length} 层釉</span>
            </div>
            <p>
              裂纹 {(item.result.cracking * 100).toFixed(0)}% · 流釉{" "}
              {(item.result.flow * 100).toFixed(0)}%
            </p>
            <button className="text-button" onClick={() => onLoad(item.recipe)}>
              载入这份方案 ↗
            </button>
          </article>
        ))}
      </div>
    </section>
  );
}
