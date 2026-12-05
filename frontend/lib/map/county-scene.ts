/**
 * The county lookup as a MapScene: one ZIP's main county (and the other
 * counties its addresses reach) with every ZIP colored by county; in bulk, the
 * found ZIPs as points colored by county.
 */

import type { LatLng, LngLatBox, Polygon } from "@/lib/search/geo";
import type { ZipRecord } from "@/lib/search/inclusion";
import { MAP_FALLBACK_CENTER, MAP_SHAPE_LIMIT } from "@/lib/site";
import { categoryPaint } from "./map-paint";
import {
  boxOfZips,
  NO_LINES,
  NO_OUTLINES,
  NO_PINS,
  NO_RECORDS,
  NO_RINGS,
  type MapScene,
  type SceneZip,
} from "./map-scene";
import { US_BOX } from "./map-view";

/** One county on the map key: name, FIPS and its paint token. */
export type SceneCounty = { fips: string; name: string; paint: string };

export type CountyScene = { scene: MapScene; counties: SceneCounty[] };

/** Smallest box side in degrees, so one ZIP (or ZIPs at one point) never zooms in to nothing. */
const MIN_SPAN_DEG = 0.08;

/** `box` grown to at least MIN_SPAN_DEG on each side (same center). */
export function atLeastSpan(box: LngLatBox): LngLatBox {
  const w = Math.max(box[2] - box[0], MIN_SPAN_DEG) / 2;
  const h = Math.max(box[3] - box[1], MIN_SPAN_DEG) / 2;
  const cx = (box[0] + box[2]) / 2;
  const cy = (box[1] + box[3]) / 2;
  return [cx - w, cy - h, cx + w, cy + h];
}

/** Paint of each county, in the order given (main county first). */
function countyPaints(
  counties: readonly { fips: string; name: string }[],
): SceneCounty[] {
  return counties.map((c, i) => ({ ...c, paint: categoryPaint(i) }));
}

function baseScene(origin: LatLng): MapScene {
  return {
    origin,
    area: [],
    po: [],
    context: NO_RECORDS,
    shapes: null,
    pointsOnly: false,
    rings: NO_RINGS,
    pins: NO_PINS,
    lines: NO_LINES,
    outlines: NO_OUTLINES,
    labels: true,
    home: US_BOX,
    homeKey: "",
  };
}

/** Split scene ZIPs by type (area shapes, PO squares). */
function byType(zips: SceneZip[]) {
  return {
    area: zips.filter((s) => s.zip.type === "area"),
    po: zips.filter((s) => s.zip.type === "po"),
  };
}

/**
 * One ZIP: every ZIP of the state whose main county is one of `counties`
 * (main first), colored by county; "fit" shows the main county.
 */
export function countySingleScene(
  zip: ZipRecord,
  counties: readonly { fips: string; name: string }[],
  stateZips: readonly ZipRecord[],
  shapes: ReadonlyMap<string, readonly Polygon[]> | null,
): CountyScene {
  const keyed = countyPaints(counties);
  const paintOf = new Map(keyed.map((c) => [c.fips, c.paint]));
  const zips: SceneZip[] = stateZips.flatMap((z) => {
    const paint =
      paintOf.get(z.countyFips) ??
      (z.zip === zip.zip ? keyed[0]?.paint : undefined);
    return paint ? [{ zip: z, paint, rank: 0 }] : [];
  });
  const { area, po } = byType(zips);
  const main = zips.filter((s) => s.zip.countyFips === counties[0]?.fips);
  const home = boxOfZips(
    (main.length ? main : zips).map((s) => s.zip),
    shapes,
  );
  return {
    counties: keyed,
    scene: {
      ...baseScene(zip),
      area,
      po,
      shapes,
      pointsOnly: area.length > MAP_SHAPE_LIMIT,
      home: home ? atLeastSpan(home) : US_BOX,
      homeKey: `s|${zip.zip}|${shapes ? 1 : 0}`,
    },
  };
}

/** Bulk list: the found ZIPs as points, colored by their main county. */
export function countyBulkScene(
  found: readonly {
    record: ZipRecord;
    county: { fips: string; name: string };
  }[],
  key: string,
): CountyScene {
  const seen = new Map<string, { fips: string; name: string }>();
  for (const f of found)
    if (!seen.has(f.county.fips)) seen.set(f.county.fips, f.county);
  const keyed = countyPaints([...seen.values()]);
  const paintOf = new Map(keyed.map((c) => [c.fips, c.paint]));
  const unique = new Map<string, SceneZip>();
  for (const f of found)
    unique.set(f.record.zip, {
      zip: f.record,
      paint: paintOf.get(f.county.fips)!,
      rank: 0,
    });
  const zips = [...unique.values()];
  const { area, po } = byType(zips);
  const home = boxOfZips(
    zips.map((s) => s.zip),
    null,
  );
  return {
    counties: keyed,
    scene: {
      ...baseScene(zips[0]?.zip ?? MAP_FALLBACK_CENTER),
      area,
      po,
      pointsOnly: true,
      labels: false,
      home: home ? atLeastSpan(home) : US_BOX,
      homeKey: zips.length ? `b|${key}` : "",
    },
  };
}

/**
 * ZIP3 detail files to load for these ZIPs: the looked-up ZIP's prefix first,
 * then the prefixes with the most ZIPs, while the total stays within `maxKb`
 * (gzip KB from shapes-detail/index.json). ZIPs outside them stay dots.
 */
export function shapePrefixes(
  zips: readonly ZipRecord[],
  first: string,
  sizeKb: Readonly<Record<string, number>>,
  maxKb: number,
): string[] {
  const count = new Map<string, number>();
  for (const z of zips)
    if (z.type === "area") {
      const p = z.zip.slice(0, 3);
      if (p in sizeKb) count.set(p, (count.get(p) ?? 0) + 1);
    }
  const start = first.slice(0, 3);
  const order = [...count.keys()].sort(
    (a, b) =>
      Number(b === start) - Number(a === start) ||
      count.get(b)! - count.get(a)! ||
      a.localeCompare(b),
  );
  const out: string[] = [];
  let total = 0;
  for (const p of order) {
    if (out.length && total + sizeKb[p] > maxKb) continue;
    out.push(p);
    total += sizeKb[p];
  }
  return out.sort();
}
