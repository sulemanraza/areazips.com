/**
 * Numbered markers of the bulk distance map (one per line, at its "To" ZIP):
 * which numbers fit on screen without overlapping. Pure, tested; the SVG map
 * uses it, the street map gets the same effect from MapLibre's symbol collision.
 */

import { LINE_MARKER_H, LINE_MARKER_PAD, LINE_MARKER_PX } from "./map-style";

export type LineMarker = { n: number; x: number; y: number };

/** Average digit width of the marker font, as a share of its size. */
const DIGIT_WIDTH = 0.62;

/** Marker width in screen px: the number plus padding (never narrower than tall). */
export function markerWidth(n: number): number {
  const text = String(n).length * LINE_MARKER_PX * DIGIT_WIDTH;
  return Math.max(LINE_MARKER_H, text + 2 * LINE_MARKER_PAD);
}

/**
 * Markers whose number box does not overlap an earlier one (lower line
 * numbers win). `scale` = map units per screen px; x / y in map units.
 * A grid keeps it fast for 1,000 lines.
 */
export function spacedMarkers(
  markers: readonly LineMarker[],
  scale: number,
): LineMarker[] {
  // Wider than the widest marker ("1000"), so only the 8 cells around count.
  const cell = 48 * scale;
  const grid = new Map<string, { x: number; y: number; w: number }[]>();
  const shown: LineMarker[] = [];
  const order = [...markers].sort((a, b) => a.n - b.n);
  for (const m of order) {
    const w = markerWidth(m.n) * scale;
    const cx = Math.floor(m.x / cell);
    const cy = Math.floor(m.y / cell);
    let hit = false;
    for (let dx = -1; dx <= 1 && !hit; dx++) {
      for (let dy = -1; dy <= 1 && !hit; dy++) {
        hit = (grid.get(`${cx + dx},${cy + dy}`) ?? []).some(
          (o) =>
            Math.abs(o.x - m.x) < (o.w + w) / 2 &&
            Math.abs(o.y - m.y) < LINE_MARKER_H * scale,
        );
      }
    }
    if (hit) continue;
    const key = `${cx},${cy}`;
    grid.set(key, [...(grid.get(key) ?? []), { x: m.x, y: m.y, w }]);
    shown.push(m);
  }
  return shown;
}
