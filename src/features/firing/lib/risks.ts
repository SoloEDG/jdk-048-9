import type { Recipe, ThermalSample } from "@/shared/types";
import { glazeCatalog } from "@/features/glaze";
import { clamp } from "@/shared/document";
export function firingRisks(recipe: Recipe, thermal: ThermalSample[]) {
  const thickness = recipe.layers.reduce(
    (total, layer) => total + layer.thickness,
    0,
  );
  const weighted = (key: "expansion" | "fluidity") =>
    thickness > 0
      ? recipe.layers.reduce(
          (sum, layer) =>
            sum + glazeCatalog[layer.material][key] * layer.thickness,
          0,
        ) / thickness
      : 0;
  const maxGradient = Math.max(
    ...thermal.map((sample) => Math.abs(sample.chamber - sample.core)),
  );
  const corePeak = Math.max(...thermal.map((sample) => sample.core));
  const dose = thermal.at(-1)?.dose ?? 0;
  const maturity = clamp(dose / 85, 0, 1.35);
  const mismatch = recipe.layers.length
    ? Math.abs(
        weighted("expansion") -
          (recipe.form.clay === "porcelain" ? 0.36 : 0.49),
      )
    : 0;
  const outerLayer = recipe.layers.at(-1);
  const innerLayer = recipe.layers[0];
  const interfaceStress =
    innerLayer && outerLayer
      ? Math.max(
          0,
          glazeCatalog[outerLayer.material].expansion -
            glazeCatalog[innerLayer.material].expansion,
        ) * outerLayer.thickness
      : 0;
  const exposedFluidity = outerLayer
    ? glazeCatalog[outerLayer.material].fluidity
    : 0;
  const cracking = clamp(
    maxGradient / 500 + mismatch * 2.2 + interfaceStress * 0.7 - 0.18,
    0,
    1,
  );
  const flow = clamp(
    (((corePeak - 1170) / 150) *
      (weighted("fluidity") * 0.65 + exposedFluidity * 0.35) *
      thickness) /
      1.2,
    0,
    1,
  );
  const shrinkage = clamp(
    (recipe.form.clay === "porcelain" ? 0.13 : 0.09) * Math.min(1, maturity),
    0,
    0.16,
  );
  const aspect =
    recipe.form.height / Math.max(...recipe.form.points.map((p) => p.radius));
  const distortion = clamp(
    ((((corePeak - 1220) / 300) * aspect) / 4) * (6 / recipe.form.thickness) +
      interfaceStress * Math.min(1, maturity) * 0.06,
    0,
    0.22,
  );
  return { cracking, flow, shrinkage, maturity, distortion };
}
