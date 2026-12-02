import type { GlazeLayer } from "@/shared/types";
import { clamp, newId } from "@/shared/document";
export function addLayer(
  layers: GlazeLayer[],
  material: GlazeLayer["material"],
): GlazeLayer[] {
  if (layers.length >= 6) return layers;
  return [...layers, { id: newId(), material, thickness: 0.4 }];
}
export function moveLayer(
  layers: GlazeLayer[],
  id: string,
  direction: number,
): GlazeLayer[] {
  const index = layers.findIndex((layer) => layer.id === id);
  const destination = index + direction;
  if (index < 0 || destination < 0 || destination >= layers.length)
    return layers;
  const next = [...layers];
  [next[index], next[destination]] = [next[destination], next[index]];
  return next;
}
export function setLayerThickness(
  layers: GlazeLayer[],
  id: string,
  thickness: number,
): GlazeLayer[] {
  return layers.map((layer) =>
    layer.id === id
      ? { ...layer, thickness: clamp(thickness, 0.1, 1.5) }
      : layer,
  );
}
