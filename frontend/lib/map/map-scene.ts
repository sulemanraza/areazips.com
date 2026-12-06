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

/**
 * A straight line between two points (distance tool), with its label in the
 * middle. `n`: table line number (bulk) – a numbered marker at the "to" end,
 * and the id that table hover and map hover share.
 */
export type SceneLine = {
  from: LatLng;
  to: LatLng;
  label: string | null;
  n?: number;
  /** ZIP at the "to" end (marker label "1 · 77005"). */
  zip?: string;
};

/** A center pin; paint null = brand color; label = text above it (e.g. the From ZIP). */
export type ScenePin = {
  point: LatLng;
  paint: PaintToken | null;
  label?: string;
};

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
  /** Straight lines between points (distance tool). */
  lines: readonly SceneLine[];
  /** Region borders under the ZIPs (state outlines), not clickable. */
  outlines: readonly (readonly Polygon[])[];
  /** ZIP code labels when zoomed in. */
  labels: boolean;
  /** What "fit" shows. */
  home: LngLatBox;
  /** The map fits `home` whenever this changes (a new search). */
  homeKey: string;
  /**
   * Room around `home` on the SVG map, as a share of its size per side
   * (default: the usual search padding). The whole-US view uses less so the
   * country fills the map.
   */
  homePadding?: number;
  /** Outlines are only a background for the SVG map (the street map has its own). */
  outlinesSvgOnly?: boolean;
};

/** Empty values for the optional layers. */
export const NO_RINGS: readonly SceneRing[] = [];
export const NO_PINS: readonly ScenePin[] = [];
export const NO_LINES: readonly SceneLine[] = [];
export const NO_ZIPS: readonly SceneZip[] = [];
export const NO_RECORDS: readonly ZipRecord[] = [];
export const NO_OUTLINES: readonly (readonly Polygon[])[] = [];
/** No ZIP codes (e.g. none greyed out on the map). */
export const NO_ZIP_SET: ReadonlySet<string> = new Set();

/**
 * `box` grown to at least `minSpanDeg` on each side (same center), plus
 * `margin` (share of the span) on every side.
 */
export function minSpanBox(
  box: LngLatBox,
  minSpanDeg: number,
  margin = 0,
): LngLatBox {
  const k = 0.5 + margin;
  const w = Math.max(box[2] - box[0], minSpanDeg) * k;
  const h = Math.max(box[3] - box[1], minSpanDeg) * k;
  const cx = (box[0] + box[2]) / 2;
  const cy = (box[1] + box[3]) / 2;
  return [cx - w, cy - h, cx + w, cy + h];
}

/**
 * Room around points when a map fits them (share of the span per side), so
 * the outermost points stay clear of the map buttons at the edges.
 */
export const POINTS_FIT_MARGIN = 0.15;

/** Outline list per loaded outline map: the same array every time, so the map does not redraw it. */
const outlineLists = new WeakMap<
  ReadonlyMap<string, readonly Polygon[]>,
  readonly (readonly Polygon[])[]
>();

/**
 * The scene with the US state outlines as a light background under the ZIPs
 * (SVG map only). `outline` null = not loaded yet: the scene is unchanged.
 */
export function withStateOutlines(
  scene: MapScene,
  outline: ReadonlyMap<string, readonly Polygon[]> | null,
): MapScene {
  if (!outline) return scene;
  let outlines = outlineLists.get(outline);
  if (!outlines) {
    outlines = [...outline.values()];
    outlineLists.set(outline, outlines);
  }
  return { ...scene, outlines, outlinesSvgOnly: true };
}

/** Box [west, south, east, north] around points, or null for none. */
export function boxOfPoints(points: readonly LatLng[]): LngLatBox | null {
  if (!points.length) return null;
  const lngs = points.map((p) => p.lng);
  const lats = points.map((p) => p.lat);
  return [
    Math.min(...lngs),
    Math.min(...lats),
    Math.max(...lngs),
    Math.max(...lats),
  ];
}

/**
 * Box of polygons (outer rings), e.g. a state outline. A region that crosses
 * the 180° line (Alaska's Aleutians) is kept in one piece west of it.
 */
export function boxOfPolygons(polys: readonly Polygon[]): LngLatBox | null {
  const pts = polys.flatMap((poly) => poly[0] ?? []);
  if (!pts.length) return null;
  let lngs = pts.map((p) => p[0]);
  if (Math.max(...lngs) - Math.min(...lngs) > 180) {
    lngs = lngs.map((x) => (x > 0 ? x - 360 : x));
  }
  const lats = pts.map((p) => p[1]);
  return [
    Math.min(...lngs),
    Math.min(...lats),
    Math.max(...lngs),
    Math.max(...lats),
  ];
}

/** Smallest box holding both (either may be null). */
export function unionBox(
  a: LngLatBox | null,
  b: LngLatBox | null,
): LngLatBox | null {
  if (!a || !b) return a ?? b;
  return [
    Math.min(a[0], b[0]),
    Math.min(a[1], b[1]),
    Math.max(a[2], b[2]),
    Math.max(a[3], b[3]),
  ];
}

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
