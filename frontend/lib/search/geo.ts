/**
 * Small geometry helpers for straight-line ZIP distances.
 * All distances are in miles unless a name says otherwise.
 */

export type LatLng = { lat: number; lng: number };
/** [lng, lat] – the order used by GeoJSON / TopoJSON. */
export type Position = [number, number];
/** A closed or open list of positions (first point may repeat at the end). */
export type Ring = Position[];
/** Outer ring first, then holes. */
export type Polygon = Ring[];

export type Unit = "mi" | "km";

export const EARTH_RADIUS_MI = 3958.8;
export const KM_PER_MILE = 1.609344;
/** Miles per degree of latitude (close enough for maps and local tests). */
export const MILES_PER_DEG_LAT = 69.0;

const RAD = Math.PI / 180;

/** Great-circle (straight-line) distance in miles between two points. */
export function distanceMiles(a: LatLng, b: LatLng): number {
  const dLat = (b.lat - a.lat) * RAD;
  const dLng = (b.lng - a.lng) * RAD;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(a.lat * RAD) * Math.cos(b.lat * RAD) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_MI * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Convert a distance in the given unit to miles. */
export function toMiles(value: number, unit: Unit): number {
  return unit === "km" ? value / KM_PER_MILE : value;
}

/** Convert miles to the given unit. */
export function fromMiles(miles: number, unit: Unit): number {
  return unit === "km" ? miles * KM_PER_MILE : miles;
}

/**
 * Flat x/y in miles around an origin (x east, y north); cos(lat) is computed once.
 * Accurate to well under 1% inside a few hundred miles, which is enough for
 * "does this shape touch the circle" tests.
 */
export function localMilesProjector(origin: LatLng): (p: Position) => Position {
  const kx = MILES_PER_DEG_LAT * Math.cos(origin.lat * RAD);
  return ([lng, lat]) => [
    (lng - origin.lng) * kx,
    (lat - origin.lat) * MILES_PER_DEG_LAT,
  ];
}

/** Shortest distance from point p to the segment a–b (same flat units). */
export function pointSegmentDistance(
  p: Position,
  a: Position,
  b: Position,
): number {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len2 = dx * dx + dy * dy;
  const t =
    len2 === 0
      ? 0
      : Math.max(
          0,
          Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / len2),
        );
  return Math.hypot(a[0] + t * dx - p[0], a[1] + t * dy - p[1]);
}

/** Even-odd point-in-ring test (flat coordinates). */
export function pointInRing(p: Position, ring: Ring): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const a = ring[i];
    const b = ring[j];
    if (
      a[1] > p[1] !== b[1] > p[1] &&
      p[0] < ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1]) + a[0]
    ) {
      inside = !inside;
    }
  }
  return inside;
}

/** True if p is inside the polygon (inside the outer ring and not in a hole). */
export function pointInPolygon(p: Position, polygon: Polygon): boolean {
  if (polygon.length === 0 || !pointInRing(p, polygon[0])) return false;
  return !polygon.slice(1).some((hole) => pointInRing(p, hole));
}

/** [west, south, east, north] in degrees. */
export type LngLatBox = [number, number, number, number];

/** Bounding box [west, south, east, north] of a circle (degrees). */
export function circleBounds(center: LatLng, radiusMiles: number): LngLatBox {
  const dLat = radiusMiles / MILES_PER_DEG_LAT;
  const cos = Math.max(0.01, Math.cos(center.lat * RAD));
  const dLng = radiusMiles / (MILES_PER_DEG_LAT * cos);
  return [
    center.lng - dLng,
    center.lat - dLat,
    center.lng + dLng,
    center.lat + dLat,
  ];
}

/** True if two [W,S,E,N] boxes overlap. */
export function boundsOverlap(
  a: readonly number[],
  b: readonly number[],
): boolean {
  return a[0] <= b[2] && b[0] <= a[2] && a[1] <= b[3] && b[1] <= a[3];
}

/** Decimals kept for center points (~10 m): short in share links, exact enough for ZIP searches. */
export const POINT_DECIMALS = 4;

/** Round a point to `decimals` places (default POINT_DECIMALS). */
export function roundPoint(p: LatLng, decimals = POINT_DECIMALS): LatLng {
  const k = 10 ** decimals;
  return { lat: Math.round(p.lat * k) / k, lng: Math.round(p.lng * k) / k };
}

/** Initial compass bearing from a to b in degrees (0 = north, 90 = east). */
export function bearingDegrees(a: LatLng, b: LatLng): number {
  const dLng = (b.lng - a.lng) * RAD;
  const y = Math.sin(dLng) * Math.cos(b.lat * RAD);
  const x =
    Math.cos(a.lat * RAD) * Math.sin(b.lat * RAD) -
    Math.sin(a.lat * RAD) * Math.cos(b.lat * RAD) * Math.cos(dLng);
  return (((Math.atan2(y, x) / RAD) % 360) + 360) % 360;
}

const COMPASS = [
  "north",
  "northeast",
  "east",
  "southeast",
  "south",
  "southwest",
  "west",
  "northwest",
] as const;
export type CompassPoint = (typeof COMPASS)[number];

/** Plain-English direction (8 points) of a bearing in degrees. */
export function compassPoint(degrees: number): CompassPoint {
  return COMPASS[Math.round((((degrees % 360) + 360) % 360) / 45) % 8];
}
