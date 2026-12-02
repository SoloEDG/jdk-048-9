import {
  Circle,
  Layers3,
  ChartNoAxesCombined,
  Flame,
  LayoutGrid,
  Spline,
  Sprout,
} from "lucide-react";
import type { WorkspaceTab } from "@/shared/types";
const tabs = [
  { id: "form", label: "器形塑造", en: "FORM", icon: Circle },
  { id: "slip", label: "沥浆绘线", en: "SLIP", icon: Spline },
  { id: "glaze", label: "釉料叠涂", en: "GLAZE", icon: Layers3 },
  { id: "kiln", label: "窑炉曲线", en: "KILN", icon: ChartNoAxesCombined },
  { id: "firing", label: "烧成模拟", en: "FIRE", icon: Flame },
  { id: "gallery", label: "作品陈列", en: "COLLECTION", icon: LayoutGrid },
] as const;
export function Navigation({
  tab,
  onChange,
  count,
}: {
  tab: WorkspaceTab;
  onChange: (tab: WorkspaceTab) => void;
  count: number;
}) {
  return (
    <aside className="sidebar">
      <a
        className="brand"
        href="#"
        aria-label="土与火首页"
        onClick={(e) => {
          e.preventDefault();
          onChange("form");
        }}
      >
        <Sprout size={26} strokeWidth={1.4} />
        <span>
          土与火<small>EARTH & EMBER</small>
        </span>
      </a>
      <nav aria-label="工坊模块">
        {tabs.map((item) => (
          <button
            key={item.id}
            aria-label={item.label}
            className={tab === item.id ? "nav-item selected" : "nav-item"}
            aria-current={tab === item.id ? "page" : undefined}
            onClick={() => onChange(item.id)}
          >
            <item.icon size={19} strokeWidth={1.5} />
            <span>
              {item.label}
              <small>{item.en}</small>
            </span>
            {item.id === "gallery" && count > 0 ? <em>{count}</em> : null}
          </button>
        ))}
      </nav>
      <div className="sidebar-foot">
        <div className="tiny-vase" />
        <p>
          慢慢做，
          <br />
          让泥土记住你的手。
        </p>
        <span>数字陶瓷窑烧工坊</span>
      </div>
    </aside>
  );
}
