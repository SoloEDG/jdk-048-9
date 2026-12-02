import { ArrowUp, ArrowDown, X } from "lucide-react";
import type { GlazeLayer } from "@/shared/types";
import { glazeCatalog } from "../model/catalog";
import { moveLayer, setLayerThickness } from "../model/operations";
export function LayerStack({
  layers,
  onChange,
}: {
  layers: GlazeLayer[];
  onChange: (layers: GlazeLayer[]) => void;
}) {
  return (
    <div className="layer-stack">
      {[...layers].reverse().map((layer, reverseIndex) => {
        const material = glazeCatalog[layer.material];
        const index = layers.length - reverseIndex - 1;
        return (
          <article className="layer" key={layer.id}>
            <div className="layer-title">
              <i style={{ background: material.color }} />
              <strong>{material.name}</strong>
              <span>{index === 0 ? "接触泥胎" : `第 ${index + 1} 层`}</span>
              <button
                className="icon"
                aria-label={`${material.name}向上移`}
                disabled={index === layers.length - 1}
                onClick={() => onChange(moveLayer(layers, layer.id, 1))}
              >
                <ArrowUp size={14} />
              </button>
              <button
                className="icon"
                aria-label={`${material.name}向下移`}
                disabled={index === 0}
                onClick={() => onChange(moveLayer(layers, layer.id, -1))}
              >
                <ArrowDown size={14} />
              </button>
              <button
                className="icon"
                aria-label={`移除${material.name}`}
                onClick={() =>
                  onChange(layers.filter((item) => item.id !== layer.id))
                }
              >
                <X size={14} />
              </button>
            </div>
            <label className="range-row">
              <span>厚度</span>
              <input
                aria-label={`${material.name}釉厚`}
                type="range"
                min="0.1"
                max="1.5"
                step="0.05"
                value={layer.thickness}
                onChange={(e) =>
                  onChange(
                    setLayerThickness(layers, layer.id, Number(e.target.value)),
                  )
                }
              />
              <output>{layer.thickness.toFixed(2)} mm</output>
            </label>
          </article>
        );
      })}
      {!layers.length && (
        <p className="empty">当前为裸胎。选一种釉开始叠涂。</p>
      )}
    </div>
  );
}
