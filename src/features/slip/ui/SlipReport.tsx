import { AlertTriangle, CheckCircle2, ClipboardList } from "lucide-react";
import type { SlipPlan, SlipSimulation } from "@/shared/types";
import { consistencyLabel } from "../lib/physics";

export function SlipReport({
  plan,
  sim,
  confirmed,
}: {
  plan: SlipPlan;
  sim: SlipSimulation;
  confirmed: boolean;
}) {
  const blocked = sim.conflicts.length > 0;
  const sealedHoles = sim.holeTraces.filter((t) => t.sealedAfterOrder !== null);
  return (
    <div className="slip-report">
      <div className="report-metrics">
        <span>
          线高（湿）
          <strong>
            {sim.beadStats.min.toFixed(1)}–{sim.beadStats.max.toFixed(1)}
            <small> mm</small>
          </strong>
        </span>
        <span>
          补料
          <strong>
            {sim.refillsUsed}
            <small> / {plan.settings.refillLimit} 次</small>
          </strong>
        </span>
        <span>
          交叉
          <strong>
            {sim.crossings.filter((c) => c.bonded).length}
            <small> / {sim.crossings.length} 接牢</small>
          </strong>
        </span>
        <span>
          工时
          <strong>
            {sim.totalMinutes.toFixed(0)}
            <small> min</small>
          </strong>
        </span>
      </div>

      <div className="report-block">
        <h3>
          <ClipboardList size={14} />
          可执行的走壶与等候过程
        </h3>
        <ol className="walkthrough">
          {sim.walkthrough.map((step, i) => (
            <li key={i}>{step}</li>
          ))}
        </ol>
      </div>

      {blocked ? (
        <div className="report-block conflicts" role="alert">
          <h3>
            <AlertTriangle size={14} />
            接牢与留孔冲突（{sim.conflicts.length} 项，当前方案做不到的地方）
          </h3>
          <ul>
            {sim.conflicts.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
        </div>
      ) : (
        <div className="report-block ok-block">
          <h3>
            <CheckCircle2 size={14} />
            全部细孔可留空，交叉均可接牢
          </h3>
          <p className="note">
            泥浆{consistencyLabel(plan.settings.consistency)} · 壶嘴 {plan.settings.nozzleMm} mm ·
            倾倒 {plan.settings.pourRate} g/s · 姿态倾斜 {plan.settings.tiltDeg}°。确认后凸线并入器形参与烧成。
          </p>
        </div>
      )}

      {sealedHoles.length > 0 && (
        <p className="note">
          闭合回看：{sealedHoles
            .map((t) => {
              const hole = plan.holes.find((h) => h.id === t.id);
              return `「${hole?.name ?? "细孔"}」在第 ${t.sealedAfterOrder} 笔之后开始闭合（${
                t.sealedReason === "puddle" ? "交叉积液" : "浆线湿边"
              }）`;
            })
            .join("；")}
          。可在上方展开图拖动回看逐笔状态。
        </p>
      )}

      {confirmed && (
        <p className="confirmed-banner">
          凸线已确认为真实器形的一部分：施釉将同时覆盖凸顶与沟底，烧后按实际收缩保留线条，不会被当作平面花纹。
        </p>
      )}
    </div>
  );
}
