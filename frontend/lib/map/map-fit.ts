/**
 * One fit rule for both maps (SR 2026-12-07): how much room a fit leaves, and
 * the street map's camera for the same view the SVG map fits. Split from
 * map-view.ts (pure move).
 */

import type { LatLng, LngLatBox } from "@/lib/search/geo";
import { MAP_FIT_PADDING } from "@/lib/site";
import {
  cameraOfView,
  fitView,
  makeProjection,
  SEARCH_FIT_PAD,
  type Bounds,
  type Camera,
  type Projection,
  type ViewBox,
} from "./map-view";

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
