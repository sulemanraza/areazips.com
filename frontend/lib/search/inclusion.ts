/**
 * Which ZIP codes are inside the radius, and under which center and ring.
 * Pure logic (no React, no fetch) so it can be tested and reused by other tools.
 */

import {
  boundsOverlap,
  circleBounds,
  distanceMiles,
  localMilesProjector,
  pointInPolygon,
  pointSegmentDistance,
  type LatLng,
  type Polygon,
  type Position,
} from "./geo";

export type InclusionMode = "center" | "any" | "entire";
export const INCLUSION_MODES: readonly InclusionMode[] = [
  "center",
  "any",
  "entire",
];

/** Plain-English name of each mode (tool options and export notes). */
export const INCLUSION_MODE_TITLES: Readonly<Record<InclusionMode, string>> = {
  center: "Center is inside",
  any: "Any part is inside",
  entire: "Entire ZIP is inside",
};

export type ZipType = "area" | "po";

/** One ZIP code as the tools use it (decoded from public/data/{country}/zips/{st}.json). */
export type ZipRecord = {
  zip: string;
  type: ZipType;
  state: string;
  city: string;
  countyFips: string;
  county: string;
  lat: number;
  lng: number;
  landSqMi: number | null;
  pop: number | null;
};

export type SearchCenter = LatLng;

export type ZipHit = {
  zip: ZipRecord;
  /** Straight-line miles from the nearest matching center to the ZIP location. */
  miles: number;
  /** Index of that center in the centers list. */
  centerIndex: number;
  /** Index of the smallest ring (in the sorted ring list) that includes the ZIP. */
  ringIndex: number;
};

export type SearchInput = {
  zips: readonly ZipRecord[];
  centers: readonly SearchCenter[];
  /** Ring radii in miles, any order. */
  ringsMiles: readonly number[];
  mode: InclusionMode;
  /** ZIP → polygons. Needed for "any" and "entire"; ZIPs without a shape use their point. */
  shapes?: ReadonlyMap<string, readonly Polygon[]>;
};

/** Miles from the center to the nearest part of the shape (0 if the center is inside it). */
export function shapeNearMiles(
  center: LatLng,
  polygons: readonly Polygon[],
): number {
  const project = localMilesProjector(center);
  const origin: Position = [0, 0];
  let best = Infinity;
  for (const polygon of polygons) {
    const local = polygon.map((ring) => ring.map(project));
    if (pointInPolygon(origin, local)) return 0;
    for (const ring of local) {
      for (let i = 0; i < ring.length; i++) {
        best = Math.min(
          best,
          pointSegmentDistance(origin, ring[i], ring[(i + 1) % ring.length]),
        );
      }
    }
  }
  return best;
}

/** Miles from the center to the farthest corner of the shape (a circle is convex, so this decides "entire"). */
export function shapeFarMiles(
  center: LatLng,
  polygons: readonly Polygon[],
): number {
  const project = localMilesProjector(center);
  let far = 0;
  for (const polygon of polygons) {
    for (const p of polygon[0] ?? [])
      far = Math.max(far, Math.hypot(...project(p)));
  }
  return far;
}

/** True if any part of the shape is within `radius` miles of the center. */
export function shapeTouchesCircle(
  center: LatLng,
  polygons: readonly Polygon[],
  radius: number,
): boolean {
  return shapeNearMiles(center, polygons) <= radius;
}

/** True if the whole shape fits inside the circle. */
export function shapeInsideCircle(
  center: LatLng,
  polygons: readonly Polygon[],
  radius: number,
): boolean {
  return shapeFarMiles(center, polygons) <= radius;
}

const boundsCache = new WeakMap<readonly Polygon[], number[]>();

/** [west, south, east, north] of a ZIP shape (cached per shape). */
export function shapeBounds(polygons: readonly Polygon[]): number[] {
  let b = boundsCache.get(polygons);
  if (!b) {
    let [w, s, e, n] = [Infinity, Infinity, -Infinity, -Infinity];
    for (const polygon of polygons) {
      for (const [lng, lat] of polygon[0] ?? []) {
        w = Math.min(w, lng);
        s = Math.min(s, lat);
        e = Math.max(e, lng);
        n = Math.max(n, lat);
      }
    }
    b = [w, s, e, n];
    boundsCache.set(polygons, b);
  }
  return b;
}

/**
 * The distance that decides inclusion for one ZIP and one center: the ZIP location
 * ("center" mode, and always for ZIPs without a shape), the nearest part of the shape
 * ("any") or its farthest corner ("entire"). A ZIP is inside ring r when this is ≤ r,
 * so each ZIP needs one shape pass per center, not one per ring.
 * Returns Infinity when the shape cannot reach `maxRadius` (cheap box test).
 */
export function inclusionMiles(
  center: LatLng,
  mode: InclusionMode,
  polygons: readonly Polygon[] | undefined,
  pointMiles: number,
  maxRadius: number,
): number {
  if (mode === "center" || !polygons || polygons.length === 0)
    return pointMiles;
  if (mode === "entire") {
    // The ZIP location is inside its shape, so a shape fully inside the circle has its point inside too.
    return pointMiles > maxRadius ? Infinity : shapeFarMiles(center, polygons);
  }
  if (!boundsOverlap(circleBounds(center, maxRadius), shapeBounds(polygons)))
    return Infinity;
  return shapeNearMiles(center, polygons);
}

/**
 * Every ZIP inside the largest ring of any center, listed once under its nearest
 * matching center, with the smallest ring it falls in. Sorted nearest first.
 */
export function findZipsInRadius(input: SearchInput): ZipHit[] {
  const rings = [...input.ringsMiles].sort((a, b) => a - b);
  if (rings.length === 0 || input.centers.length === 0) return [];
  const outer = rings[rings.length - 1];
  const hits: ZipHit[] = [];
  for (const zip of input.zips) {
    const polygons = input.shapes?.get(zip.zip);
    let best: ZipHit | null = null;
    for (
      let centerIndex = 0;
      centerIndex < input.centers.length;
      centerIndex++
    ) {
      const center = input.centers[centerIndex];
      const miles = distanceMiles(center, zip);
      if (best && miles >= best.miles) continue;
      const d = inclusionMiles(center, input.mode, polygons, miles, outer);
      if (d > outer) continue;
      best = {
        zip,
        miles,
        centerIndex,
        ringIndex: rings.findIndex((r) => d <= r),
      };
    }
    if (best) hits.push(best);
  }
  return hits.sort((a, b) => a.miles - b.miles);
}

/** For pasted ZIPs: the nearest center and its distance, or null if there is no center. */
export function nearestCenter(
  point: LatLng,
  centers: readonly SearchCenter[],
): { centerIndex: number; miles: number } | null {
  let best: { centerIndex: number; miles: number } | null = null;
  for (let centerIndex = 0; centerIndex < centers.length; centerIndex++) {
    const miles = distanceMiles(centers[centerIndex], point);
    if (!best || miles < best.miles) best = { centerIndex, miles };
  }
  return best;
}
