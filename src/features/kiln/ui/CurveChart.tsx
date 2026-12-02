import type { KilnSegment, ThermalSample } from "@/shared/types";
import { curvePoints, curveSummary } from "../lib/curve";
export function CurveChart({
  segments,
  thermal = [],
  cursor,
}: {
  segments: KilnSegment[];
  thermal?: ThermalSample[];
  cursor?: number;
}) {
  const points = curvePoints(segments);
  const duration = curveSummary(segments).minutes;
  const x = (minute: number) => 42 + (minute / Math.max(1, duration)) * 490;
  const y = (temperature: number) => 195 - (temperature / 1400) * 172;
  const line = points
    .map((point) => `${x(point.minute)},${y(point.temperature)}`)
    .join(" ");
  return (
    <svg
      className="curve-chart"
      viewBox="0 0 550 228"
      role="img"
      aria-label="窑炉温度曲线，横轴分钟，纵轴摄氏度"
    >
      {[0, 400, 800, 1200].map((t) => (
        <g key={t}>
          <path d={`M42 ${y(t)}H532`} stroke="#dcd5c8" strokeDasharray="3 4" />
          <text x="3" y={y(t) + 4}>
            {t}°
          </text>
        </g>
      ))}
      <polygon points={`42,195 ${line} 532,195`} fill="#c7794720" />
      <polyline points={line} fill="none" stroke="#a55d39" strokeWidth="2.5" />
      {thermal.length > 0 && (
        <polyline
          points={thermal.map((p) => `${x(p.minute)},${y(p.core)}`).join(" ")}
          fill="none"
          stroke="#557966"
          strokeWidth="2"
        />
      )}
      {points.map((p, i) => (
        <circle
          key={i}
          cx={x(p.minute)}
          cy={y(p.temperature)}
          r="3"
          fill="#a55d39"
        />
      ))}
      {[0, 0.25, 0.5, 0.75, 1].map((t) => (
        <text key={t} x={x(duration * t)} y="219" textAnchor="middle">
          {Math.round(duration * t)}m
        </text>
      ))}
      {cursor !== undefined && (
        <path
          d={`M${x(cursor)} 18V196`}
          stroke="#343f32"
          strokeDasharray="4 3"
        />
      )}
    </svg>
  );
}
