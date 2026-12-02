import { ArrowDown, ArrowUp, Trash2 } from "lucide-react";
import type { SlipPlan, SlipSimulation, SlipStroke } from "@/shared/types";
import { MAX_STROKES, moveStroke, patchStroke, removeStroke } from "../model/operations";
import { strokeLengthMm } from "../lib/physics";
import type { FormDraft } from "@/shared/types";

interface Props {
  form: FormDraft;
  plan: SlipPlan;
  sim: SlipSimulation;
  selectedId: string | null;
  onSelect: (id: string) => void;
  onChange: (plan: SlipPlan) => void;
  onAdd: (kind: SlipStroke["kind"]) => void;
}

const kindLabel: Record<SlipStroke["kind"], string> = {
  meridian: "经线",
  ring: "环带",
  diagonal: "斜引",
};

export function StrokeTable({
  form,
  plan,
  sim,
  selectedId,
  onSelect,
  onChange,
  onAdd,
}: Props) {
  const strokes = [...plan.strokes].sort((a, b) => a.order - b.order);
  return (
    <div className="slip-strokes">
      <div className="subheading">
        <h3>走壶笔序（先后决定吸水与压序）</h3>
        <span>
          {strokes.length} / {MAX_STROKES} 笔
        </span>
      </div>
      {strokes.map((stroke, index) => {
        const rows = sim.samples[stroke.id] ?? [];
        const avgBead = rows.length
          ? rows.reduce((sum, s) => sum + s.beadMm, 0) / rows.length
          : 0;
        const maxWet = rows.length ? Math.max(...rows.map((s) => s.wetMm)) : 0;
        const length = strokeLengthMm(form, stroke);
        const selected = stroke.id === selectedId;
        return (
          <article
            key={stroke.id}
            className={selected ? "slip-stroke selected" : "slip-stroke"}
          >
            <header>
              <button
                className="stroke-title"
                onClick={() => onSelect(stroke.id)}
              >
                <em>{stroke.order}</em>
                <strong>{stroke.name}</strong>
                <span>{kindLabel[stroke.kind]}</span>
              </button>
              <div className="stroke-actions">
                <button
                  className="icon"
                  aria-label={`${stroke.name}上移`}
                  disabled={index === 0}
                  onClick={() => onChange(moveStroke(plan, stroke.id, -1))}
                >
                  <ArrowUp size={14} />
                </button>
                <button
                  className="icon"
                  aria-label={`${stroke.name}下移`}
                  disabled={index === strokes.length - 1}
                  onClick={() => onChange(moveStroke(plan, stroke.id, 1))}
                >
                  <ArrowDown size={14} />
                </button>
                <button
                  className="icon"
                  aria-label={`删除${stroke.name}`}
                  onClick={() => onChange(removeStroke(plan, stroke.id))}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </header>
            <div className="stroke-stats">
              <span>
                路径<strong>{length.toFixed(0)} mm</strong>
              </span>
              <span>
                湿态线高<strong>{avgBead.toFixed(1)} mm</strong>
              </span>
              <span>
                湿边半宽<strong>{maxWet.toFixed(1)} mm</strong>
              </span>
            </div>
            {selected && (
              <div className="stroke-editor">
                <label className="range-row">
                  <span>起点器高</span>
                  <input
                    aria-label={`${stroke.name}起点器高`}
                    type="range"
                    min={5}
                    max={95}
                    value={Math.round(stroke.from.h * 100)}
                    onChange={(e) =>
                      onChange(
                        patchStroke(plan, stroke.id, {
                          from: { ...stroke.from, h: Number(e.target.value) / 100 },
                        }),
                      )
                    }
                  />
                  <output>{Math.round(stroke.from.h * 100)}%</output>
                </label>
                <label className="range-row">
                  <span>终点器高</span>
                  <input
                    aria-label={`${stroke.name}终点器高`}
                    type="range"
                    min={5}
                    max={95}
                    value={Math.round(stroke.to.h * 100)}
                    onChange={(e) =>
                      onChange(
                        patchStroke(plan, stroke.id, {
                          to: { ...stroke.to, h: Number(e.target.value) / 100 },
                        }),
                      )
                    }
                  />
                  <output>{Math.round(stroke.to.h * 100)}%</output>
                </label>
                <label className="range-row">
                  <span>周向角</span>
                  <input
                    aria-label={`${stroke.name}周向角`}
                    type="range"
                    min={-170}
                    max={170}
                    value={Math.round(
                      (stroke.from.theta + stroke.to.theta) / 2,
                    )}
                    onChange={(e) => {
                      const center = Number(e.target.value);
                      const current = (stroke.from.theta + stroke.to.theta) / 2;
                      const shift = center - current;
                      onChange(
                        patchStroke(plan, stroke.id, {
                          from: {
                            ...stroke.from,
                            theta: stroke.from.theta + shift,
                          },
                          to: { ...stroke.to, theta: stroke.to.theta + shift },
                        }),
                      );
                    }}
                  />
                  <output>
                    {Math.round((stroke.from.theta + stroke.to.theta) / 2)}°
                  </output>
                </label>
                <label className="range-row">
                  <span>单笔流量</span>
                  <input
                    aria-label={`${stroke.name}流量系数`}
                    type="range"
                    min={50}
                    max={150}
                    value={Math.round(stroke.pourScale * 100)}
                    onChange={(e) =>
                      onChange(
                        patchStroke(plan, stroke.id, {
                          pourScale: Number(e.target.value) / 100,
                        }),
                      )
                    }
                  />
                  <output>{Math.round(stroke.pourScale * 100)}%</output>
                </label>
                <label className="check-row">
                  <input
                    type="checkbox"
                    checked={stroke.topAtCrossings}
                    onChange={(e) =>
                      onChange(
                        patchStroke(plan, stroke.id, {
                          topAtCrossings: e.target.checked,
                        }),
                      )
                    }
                  />
                  交叉处要求此笔压在上面（两笔同时要求时由后画者压线，报告会标出）
                </label>
              </div>
            )}
          </article>
        );
      })}
      <div className="add-stroke-row">
        {(["meridian", "ring", "diagonal"] as const).map((kind) => (
          <button
            key={kind}
            className="secondary"
            disabled={strokes.length >= MAX_STROKES}
            onClick={() => onAdd(kind)}
          >
            + {kindLabel[kind]}
          </button>
        ))}
      </div>
    </div>
  );
}
