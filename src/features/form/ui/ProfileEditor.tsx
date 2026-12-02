import type { FormDraft } from "@/shared/types";
import { radiusAt } from "../lib/geometry";
interface Props {
  form: FormDraft;
  onRadius: (id: string, radius: number) => void;
}
export function ProfileEditor({ form, onRadius }: Props) {
  const outer = Array.from({ length: 80 }, (_, i) => {
    const h = i / 79;
    return `${120 + radiusAt(form, h)},${180 - h * 155}`;
  }).join(" ");
  return (
    <div className="profile-editor">
      <svg
        viewBox="0 0 240 205"
        role="img"
        aria-label="器形剖面，右侧圆点对应下方轮廓滑块"
      >
        <path
          d="M30 180H218 M120 18V190"
          stroke="#d0c9be"
          strokeDasharray="3 4"
        />
        <polyline points={outer} fill="none" stroke="#a36649" strokeWidth="3" />
        <polyline
          points={outer}
          fill="none"
          stroke="#a36649"
          strokeWidth="3"
          transform="translate(240 0) scale(-1 1)"
          opacity=".5"
        />
        {form.points.map((point) => (
          <circle
            key={point.id}
            cx={120 + point.radius}
            cy={180 - point.height * 155}
            r="4"
            fill="#594536"
          />
        ))}
        <text x="12" y="198" fill="#686354" fontSize="11">
          剖面 · mm
        </text>
      </svg>
      {form.points.map((point, i) => (
        <label className="range-row" key={point.id}>
          <span>{["底足", "下腹", "肩部", "颈部", "口沿"][i]}</span>
          <input
            aria-label={`${["底足", "下腹", "肩部", "颈部", "口沿"][i]}半径`}
            type="range"
            min="18"
            max="85"
            value={point.radius}
            onChange={(event) => onRadius(point.id, Number(event.target.value))}
          />
          <output>{point.radius}</output>
        </label>
      ))}
    </div>
  );
}
