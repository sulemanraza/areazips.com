/**
 * Which ZIP labels fit on the map without overlapping. Pure math (no DOM),
 * so the rule is easy to test: bigger ZIPs win, then the ones closer to a center.
 */

/** One label candidate, already projected to map units. */
export type LabelCandidate = {
  zip: string;
  x: number;
  y: number;
  /** Land area in sq mi (null = unknown, treated as 0). */
  landSqMi: number | null;
  /** Distance to the nearest center (tie-breaker: closer first). */
  miles: number;
};

/** Label box size in screen pixels: 5 mono digits at 11px, plus a little air. */
export const LABEL_BOX_PX = { width: 40, height: 15 } as const;

/** A box (map units, centered on x/y) that ZIP labels must not cover, e.g. a ring label. */
export type Obstacle = { x: number; y: number; width: number; height: number };

/** Ring label text size in px (MapLayers draws it at 12px mono, ~0.62em per character). */
const RING_FONT_PX = 12;
const MONO_CHAR_EM = 0.62;

/**
 * Boxes of the ring labels ("10 mi"), drawn centered above each ring at
 * (cx, cy - r - 4px) with the baseline there; same math as RingsAndPins.
 */
export function ringLabelObstacles(
  centers: readonly [number, number][],
  rings: readonly { r: number; label: string }[],
  scale: number,
): Obstacle[] {
  return centers.flatMap(([cx, cy]) =>
    rings.map(({ r, label }) => ({
      x: cx,
      y: cy - r - 4 * scale - (RING_FONT_PX / 2 - 2) * scale,
      width: (label.length * RING_FONT_PX * MONO_CHAR_EM + 6) * scale,
      height: (RING_FONT_PX + 4) * scale,
    })),
  );
}

function hitsObstacle(
  item: LabelCandidate,
  w: number,
  h: number,
  obstacles: readonly Obstacle[],
): boolean {
  return obstacles.some(
    (o) =>
      Math.abs(o.x - item.x) < (o.width + w) / 2 &&
      Math.abs(o.y - item.y) < (o.height + h) / 2,
  );
}

function priority(a: LabelCandidate, b: LabelCandidate): number {
  return (b.landSqMi ?? 0) - (a.landSqMi ?? 0) || a.miles - b.miles;
}

/**
 * Labels that do not collide at this zoom (`scale` = map units per screen pixel).
 * Greedy: walk from most to least important and keep a label if its box is free.
 * A grid of cells the size of one box keeps the check fast for thousands of ZIPs.
 * Zooming in makes the boxes smaller in map units, so more labels fit.
 * Labels under an obstacle (ring labels) are always hidden.
 */
export function pickLabels(
  items: readonly LabelCandidate[],
  scale: number,
  obstacles: readonly Obstacle[] = [],
): LabelCandidate[] {
  const w = LABEL_BOX_PX.width * scale;
  const h = LABEL_BOX_PX.height * scale;
  const grid = new Map<string, LabelCandidate[]>();
  const kept: LabelCandidate[] = [];
  for (const item of [...items].sort(priority)) {
    if (hitsObstacle(item, w, h, obstacles)) continue;
    const cx = Math.floor(item.x / w);
    const cy = Math.floor(item.y / h);
    let free = true;
    for (let dx = -1; dx <= 1 && free; dx++) {
      for (let dy = -1; dy <= 1 && free; dy++) {
        for (const o of grid.get(`${cx + dx},${cy + dy}`) ?? []) {
          if (Math.abs(o.x - item.x) < w && Math.abs(o.y - item.y) < h) {
            free = false;
            break;
          }
        }
      }
    }
    if (!free) continue;
    kept.push(item);
    const key = `${cx},${cy}`;
    grid.set(key, [...(grid.get(key) ?? []), item]);
  }
  return kept;
}
