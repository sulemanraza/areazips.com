/**
 * The radius tool's search result as a MapScene: hits colored by ring (one
 * center) or by center (several), grey nearby ZIPs, rings and pins.
 */

import type { LatLng, Polygon } from "@/lib/search/geo";
import type { ZipHit, ZipRecord } from "@/lib/search/inclusion";
import { MAP_FALLBACK_CENTER, MAP_SHAPE_LIMIT } from "@/lib/site";
import { centerPaint, ringPaint } from "./map-paint";
import {
  NO_LINES,
  NO_OUTLINES,
  type MapScene,
  type SceneZip,
} from "./map-scene";
import { homeBox } from "./map-view";

export type RadiusSceneInput = {
  points: readonly LatLng[];
  /** Field index per center when there are several, else null (ring colors). */
  colors: readonly number[] | null;
  /** Rings smallest first. */
  rings: readonly { miles: number; label: string }[];
  area: readonly ZipHit[];
  po: readonly ZipHit[];
  /** Area ZIPs near the rings that are not hits (grey context). */
  nearby: readonly ZipRecord[];
  shapes: ReadonlyMap<string, readonly Polygon[]> | null;
};

/** Paint of center `ci`'s ring `ri`: ring color with one center, the center's color with several. */
function paintOf(colors: readonly number[] | null, ci: number, ri: number) {
  return colors ? centerPaint(colors[ci] ?? ci) : ringPaint(ri);
}

/** MapScene of a radius search (rank = miles, so closer ZIPs win label space). */
export function radiusScene(s: RadiusSceneInput): MapScene {
  const zip = (h: ZipHit): SceneZip => ({
    zip: h.zip,
    paint: paintOf(s.colors, h.centerIndex, h.ringIndex),
    rank: h.miles,
  });
  const pointsOnly = !!s.shapes && s.area.length > MAP_SHAPE_LIMIT;
  const showContext =
    !pointsOnly && s.area.length + s.nearby.length <= MAP_SHAPE_LIMIT;
  const multi = s.colors !== null;
  const outer = s.rings[s.rings.length - 1]?.miles ?? 0;
  const home = homeBox(s.points, outer);
  return {
    origin: s.points[0] ?? MAP_FALLBACK_CENTER,
    area: s.area.map(zip),
    po: s.po.map(zip),
    context: showContext ? s.nearby : [],
    shapes: s.shapes,
    pointsOnly,
    rings: s.points.flatMap((center, ci) =>
      s.rings.map((r, ri) => ({
        center,
        miles: r.miles,
        label: r.label,
        paint: paintOf(s.colors, ci, ri),
        dashed: multi && ri < s.rings.length - 1,
      })),
    ),
    pins: s.points.map((point, ci) => ({
      point,
      paint: multi ? paintOf(s.colors, ci, 0) : null,
    })),
    lines: NO_LINES,
    outlines: NO_OUTLINES,
    labels: true,
    home,
    // No center yet: nothing to fit.
    homeKey: s.points.length ? home.join(",") : "",
  };
}
