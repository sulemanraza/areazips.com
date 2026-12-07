/**
 * A state or city page's ZIPs as a MapScene: the page's ZIPs colored by
 * county (touching counties differ), other ZIPs nearby in grey (city pages),
 * and a pin at the city center (or the state's biggest city).
 */

import type { LatLng, LngLatBox, Polygon } from "@/lib/search/geo";
import type { ZipRecord } from "@/lib/search/inclusion";
import {
  MAP_FALLBACK_CENTER,
  MAP_SHAPE_LIMIT,
  MIN_SPAN_DEG,
  PAGE_VIEW_PADDING,
} from "@/lib/site";
import { zipsInBox } from "@/lib/search/zip-facts";
import { colorCounties } from "./choropleth";
import { categoryPaint, PLAIN_PAINT } from "./map-paint";
import {
  boxOfZips,
  minSpanBox,
  NO_LINES,
  NO_OUTLINES,
  NO_PINS,
  NO_RINGS,
  type MapScene,
} from "./map-scene";
import { US_BOX } from "./map-view";

/** One county on the map key: name, ZIP count and its paint. */
export type LocCounty = {
  fips: string;
  name: string;
  zips: number;
  paint: string;
};

export type LocationSceneInput = {
  /** The page's ZIPs (the state's, or the city's). */
  members: readonly ZipRecord[];
  /** Grey ZIPs around a city for context (not clickable). */
  context: readonly ZipRecord[];
  shapes: ReadonlyMap<string, readonly Polygon[]> | null;
  /** Neighbor ZIPs (shared border), so touching counties get different colors. */
  neighbors: ReadonlyMap<string, readonly string[]> | null;
  /** Pin with its label ("Houston"), or null. */
  pin: (LatLng & { label: string }) | null;
};

/** Scene + map key counties (most ZIPs first) of a location page. */
export function locationScene(p: LocationSceneInput): {
  scene: MapScene;
  counties: LocCounty[];
} {
  const area = p.members.filter((z) => z.type === "area");
  const colors = colorCounties(area, p.neighbors);
  const paintOf = (z: ZipRecord) => {
    const c = colors.get(z.countyFips);
    return c === undefined ? PLAIN_PAINT : categoryPaint(c);
  };
  const counts = new Map<string, LocCounty>();
  for (const z of p.members) {
    const have = counts.get(z.countyFips);
    if (have) have.zips++;
    else
      counts.set(z.countyFips, {
        fips: z.countyFips,
        name: z.county,
        zips: 1,
        paint: paintOf(z),
      });
  }
  // Projection origin = middle of the ZIP points: the same before and after
  // the shapes load, so the projection never changes.
  const pts = boxOfZips(p.members, null);
  const mid = pts
    ? { lat: (pts[1] + pts[3]) / 2, lng: (pts[0] + pts[2]) / 2 }
    : MAP_FALLBACK_CENTER;
  // Fit the real shapes once they are here (points reach less far than the
  // shapes): the map refits once, so the whole area fills it.
  const box: LngLatBox | null = boxOfZips(p.members, p.shapes);
  return {
    counties: [...counts.values()].sort(
      (a, b) => b.zips - a.zips || a.name.localeCompare(b.name),
    ),
    scene: {
      origin: mid,
      area: area.map((z) => ({ zip: z, paint: paintOf(z), rank: 0 })),
      po: p.members
        .filter((z) => z.type === "po")
        .map((z) => ({ zip: z, paint: PLAIN_PAINT, rank: 0 })),
      context: p.context,
      shapes: p.shapes,
      pointsOnly: area.length > MAP_SHAPE_LIMIT,
      rings: NO_RINGS,
      pins: p.pin
        ? [{ point: p.pin, paint: null, label: p.pin.label }]
        : NO_PINS,
      lines: NO_LINES,
      outlines: NO_OUTLINES,
      labels: true,
      home: box ? minSpanBox(box, MIN_SPAN_DEG) : US_BOX,
      homeKey: box ? `loc|${p.shapes ? 1 : 0}` : "",
      homePadding: PAGE_VIEW_PADDING,
    },
  };
}

/**
 * ZIPs of the state around a city (not its own) whose point lies in the
 * city's box grown by `margin` (share of its size per side): grey context.
 */
export function contextZips(
  stateZips: readonly ZipRecord[],
  members: readonly ZipRecord[],
  margin: number,
): ZipRecord[] {
  const box = boxOfZips(members, null);
  if (!box) return [];
  const own = new Set(members.map((z) => z.zip));
  return zipsInBox(stateZips, minSpanBox(box, 0, margin)).filter(
    (z) => !own.has(z.zip) && z.type === "area",
  );
}
