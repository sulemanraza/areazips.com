/**
 * What a ZIP map draws, as plain data. Both maps (SVG and street map) draw a
 * MapScene, so every tool that shows ZIPs (radius tool, ZIP code map) feeds the
 * same map engine and gets the same behavior on both maps (CLAUDE.md §9).
 */

import type { LatLng, LngLatBox, Polygon } from "@/lib/search/geo";
import type { ZipRecord } from "@/lib/search/inclusion";
import type { PaintToken } from "./map-paint";
import { zipBox } from "./map-view";

/** One ZIP drawn in color (clickable). */
export type SceneZip = {
  zip: ZipRecord;
  /** Fill color token (see map-paint.ts). */
  paint: PaintToken;
  /** Label priority after size: lower wins (radius: miles from the center). */
  rank: number;
};

/** A distance ring around a center (radius tool). */
export type SceneRing = {
  center: LatLng;
  miles: number;
  /** Text at the top of the ring, e.g. "10 mi". */
  label: string;
  paint: PaintToken;
  dashed: boolean;
};

/** A center pin; paint null = brand color. */
export type ScenePin = { point: LatLng; paint: PaintToken | null };

export type MapScene = {
  /** Origin of the SVG map's flat projection (shapes are least distorted near it). */
  origin: LatLng;
  /** Area ZIPs in color: shapes, or dots when no shape is drawn. */
  area: readonly SceneZip[];
  /** PO Box / unique ZIPs: small squares. */
  po: readonly SceneZip[];
  /** Grey ZIP shapes for context (not clickable). */
  context: readonly ZipRecord[];
  /** ZIP → polygons for drawing (null = not loaded: points only). */
  shapes: ReadonlyMap<string, readonly Polygon[]> | null;
  /** Too many ZIPs for SVG paths: the SVG map draws area ZIPs as dots (the street map still draws shapes). */
  pointsOnly: boolean;
  rings: readonly SceneRing[];
  pins: readonly ScenePin[];
  /** Region borders under the ZIPs (state outlines), not clickable. */
  outlines: readonly (readonly Polygon[])[];
  /** ZIP code labels when zoomed in. */
  labels: boolean;
  /** What "fit" shows. */
  home: LngLatBox;
  /** The map fits `home` whenever this changes (a new search). */
  homeKey: string;
};

/** Empty values for the optional layers. */
export const NO_RINGS: readonly SceneRing[] = [];
export const NO_PINS: readonly ScenePin[] = [];
export const NO_ZIPS: readonly SceneZip[] = [];
export const NO_RECORDS: readonly ZipRecord[] = [];
export const NO_OUTLINES: readonly (readonly Polygon[])[] = [];

/** Box [west, south, east, north] around ZIP points, grown by their shapes when loaded. */
export function boxOfZips(
  zips: readonly ZipRecord[],
  shapes: ReadonlyMap<string, readonly Polygon[]> | null,
): LngLatBox | null {
  let b: LngLatBox | null = null;
  const add = (lng: number, lat: number) => {
    b = b
      ? [
          Math.min(b[0], lng),
          Math.min(b[1], lat),
          Math.max(b[2], lng),
          Math.max(b[3], lat),
        ]
      : [lng, lat, lng, lat];
  };
  for (const z of zips) {
    const polys = shapes?.get(z.zip);
    if (!polys?.length) add(z.lng, z.lat);
    for (const poly of polys ?? []) for (const [x, y] of poly[0]) add(x, y);
  }
  return b;
}

/** The ZIPs of a scene a user can point at, by ZIP code. */
export function sceneZipIndex(scene: MapScene): Map<string, SceneZip> {
  return new Map([...scene.area, ...scene.po].map((z) => [z.zip.zip, z]));
}

/**
 * Box that shows one ZIP of the scene (its shape plus `marginMiles`), grown to
 * include `withZips` (e.g. its neighbors); null if the ZIP is not in the scene.
 */
export function focusBox(
  scene: MapScene,
  zip: string,
  withZips: readonly string[],
  shapes: ReadonlyMap<string, readonly Polygon[]> | null,
  marginMiles: number,
): LngLatBox | null {
  const byZip = sceneZipIndex(scene);
  const main = byZip.get(zip);
  if (!main) return null;
  let box = zipBox(main.zip, shapes?.get(zip), marginMiles);
  for (const other of withZips) {
    const z = byZip.get(other);
    if (!z) continue;
    const b = zipBox(z.zip, shapes?.get(other), 0);
    box = [
      Math.min(box[0], b[0]),
      Math.min(box[1], b[1]),
      Math.max(box[2], b[2]),
      Math.max(box[3], b[3]),
    ];
  }
  return box;
}
