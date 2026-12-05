/**
 * GeoJSON for the street map (MapLibre): ZIP shapes, PO Box points, rings and
 * centers. Pure data (no MapLibre import), so it is tested and the heavy map
 * library stays out of this module.
 */

import {
  MILES_PER_DEG_LAT,
  type LatLng,
  type Polygon,
  type Position,
} from "./geo";
import type { ZipHit } from "./inclusion";

/** Points per ring circle: smooth at any zoom, still tiny. */
const CIRCLE_STEPS = 96;

type Feature<G> = {
  type: "Feature";
  properties: Record<string, string | number | boolean>;
  geometry: G;
};
export type FeatureCollection<G = unknown> = {
  type: "FeatureCollection";
  features: Feature<G>[];
};

/** Circle of `miles` around a center as a closed [lng, lat] ring (flat-earth, like the SVG map). */
export function circleRing(
  center: LatLng,
  miles: number,
  steps = CIRCLE_STEPS,
): Position[] {
  const dLat = miles / MILES_PER_DEG_LAT;
  const dLng = dLat / Math.max(0.01, Math.cos((center.lat * Math.PI) / 180));
  const ring: Position[] = [];
  for (let i = 0; i <= steps; i++) {
    const a = (2 * Math.PI * (i % steps)) / steps;
    ring.push([
      center.lng + dLng * Math.cos(a),
      center.lat + dLat * Math.sin(a),
    ]);
  }
  return ring;
}

export type StreetMapInput = {
  area: readonly ZipHit[];
  po: readonly ZipHit[];
  shapes: ReadonlyMap<string, readonly Polygon[]> | null;
  excluded: ReadonlySet<string>;
  /** Field index per center when there are several, else null (ring colors). */
  colors: readonly number[] | null;
  points: readonly LatLng[];
  /** Rings smallest first: radius in miles and label ("5 mi"). */
  rings: readonly { miles: number; label: string }[];
};

/** Fill strength per ring, same as the SVG map (--mix of .r0/.r1/.r2); 0.32 with several centers. */
const RING_FILL = [0.34, 0.22, 0.14] as const;
const CENTER_FILL = 0.32;

/** Palette slot 1–10 (CSS --c1…--c10) of a hit: ring color, or center color with several centers. */
export function colorSlot(
  hit: ZipHit,
  colors: readonly number[] | null,
): number {
  return (
    1 + (colors ? (colors[hit.centerIndex] ?? hit.centerIndex) : hit.ringIndex)
  );
}

function feature<G>(
  geometry: G,
  properties: Feature<G>["properties"],
): Feature<G> {
  return { type: "Feature", properties, geometry };
}

/** Ring color slot: ring rank with one center, the center's field color with several. */
function ringSlot(colors: readonly number[] | null, ci: number, ri: number) {
  return 1 + (colors ? (colors[ci] ?? ci) : ri);
}

/** ZIP shapes (area ZIPs with a loaded shape) and points (PO Box + area ZIPs without one). */
function zipFeatures(p: StreetMapInput) {
  const shapes: Feature<unknown>[] = [];
  const points: Feature<unknown>[] = [];
  const labels: Feature<unknown>[] = [];
  for (const h of [...p.area, ...p.po]) {
    const z = h.zip;
    const props = {
      zip: z.zip,
      slot: colorSlot(h, p.colors),
      off: p.excluded.has(z.zip),
      po: z.type === "po",
      mix: p.colors ? CENTER_FILL : (RING_FILL[h.ringIndex] ?? CENTER_FILL),
    };
    const at = { type: "Point", coordinates: [z.lng, z.lat] };
    const polys = z.type === "area" ? p.shapes?.get(z.zip) : undefined;
    if (polys?.length) {
      shapes.push(feature({ type: "MultiPolygon", coordinates: polys }, props));
    } else {
      points.push(feature(at, props));
    }
    // Labels on area ZIPs only (like the SVG map); bigger ZIPs are placed first.
    if (z.type === "area") {
      labels.push(feature(at, { zip: z.zip, sort: -(z.landSqMi ?? 0) }));
    }
  }
  return { shapes, points, labels };
}

/** All layers' data for one search. Area ZIPs without a loaded shape become points. */
export function streetMapData(p: StreetMapInput) {
  const zips = zipFeatures(p);
  const rings = p.points.flatMap((c, ci) =>
    p.rings.map((r, ri) =>
      feature(
        { type: "LineString", coordinates: circleRing(c, r.miles) },
        { slot: ringSlot(p.colors, ci, ri) },
      ),
    ),
  );
  // Ring label at the top of each ring, like the SVG map.
  const ringLabels = p.points.flatMap((c, ci) =>
    p.rings.map((r, ri) =>
      feature(
        {
          type: "Point",
          coordinates: [c.lng, c.lat + r.miles / MILES_PER_DEG_LAT],
        },
        { label: r.label, slot: ringSlot(p.colors, ci, ri) },
      ),
    ),
  );
  // Pin color: brand (slot 0) with one center, the field color with several.
  const centers = p.points.map((c, ci) =>
    feature(
      { type: "Point", coordinates: [c.lng, c.lat] },
      { slot: p.colors ? ringSlot(p.colors, ci, 0) : 0 },
    ),
  );
  const fc = <G>(features: Feature<G>[]): FeatureCollection<G> => ({
    type: "FeatureCollection",
    features,
  });
  return {
    shapes: fc(zips.shapes),
    points: fc(zips.points),
    labels: fc(zips.labels),
    rings: fc(rings),
    ringLabels: fc(ringLabels),
    centers: fc(centers),
  };
}

/** Names of the GeoJSON sources the street map keeps in sync with the search. */
export const STREET_SOURCES = [
  "shapes",
  "points",
  "labels",
  "rings",
  "ringLabels",
  "centers",
] as const;
export type StreetMapData = ReturnType<typeof streetMapData>;
