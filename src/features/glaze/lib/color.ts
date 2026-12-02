import type { GlazeLayer, FormDraft } from "@/shared/types";
import { glazeCatalog } from "../model/catalog";
function rgb(hex: string): number[] {
  return [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16));
}
export function layeredColor(
  layers: GlazeLayer[],
  clay: FormDraft["clay"],
  maturity = 1,
): string {
  let color = rgb(clay === "porcelain" ? "#e6dfcf" : "#bc9577");
  for (const layer of layers) {
    const material = glazeCatalog[layer.material];
    const opacity =
      layer.material === "clear" ? 0.06 : 1 - Math.exp(-layer.thickness * 1.55);
    const top = rgb(material.color);
    color = color.map((v, i) => v * (1 - opacity) + top[i] * opacity);
  }
  const development = 0.76 + Math.min(1, maturity) * 0.24;
  return (
    "#" +
    color
      .map((channel) =>
        Math.round(channel * development)
          .toString(16)
          .padStart(2, "0"),
      )
      .join("")
  );
}
