/**
 * Math for the SVG map: a simple local projection, SVG path strings and
 * viewBox zoom / pan / fit. No DOM here, so it is easy to test.
 */

import {
  circleBounds,
  MILES_PER_DEG_LAT,
  type LatLng,
  type LngLatBox,
  type Polygon,
  type Position,
} from "@/lib/search/geo";
import { shapeBounds } from "@/lib/search/inclusion";
import { MAP_FIT_PADDING } from "@/lib/site";

/** SVG units per degree of latitude. Big enough for 1-decimal path coordinates. */
export const UNITS_PER_DEG = 1000;

/** [x, y, width, height] of the SVG viewBox. */
export type ViewBox = [number, number, number, number];
export type Bounds = { minX: number; minY: number; maxX: number; maxY: number };

export type Projection = {
  project: (p: Position) => Position;
  unproject: (x: number, y: number) => LatLng;
  /** SVG units for a distance in miles. */
  miles: (mi: number) => number;
};

/** Flat projection around `origin` (x east, y down), scaled so circles stay round near it. */
export function makeProjection(origin: LatLng): Projection {
  const cos = Math.cos((origin.lat * Math.PI) / 180);
  const k = UNITS_PER_DEG;
  return {
    project: ([lng, lat]) => [
      (lng - origin.lng) * cos * k,
      -(lat - origin.lat) * k,
    ],
    unproject: (x, y) => ({
      lat: origin.lat - y / k,
      lng: origin.lng + x / (cos * k),
    }),
    miles: (mi) => (mi / MILES_PER_DEG_LAT) * k,
  };
}

/** SVG path "d" for polygons (outer rings and holes; even-odd fill handles holes). */
export function polygonsToPath(
  polygons: readonly Polygon[],
  proj: Projection,
): string {
  let d = "";
  for (const polygon of polygons) {
    for (const ring of polygon) {
      ring.forEach((p, i) => {
        const [x, y] = proj.project(p);
        d += `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`;
      });
      d += "Z";
    }
  }
  return d;
}

/** Empty bounds that any point will grow. */
export function emptyBounds(): Bounds {
  return { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity };
}

/** Grow bounds to include a box around (x, y) with the given half-size. */
export function extendBounds(b: Bounds, x: number, y: number, r = 0): Bounds {
  return {
    minX: Math.min(b.minX, x - r),
    minY: Math.min(b.minY, y - r),
    maxX: Math.max(b.maxX, x + r),
    maxY: Math.max(b.maxY, y + r),
  };
}

/** viewBox that shows the bounds (plus padding share) at the screen's aspect ratio. */
export function fitView(
  b: Bounds,
  aspect: number,
  pad = SEARCH_FIT_PAD,
): ViewBox {
  if (!Number.isFinite(b.minX)) return [-500, -500, 1000, 1000];
  let w = Math.max(b.maxX - b.minX, 10);
  let h = Math.max(b.maxY - b.minY, 10);
  w *= 1 + 2 * pad;
  h *= 1 + 2 * pad;
  const a = aspect > 0 ? aspect : 1.5;
  if (w / h > a) h = w / a;
  else w = h * a;
  const cx = (b.minX + b.maxX) / 2;
  const cy = (b.minY + b.maxY) / 2;
  return [cx - w / 2, cy - h / 2, w, h];
}

/**
 * Zoom by `factor` (< 1 = zoom in) keeping (cx, cy) in place.
 * Width is kept between minW and maxW.
 */
export function zoomView(
  v: ViewBox,
  factor: number,
  cx = v[0] + v[2] / 2,
  cy = v[1] + v[3] / 2,
  minW = 15,
  maxW = 50000,
): ViewBox {
  const w = Math.max(minW, Math.min(maxW, v[2] * factor));
  const k = w / v[2];
  return [cx - (cx - v[0]) * k, cy - (cy - v[1]) * k, w, v[3] * k];
}

/** Move the view by a screen drag of (dx, dy) pixels on a map `pxWidth` wide. */
export function panView(
  v: ViewBox,
  dx: number,
  dy: number,
  pxWidth: number,
): ViewBox {
  const s = v[2] / Math.max(1, pxWidth);
  return [v[0] - dx * s, v[1] - dy * s, v[2], v[3]];
}

/**
 * Map units per screen pixel for a viewBox drawn in a w × h box with the default
 * "meet" fit (the tighter side decides). Labels and pins multiply by this to keep
 * a fixed pixel size, also while the box and the viewBox briefly disagree on shape.
 */
export function unitsPerPx(v: ViewBox, w: number, h: number): number {
  if (!(w > 0 && h > 0)) return 1;
  return Math.max(v[2] / w, v[3] / h);
}

/**
 * New viewBox after the map box changes size: same center, same units per pixel,
 * the box's new shape. The map shows more or less area instead of stretching,
 * so text and pins keep their pixel size (like the street map).
 */
export function resizeView(
  v: ViewBox,
  from: { w: number; h: number },
  to: { w: number; h: number },
): ViewBox {
  if (!(to.w > 0 && to.h > 0)) return v;
  const u = unitsPerPx(v, from.w, from.h);
  const cx = v[0] + v[2] / 2;
  const cy = v[1] + v[3] / 2;
  return [cx - (to.w * u) / 2, cy - (to.h * u) / 2, to.w * u, to.h * u];
}

/** Point in between two views (t = 0..1), for the 250 ms zoom animation. */
export function lerpView(a: ViewBox, b: ViewBox, t: number): ViewBox {
  return a.map((n, i) => n + (b[i] - n) * t) as ViewBox;
}

/** What a map shows: web-map zoom level and the visible box [west, south, east, north]. */
export type MapView = { zoom: number; bbox: LngLatBox };

/** World width in px at zoom 0 in MapLibre (512 px tiles), so both maps share zoom numbers. */
const TILE_PX = 512;

/**
 * The SVG map's view as a web-map zoom level and lng/lat box, so the SVG map
 * and the street map share one detail threshold (DETAIL_MIN_ZOOM).
 * zoom = log2(360° · pixel width / (512 · degrees of longitude in view)).
 */
export function svgMapView(
  v: ViewBox,
  pxWidth: number,
  proj: Projection,
): MapView {
  const nw = proj.unproject(v[0], v[1]);
  const se = proj.unproject(v[0] + v[2], v[1] + v[3]);
  const lngSpan = Math.max(1e-9, se.lng - nw.lng);
  return {
    zoom: Math.log2((360 * Math.max(1, pxWidth)) / (TILE_PX * lngSpan)),
    bbox: [nw.lng, se.lat, se.lng, nw.lat],
  };
}

export type { LngLatBox };

/** Where a map looks: center and web-map zoom (same numbers on both maps). */
export type Camera = { center: LatLng; zoom: number };

/** The camera of an SVG view `pxWidth` screen pixels wide. */
export function cameraOfView(
  v: ViewBox,
  pxWidth: number,
  proj: Projection,
): Camera {
  return {
    center: proj.unproject(v[0] + v[2] / 2, v[1] + v[3] / 2),
    zoom: svgMapView(v, pxWidth, proj).zoom,
  };
}

/** The SVG view that shows a camera in a box of w × h screen pixels (inverse of cameraOfView). */
export function viewOfCamera(
  cam: Camera,
  px: { w: number; h: number },
  proj: Projection,
): ViewBox {
  const lngSpan = (360 * Math.max(1, px.w)) / (TILE_PX * 2 ** cam.zoom);
  const { lat, lng } = cam.center;
  const [cx, cy] = proj.project([lng, lat]);
  const w = proj.project([lng + lngSpan, lat])[0] - cx;
  const h = (w * Math.max(1, px.h)) / Math.max(1, px.w);
  return [cx - w / 2, cy - h / 2, w, h];
}

/* ---------- One fit rule for both maps ---------- */

/** Room around a fitted box, share of its size per side (fitView's default). */
export const SEARCH_FIT_PAD = 0.06;

/**
 * How much room a fit leaves, the same on the SVG map and the street map:
 * `scale` grows the box first, `pad` is the share of room per side.
 */
export type FitRoom = { scale: number; pad: number };

/** Room of a scene's home fit: its own `homePadding`, else the usual search room. */
export function homeRoom(homePadding?: number): FitRoom {
  return homePadding === undefined
    ? { scale: MAP_FIT_PADDING, pad: SEARCH_FIT_PAD }
    : { scale: 1, pad: homePadding };
}

/** Room when the map shows one ZIP (table row, detail card). */
export const FOCUS_ROOM: FitRoom = { scale: 1, pad: SEARCH_FIT_PAD };

/** A lng/lat box in projected units, grown by `scale` around its middle. */
export function projectBox(
  box: LngLatBox,
  proj: Projection,
  scale = 1,
): Bounds {
  const [x0, y0] = proj.project([box[0], box[3]]);
  const [x1, y1] = proj.project([box[2], box[1]]);
  const cx = (x0 + x1) / 2;
  const cy = (y0 + y1) / 2;
  const hw = ((x1 - x0) / 2) * scale;
  const hh = ((y1 - y0) / 2) * scale;
  return { minX: cx - hw, minY: cy - hh, maxX: cx + hw, maxY: cy + hh };
}

/** The SVG view that shows `box` with `room` in a map of this aspect (w / h). */
export function fitBoxView(
  box: LngLatBox,
  proj: Projection,
  aspect: number,
  room: FitRoom,
): ViewBox {
  return fitView(projectBox(box, proj, room.scale), aspect, room.pad);
}

/**
 * The street map's camera for the same fit as the SVG map: the SVG view of
 * `box` (projection around `origin`) turned into a camera (cameraOfView).
 * Both maps then show the same area, also for the first view.
 */
export function fitCamera(
  box: LngLatBox,
  px: { w: number; h: number },
  room: FitRoom,
  origin: LatLng,
): Camera {
  const proj = makeProjection(origin);
  const w = Math.max(1, px.w);
  const h = Math.max(1, px.h);
  return cameraOfView(fitBoxView(box, proj, w / h, room), w, proj);
}

/** The 48 states, when there is no search yet. */
export const US_BOX: LngLatBox = [-124.75, 24.5, -66.9, 49.4];
/** Room around the whole-US view (share per side): the 48 states fill the map. */
export const US_VIEW_PADDING = 0.04;

/** Box around every center's largest ring (street map "fit"). */
export function homeBox(points: readonly LatLng[], miles: number): LngLatBox {
  if (!points.length) return US_BOX;
  const boxes = points.map((c) => circleBounds(c, Math.max(miles, 0.1)));
  return [
    Math.min(...boxes.map((b) => b[0])),
    Math.min(...boxes.map((b) => b[1])),
    Math.max(...boxes.map((b) => b[2])),
    Math.max(...boxes.map((b) => b[3])),
  ];
}

/** Box around one ZIP: its shape (outer rings) plus `marginMiles` around its point. */
export function zipBox(
  point: LatLng,
  polys: readonly Polygon[] | undefined,
  marginMiles: number,
): LngLatBox {
  const b = circleBounds(point, marginMiles);
  if (!polys?.length) return b;
  const s = shapeBounds(polys);
  return [
    Math.min(b[0], s[0]),
    Math.min(b[1], s[1]),
    Math.max(b[2], s[2]),
    Math.max(b[3], s[3]),
  ];
}

/**
 * True when the visible box still shows all of `inner` (lng/lat boxes
 * [w, s, e, n]); `tol` = allowed shortfall as a share of inner's size. Used to
 * tell "still the whole area" (refit on resize) from "the user zoomed in".
 */
export function boxContains(
  outer: readonly [number, number, number, number],
  inner: readonly [number, number, number, number],
  tol = 0.02,
): boolean {
  const dx = (inner[2] - inner[0]) * tol;
  const dy = (inner[3] - inner[1]) * tol;
  return (
    outer[0] <= inner[0] + dx &&
    outer[1] <= inner[1] + dy &&
    outer[2] >= inner[2] - dx &&
    outer[3] >= inner[3] - dy
  );
}
