import { Plus, Trash2 } from "lucide-react";
import type { FormDraft, SlipPlan, SlipSimulation } from "@/shared/types";
import { MAX_HOLES, addHole, removeHole, updateHole } from "../model/operations";

interface Props {
  form: FormDraft;
  plan: SlipPlan;
  sim: SlipSimulation;
  onChange: (plan: SlipPlan) => void;
}

const statusText = {
  open: "留空",
  threatened: "受威胁",
  sealed: "已闭合",
};
const statusClass = {
  open: "ok",
  threatened: "warn",
  sealed: "bad",
};

export function HoleTable({ form, plan, sim, onChange }: Props) {
  return (
    <div className="slip-holes">
      <div className="subheading">
        <h3>必须留空的细孔</h3>
        <span>
          {plan.holes.length} / {MAX_HOLES} 孔
        </span>
      </div>
      {plan.holes.map((hole) => {
        const trace = sim.holeTraces.find((t) => t.id === hole.id);
        const finalStep = trace?.statusAfterEach.at(-1);
        const status = finalStep?.status ?? "open";
        return (
          <article key={hole.id} className="hole-row">
            <header>
              <strong>{hole.name}</strong>
              <span className={`hole-status ${statusClass[status]}`}>
                {statusText[status]}
                {trace?.sealedAfterOrder
                  ? ` · 第${trace.sealedAfterOrder}笔后`
                  : ""}
              </span>
              <button
                className="icon"
                aria-label={`删除${hole.name}`}
                onClick={() => onChange(removeHole(plan, hole.id))}
              >
                <Trash2 size={14} />
              </button>
            </header>
            <label className="range-row">
              <span>孔位器高</span>
              <input
                aria-label={`${hole.name}器高`}
                type="range"
                min={5}
                max={95}
                value={Math.round(hole.h * 100)}
                onChange={(e) =>
                  onChange(
                    updateHole(plan, hole.id, {
                      h: Number(e.target.value) / 100,
                    }),
                  )
                }
              />
              <output>{Math.round(hole.h * 100)}%</output>
            </label>
            <label className="range-row">
              <span>周向角</span>
              <input
                aria-label={`${hole.name}周向角`}
                type="range"
                min={-170}
                max={170}
                value={Math.round(hole.theta)}
                onChange={(e) =>
                  onChange(
                    updateHole(plan, hole.id, {
                      theta: Number(e.target.value),
                    }),
                  )
                }
              />
              <output>{Math.round(hole.theta)}°</output>
            </label>
            <label className="range-row">
              <span>孔径</span>
              <input
                aria-label={`${hole.name}孔径`}
                type="range"
                min={1}
                max={6}
                step={0.2}
                value={hole.diameterMm}
                onChange={(e) =>
                  onChange(
                    updateHole(plan, hole.id, {
                      diameterMm: Number(e.target.value),
                    }),
                  )
                }
              />
              <output>{hole.diameterMm.toFixed(1)} mm</output>
            </label>
            {trace && (
              <div className="hole-timeline" aria-label={`${hole.name}逐笔状态`}>
                {trace.statusAfterEach
                  .filter((s) => s.afterOrder > 0)
                  .map((s) => (
                    <span
                      key={s.afterOrder}
                      className={`hole-step ${statusClass[s.status]}`}
                      title={`第${s.afterOrder}笔后：${statusText[s.status]}，剩余间隙 ${
                        Number.isFinite(s.gapMm) ? s.gapMm.toFixed(1) : "—"
                      } mm`}
                    >
                      {s.afterOrder}
                    </span>
                  ))}
                <small>逐笔回看（悬停看剩余间隙）</small>
              </div>
            )}
          </article>
        );
      })}
      <button
        className="text-button"
        disabled={plan.holes.length >= MAX_HOLES}
        onClick={() => onChange(addHole(plan))}
      >
        <Plus size={15} />
        圈入一个必须留空的细孔（器高 {form.height} mm）
      </button>
    </div>
  );
}
