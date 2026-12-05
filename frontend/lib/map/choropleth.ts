/**
 * "Color the map by" for the ZIP code map: plain, population, land area (five
 * quantile groups with about the same number of ZIPs) or county (neighboring
 * counties get different colors). ZIPs without a value get the "no data" color.
 */

import type { ZipRecord } from "@/lib/search/inclusion";
import {
  categoryPaint,
  NO_DATA_PAINT,
  PLAIN_PAINT,
  QUANTILE_MIX,
  quantilePaint,
  type PaintToken,
} from "./map-paint";

export type ColorMode = "plain" | "population" | "land" | "county";
export const COLOR_MODES: readonly ColorMode[] = [
  "plain",
  "population",
  "land",
  "county",
];

/** Number of quantile groups (one paint shade each). */
export const QUANTILE_GROUPS = QUANTILE_MIX.length;
/** Palette colors for counties (map-paint categoryPaint cycles through 10). */
const COUNTY_COLORS = 10;

/**
 * Upper bounds of the first groups (sorted, no repeats). With n bounds there are
 * n + 1 groups; many equal values give fewer groups instead of empty ones.
 */
export function quantileBreaks(
  values: readonly number[],
  groups = QUANTILE_GROUPS,
): number[] {
  const sorted = [...values].sort((a, b) => a - b);
  if (sorted.length < 2) return [];
  const max = sorted[sorted.length - 1];
  const breaks: number[] = [];
  for (let k = 1; k < groups; k++) {
    const v = sorted[Math.floor((k / groups) * (sorted.length - 1))];
    if (v < max && v !== breaks[breaks.length - 1]) breaks.push(v);
  }
  return breaks;
}

/** Group index of a value: the first group whose upper bound it does not pass. */
export function groupOf(value: number, breaks: readonly number[]): number {
  let i = 0;
  while (i < breaks.length && value > breaks[i]) i++;
  return i;
}

/**
 * Colors for counties so that counties that touch (a ZIP of one borders a ZIP
 * of the other) differ: greedy coloring, most-connected county first.
 */
export function colorCounties(
  zips: readonly ZipRecord[],
  neighbors: ReadonlyMap<string, readonly string[]> | null,
): Map<string, number> {
  const countyOf = new Map(zips.map((z) => [z.zip, z.countyFips]));
  const touch = new Map<string, Set<string>>();
  for (const z of zips) {
    if (!touch.has(z.countyFips)) touch.set(z.countyFips, new Set());
    for (const n of neighbors?.get(z.zip) ?? []) {
      const other = countyOf.get(n);
      if (other && other !== z.countyFips) touch.get(z.countyFips)!.add(other);
    }
  }
  const order = [...touch.keys()].sort(
    (a, b) => touch.get(b)!.size - touch.get(a)!.size || a.localeCompare(b),
  );
  const colors = new Map<string, number>();
  const uses = new Array<number>(COUNTY_COLORS).fill(0);
  for (const fips of order) {
    const taken = new Set([...touch.get(fips)!].map((n) => colors.get(n)));
    // The least-used color no touching county has: all 10 colors get used.
    let pick = -1;
    for (let c = 0; c < COUNTY_COLORS; c++) {
      if (!taken.has(c) && (pick < 0 || uses[c] < uses[pick])) pick = c;
    }
    if (pick < 0) pick = colors.size % COUNTY_COLORS; // more than 10 neighbors
    colors.set(fips, pick);
    uses[pick]++;
  }
  return colors;
}

/** How to color ZIPs in one mode, worked out once for the loaded ZIPs. */
export type ColorScale =
  | { mode: "plain" }
  | { mode: "population" | "land"; breaks: number[] }
  | { mode: "county"; counties: Map<string, number> };

/** The value a quantile mode colors by (null = no data). */
export function valueOf(
  z: ZipRecord,
  mode: "population" | "land",
): number | null {
  return mode === "population" ? z.pop : z.landSqMi;
}

/** Scale for the area ZIPs on the map (quantiles from their own values). */
export function makeColorScale(
  mode: ColorMode,
  area: readonly ZipRecord[],
  neighbors: ReadonlyMap<string, readonly string[]> | null,
): ColorScale {
  if (mode === "plain") return { mode };
  if (mode === "county")
    return { mode, counties: colorCounties(area, neighbors) };
  const values = area
    .map((z) => valueOf(z, mode))
    .filter((v): v is number => v !== null);
  return { mode, breaks: quantileBreaks(values) };
}

/** Paint token of an area ZIP under a scale. */
export function paintForZip(z: ZipRecord, scale: ColorScale): PaintToken {
  switch (scale.mode) {
    case "plain":
      return PLAIN_PAINT;
    case "county": {
      const c = scale.counties.get(z.countyFips);
      return c === undefined ? NO_DATA_PAINT : categoryPaint(c);
    }
    default: {
      const v = valueOf(z, scale.mode);
      if (v === null) return NO_DATA_PAINT;
      return groupPaint(groupOf(v, scale.breaks), scale.breaks.length + 1);
    }
  }
}

/** Paint of quantile group `i` out of `count` groups: spread over the shades. */
function groupPaint(i: number, count: number): PaintToken {
  if (count <= 1) return quantilePaint(QUANTILE_GROUPS - 1);
  return quantilePaint(Math.round((i * (QUANTILE_GROUPS - 1)) / (count - 1)));
}

/** One legend row: a label and its paint. */
export type ScaleLegendRow = { label: string; paint: PaintToken };

/**
 * Legend rows for a quantile scale: "Up to 1,200", "1,201 – 9,800", …,
 * "Over 41,000". `step` is the data's smallest step (1 person, 0.1 sq mi).
 */
export function quantileLegend(
  breaks: readonly number[],
  format: (n: number) => string,
  step: number,
): ScaleLegendRow[] {
  const count = breaks.length + 1;
  const lower = (i: number) => Math.round((breaks[i - 1] + step) / step) * step;
  if (!breaks.length) return [{ label: "All ZIPs", paint: groupPaint(0, 1) }];
  return Array.from({ length: count }, (_, i) => ({
    paint: groupPaint(i, count),
    label:
      i === 0
        ? `Up to ${format(breaks[0])}`
        : i === count - 1
          ? `Over ${format(breaks[i - 1])}`
          : `${format(lower(i))} – ${format(breaks[i])}`,
  }));
}
