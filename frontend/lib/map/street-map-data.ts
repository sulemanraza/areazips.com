/**
 * GeoJSON for the street map (MapLibre) from a MapScene: ZIP shapes, points,
 * labels, rings, pins and region outlines. Pure data (no MapLibre import), so it
 * is tested and the heavy map library stays out of this module.
 */

import { markerLabel } from "./line-markers";
import {
  MILES_PER_DEG_LAT,
  type LatLng,
  type Polygon,
  type Position,
} from "@/lib/search/geo";
import type { MapScene } from "./map-scene";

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

function feature<G>(
  geometry: G,
  properties: Feature<G>["properties"],
): Feature<G> {
  return { type: "Feature", properties, geometry };
}

/** ZIP shapes (area ZIPs with a shape), points (PO Box + area ZIPs without one) and labels. */
function zipFeatures(
  scene: MapScene,
  shapes: ReadonlyMap<string, readonly Polygon[]> | null,
  off: ReadonlySet<string>,
) {
  const polygons: Feature<unknown>[] = [];
  const points: Feature<unknown>[] = [];
  const labels: Feature<unknown>[] = [];
  for (const { zip: z, paint } of [...scene.area, ...scene.po]) {
    const props = {
      zip: z.zip,
      paint,
      off: off.has(z.zip),
      po: z.type === "po",
    };
    const at = { type: "Point", coordinates: [z.lng, z.lat] };
    // MapLibre draws many shapes fast: scene.pointsOnly is for the SVG map only.
    const polys = z.type === "area" ? shapes?.get(z.zip) : undefined;
    if (polys?.length) {
      polygons.push(
        feature({ type: "MultiPolygon", coordinates: polys }, props),
      );
    } else {
      points.push(feature(at, props));
    }
    // Labels on area ZIPs only (like the SVG map); bigger ZIPs are placed first.
    if (z.type === "area" && scene.labels) {
      labels.push(feature(at, { zip: z.zip, sort: -(z.landSqMi ?? 0) }));
    }
  }
  return { polygons, points, labels };
}

/**
 * All layers' data for one scene. `shapes` may hold detailed shapes on top of
 * the scene's own (zoomed in); `off` = ZIPs drawn grey (removed / outside a group).
 */
export function streetMapData(
  scene: MapScene,
  shapes: ReadonlyMap<string, readonly Polygon[]> | null,
  off: ReadonlySet<string>,
) {
  const zips = zipFeatures(scene, shapes, off);
  const context = scene.context.flatMap((z) => {
    const polys = shapes?.get(z.zip);
    return polys?.length
      ? [feature({ type: "MultiPolygon", coordinates: polys }, {})]
      : [];
  });
  const rings = scene.rings.map((r) =>
    feature(
      { type: "LineString", coordinates: circleRing(r.center, r.miles) },
      { paint: r.paint },
    ),
  );
  // Ring label at the top of each ring, like the SVG map.
  const ringLabels = scene.rings.map((r) =>
    feature(
      {
        type: "Point",
        coordinates: [r.center.lng, r.center.lat + r.miles / MILES_PER_DEG_LAT],
      },
      { label: r.label, paint: r.paint },
    ),
  );
  const centers = scene.pins.map((pin) =>
    feature(
      { type: "Point", coordinates: [pin.point.lng, pin.point.lat] },
      { paint: pin.paint ?? "", label: pin.label ?? "" },
    ),
  );
  const lines = scene.lines.map((l) =>
    feature(
      {
        type: "LineString",
        coordinates: [
          [l.from.lng, l.from.lat],
          [l.to.lng, l.to.lat],
        ],
      },
      { n: l.n ?? 0 },
    ),
  );
  // Marker "1 · 77005" at the "To" end of each bulk line (MapLibre groups the ones that overlap).
  const lineMarkers = scene.lines.flatMap((l) =>
    l.n === undefined
      ? []
      : [
          feature(
            { type: "Point", coordinates: [l.to.lng, l.to.lat] },
            { n: l.n, label: markerLabel(l.n, l.zip ?? "") },
          ),
        ],
  );
  const lineLabels = scene.lines.flatMap((l) =>
    l.label
      ? [
          feature(
            {
              type: "Point",
              coordinates: [
                (l.from.lng + l.to.lng) / 2,
                (l.from.lat + l.to.lat) / 2,
              ],
            },
            { label: l.label },
          ),
        ]
      : [],
  );
  const outlines = (scene.outlinesSvgOnly ? [] : scene.outlines).map((polys) =>
    feature({ type: "MultiPolygon", coordinates: polys }, {}),
  );
  const fc = <G>(features: Feature<G>[]): FeatureCollection<G> => ({
    type: "FeatureCollection",
    features,
  });
  return {
    outlines: fc(outlines),
    context: fc(context),
    shapes: fc(zips.polygons),
    points: fc(zips.points),
    labels: fc(zips.labels),
    rings: fc(rings),
    ringLabels: fc(ringLabels),
    centers: fc(centers),
    lines: fc(lines),
    lineLabels: fc(lineLabels),
    lineMarkers: fc(lineMarkers),
    // Same points, never grouped: the hovered line's marker.
    lineMarkerPts: fc(lineMarkers),
  };
}

/** Names of the GeoJSON sources the street map keeps in sync with the scene. */
export const STREET_SOURCES = [
  "outlines",
  "context",
  "shapes",
  "points",
  "labels",
  "rings",
  "ringLabels",
  "centers",
  "lines",
  "lineLabels",
  "lineMarkers",
  "lineMarkerPts",
] as const;
export type StreetMapData = ReturnType<typeof streetMapData>;
