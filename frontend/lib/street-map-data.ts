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
  ringsMiles: readonly number[];
};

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

/** All layers' data for one search. Area ZIPs without a loaded shape become points. */
export function streetMapData(p: StreetMapInput) {
  const shapes: Feature<unknown>[] = [];
  const points: Feature<unknown>[] = [];
  for (const h of [...p.area, ...p.po]) {
    const props = {
      zip: h.zip.zip,
      slot: colorSlot(h, p.colors),
      off: p.excluded.has(h.zip.zip),
      po: h.zip.type === "po",
    };
    const polys = h.zip.type === "area" ? p.shapes?.get(h.zip.zip) : undefined;
    if (polys?.length) {
      shapes.push(feature({ type: "MultiPolygon", coordinates: polys }, props));
    } else {
      points.push(
        feature({ type: "Point", coordinates: [h.zip.lng, h.zip.lat] }, props),
      );
    }
  }
  const rings = p.points.flatMap((c, ci) =>
    p.ringsMiles.map((mi, ri) =>
      feature(
        { type: "LineString", coordinates: circleRing(c, mi) },
        { slot: 1 + (p.colors ? (p.colors[ci] ?? ci) : ri) },
      ),
    ),
  );
  const centers = p.points.map((c) =>
    feature({ type: "Point", coordinates: [c.lng, c.lat] }, {}),
  );
  const fc = <G>(features: Feature<G>[]): FeatureCollection<G> => ({
    type: "FeatureCollection",
    features,
  });
  return {
    shapes: fc(shapes),
    points: fc(points),
    rings: fc(rings),
    centers: fc(centers),
  };
}
