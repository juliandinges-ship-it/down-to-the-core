// 0.5.268: the look of the land around the mine – „Goldenes Westernland“: golden grass, red rock steps on the hills, loose groups of full trees.
// Pure data and height maths (no Babylon). The shape of the hills is the same on every quality level, only the amount of plants differs.
export const LAND = {
  step: 17, stepK: 0.9, from: 70, to: 130,            // rock steps: height (m), strength, distance from the middle of the valley where they begin / are complete
  soil: 0.42, rock: 0.6,                              // slope (m per m) from which bare earth / rock shows
  grass: [1.28, 1.03, 0.72], stone: [1.25, 0.86, 0.64], stoneSat: 0.6, strata: 0.75,
  leafSat: 0.8, leafTint: [1.15, 1.1, 0.75], bladeSat: 0.95, bladeTint: [1.35, 1.12, 0.66],
  crown: 1.1, treeK: 1.2, wood: 0.6, lone: 0.1, clear: 12, // clear = metres without trees around the property
  crag: 0.22, bladeH: 1.35, tall: [1.3, 2.3],
};
// what is drawn on each level: trees, tries for bushes and stones, leaves per crown / bush, clumps of the far meadow (×3), grass cell (m), stone detail near / middle / far
export const PLANTS = {
  niedrig: { trees: 120, tries: 800, leaf: 1, bush: 1, meadow: 0, cell: 0.5, stone: [4, 3, 3] },
  mittel: { trees: 190, tries: 1100, leaf: 1.2, bush: 1.4, meadow: 900, cell: 0.45, stone: [6, 4, 3] },
  hoch: { trees: 420, tries: 2000, leaf: 1.6, bush: 2.2, meadow: 3400, cell: 0.3, stone: [11, 6, 3] },
  ultra: { trees: 560, tries: 2600, leaf: 1.6, bush: 2.2, meadow: 4600, cell: 0.32, stone: [14, 8, 4] },
};
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// h = height of the hill, wob = −0.5…0.5 so that no edge runs level, dv = distance from the valley, dry = distance to stream and lake (they keep their banks)
export function rockSteps(h, wob, dv, dry) {
  const k = sm(LAND.from, LAND.to, dv) * sm(6, 30, dry) * LAND.stepK; if (k <= 0) return h;
  const S = LAND.step, w = h + wob * S * 0.7, n = Math.floor(w / S);
  return h + (S * (n + sm(0.38, 0.62, w / S - n)) - w) * k;
}
