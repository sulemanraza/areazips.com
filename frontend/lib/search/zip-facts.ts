/**
 * Small facts the ZIP code map shows: density, totals of a ZIP group, the ZIPs
 * inside the visible box, and the state under a map point. Pure functions.
 */

import {
  pointInPolygon,
  type LatLng,
  type LngLatBox,
  type Polygon,
} from "./geo";
import type { ZipRecord } from "./inclusion";

/** People per square mile of land (area ZIPs with both values), else null. */
export function density(z: ZipRecord): number | null {
  if (z.type !== "area" || z.pop === null || !z.landSqMi) return null;
  return z.pop / z.landSqMi;
}

export type GroupTotals = {
  zips: number;
  area: number;
  po: number;
  /** Sum of ZCTA population estimates (area ZIPs that have one). */
  population: number;
  /** Sum of land area (sq mi) of the area ZIPs. */
  landSqMi: number;
};

/** Counts and sums for a city or county group (any rows with type, pop, land). */
export function groupTotals(
  zips: readonly Pick<ZipRecord, "type" | "pop" | "landSqMi">[],
): GroupTotals {
  let area = 0;
  let population = 0;
  let landSqMi = 0;
  for (const z of zips) {
    if (z.type !== "area") continue;
    area++;
    population += z.pop ?? 0;
    landSqMi += z.landSqMi ?? 0;
  }
  return {
    zips: zips.length,
    area,
    po: zips.length - area,
    population,
    landSqMi,
  };
}

/** ZIPs whose location point is inside the box [west, south, east, north]. */
export function zipsInBox(
  zips: readonly ZipRecord[],
  box: LngLatBox,
): ZipRecord[] {
  const [w, s, e, n] = box;
  return zips.filter(
    (z) => z.lng >= w && z.lng <= e && z.lat >= s && z.lat <= n,
  );
}

/** Code of the region (state) whose outline holds the point, or null (ocean, abroad). */
export function regionAt(
  point: LatLng,
  outlines: ReadonlyMap<string, readonly Polygon[]>,
): string | null {
  const p: [number, number] = [point.lng, point.lat];
  for (const [code, polys] of outlines) {
    if (polys.some((poly) => pointInPolygon(p, poly))) return code;
  }
  return null;
}

export type ZipSortKey = "zip" | "city" | "pop";

/** Table order by one column (ties by ZIP); population sorts missing values last. */
export function sortZips(
  zips: readonly ZipRecord[],
  key: ZipSortKey,
  dir: 1 | -1,
): ZipRecord[] {
  return [...zips].sort((a, b) => {
    let c: number;
    if (key === "pop") {
      const x = a.pop ?? -1;
      const y = b.pop ?? -1;
      c = x - y;
    } else {
      c = a[key].localeCompare(b[key]);
    }
    return c * dir || a.zip.localeCompare(b.zip);
  });
}
