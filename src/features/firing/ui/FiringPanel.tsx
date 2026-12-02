import type { FiringResult, Recipe } from "@/shared/types";
import { Flame, Check } from "lucide-react";
import { CurveChart, curveSummary } from "@/features/kiln";
interface Props {
  recipe: Recipe;
  prediction: FiringResult;
  progress: number | null;
  result: FiringResult | null;
  onStart: () => void;
  onCollect: () => void;
  collected: boolean;
}
export function FiringPanel({
  recipe,
  prediction,
  progress,
  result,
  onStart,
  onCollect,
  collected,
}: Props) {
  const active = progress !== null;
  const shown = result ?? prediction;
  const duration = curveSummary(shown.recipe.segments).minutes;
  return (
    <section className="editor-panel">
      <div className="panel-heading">
        <h2>等待一次窑变</h2>
        <p>泥、釉与热，留下共同的结果。</p>
      </div>
      <div className={`firing-status ${active ? "active" : ""}`}>
        <Flame size={28} />
        <div>
          <strong>
            {active ? "窑火正在进行" : result ? "窑门已开" : "一切准备就绪"}
          </strong>
          <p>
            {active
              ? `模拟热程 ${Math.round(progress * duration)} / ${duration} min`
              : result
                ? "查看烧成痕迹，留作下一次的参照。"
                : `${recipe.form.thickness} mm 器壁 · ${recipe.layers.length} 层釉`}
          </p>
        </div>
      </div>
      <CurveChart
        segments={shown.recipe.segments}
        thermal={shown.thermal}
        cursor={active ? progress * duration : undefined}
      />
      <div className="curve-legend">
        <span className="rust-dot" />
        窑温
        <span className="sage-dot" />
        坯体温度
      </div>
      {active && <progress aria-label="烧成进度" value={progress} max="1" />}
      <div className="result-metrics">
        {[
          ["成熟度", Math.min(1, shown.maturity)],
          ["开裂", shown.cracking],
          ["流釉", shown.flow],
          ["烧缩", shown.shrinkage],
        ].map(([label, value]) => (
          <div key={String(label)}>
            <span>{label}</span>
            <strong>
              {(Number(value) * 100).toFixed(1)}
              <small>%</small>
            </strong>
          </div>
        ))}
      </div>
      {result && (
        <div className="observations">
          {result.observations.map((note) => (
            <p key={note}>{note}</p>
          ))}
        </div>
      )}
      <div className="button-row">
        <button className="primary" onClick={onStart} disabled={active}>
          <Flame size={16} />
          {result ? "以当前方案再烧一件" : "开始烧成"}
        </button>
        {result && (
          <button
            className="secondary"
            onClick={onCollect}
            disabled={collected}
          >
            {collected ? <Check size={16} /> : null}
            {collected ? "已入展柜" : "收藏本次作品"}
          </button>
        )}
      </div>
      <p className="note">
        工坊使用简化材料模型演示烧成关系。一次完整热程约用 8 秒呈现。
      </p>
    </section>
  );
}
