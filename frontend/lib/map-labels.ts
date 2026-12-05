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

function priority(a: LabelCandidate, b: LabelCandidate): number {
  return (b.landSqMi ?? 0) - (a.landSqMi ?? 0) || a.miles - b.miles;
}

/**
 * Labels that do not collide at this zoom (`scale` = map units per screen pixel).
 * Greedy: walk from most to least important and keep a label if its box is free.
 * A grid of cells the size of one box keeps the check fast for thousands of ZIPs.
 * Zooming in makes the boxes smaller in map units, so more labels fit.
 */
export function pickLabels(
  items: readonly LabelCandidate[],
  scale: number,
): LabelCandidate[] {
  const w = LABEL_BOX_PX.width * scale;
  const h = LABEL_BOX_PX.height * scale;
  const grid = new Map<string, LabelCandidate[]>();
  const kept: LabelCandidate[] = [];
  for (const item of [...items].sort(priority)) {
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
