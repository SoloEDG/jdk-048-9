import type { Recipe, ThermalSample } from "@/shared/types";
import { temperatureAt, curveSummary } from "@/features/kiln";
export function thermalHistory(recipe: Recipe): ThermalSample[] {
  const duration = curveSummary(recipe.segments).minutes;
  const lag = 1.5 + recipe.form.thickness * recipe.form.thickness * 0.32;
  const dt = 0.25;
  let core = 25;
  let dose = 0;
  const samples: ThermalSample[] = [{ minute: 0, chamber: 25, core, dose }];
  for (let minute = dt; minute < duration + dt / 2; minute += dt) {
    const chamber = temperatureAt(recipe.segments, minute);
    core += (chamber - core) * (1 - Math.exp(-dt / lag));
    dose += (Math.max(0, core - 1000) / 240) * dt;
    if (Math.abs(minute % 2) < 0.01 || Math.abs(minute - duration) < dt / 2)
      samples.push({ minute, chamber, core, dose });
  }
  return samples;
}
