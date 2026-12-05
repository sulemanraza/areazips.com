/**
 * Minimal TopoJSON reader for our shape files (ZCTAs: public/data/{country}/shapes/{st}.json;
 * state outlines: states-outline.json).
 * Supports quantized, delta-encoded arcs with Polygon / MultiPolygon geometries –
 * exactly what the data pipeline writes – so we need no extra library.
 */

import type { Polygon, Position, Ring } from "@/lib/search/geo";

type ArcIndexes = number[];
type Geometry =
  | { type: "Polygon"; arcs: ArcIndexes[]; properties?: Record<string, string> }
  | { type: "MultiPolygon"; arcs: ArcIndexes[][]; properties?: Record<string, string> }
  | { type: string; arcs?: unknown; properties?: Record<string, string> };

export type Topology = {
  type: "Topology";
  arcs: number[][][];
  transform?: { scale: [number, number]; translate: [number, number] };
  objects: Record<string, { type: string; geometries: Geometry[] }>;
};

/** Absolute [lng, lat] points for every arc (undo quantization + delta encoding). */
export function decodeArcs(topo: Topology): Position[][] {
  const t = topo.transform;
  return topo.arcs.map((arc) => {
    let x = 0;
    let y = 0;
    return arc.map(([dx, dy]) => {
      if (!t) return [dx, dy] as Position;
      x += dx;
      y += dy;
      return [
        x * t.scale[0] + t.translate[0],
        y * t.scale[1] + t.translate[1],
      ] as Position;
    });
  });
}

function buildRing(indexes: ArcIndexes, arcs: Position[][]): Ring {
  const ring: Ring = [];
  for (const i of indexes) {
    const arc = i >= 0 ? arcs[i] : [...arcs[~i]].reverse();
    // Arcs share their end points; skip the repeated first point.
    ring.push(...(ring.length ? arc.slice(1) : arc));
  }
  return ring;
}

/**
 * Key → polygons for every geometry that has the key property: "z" (ZIP code,
 * the default) or "st" (state code in states-outline.json).
 */
export function topologyToShapes(
  topo: Topology,
  key = "z",
): Map<string, Polygon[]> {
  const arcs = decodeArcs(topo);
  const shapes = new Map<string, Polygon[]>();
  for (const obj of Object.values(topo.objects)) {
    for (const g of obj.geometries) {
      const zip = g.properties?.[key];
      if (!zip) continue;
      if (g.type === "Polygon") {
        const rings = g.arcs as ArcIndexes[];
        shapes.set(zip, [rings.map((r) => buildRing(r, arcs))]);
      } else if (g.type === "MultiPolygon") {
        const polys = g.arcs as ArcIndexes[][];
        shapes.set(
          zip,
          polys.map((rings) => rings.map((r) => buildRing(r, arcs))),
        );
      }
    }
  }
  return shapes;
}
