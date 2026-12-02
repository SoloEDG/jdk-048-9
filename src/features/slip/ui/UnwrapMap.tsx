import type { FormDraft, SlipPlan, SlipSimulation } from "@/shared/types";
import { STROKE_COLORS } from "../lib/sceneParts";

interface Props {
  form: FormDraft;
  plan: SlipPlan;
  sim: SlipSimulation;
  afterOrder: number;
}

const W = 320;
const H = 300;
const PAD_X = 26;
const PAD_Y = 18;

function x(theta: number): number {
  return PAD_X + ((theta + 180) / 360) * (W - 2 * PAD_X);
}
function y(h: number): number {
  return H - PAD_Y - h * (H - 2 * PAD_Y);
}

export function UnwrapMap({ form, plan, sim, afterOrder }: Props) {
  const maxStroke = Math.max(1, plan.strokes.length);
  return (
    <div className="unwrap-map">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="器壁周向展开图，展示名义路径、实际落点与细孔状态">
        <rect
          x={PAD_X}
          y={PAD_Y}
          width={W - 2 * PAD_X}
          height={H - 2 * PAD_Y}
          fill="#f4f1e9"
          stroke="#d0c9be"
          rx={3}
        />
        {[0.25, 0.5, 0.75].map((h) => (
          <line
            key={h}
            x1={PAD_X}
            x2={W - PAD_X}
            y1={y(h)}
            y2={y(h)}
            stroke="#dcd6c8"
            strokeDasharray="3 4"
          />
        ))}
        {[-90, 0, 90].map((theta) => (
          <line
            key={theta}
            y1={PAD_Y}
            y2={H - PAD_Y}
            x1={x(theta)}
            x2={x(theta)}
            stroke="#dcd6c8"
            strokeDasharray="3 4"
          />
        ))}
        <text x={PAD_X} y={H - 4} fontSize="9" fill="#8a8578">
          −180°
        </text>
        <text x={W - PAD_X - 28} y={H - 4} fontSize="9" fill="#8a8578">
          180° 周向展开（投影，非器形）
        </text>
        <text x={4} y={PAD_Y + 6} fontSize="9" fill="#8a8578">
          口沿
        </text>
        <text x={4} y={H - PAD_Y} fontSize="9" fill="#8a8578">
          底足
        </text>

        {[...plan.strokes]
          .sort((a, b) => a.order - b.order)
          .map((stroke, i) => {
            if (stroke.order > afterOrder) return null;
            const rows = sim.samples[stroke.id] ?? [];
            const color = STROKE_COLORS[i % STROKE_COLORS.length];
            const nominal = `M ${x(stroke.from.theta)} ${y(stroke.from.h)} L ${x(
              stroke.to.theta,
            )} ${y(stroke.to.h)}`;
            const actual = rows
              .map(
                (s, j) =>
                  `${j === 0 ? "M" : "L"} ${x(s.actualTheta)} ${y(s.actualH)}`,
              )
              .join(" ");
            const wetPath = rows
              .map(
                (s, j) =>
                  `${j === 0 ? "M" : "L"} ${x(s.actualTheta)} ${y(s.actualH)}`,
              )
              .join(" ");
            return (
              <g key={stroke.id}>
                <path d={wetPath} fill="none" stroke={color} strokeOpacity={0.18} strokeWidth={9} strokeLinecap="round" />
                <path d={nominal} fill="none" stroke="#b6b0a2" strokeWidth={1} strokeDasharray="4 3" />
                <path d={actual} fill="none" stroke={color} strokeWidth={2.6} strokeLinecap="round" />
              </g>
            );
          })}

        {sim.crossings
          .filter((c) => c.bOrder <= afterOrder)
          .map((c) => (
            <g key={c.id}>
              <circle
                cx={x(c.theta)}
                cy={y(c.h)}
                r={3 + c.puddleRadiusMm * 0.9}
                fill={c.conflictHoleId ? "#c0492f22" : "#8d573822"}
                stroke={c.conflictHoleId ? "#c0492f" : "#8d5738"}
                strokeWidth={1}
              />
              <text x={x(c.theta) + 6} y={y(c.h) - 6} fontSize="8" fill="#7a5638">
                第{c.topOrder}笔在上
              </text>
            </g>
          ))}

        {plan.holes.map((hole) => {
          const trace = sim.holeTraces.find((t) => t.id === hole.id);
          const step = trace?.statusAfterEach
            .filter((s) => s.afterOrder <= afterOrder)
            .at(-1);
          const status = step?.status ?? "open";
          const color =
            status === "sealed"
              ? "#c0492f"
              : status === "threatened"
                ? "#d19a3a"
                : "#4f8a7d";
          return (
            <g key={hole.id}>
              <circle
                cx={x(hole.theta)}
                cy={y(hole.h)}
                r={4 + hole.diameterMm}
                fill="none"
                stroke={color}
                strokeWidth={1.4}
                strokeDasharray={status === "open" ? "0" : "3 2"}
              />
              <circle cx={x(hole.theta)} cy={y(hole.h)} r={2.4} fill="#3a3128" />
              <text x={x(hole.theta) + 8} y={y(hole.h) + 3} fontSize="8.5" fill={color}>
                {hole.name}
                {trace?.sealedAfterOrder && trace.sealedAfterOrder <= afterOrder
                  ? ` · 第${trace.sealedAfterOrder}笔后闭合`
                  : status === "threatened"
                    ? " · 受威胁"
                    : " · 留空"}
              </text>
            </g>
          );
        })}
      </svg>
      <p className="note">
        灰虚线为名义走壶路径，实线为重力下坠后的实际落点，浅色晕带为湿边。器高 {form.height} mm，当前回看至第 {afterOrder} / {maxStroke} 笔。
      </p>
    </div>
  );
}
