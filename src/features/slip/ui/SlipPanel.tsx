import { CheckCircle2, RotateCcw } from "lucide-react";
import type { Recipe, SlipPlan, SlipSimulation, SlipStroke } from "@/shared/types";
import {
  addStroke,
  consistencyOptions,
  updateSettings,
} from "../model/operations";
import { consistencyLabel } from "../lib/physics";
import { defaultSlipPlan } from "@/shared/defaults";
import { StrokeTable } from "./StrokeTable";
import { HoleTable } from "./HoleTable";
import { SlipReport } from "./SlipReport";

interface Props {
  recipe: Recipe;
  sim: SlipSimulation;
  selectedStrokeId: string | null;
  onSelectStroke: (id: string | null) => void;
  onChange: (recipe: Recipe) => void;
  onConfirm: () => void;
}

export function SlipPanel({
  recipe,
  sim,
  selectedStrokeId,
  onSelectStroke,
  onChange,
  onConfirm,
}: Props) {
  const plan = recipe.slip!;
  const s = plan.settings;
  const setPlan = (next: SlipPlan) =>
    onChange({ ...recipe, slip: next, slipConfirmed: false });
  const blocked = sim.conflicts.length > 0;

  return (
    <section className="editor-panel slip-panel">
      <div className="panel-heading">
        <h2>沥浆绘线台</h2>
        <p>细嘴壶在曲壁上沥出凸线：调壶嘴、倾倒与姿态，安排压序，守住细孔。</p>
      </div>

      <div className="subheading">
        <h3>细嘴壶与器物姿态</h3>
        <span>{consistencyLabel(s.consistency)}泥浆</span>
      </div>
      <div className="segmented">
        {consistencyOptions.map((option) => (
          <button
            key={option.id}
            onClick={() =>
              setPlan(updateSettings(plan, { consistency: option.id }))
            }
          >
            {option.label}
            <small>{option.hint}</small>
          </button>
        ))}
      </div>
      <label className="field">
        壶嘴口径 <output>{s.nozzleMm.toFixed(1)} mm</output>
        <input
          aria-label="壶嘴口径"
          type="range"
          min={1.2}
          max={4.5}
          step={0.1}
          value={s.nozzleMm}
          onChange={(e) =>
            setPlan(updateSettings(plan, { nozzleMm: Number(e.target.value) }))
          }
        />
      </label>
      <label className="field">
        倾倒速度 <output>{s.pourRate.toFixed(1)} g/s</output>
        <input
          aria-label="倾倒速度"
          type="range"
          min={1}
          max={7}
          step={0.1}
          value={s.pourRate}
          onChange={(e) =>
            setPlan(updateSettings(plan, { pourRate: Number(e.target.value) }))
          }
        />
      </label>
      <label className="field">
        器物姿态 · 倾斜角 <output>{s.tiltDeg}°</output>
        <input
          aria-label="器物姿态倾斜角"
          type="range"
          min={-25}
          max={25}
          step={1}
          value={s.tiltDeg}
          onChange={(e) =>
            setPlan(updateSettings(plan, { tiltDeg: Number(e.target.value) }))
          }
        />
      </label>
      <div className="metric-pair compact-pair">
        <label className="field inline-field">
          补料上限 <output>{s.refillLimit} 次</output>
          <input
            aria-label="补料次数上限"
            type="range"
            min={0}
            max={8}
            value={s.refillLimit}
            onChange={(e) =>
              setPlan(
                updateSettings(plan, { refillLimit: Number(e.target.value) }),
              )
            }
          />
        </label>
        <label className="field inline-field">
          停壶等候 <output>{s.waitBetweenMin} min</output>
          <input
            aria-label="笔间等候分钟"
            type="range"
            min={2}
            max={20}
            value={s.waitBetweenMin}
            onChange={(e) =>
              setPlan(
                updateSettings(plan, {
                  waitBetweenMin: Number(e.target.value),
                }),
              )
            }
          />
        </label>
      </div>

      <StrokeTable
        form={recipe.form}
        plan={plan}
        sim={sim}
        selectedId={selectedStrokeId}
        onSelect={(id) =>
          onSelectStroke(selectedStrokeId === id ? null : id)
        }
        onChange={setPlan}
        onAdd={(kind: SlipStroke["kind"]) => setPlan(addStroke(plan, kind))}
      />

      <HoleTable form={recipe.form} plan={plan} sim={sim} onChange={setPlan} />

      <SlipReport plan={plan} sim={sim} confirmed={Boolean(recipe.slipConfirmed)} />

      <div className="button-row">
        <button
          className="primary"
          disabled={blocked}
          onClick={onConfirm}
          title={blocked ? "存在接牢与留孔冲突，无法确认" : "把凸线并入器形"}
        >
          <CheckCircle2 size={16} />
          {recipe.slipConfirmed ? "重新确认凸线并入器形" : "确认凸线并入器形"}
        </button>
        <button className="secondary" onClick={() => setPlan(defaultSlipPlan())}>
          <RotateCcw size={15} />
          重置绘线方案
        </button>
      </div>
      {blocked && (
        <p className="note conflict-hint">
          存在冲突时无法确认。按报告中给出的走壶与等候建议调整壶嘴、倾倒速度、笔序或孔位，直到冲突清零。
        </p>
      )}
    </section>
  );
}
