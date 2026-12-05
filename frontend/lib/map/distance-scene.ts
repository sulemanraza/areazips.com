/**
 * The distance tool as a MapScene: the two ends (ZIP shapes or points, pins)
 * and the straight line with its distance label; in bulk, every pair.
 */

import type { LatLng, LngLatBox, Polygon } from "@/lib/search/geo";
import type { ZipRecord } from "@/lib/search/inclusion";
import { MAP_FALLBACK_CENTER, MAP_SHAPE_LIMIT } from "@/lib/site";
import { centerPaint } from "./map-paint";
import {
  boxOfPoints,
  boxOfZips,
  NO_OUTLINES,
  NO_RECORDS,
  NO_RINGS,
  type MapScene,
  type SceneZip,
  unionBox,
} from "./map-scene";
import { US_BOX } from "./map-view";

/** Paint of the "From" end (palette color 1) and the "To" end (color 2). */
export const FROM_PAINT = centerPaint(0);
export const TO_PAINT = centerPaint(1);
/** Room around the two ends when the map fits them (share of the span). */
const FIT_MARGIN = 0.15;
/** Smallest box side in degrees (two ZIPs next to each other). */
const MIN_SPAN_DEG = 0.03;

export type DistancePair = {
  from: { point: LatLng; record: ZipRecord | null };
  to: { point: LatLng; record: ZipRecord | null };
  /** Line label, e.g. "1,234.5 mi" (null in bulk: too many). */
  label: string | null;
};

function grow(box: LngLatBox): LngLatBox {
  const w = Math.max(box[2] - box[0], MIN_SPAN_DEG);
  const h = Math.max(box[3] - box[1], MIN_SPAN_DEG);
  const cx = (box[0] + box[2]) / 2;
  const cy = (box[1] + box[3]) / 2;
  const k = 0.5 + FIT_MARGIN;
  return [cx - w * k, cy - h * k, cx + w * k, cy + h * k];
}

/** Scene for one or many pairs; `key` changes when the map should fit again. */
export function distanceScene(
  pairs: readonly DistancePair[],
  shapes: ReadonlyMap<string, readonly Polygon[]> | null,
  key: string,
): MapScene {
  const zips = new Map<string, SceneZip>();
  const add = (r: ZipRecord | null, paint: string) => {
    if (r && !zips.has(r.zip)) zips.set(r.zip, { zip: r, paint, rank: 0 });
  };
  for (const p of pairs) add(p.from.record, FROM_PAINT);
  for (const p of pairs) add(p.to.record, TO_PAINT);
  const all = [...zips.values()];
  const area = all.filter((s) => s.zip.type === "area");
  const ends = pairs.flatMap((p) => [p.from.point, p.to.point]);
  const pins = new Map<string, { point: LatLng; paint: string }>();
  for (const p of pairs) {
    pins.set(`${p.from.point.lat},${p.from.point.lng}`, {
      point: p.from.point,
      paint: FROM_PAINT,
    });
    if (pairs.length === 1)
      pins.set(`${p.to.point.lat},${p.to.point.lng}`, {
        point: p.to.point,
        paint: TO_PAINT,
      });
  }
  const box = unionBox(
    boxOfPoints(ends),
    boxOfZips(
      area.map((s) => s.zip),
      shapes,
    ),
  );
  const home = box ? grow(box) : US_BOX;
  return {
    origin: pairs[0]?.from.point ?? MAP_FALLBACK_CENTER,
    area,
    po: all.filter((s) => s.zip.type === "po"),
    context: NO_RECORDS,
    shapes,
    pointsOnly: pairs.length > 1 || area.length > MAP_SHAPE_LIMIT,
    rings: NO_RINGS,
    pins: [...pins.values()],
    lines: pairs.map((p) => ({
      from: p.from.point,
      to: p.to.point,
      label: p.label,
    })),
    outlines: NO_OUTLINES,
    labels: pairs.length === 1,
    home,
    homeKey: pairs.length ? key : "",
  };
}
